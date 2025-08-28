import { Job, JobStatus, getPriorityValue, canJobStart, getReadyJobs, Workflow } from './job-utils'

interface SimulationConfig {
  maxWorkers: number
  jobGeneration: {
    enabled: boolean
    interval: number
    batchSize: number
  }
  techniques: {
    client: {
      priorityQueue: boolean
      jobBatching: boolean
      adaptiveRetry: boolean
      loadBalancing: boolean
    }
    server: {
      connectionPooling: boolean
      rateLimiting: boolean
      circuitBreaker: boolean
      bulkProcessing: boolean
    }
  }
  monitoring: {
    realTimeMetrics: boolean
    performanceAlerts: boolean
    resourceTracking: boolean
  }
}

interface Worker {
  id: string
  isActive: boolean
  currentJob?: string
  completedJobs: number
  failedJobs: number
  totalExecutionTime: number
  lastActivity: number
}

interface CircuitBreakerState {
  isOpen: boolean
  failureCount: number
  lastFailure: number
  threshold: number
  timeout: number
}

export class AdvancedJobSimulator {
  private jobs: Map<string, Job> = new Map()
  private workflows: Map<string, Workflow> = new Map()
  private workers: Map<string, Worker> = new Map()
  private intervals: Map<string, NodeJS.Timeout> = new Map()
  private listeners: Set<(jobs: Job[], workflows: Workflow[]) => void> = new Set()
  private config: SimulationConfig
  private circuitBreaker: CircuitBreakerState
  private connectionPool: { active: number; idle: number; max: number }
  private rateLimiter: { requests: number; window: number; lastReset: number }

  constructor(config?: Partial<SimulationConfig>) {
    this.config = {
      maxWorkers: 3,
      jobGeneration: {
        enabled: false,
        interval: 2000,
        batchSize: 1
      },
      techniques: {
        client: {
          priorityQueue: true,
          jobBatching: false,
          adaptiveRetry: false,
          loadBalancing: false
        },
        server: {
          connectionPooling: false,
          rateLimiting: false,
          circuitBreaker: false,
          bulkProcessing: false
        }
      },
      monitoring: {
        realTimeMetrics: true,
        performanceAlerts: false,
        resourceTracking: false
      },
      ...config
    }

    this.circuitBreaker = {
      isOpen: false,
      failureCount: 0,
      lastFailure: 0,
      threshold: 5,
      timeout: 30000
    }

    this.connectionPool = {
      active: 0,
      idle: 2,
      max: 10
    }

    this.rateLimiter = {
      requests: 0,
      window: 10, // 10 requests per second
      lastReset: Date.now()
    }

    this.initializeWorkers()
    this.processQueue()
  }

  updateConfig(config: Partial<SimulationConfig>): void {
    this.config = { ...this.config, ...config }
    
    // Adjust worker count if needed
    if (config.maxWorkers !== undefined) {
      this.adjustWorkerCount(config.maxWorkers)
    }
  }

  private initializeWorkers(): void {
    for (let i = 0; i < this.config.maxWorkers; i++) {
      const worker: Worker = {
        id: `worker-${i}`,
        isActive: false,
        completedJobs: 0,
        failedJobs: 0,
        totalExecutionTime: 0,
        lastActivity: Date.now()
      }
      this.workers.set(worker.id, worker)
    }
  }

  private adjustWorkerCount(newCount: number): void {
    const currentCount = this.workers.size
    
    if (newCount > currentCount) {
      // Add new workers
      for (let i = currentCount; i < newCount; i++) {
        const worker: Worker = {
          id: `worker-${i}`,
          isActive: false,
          completedJobs: 0,
          failedJobs: 0,
          totalExecutionTime: 0,
          lastActivity: Date.now()
        }
        this.workers.set(worker.id, worker)
      }
    } else if (newCount < currentCount) {
      // Remove excess workers (only inactive ones)
      const workers = Array.from(this.workers.values())
      const inactiveWorkers = workers.filter(w => !w.isActive).slice(0, currentCount - newCount)
      
      inactiveWorkers.forEach(worker => {
        this.workers.delete(worker.id)
      })
    }
  }

  addJob(job: Job): void {
    // Ensure backwards compatibility
    if (!job.dependencies) job.dependencies = []
    if (!job.dependents) job.dependents = []
    if (!job.tags) job.tags = []
    if (!job.queuedTime) job.queuedTime = Date.now()
    if (job.retryCount === undefined) job.retryCount = 0

    // Apply client-side techniques
    if (this.config.techniques.client.adaptiveRetry) {
      job.maxRetries = Math.max(job.maxRetries || 3, 5)
    }

    this.jobs.set(job.id, { ...job })
    this.updateQueuePositions()
    this.notifyListeners()
  }

