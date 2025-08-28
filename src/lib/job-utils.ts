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
  executionTime?: number // Actual time taken to complete (endTime - startTime)
  queuedTime?: number // Time job was added to queue
  retryCount?: number // Number of times job has been retried
  error?: string
  type: 'data-processing' | 'file-upload' | 'email-batch' | 'image-resize' | 'backup' | 'custom'
  behavior?: JobBehavior
  failureRate?: number
  // Dependency and workflow fields
  dependencies?: string[] // Job IDs that must complete before this job can start
  dependents?: string[] // Job IDs that depend on this job
  workflowId?: string // ID of the workflow this job belongs to
  isWorkflowRoot?: boolean // True if this is the starting job of a workflow
  tags?: string[] // Tags for grouping and filtering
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
  // Workflow template fields
  isWorkflowTemplate?: boolean
  workflowSteps?: WorkflowStep[]
}

export interface WorkflowStep {
  name: string
  type: Job['type']
  duration: number
  failureRate: number
  behavior?: JobBehavior
  dependencies?: number[] // Indices of previous steps this depends on
  priority?: JobPriority
  icon: string
}

export interface Workflow {
  id: string
  name: string
  description: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  jobs: Job[]
  createdAt: number
  completedAt?: number
  progress: number
  tags?: string[]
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
  },

  // Workflow Templates
  {
    name: 'E-commerce Order Processing',
    type: 'custom',
    duration: 0,
    failureRate: 0,
    category: 'Workflows',
    description: 'Complete order processing pipeline from payment to delivery',
    icon: 'ShoppingCart',
    isWorkflowTemplate: true,
    workflowSteps: [
      {
        name: 'Validate Payment',
        type: 'data-processing',
        duration: 3000,
        failureRate: 0.05,
        behavior: 'standard',
        icon: 'CreditCard'
      },
      {
        name: 'Update Inventory',
        type: 'data-processing',
        duration: 2000,
        failureRate: 0.02,
        behavior: 'standard',
        dependencies: [0],
        icon: 'Package'
      },
      {
        name: 'Generate Invoice',
        type: 'file-upload',
        duration: 4000,
        failureRate: 0.03,
        behavior: 'standard',
        dependencies: [0],
        icon: 'Receipt'
      },
      {
        name: 'Send Confirmation Email',
        type: 'email-batch',
        duration: 2500,
        failureRate: 0.05,
        behavior: 'standard',
        dependencies: [1, 2],
        icon: 'Envelope'
      },
      {
        name: 'Schedule Shipping',
        type: 'data-processing',
        duration: 3500,
        failureRate: 0.08,
        behavior: 'standard',
        dependencies: [1],
        icon: 'Truck'
      }
    ]
  },
  {
    name: 'Content Publishing Pipeline',
    type: 'custom',
    duration: 0,
    failureRate: 0,
    category: 'Workflows',
    description: 'Complete content creation and publishing workflow',
    icon: 'Article',
    isWorkflowTemplate: true,
    workflowSteps: [
      {
        name: 'Process Images',
        type: 'image-resize',
        duration: 8000,
        failureRate: 0.10,
        behavior: 'burst',
        icon: 'Image'
      },
      {
        name: 'Generate Thumbnails',
        type: 'image-resize',
        duration: 5000,
        failureRate: 0.08,
        behavior: 'standard',
        dependencies: [0],
        icon: 'Squares'
      },
      {
        name: 'Validate Content',
        type: 'data-processing',
        duration: 4000,
        failureRate: 0.15,
        behavior: 'standard',
        icon: 'CheckCircle'
      },
      {
        name: 'Publish to CDN',
        type: 'file-upload',
        duration: 6000,
        failureRate: 0.12,
        behavior: 'standard',
        dependencies: [1, 2],
        icon: 'Globe'
      },
      {
        name: 'Update Search Index',
        type: 'data-processing',
        duration: 3000,
        failureRate: 0.05,
        behavior: 'standard',
        dependencies: [3],
        icon: 'MagnifyingGlass'
      },
      {
        name: 'Send Notifications',
        type: 'email-batch',
        duration: 2000,
        failureRate: 0.03,
        behavior: 'burst',
        dependencies: [3],
        icon: 'Bell'
      }
    ]
  },
  {
    name: 'Data Analytics Pipeline',
    type: 'custom',
    duration: 0,
    failureRate: 0,
    category: 'Workflows',
    description: 'ETL pipeline for analytics data processing',
    icon: 'ChartLine',
    isWorkflowTemplate: true,
    workflowSteps: [
      {
        name: 'Extract Raw Data',
        type: 'data-processing',
        duration: 12000,
        failureRate: 0.08,
        behavior: 'slow-start',
        icon: 'Database'
      },
      {
        name: 'Data Validation',
        type: 'data-processing',
        duration: 6000,
        failureRate: 0.20,
        behavior: 'unstable',
        dependencies: [0],
        icon: 'Shield'
      },
      {
        name: 'Clean & Transform',
        type: 'data-processing',
        duration: 15000,
        failureRate: 0.12,
        behavior: 'standard',
        dependencies: [1],
        icon: 'Funnel'
      },
      {
        name: 'Generate Reports',
        type: 'file-upload',
        duration: 8000,
        failureRate: 0.05,
        behavior: 'standard',
        dependencies: [2],
        icon: 'FileText'
      },
      {
        name: 'Update Dashboard',
        type: 'data-processing',
        duration: 4000,
        failureRate: 0.03,
        behavior: 'burst',
        dependencies: [2],
        icon: 'ChartBar'
      },
      {
        name: 'Archive Data',
        type: 'backup',
        duration: 7000,
        failureRate: 0.02,
        behavior: 'standard',
        dependencies: [3, 4],
        icon: 'Archive'
      }
    ]
  },
  {
    name: 'User Onboarding Flow',
    type: 'custom',
    duration: 0,
    failureRate: 0,
    category: 'Workflows',
    description: 'Complete new user onboarding and setup process',
    icon: 'UserPlus',
    isWorkflowTemplate: true,
    workflowSteps: [
      {
        name: 'Create User Profile',
        type: 'data-processing',
        duration: 3000,
        failureRate: 0.03,
        behavior: 'standard',
        icon: 'User'
      },
      {
        name: 'Setup Permissions',
        type: 'data-processing',
        duration: 2500,
        failureRate: 0.05,
        behavior: 'standard',
        dependencies: [0],
        icon: 'Lock'
      },
      {
        name: 'Generate Avatar',
        type: 'image-resize',
        duration: 4000,
        failureRate: 0.08,
        behavior: 'standard',
        dependencies: [0],
        icon: 'Image'
      },
      {
        name: 'Send Welcome Email',
        type: 'email-batch',
        duration: 2000,
        failureRate: 0.05,
        behavior: 'standard',
        dependencies: [1],
        icon: 'Envelope'
      },
      {
        name: 'Create Sample Data',
        type: 'data-processing',
        duration: 5000,
        failureRate: 0.10,
        behavior: 'burst',
        dependencies: [1, 2],
        icon: 'Sparkle'
      },
      {
        name: 'Schedule Follow-up',
        type: 'email-batch',
        duration: 1500,
        failureRate: 0.02,
        behavior: 'standard',
        dependencies: [3, 4],
        icon: 'Clock'
      }
    ]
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
    failureRate: template.failureRate,
    dependencies: [],
    dependents: [],
    tags: [],
    queuedTime: Date.now(),
    retryCount: 0
  }
}

