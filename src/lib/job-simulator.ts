import { Job, JobStatus, getPriorityValue, canJobStart, getReadyJobs, Workflow } from './job-utils'

export class JobSimulator {
  private jobs: Map<string, Job> = new Map()
  private workflows: Map<string, Workflow> = new Map()
  private intervals: Map<string, NodeJS.Timeout> = new Map()
  private listeners: Set<(jobs: Job[], workflows: Workflow[]) => void> = new Set()

  constructor() {
    this.processQueue()
  }

  addJob(job: Job): void {
    // Ensure backwards compatibility with existing jobs
    if (!job.dependencies) job.dependencies = []
    if (!job.dependents) job.dependents = []
    if (!job.tags) job.tags = []
    if (!job.queuedTime) job.queuedTime = Date.now()
    if (job.retryCount === undefined) job.retryCount = 0
    
    this.jobs.set(job.id, { ...job })
    this.updateQueuePositions()
    this.notifyListeners()
  }

  addWorkflow(workflow: Workflow): void {
    this.workflows.set(workflow.id, { ...workflow })
    
    // Add all jobs from the workflow
    workflow.jobs.forEach(job => {
      this.jobs.set(job.id, { ...job })
    })
    
    this.updateQueuePositions()
    this.notifyListeners()
  }

  getJobs(): Job[] {
    return Array.from(this.jobs.values()).sort((a, b) => {
      // Sort by status first (running > pending > completed/failed/cancelled)
      const statusOrder = { running: 3, pending: 2, completed: 1, failed: 1, cancelled: 1 }
      const statusDiff = (statusOrder[b.status] || 0) - (statusOrder[a.status] || 0)
      
      if (statusDiff !== 0) return statusDiff
      
      // For pending jobs, sort by priority then queue position
      if (a.status === 'pending' && b.status === 'pending') {
        const priorityDiff = getPriorityValue(b.priority) - getPriorityValue(a.priority)
        if (priorityDiff !== 0) return priorityDiff
        return (a.queuePosition || 0) - (b.queuePosition || 0)
      }
      
      // For other statuses, sort by start time (most recent first)
      if (a.startTime && b.startTime) {
        return b.startTime - a.startTime
      }
      
      return 0
    })
  }

  getWorkflows(): Workflow[] {
    return Array.from(this.workflows.values()).sort((a, b) => b.createdAt - a.createdAt)
  }

  reorderJob(jobId: string, newPosition: number): void {
    const job = this.jobs.get(jobId)
    if (!job || job.status !== 'pending') return

    const pendingJobs = Array.from(this.jobs.values())
      .filter(j => j.status === 'pending')
      .sort((a, b) => {
        const priorityDiff = getPriorityValue(b.priority) - getPriorityValue(a.priority)
        if (priorityDiff !== 0) return priorityDiff
        return (a.queuePosition || 0) - (b.queuePosition || 0)
      })

    // Remove the job from its current position
    const currentIndex = pendingJobs.findIndex(j => j.id === jobId)
    if (currentIndex === -1) return

    pendingJobs.splice(currentIndex, 1)
    
    // Insert at new position
    const targetIndex = Math.max(0, Math.min(newPosition, pendingJobs.length))
    pendingJobs.splice(targetIndex, 0, job)

    // Update queue positions
    pendingJobs.forEach((j, index) => {
      j.queuePosition = index
    })

    this.notifyListeners()
  }

  updateJobPriority(jobId: string, priority: Job['priority']): void {
    const job = this.jobs.get(jobId)
    if (!job || job.status !== 'pending') return

    job.priority = priority
    this.updateQueuePositions()
    this.notifyListeners()
  }

  updateJobDependencies(jobId: string, dependencies: string[], dependents: string[]): void {
    const job = this.jobs.get(jobId)
    if (!job) return

    // Update the job's dependencies and dependents
    job.dependencies = [...dependencies]
    job.dependents = [...dependents]

    // If the job is currently running and now has incomplete dependencies, it should be stopped
    if (job.status === 'running') {
      const hasIncompleteDependencies = dependencies.some(depId => {
        const depJob = this.jobs.get(depId)
        return depJob?.status !== 'completed'
      })

      if (hasIncompleteDependencies) {
        job.status = 'pending'
        job.progress = 0
        job.startTime = undefined
        this.clearJobInterval(jobId)
      }
    }

    this.updateQueuePositions()
    this.notifyListeners()
  }