  addWorkflow(workflow: Workflow): void {
    this.workflows.set(workflow.id, { ...workflow })
    
    workflow.jobs.forEach(job => {
      this.jobs.set(job.id, { ...job })
    })
    
    this.updateQueuePositions()
    this.notifyListeners()
  }

  getJobs(): Job[] {
    return Array.from(this.jobs.values()).sort((a, b) => {
      const statusOrder = { running: 3, pending: 2, completed: 1, failed: 1, cancelled: 1 }
      const statusDiff = (statusOrder[b.status] || 0) - (statusOrder[a.status] || 0)
      
      if (statusDiff !== 0) return statusDiff
      
      if (a.status === 'pending' && b.status === 'pending') {
        if (this.config.techniques.client.priorityQueue) {
          const priorityDiff = getPriorityValue(b.priority) - getPriorityValue(a.priority)
          if (priorityDiff !== 0) return priorityDiff
        }
        return (a.queuePosition || 0) - (b.queuePosition || 0)
      }
      
      if (a.startTime && b.startTime) {
        return b.startTime - a.startTime
      }
      
      return 0
    })
  }

  getWorkflows(): Workflow[] {
    return Array.from(this.workflows.values()).sort((a, b) => b.createdAt - a.createdAt)
  }

  getWorkers(): Worker[] {
    return Array.from(this.workers.values())
  }

  getSystemStats() {
    const workers = Array.from(this.workers.values())
    const jobs = Array.from(this.jobs.values())
    
    return {
      workers: {
        total: workers.length,
        active: workers.filter(w => w.isActive).length,
        idle: workers.filter(w => !w.isActive).length,
        avgJobsCompleted: workers.reduce((sum, w) => sum + w.completedJobs, 0) / workers.length,
        avgExecutionTime: workers.reduce((sum, w) => sum + w.totalExecutionTime, 0) / workers.length
      },
      circuitBreaker: {
        isOpen: this.circuitBreaker.isOpen,
        failureCount: this.circuitBreaker.failureCount,
        timeSinceLastFailure: Date.now() - this.circuitBreaker.lastFailure
      },
      connectionPool: this.connectionPool,
      rateLimiter: this.rateLimiter,
      techniques: this.config.techniques
    }
  }

  // ... (include all other methods from the original JobSimulator)
  cancelJob(jobId: string): void {
    const job = this.jobs.get(jobId)
    if (job && (job.status === 'pending' || job.status === 'running')) {
      job.status = 'cancelled'
      job.endTime = Date.now()
      this.clearJobInterval(jobId)
      
      // Free up worker
      if (job.status === 'running') {
        this.freeWorker(job.id)
      }
      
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
      // Check circuit breaker
      if (this.config.techniques.server.circuitBreaker && this.circuitBreaker.isOpen) {
        const timeSinceFailure = Date.now() - this.circuitBreaker.lastFailure
        if (timeSinceFailure < this.circuitBreaker.timeout) {
          console.log('Circuit breaker is open, retry blocked')
          return
        } else {
          this.circuitBreaker.isOpen = false
          this.circuitBreaker.failureCount = 0
        }
      }

      job.status = 'pending'
      job.progress = 0
      job.error = undefined
      job.startTime = undefined
      job.endTime = undefined
      job.executionTime = undefined
      job.retryCount = (job.retryCount || 0) + 1
      job.queuedTime = Date.now()
      
      // Apply adaptive retry delay
      if (this.config.techniques.client.adaptiveRetry && job.retryCount > 1) {
        const delay = Math.min(1000 * Math.pow(2, job.retryCount - 1), 30000)
        setTimeout(() => {
          if (job.status === 'pending') {
            this.updateQueuePositions()
            this.notifyListeners()
          }
        }, delay)
        return
      }
      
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
    this.freeWorker(jobId)
    this.jobs.delete(jobId)
    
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

  reorderJob(jobId: string, newPosition: number): void {
    const job = this.jobs.get(jobId)
    if (!job || job.status !== 'pending') return

    const pendingJobs = Array.from(this.jobs.values())
      .filter(j => j.status === 'pending')
      .sort((a, b) => {
        if (this.config.techniques.client.priorityQueue) {
          const priorityDiff = getPriorityValue(b.priority) - getPriorityValue(a.priority)
          if (priorityDiff !== 0) return priorityDiff
        }
        return (a.queuePosition || 0) - (b.queuePosition || 0)
      })

    const currentIndex = pendingJobs.findIndex(j => j.id === jobId)
    if (currentIndex === -1) return

    pendingJobs.splice(currentIndex, 1)
    const targetIndex = Math.max(0, Math.min(newPosition, pendingJobs.length))
    pendingJobs.splice(targetIndex, 0, job)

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

    job.dependencies = [...dependencies]
    job.dependents = [...dependents]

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
        this.freeWorker(jobId)
      }
    }

    this.updateQueuePositions()
    this.notifyListeners()
  }