export function generateWorkflowId(): string {
  return `workflow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

export function createWorkflowFromTemplate(template: JobTemplate, customName?: string): Workflow {
  if (!template.isWorkflowTemplate || !template.workflowSteps) {
    throw new Error('Template is not a workflow template')
  }

  const workflowId = generateWorkflowId()
  const jobs: Job[] = []
  
  // Create jobs for each step
  template.workflowSteps.forEach((step, index) => {
    const job: Job = {
      id: generateJobId(),
      name: step.name,
      status: 'pending',
      progress: 0,
      duration: step.duration,
      priority: step.priority || 'normal',
      type: step.type,
      behavior: step.behavior,
      failureRate: step.failureRate,
      workflowId,
      isWorkflowRoot: index === 0 && (!step.dependencies || step.dependencies.length === 0),
      dependencies: [],
      dependents: [],
      tags: ['workflow', template.name.toLowerCase().replace(/\s+/g, '-')],
      queuedTime: Date.now(),
      retryCount: 0
    }
    jobs.push(job)
  })

  // Set up dependencies based on workflow steps
  template.workflowSteps.forEach((step, index) => {
    if (step.dependencies) {
      step.dependencies.forEach(depIndex => {
        if (depIndex < jobs.length) {
          jobs[index].dependencies!.push(jobs[depIndex].id)
          jobs[depIndex].dependents!.push(jobs[index].id)
        }
      })
    }
  })

  const workflow: Workflow = {
    id: workflowId,
    name: customName || template.name,
    description: template.description,
    status: 'pending',
    jobs,
    createdAt: Date.now(),
    progress: 0,
    tags: ['workflow']
  }

  return workflow
}

export function calculateWorkflowProgress(workflow: Workflow): number {
  if (workflow.jobs.length === 0) return 0
  
  const totalProgress = workflow.jobs.reduce((sum, job) => {
    if (job.status === 'completed') return sum + 100
    if (job.status === 'running') return sum + job.progress
    return sum
  }, 0)
  
  return Math.round(totalProgress / workflow.jobs.length)
}

export function getWorkflowStatus(workflow: Workflow): Workflow['status'] {
  const jobs = workflow.jobs
  
  if (jobs.every(job => job.status === 'completed')) return 'completed'
  if (jobs.some(job => job.status === 'failed')) return 'failed'
  if (jobs.some(job => job.status === 'cancelled')) return 'cancelled'
  if (jobs.some(job => job.status === 'running')) return 'running'
  
  return 'pending'
}

export function getReadyJobs(jobs: Job[]): Job[] {
  return jobs.filter(job => {
    if (job.status !== 'pending') return false
    if (!job.dependencies || job.dependencies.length === 0) return true
    
    // Check if all dependencies are completed
    return job.dependencies.every(depId => {
      const depJob = jobs.find(j => j.id === depId)
      return depJob?.status === 'completed'
    })
  })
}

export function canJobStart(job: Job, allJobs: Job[]): boolean {
  if (job.status !== 'pending') return false
  if (!job.dependencies || job.dependencies.length === 0) return true
  
  return job.dependencies.every(depId => {
    const depJob = allJobs.find(j => j.id === depId)
    return depJob?.status === 'completed'
  })
}

export function getDependencyChain(jobId: string, jobs: Job[]): string[] {
  const job = jobs.find(j => j.id === jobId)
  if (!job || !job.dependencies) return []
  
  const chain: string[] = []
  const visited = new Set<string>()
  
  function traverse(currentJobId: string) {
    if (visited.has(currentJobId)) return // Prevent infinite loops
    visited.add(currentJobId)
    
    const currentJob = jobs.find(j => j.id === currentJobId)
    if (!currentJob?.dependencies) return
    
    currentJob.dependencies.forEach(depId => {
      chain.push(depId)
      traverse(depId)
    })
  }
  
  traverse(jobId)
  return [...new Set(chain)] // Remove duplicates
}

export function getJobsByWorkflow(jobs: Job[]): Record<string, Job[]> {
  const workflows: Record<string, Job[]> = {}
  
  jobs.forEach(job => {
    if (job.workflowId) {
      if (!workflows[job.workflowId]) {
        workflows[job.workflowId] = []
      }
      workflows[job.workflowId].push(job)
    }
  })
  
  return workflows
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
  const categories = new Set(JOB_TEMPLATES.filter(t => !t.isWorkflowTemplate).map(t => t.category))
  return Array.from(categories).sort()
}