  validateDependencyChain(jobId: string, newDependencies: string[]): { isValid: boolean; errors: string[] } {
    const errors: string[] = []
    
    // Check for circular dependencies
    const checkCircular = (currentId: string, visited: Set<string>, path: string[]): boolean => {
      if (visited.has(currentId)) {
        const cycleStart = path.indexOf(currentId)
        if (cycleStart !== -1) {
          const cycle = path.slice(cycleStart).concat([currentId])
          const cycleNames = cycle.map(id => {
            const job = this.jobs.get(id)
            return job?.name || id
          })
          errors.push(`Circular dependency detected: ${cycleNames.join(' → ')}`)
        }
        return true
      }
      
      visited.add(currentId)
      path.push(currentId)
      
      const job = this.jobs.get(currentId)
      if (!job) return false
      
      // Use new dependencies if we're checking the target job
      const dependencies = currentId === jobId ? newDependencies : (job.dependencies || [])
      
      for (const depId of dependencies) {
        if (checkCircular(depId, new Set(visited), [...path])) {
          return true
        }
      }
      
      return false
    }
    
    // Check if all dependency jobs exist
    newDependencies.forEach(depId => {
      const depJob = this.jobs.get(depId)
      if (!depJob) {
        errors.push(`Dependency job not found: ${depId}`)
      } else if (depJob.workflowId) {
        errors.push(`Cannot depend on workflow job: ${depJob.name}`)
      }
    })
    
    // Check for circular dependencies
    if (errors.length === 0) {
      checkCircular(jobId, new Set(), [])
    }
    
    return { isValid: errors.length === 0, errors }
  }

  cancelJob(jobId: string): void {
    const job = this.jobs.get(jobId)
    if (job && (job.status === 'pending' || job.status === 'running')) {
      job.status = 'cancelled'
      job.endTime = Date.now()
      this.clearJobInterval(jobId)
      
      // Cancel dependent jobs in the same workflow
      if (job.workflowId) {
        this.cancelWorkflowDependents(jobId, job.workflowId)
      }
      
      this.updateWorkflowStatus(job.workflowId)
      this.notifyListeners()
    }
  }

  retryJob(jobId: string): void {
    const job = this.jobs.get(jobId)
    if (job && (job.status === 'failed' || job.status === 'cancelled')) {
      job.status = 'pending'
      job.progress = 0
      job.error = undefined
      job.startTime = undefined
      job.endTime = undefined
      job.executionTime = undefined
      job.retryCount = (job.retryCount || 0) + 1
      job.queuedTime = Date.now()
      
      // If part of a workflow, retry dependent jobs that were cancelled due to this failure
      if (job.workflowId) {
        this.retryWorkflowDependents(jobId, job.workflowId)
      }
      
      this.updateWorkflowStatus(job.workflowId)
      this.notifyListeners()
    }
  }

  removeJob(jobId: string): void {
    const job = this.jobs.get(jobId)
    this.clearJobInterval(jobId)
    this.jobs.delete(jobId)
    
    // Remove from workflow if applicable
    if (job?.workflowId) {
      const workflow = this.workflows.get(job.workflowId)
      if (workflow) {
        workflow.jobs = workflow.jobs.filter(j => j.id !== jobId)
        if (workflow.jobs.length === 0) {
          this.workflows.delete(job.workflowId)
        } else {
          this.updateWorkflowStatus(job.workflowId)
        }
      }
    }
    
    this.notifyListeners()
  }