  subscribe(listener: (jobs: Job[], workflows: Workflow[]) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private processQueue(): void {
    setInterval(() => {
      // Update rate limiter
      if (this.config.techniques.server.rateLimiting) {
        const now = Date.now()
        if (now - this.rateLimiter.lastReset > 1000) {
          this.rateLimiter.requests = 0
          this.rateLimiter.lastReset = now
        }
      }

      // Get available workers
      const availableWorkers = Array.from(this.workers.values()).filter(w => !w.isActive)
      if (availableWorkers.length === 0) return

      // Get ready jobs
      const allJobs = Array.from(this.jobs.values())
      let readyJobs = getReadyJobs(allJobs)

      // Apply client-side techniques
      if (this.config.techniques.client.priorityQueue) {
        readyJobs = readyJobs.sort((a, b) => {
          const priorityDiff = getPriorityValue(b.priority) - getPriorityValue(a.priority)
          if (priorityDiff !== 0) return priorityDiff
          return (a.queuePosition || 0) - (b.queuePosition || 0)
        })
      }

      if (this.config.techniques.client.jobBatching) {
        readyJobs = this.groupJobsByType(readyJobs)
      }

      // Apply server-side rate limiting
      if (this.config.techniques.server.rateLimiting) {
        if (this.rateLimiter.requests >= this.rateLimiter.window) {
          return // Rate limit exceeded
        }
      }

      // Start jobs with available workers
      const jobsToStart = readyJobs.slice(0, availableWorkers.length)
      jobsToStart.forEach((job, index) => {
        if (this.config.techniques.client.loadBalancing) {
          // Select worker with least load
          const selectedWorker = this.selectOptimalWorker(availableWorkers)
          this.startJobWithWorker(job, selectedWorker)
        } else {
          this.startJobWithWorker(job, availableWorkers[index])
        }
        
        if (this.config.techniques.server.rateLimiting) {
          this.rateLimiter.requests++
        }
      })
    }, 500)
  }

  private groupJobsByType(jobs: Job[]): Job[] {
    const groups = new Map<string, Job[]>()
    
    jobs.forEach(job => {
      if (!groups.has(job.type)) {
        groups.set(job.type, [])
      }
      groups.get(job.type)!.push(job)
    })

    // Return jobs grouped by type for batch processing
    const result: Job[] = []
    groups.forEach(jobGroup => {
      result.push(...jobGroup)
    })
    
    return result
  }

  private selectOptimalWorker(availableWorkers: Worker[]): Worker {
    // Select worker with least completed jobs (simple load balancing)
    return availableWorkers.reduce((optimal, current) => 
      current.completedJobs < optimal.completedJobs ? current : optimal
    )
  }

  private startJobWithWorker(job: Job, worker: Worker): void {
    worker.isActive = true
    worker.currentJob = job.id
    worker.lastActivity = Date.now()
    
    this.startJob(job)
  }

  private freeWorker(jobId: string): void {
    const worker = Array.from(this.workers.values()).find(w => w.currentJob === jobId)
    if (worker) {
      worker.isActive = false
      worker.currentJob = undefined
      worker.lastActivity = Date.now()
    }
  }

  private startJob(job: Job): void {
    // Check connection pool
    if (this.config.techniques.server.connectionPooling) {
      if (this.connectionPool.active >= this.connectionPool.max) {
        console.log('Connection pool exhausted')
        return
      }
      this.connectionPool.active++
      this.connectionPool.idle = Math.max(0, this.connectionPool.idle - 1)
    }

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
    
    // Apply bulk processing optimization
    if (this.config.techniques.server.bulkProcessing) {
      const similarJobs = Array.from(this.jobs.values())
        .filter(j => j.type === job.type && j.status === 'running')
      
      if (similarJobs.length > 1) {
        return Math.min(baseProgress * 1.2, 100) // 20% speed boost
      }
    }
    
    switch (job.behavior) {
      case 'slow-start':
        const normalizedTime = elapsed / job.duration
        const acceleratedProgress = Math.pow(normalizedTime, 0.5) * 100
        return Math.min(acceleratedProgress, 100)
        
      case 'burst':
        const burstCycle = Math.floor(elapsed / 2000) % 2
        if (burstCycle === 0) {
          return Math.min(baseProgress * 1.5, 100)
        } else {
          return Math.min(baseProgress * 0.7, 100)
        }
        
      case 'memory-leak':
        const slowdownFactor = 1 + (elapsed / job.duration) * 0.5
        return Math.min(baseProgress / slowdownFactor, 100)
        
      case 'unstable':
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
    
    if (job.startTime && job.endTime) {
      job.executionTime = job.endTime - job.startTime
    }

    // Update worker stats
    const worker = Array.from(this.workers.values()).find(w => w.currentJob === job.id)
    if (worker) {
      worker.totalExecutionTime += job.executionTime || 0
    }

    // Release connection pool resource
    if (this.config.techniques.server.connectionPooling) {
      this.connectionPool.active = Math.max(0, this.connectionPool.active - 1)
      this.connectionPool.idle++
    }

    const failureRate = job.failureRate ?? this.getFailureRate(job.type)
    let shouldFail = Math.random() < failureRate

    // Circuit breaker logic
    if (this.config.techniques.server.circuitBreaker) {
      if (shouldFail) {
        this.circuitBreaker.failureCount++
        this.circuitBreaker.lastFailure = Date.now()
        
        if (this.circuitBreaker.failureCount >= this.circuitBreaker.threshold) {
          this.circuitBreaker.isOpen = true
        }
      } else {
        this.circuitBreaker.failureCount = Math.max(0, this.circuitBreaker.failureCount - 1)
      }
    }

    if (job.behavior === 'unstable') {
      shouldFail = Math.random() < (failureRate * 1.5)
    }

    if (shouldFail) {
      job.status = 'failed'
      job.error = this.generateErrorMessage(job.type, job.behavior)
      
      if (worker) {
        worker.failedJobs++
      }
      
      if (job.workflowId) {
        this.handleWorkflowJobFailure(job.id, job.workflowId)
      }
    } else {
      job.status = 'completed'
      
      if (worker) {
        worker.completedJobs++
      }
    }

    this.freeWorker(job.id)
    this.updateWorkflowStatus(job.workflowId)
    this.notifyListeners()
  }

  // ... (include remaining methods from original simulator)
  private updateQueuePositions(): void {
    const pendingJobs = Array.from(this.jobs.values())
      .filter(job => job.status === 'pending')
      .sort((a, b) => {
        if (this.config.techniques.client.priorityQueue) {
          const priorityDiff = getPriorityValue(b.priority) - getPriorityValue(a.priority)
          if (priorityDiff !== 0) return priorityDiff
        }
        return (a.queuePosition || 0) - (b.queuePosition || 0)
      })

    pendingJobs.forEach((job, index) => {
      job.queuePosition = index
    })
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
    if (behavior) {
      const behaviorErrors = {
        'unstable': ['Random system instability detected', 'Unexpected process termination'],
        'slow-start': ['Initialization timeout exceeded', 'Dependencies loading failed'],
        'burst': ['Rate limiter triggered', 'Burst capacity exceeded'],
        'memory-leak': ['Out of memory error', 'Garbage collection failure']
      }

      const behaviorSpecificErrors = behaviorErrors[behavior]
      if (behaviorSpecificErrors && Math.random() < 0.7) {
        return behaviorSpecificErrors[Math.floor(Math.random() * behaviorSpecificErrors.length)]
      }
    }

    const errors = {
      'data-processing': ['Database connection timeout', 'Invalid data format detected'],
      'file-upload': ['Network connection lost', 'File size exceeds limit'],
      'email-batch': ['SMTP server unavailable', 'Invalid email addresses detected'],
      'image-resize': ['Unsupported image format', 'Insufficient disk space'],
      'backup': ['Backup destination unreachable', 'Checksum verification failed'],
      'custom': ['Unexpected error occurred', 'Operation timed out']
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
    
    workflow.jobs = workflow.jobs.map(job => this.jobs.get(job.id) || job)
    workflow.progress = this.calculateWorkflowProgress(workflow)
    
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
    
    job.dependents.forEach(dependentId => {
      const dependentJob = this.jobs.get(dependentId)
      if (dependentJob && dependentJob.status === 'pending') {
        dependentJob.status = 'cancelled'
        dependentJob.endTime = Date.now()
        this.clearJobInterval(dependentId)
        this.cancelWorkflowDependents(dependentId, workflowId)
      }
    })
  }

  private retryWorkflowDependents(jobId: string, workflowId: string): void {
    const workflow = this.workflows.get(workflowId)
    if (!workflow) return
    
    const job = this.jobs.get(jobId)
    if (!job?.dependents) return
    
    job.dependents.forEach(dependentId => {
      const dependentJob = this.jobs.get(dependentId)
      if (dependentJob && dependentJob.status === 'cancelled') {
        dependentJob.status = 'pending'
        dependentJob.progress = 0
        dependentJob.error = undefined
        dependentJob.startTime = undefined
        dependentJob.endTime = undefined
        
        this.retryWorkflowDependents(dependentId, workflowId)
      }
    })
  }

  private handleWorkflowJobFailure(jobId: string, workflowId: string): void {
    this.cancelWorkflowDependents(jobId, workflowId)
  }
}