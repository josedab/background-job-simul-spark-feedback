export type JobStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
export type JobPriority = 'low' | 'normal' | 'high' | 'urgent'

export interface Job {
  id: string
  name: string
  status: JobStatus
  progress: number
  duration: number
  priority: JobPriority
  queuePosition?: number
  startTime?: number
  endTime?: number
  error?: string
  type: 'data-processing' | 'file-upload' | 'email-batch' | 'image-resize' | 'backup' | 'custom'
}

export interface JobTemplate {
  name: string
  type: Job['type']
  duration: number
  failureRate: number
}

export const JOB_TEMPLATES: JobTemplate[] = [
  { name: 'Process Customer Data', type: 'data-processing', duration: 8000, failureRate: 0.1 },
  { name: 'Upload Large Files', type: 'file-upload', duration: 12000, failureRate: 0.15 },
  { name: 'Send Email Campaign', type: 'email-batch', duration: 6000, failureRate: 0.05 },
  { name: 'Resize Product Images', type: 'image-resize', duration: 4000, failureRate: 0.08 },
  { name: 'Database Backup', type: 'backup', duration: 20000, failureRate: 0.02 }
]

export function generateJobId(): string {
  return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

export function createJob(template: JobTemplate, customName?: string, priority: JobPriority = 'normal'): Job {
  return {
    id: generateJobId(),
    name: customName || template.name,
    status: 'pending',
    progress: 0,
    duration: template.duration,
    priority,
    type: template.type
  }
}

export function getStatusColor(status: JobStatus): string {
  switch (status) {
    case 'pending': return 'bg-muted text-muted-foreground'
    case 'running': return 'bg-info text-info-foreground'
    case 'completed': return 'bg-success text-success-foreground'
    case 'failed': return 'bg-destructive text-destructive-foreground'
    case 'cancelled': return 'bg-warning text-warning-foreground'
  }
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
  return `${(ms / 60000).toFixed(1)}m`
}

export function getJobIcon(status: JobStatus): string {
  switch (status) {
    case 'pending': return 'Clock'
    case 'running': return 'Play'
    case 'completed': return 'CheckCircle'
    case 'failed': return 'XCircle'
    case 'cancelled': return 'StopCircle'
  }
}

export function getPriorityColor(priority: JobPriority): string {
  switch (priority) {
    case 'low': return 'bg-muted text-muted-foreground'
    case 'normal': return 'bg-secondary text-secondary-foreground'
    case 'high': return 'bg-warning text-warning-foreground'
    case 'urgent': return 'bg-destructive text-destructive-foreground'
  }
}

export function getPriorityLabel(priority: JobPriority): string {
  switch (priority) {
    case 'low': return 'Low'
    case 'normal': return 'Normal'
    case 'high': return 'High'
    case 'urgent': return 'Urgent'
  }
}

export function getPriorityValue(priority: JobPriority): number {
  switch (priority) {
    case 'low': return 1
    case 'normal': return 2
    case 'high': return 3
    case 'urgent': return 4
  }
}