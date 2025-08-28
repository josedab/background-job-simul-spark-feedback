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
  behavior?: JobBehavior
  failureRate?: number
}

export type JobBehavior = 'standard' | 'unstable' | 'slow-start' | 'burst' | 'memory-leak'

export interface JobTemplate {
  name: string
  type: Job['type']
  duration: number
  failureRate: number
  behavior?: JobBehavior
  category: string
  description: string
  icon: string
}

export const JOB_TEMPLATES: JobTemplate[] = [
  // Data Processing
  {
    name: 'Process Customer Data',
    type: 'data-processing',
    duration: 8000,
    failureRate: 0.1,
    behavior: 'standard',
    category: 'Data Processing',
    description: 'Standard data processing with occasional database timeouts',
    icon: 'Database'
  },
  {
    name: 'ETL Pipeline',
    type: 'data-processing',
    duration: 15000,
    failureRate: 0.25,
    behavior: 'unstable',
    category: 'Data Processing',
    description: 'Complex ETL with high failure rate due to data quality issues',
    icon: 'Funnel'
  },
  {
    name: 'Analytics Report',
    type: 'data-processing',
    duration: 12000,
    failureRate: 0.05,
    behavior: 'slow-start',
    category: 'Data Processing',
    description: 'Reliable analytics processing with slow initialization',
    icon: 'ChartBar'
  },

  // File Operations
  {
    name: 'Upload Large Files',
    type: 'file-upload',
    duration: 12000,
    failureRate: 0.15,
    behavior: 'standard',
    category: 'File Operations',
    description: 'Large file uploads prone to network issues',
    icon: 'Upload'
  },
  {
    name: 'Video Transcoding',
    type: 'file-upload',
    duration: 25000,
    failureRate: 0.12,
    behavior: 'memory-leak',
    category: 'File Operations',
    description: 'CPU-intensive video processing with memory issues',
    icon: 'VideoCamera'
  },
  {
    name: 'Batch File Import',
    type: 'file-upload',
    duration: 18000,
    failureRate: 0.08,
    behavior: 'burst',
    category: 'File Operations',
    description: 'Fast bursts of file processing with occasional hiccups',
    icon: 'Files'
  },

  // Communications
  {
    name: 'Send Email Campaign',
    type: 'email-batch',
    duration: 6000,
    failureRate: 0.05,
    behavior: 'standard',
    category: 'Communications',
    description: 'Reliable email delivery with SMTP rate limiting',
    icon: 'Envelope'
  },
  {
    name: 'SMS Notifications',
    type: 'email-batch',
    duration: 4000,
    failureRate: 0.15,
    behavior: 'unstable',
    category: 'Communications',
    description: 'SMS delivery with carrier-dependent reliability',
    icon: 'ChatCircle'
  },
  {
    name: 'Push Notifications',
    type: 'email-batch',
    duration: 3000,
    failureRate: 0.03,
    behavior: 'burst',
    category: 'Communications',
    description: 'Fast push notification delivery with high success rate',
    icon: 'Bell'
  },

  // Media Processing
  {
    name: 'Resize Product Images',
    type: 'image-resize',
    duration: 4000,
    failureRate: 0.08,
    behavior: 'standard',
    category: 'Media Processing',
    description: 'Standard image resizing with format validation',
    icon: 'Image'
  },
  {
    name: 'Generate Thumbnails',
    type: 'image-resize',
    duration: 6000,
    failureRate: 0.12,
    behavior: 'burst',
    category: 'Media Processing',
    description: 'Batch thumbnail generation with quality checks',
    icon: 'Squares'
  },
  {
    name: 'AI Image Enhancement',
    type: 'image-resize',
    duration: 20000,
    failureRate: 0.20,
    behavior: 'slow-start',
    category: 'Media Processing',
    description: 'AI-powered enhancement with model loading delays',
    icon: 'Sparkle'
  },

  // System Operations
  {
    name: 'Database Backup',
    type: 'backup',
    duration: 20000,
    failureRate: 0.02,
    behavior: 'standard',
    category: 'System Operations',
    description: 'Critical database backup with high reliability',
    icon: 'Database'
  },
  {
    name: 'Log Archive',
    type: 'backup',
    duration: 8000,
    failureRate: 0.05,
    behavior: 'standard',
    category: 'System Operations',
    description: 'Automated log archival and compression',
    icon: 'Archive'
  },
  {
    name: 'System Health Check',
    type: 'backup',
    duration: 5000,
    failureRate: 0.30,
    behavior: 'unstable',
    category: 'System Operations',
    description: 'Comprehensive system diagnostics with variable results',
    icon: 'Heart'
  }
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
    type: template.type,
    behavior: template.behavior,
    failureRate: template.failureRate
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

export function getBehaviorColor(behavior?: JobBehavior): string {
  switch (behavior) {
    case 'standard': return 'bg-muted text-muted-foreground'
    case 'unstable': return 'bg-destructive text-destructive-foreground'
    case 'slow-start': return 'bg-warning text-warning-foreground'
    case 'burst': return 'bg-info text-info-foreground'
    case 'memory-leak': return 'bg-accent text-accent-foreground'
    default: return 'bg-muted text-muted-foreground'
  }
}

export function getBehaviorLabel(behavior?: JobBehavior): string {
  switch (behavior) {
    case 'standard': return 'Standard'
    case 'unstable': return 'Unstable'
    case 'slow-start': return 'Slow Start'
    case 'burst': return 'Burst'
    case 'memory-leak': return 'Memory Leak'
    default: return 'Standard'
  }
}

export function getBehaviorDescription(behavior?: JobBehavior): string {
  switch (behavior) {
    case 'standard': return 'Normal processing pattern'
    case 'unstable': return 'High chance of random failures'
    case 'slow-start': return 'Slow initial progress, then normal'
    case 'burst': return 'Fast bursts with brief pauses'
    case 'memory-leak': return 'Progressively slower execution'
    default: return 'Normal processing pattern'
  }
}

export function getTemplateCategories(): string[] {
  const categories = new Set(JOB_TEMPLATES.map(t => t.category))
  return Array.from(categories).sort()
}