  clearCompleted(): void {
    const completedJobs = Array.from(this.jobs.entries())
      .filter(([_, job]) => job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled')
      .map(([id]) => id)
    
    completedJobs.forEach(id => this.removeJob(id))
  }

  subscribe(listener: (jobs: Job[], workflows: Workflow[]) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private processQueue(): void {
    setInterval(() => {
      const allJobs = Array.from(this.jobs.values())
      const readyJobs = getReadyJobs(allJobs)
        .sort((a, b) => {
          const priorityDiff = getPriorityValue(b.priority) - getPriorityValue(a.priority)
          if (priorityDiff !== 0) return priorityDiff
          return (a.queuePosition || 0) - (b.queuePosition || 0)
        })
      
      const runningJobs = allJobs.filter(job => job.status === 'running')
      
      // Start ready jobs (max 3 concurrent)
      if (runningJobs.length < 3 && readyJobs.length > 0) {
        const jobToStart = readyJobs[0]
        this.startJob(jobToStart)
      }
    }, 500)
  }

  private updateQueuePositions(): void {
    const pendingJobs = Array.from(this.jobs.values())
      .filter(job => job.status === 'pending')
      .sort((a, b) => {
        const priorityDiff = getPriorityValue(b.priority) - getPriorityValue(a.priority)
        if (priorityDiff !== 0) return priorityDiff
        return (a.queuePosition || 0) - (b.queuePosition || 0)
      })

    pendingJobs.forEach((job, index) => {
      job.queuePosition = index
    })
  }

  private startJob(job: Job): void {
    job.status = 'running'
    job.startTime = Date.now()
    job.progress = 0

    const interval = setInterval(() => {
      if (job.status !== 'running') {
        this.clearJobInterval(job.id)
        return
      }

      const elapsed = Date.now() - (job.startTime || 0)
      job.progress = this.calculateProgress(job, elapsed)

      if (job.progress >= 100) {
        this.completeJob(job)
      }

      this.notifyListeners()
    }, 100)

    this.intervals.set(job.id, interval)
    this.notifyListeners()
  }

  private calculateProgress(job: Job, elapsed: number): number {
    const baseProgress = Math.min((elapsed / job.duration) * 100, 100)
    
    switch (job.behavior) {
      case 'slow-start':
        // Slow start - progress accelerates over time
        const normalizedTime = elapsed / job.duration
        const acceleratedProgress = Math.pow(normalizedTime, 0.5) * 100
        return Math.min(acceleratedProgress, 100)
        
      case 'burst':
        // Burst pattern - fast progress with brief pauses
        const burstCycle = Math.floor(elapsed / 2000) % 2
        if (burstCycle === 0) {
          return Math.min(baseProgress * 1.5, 100)
        } else {
          return Math.min(baseProgress * 0.7, 100)
        }
        
      case 'memory-leak':
        // Memory leak - progressively slower
        const slowdownFactor = 1 + (elapsed / job.duration) * 0.5
        return Math.min(baseProgress / slowdownFactor, 100)
        
      case 'unstable':
        // Unstable - random speed variations
        const randomFactor = 0.5 + Math.random() * 1.0
        return Math.min(baseProgress * randomFactor, 100)
        
      default:
        return baseProgress
    }
  }

  private completeJob(job: Job): void {
    this.clearJobInterval(job.id)
    job.endTime = Date.now()
    job.progress = 100
    
    // Calculate actual execution time
    if (job.startTime && job.endTime) {
      job.executionTime = job.endTime - job.startTime
    }

    // Use job-specific failure rate or fall back to type-based rate
    const failureRate = job.failureRate ?? this.getFailureRate(job.type)
    let shouldFail = Math.random() < failureRate

    // Increase failure chance for unstable behavior
    if (job.behavior === 'unstable') {
      shouldFail = Math.random() < (failureRate * 1.5)
    }

    if (shouldFail) {
      job.status = 'failed'
      job.error = this.generateErrorMessage(job.type, job.behavior)
      
      // If part of a workflow, handle failure
      if (job.workflowId) {
        this.handleWorkflowJobFailure(job.id, job.workflowId)
      }
    } else {
      job.status = 'completed'
    }

    this.updateWorkflowStatus(job.workflowId)
    this.notifyListeners()
  }

  private clearJobInterval(jobId: string): void {
    const interval = this.intervals.get(jobId)
    if (interval) {
      clearInterval(interval)
      this.intervals.delete(jobId)
    }
  }

  private getFailureRate(type: Job['type']): number {
    const rates = {
      'data-processing': 0.1,
      'file-upload': 0.15,
      'email-batch': 0.05,
      'image-resize': 0.08,
      'backup': 0.02,
      'custom': 0.1
    }
    return rates[type] || 0.1
  }

  private generateErrorMessage(type: Job['type'], behavior?: Job['behavior']): string {
    // Behavior-specific errors
    if (behavior) {
      const behaviorErrors = {
        'unstable': [
          'Random system instability detected',
          'Unexpected process termination',
          'Resource contention detected'
        ],
        'slow-start': [
          'Initialization timeout exceeded',
          'Dependencies loading failed',
          'Service startup error'
        ],
        'burst': [
          'Rate limiter triggered',
          'Burst capacity exceeded',
          'Throttling mechanisms activated'
        ],
        'memory-leak': [
          'Out of memory error',
          'Garbage collection failure',
          'Memory allocation failed'
        ]
      }

      const behaviorSpecificErrors = behaviorErrors[behavior]
      if (behaviorSpecificErrors && Math.random() < 0.7) {
        return behaviorSpecificErrors[Math.floor(Math.random() * behaviorSpecificErrors.length)]
      }
    }

    // Type-specific errors (existing)
    const errors = {
      'data-processing': [
        'Database connection timeout',
        'Invalid data format detected',
        'Memory limit exceeded during processing'
      ],
      'file-upload': [
        'Network connection lost',
        'File size exceeds limit',
        'Storage quota exceeded'
      ],
      'email-batch': [
        'SMTP server unavailable',
        'Invalid email addresses detected',
        'Rate limit exceeded'
      ],
      'image-resize': [
        'Unsupported image format',
        'Insufficient disk space',
        'Image corruption detected'
      ],
      'backup': [
        'Backup destination unreachable',
        'Checksum verification failed',
        'Insufficient permissions'
      ],
      'custom': [
        'Unexpected error occurred',
        'Operation timed out',
        'Resource unavailable'
      ]
    }

    const typeErrors = errors[type] || errors.custom
    return typeErrors[Math.floor(Math.random() * typeErrors.length)]
  }

  private notifyListeners(): void {
    const jobs = this.getJobs()
    const workflows = this.getWorkflows()
    this.listeners.forEach(listener => listener(jobs, workflows))
  }

  private updateWorkflowStatus(workflowId?: string): void {
    if (!workflowId) return
    
    const workflow = this.workflows.get(workflowId)
    if (!workflow) return
    
    // Update workflow jobs with current state
    workflow.jobs = workflow.jobs.map(job => this.jobs.get(job.id) || job)
    
    // Calculate progress
    workflow.progress = this.calculateWorkflowProgress(workflow)
    
    // Update status
    const jobs = workflow.jobs
    if (jobs.every(job => job.status === 'completed')) {
      workflow.status = 'completed'
      workflow.completedAt = Date.now()
    } else if (jobs.some(job => job.status === 'failed')) {
      workflow.status = 'failed'
    } else if (jobs.some(job => job.status === 'cancelled')) {
      workflow.status = 'cancelled'
    } else if (jobs.some(job => job.status === 'running')) {
      workflow.status = 'running'
    } else {
      workflow.status = 'pending'
    }
  }

  private calculateWorkflowProgress(workflow: Workflow): number {
    if (workflow.jobs.length === 0) return 0
    
    const totalProgress = workflow.jobs.reduce((sum, job) => {
      if (job.status === 'completed') return sum + 100
      if (job.status === 'running') return sum + job.progress
      return sum
    }, 0)
    
    return Math.round(totalProgress / workflow.jobs.length)
  }

  private cancelWorkflowDependents(jobId: string, workflowId: string): void {
    const workflow = this.workflows.get(workflowId)
    if (!workflow) return
    
    const job = this.jobs.get(jobId)
    if (!job?.dependents) return
    
    // Cancel all dependent jobs
    job.dependents.forEach(dependentId => {
      const dependentJob = this.jobs.get(dependentId)
      if (dependentJob && dependentJob.status === 'pending') {
        dependentJob.status = 'cancelled'
        dependentJob.endTime = Date.now()
        this.clearJobInterval(dependentId)
        
        // Recursively cancel their dependents
        this.cancelWorkflowDependents(dependentId, workflowId)
      }
    })
  }

  private retryWorkflowDependents(jobId: string, workflowId: string): void {
    const workflow = this.workflows.get(workflowId)
    if (!workflow) return
    
    const job = this.jobs.get(jobId)
    if (!job?.dependents) return
    
    // Retry dependent jobs that were cancelled due to this job's failure
    job.dependents.forEach(dependentId => {
      const dependentJob = this.jobs.get(dependentId)
      if (dependentJob && dependentJob.status === 'cancelled') {
        dependentJob.status = 'pending'
        dependentJob.progress = 0
        dependentJob.error = undefined
        dependentJob.startTime = undefined
        dependentJob.endTime = undefined
        
        // Recursively retry their dependents
        this.retryWorkflowDependents(dependentId, workflowId)
      }
    })
  }

  private handleWorkflowJobFailure(jobId: string, workflowId: string): void {
    // When a job fails, cancel all its dependents
    this.cancelWorkflowDependents(jobId, workflowId)
  }
}