import { Job, JobStatus, getPriorityValue } from './job-utils'

export class JobSimulator {
  private jobs: Map<string, Job> = new Map()
  private intervals: Map<string, NodeJS.Timeout> = new Map()
  private listeners: Set<(jobs: Job[]) => void> = new Set()

  constructor() {
    this.processQueue()
  }

  addJob(job: Job): void {
    this.jobs.set(job.id, { ...job })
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

  cancelJob(jobId: string): void {
    const job = this.jobs.get(jobId)
    if (job && (job.status === 'pending' || job.status === 'running')) {
      job.status = 'cancelled'
      job.endTime = Date.now()
      this.clearJobInterval(jobId)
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
      this.notifyListeners()
    }
  }

  removeJob(jobId: string): void {
    this.clearJobInterval(jobId)
    this.jobs.delete(jobId)
    this.notifyListeners()
  }

  clearCompleted(): void {
    const completedJobs = Array.from(this.jobs.entries())
      .filter(([_, job]) => job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled')
      .map(([id]) => id)
    
    completedJobs.forEach(id => this.removeJob(id))
  }

  subscribe(listener: (jobs: Job[]) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private processQueue(): void {
    setInterval(() => {
      const pendingJobs = Array.from(this.jobs.values())
        .filter(job => job.status === 'pending')
        .sort((a, b) => {
          const priorityDiff = getPriorityValue(b.priority) - getPriorityValue(a.priority)
          if (priorityDiff !== 0) return priorityDiff
          return (a.queuePosition || 0) - (b.queuePosition || 0)
        })
      
      const runningJobs = Array.from(this.jobs.values()).filter(job => job.status === 'running')
      
      // Start pending jobs (max 3 concurrent)
      if (runningJobs.length < 3 && pendingJobs.length > 0) {
        const jobToStart = pendingJobs[0]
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
      job.progress = Math.min((elapsed / job.duration) * 100, 100)

      if (job.progress >= 100) {
        this.completeJob(job)
      }

      this.notifyListeners()
    }, 100)

    this.intervals.set(job.id, interval)
    this.notifyListeners()
  }

  private completeJob(job: Job): void {
    this.clearJobInterval(job.id)
    job.endTime = Date.now()
    job.progress = 100

    // Simulate failure based on job type
    const failureRate = this.getFailureRate(job.type)
    const shouldFail = Math.random() < failureRate

    if (shouldFail) {
      job.status = 'failed'
      job.error = this.generateErrorMessage(job.type)
    } else {
      job.status = 'completed'
    }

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

  private generateErrorMessage(type: Job['type']): string {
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
    this.listeners.forEach(listener => listener(jobs))
  }
}