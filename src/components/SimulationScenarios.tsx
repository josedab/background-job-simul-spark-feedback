import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Job, JobType, JobBehavior, createJob, createWorkflow } from '@/lib/job-utils'
import { 
  Zap, 
  Database, 
  Cloud, 
  Shield, 
  Timer, 
  Waves,
  TrendingUp,
  AlertTriangle
} from '@phosphor-icons/react'

interface ScenarioTemplate {
  id: string
  name: string
  description: string
  icon: React.ReactNode
  difficulty: 'easy' | 'medium' | 'hard'
  features: string[]
  jobs: Array<{
    name: string
    type: JobType
    behavior: JobBehavior
    duration: number
    priority: 'low' | 'normal' | 'high'
    dependencies?: string[]
  }>
  config: {
    maxWorkers: number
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
  }
}

const scenarios: ScenarioTemplate[] = [
  {
    id: 'basic-queue',
    name: 'Basic Job Queue',
    description: 'Simple FIFO job processing with standard behaviors',
    icon: <Timer className="h-5 w-5" />,
    difficulty: 'easy',
    features: ['Basic queuing', 'Priority handling', 'Worker management'],
    jobs: [
      { name: 'Data Processing Task', type: 'data-processing', behavior: 'standard', duration: 5000, priority: 'normal' },
      { name: 'Email Campaign', type: 'email-batch', behavior: 'standard', duration: 3000, priority: 'normal' },
      { name: 'Image Optimization', type: 'image-resize', behavior: 'standard', duration: 4000, priority: 'low' },
      { name: 'Critical Report', type: 'data-processing', behavior: 'standard', duration: 2000, priority: 'high' }
    ],
    config: {
      maxWorkers: 2,
      techniques: {
        client: { priorityQueue: true, jobBatching: false, adaptiveRetry: false, loadBalancing: false },
        server: { connectionPooling: false, rateLimiting: false, circuitBreaker: false, bulkProcessing: false }
      }
    }
  },
  {
    id: 'high-throughput',
    name: 'High Throughput System',
    description: 'Optimized for maximum job throughput with load balancing',
    icon: <TrendingUp className="h-5 w-5" />,
    difficulty: 'medium',
    features: ['Load balancing', 'Job batching', 'Connection pooling', 'Bulk processing'],
    jobs: [
      { name: 'Batch Upload 1', type: 'file-upload', behavior: 'burst', duration: 3000, priority: 'normal' },
      { name: 'Batch Upload 2', type: 'file-upload', behavior: 'burst', duration: 3000, priority: 'normal' },
      { name: 'Batch Upload 3', type: 'file-upload', behavior: 'burst', duration: 3000, priority: 'normal' },
      { name: 'Data Processing A', type: 'data-processing', behavior: 'standard', duration: 4000, priority: 'normal' },
      { name: 'Data Processing B', type: 'data-processing', behavior: 'standard', duration: 4000, priority: 'normal' },
      { name: 'Image Resize Batch', type: 'image-resize', behavior: 'standard', duration: 2000, priority: 'low' }
    ],
    config: {
      maxWorkers: 5,
      techniques: {
        client: { priorityQueue: true, jobBatching: true, adaptiveRetry: false, loadBalancing: true },
        server: { connectionPooling: true, rateLimiting: false, circuitBreaker: false, bulkProcessing: true }
      }
    }
  },
  {
    id: 'fault-tolerant',
    name: 'Fault-Tolerant System',
    description: 'Resilient system with circuit breakers, retries, and error handling',
    icon: <Shield className="h-5 w-5" />,
    difficulty: 'medium',
    features: ['Circuit breaker', 'Adaptive retry', 'Rate limiting', 'Error recovery'],
    jobs: [
      { name: 'Unstable API Call', type: 'custom', behavior: 'unstable', duration: 3000, priority: 'normal' },
      { name: 'Memory Intensive Task', type: 'data-processing', behavior: 'memory-leak', duration: 8000, priority: 'normal' },
      { name: 'Network Upload', type: 'file-upload', behavior: 'unstable', duration: 5000, priority: 'high' },
      { name: 'Backup Process', type: 'backup', behavior: 'slow-start', duration: 10000, priority: 'low' },
      { name: 'Email Service', type: 'email-batch', behavior: 'unstable', duration: 4000, priority: 'normal' }
    ],
    config: {
      maxWorkers: 3,
      techniques: {
        client: { priorityQueue: true, jobBatching: false, adaptiveRetry: true, loadBalancing: true },
        server: { connectionPooling: true, rateLimiting: true, circuitBreaker: true, bulkProcessing: false }
      }
    }
  },
  {
    id: 'dependency-chain',
    name: 'Complex Dependencies',
    description: 'Workflow with intricate job dependencies and sequencing',
    icon: <Waves className="h-5 w-5" />,
    difficulty: 'hard',
    features: ['Dependency management', 'Workflow orchestration', 'Sequential processing'],
    jobs: [
      { name: 'Data Extraction', type: 'data-processing', behavior: 'slow-start', duration: 6000, priority: 'high' },
      { name: 'Data Validation', type: 'data-processing', behavior: 'standard', duration: 3000, priority: 'high', dependencies: ['Data Extraction'] },
      { name: 'Data Transform A', type: 'data-processing', behavior: 'standard', duration: 4000, priority: 'normal', dependencies: ['Data Validation'] },
      { name: 'Data Transform B', type: 'data-processing', behavior: 'standard', duration: 4000, priority: 'normal', dependencies: ['Data Validation'] },
      { name: 'Report Generation', type: 'custom', behavior: 'standard', duration: 5000, priority: 'normal', dependencies: ['Data Transform A', 'Data Transform B'] },
      { name: 'Email Notification', type: 'email-batch', behavior: 'standard', duration: 2000, priority: 'low', dependencies: ['Report Generation'] }
    ],
    config: {
      maxWorkers: 4,
      techniques: {
        client: { priorityQueue: true, jobBatching: false, adaptiveRetry: true, loadBalancing: true },
        server: { connectionPooling: true, rateLimiting: false, circuitBreaker: true, bulkProcessing: false }
      }
    }
  },
  {
    id: 'stress-test',
    name: 'System Stress Test',
    description: 'High-load scenario to test system limits and recovery',
    icon: <AlertTriangle className="h-5 w-5" />,
    difficulty: 'hard',
    features: ['High concurrency', 'Resource limits', 'Performance monitoring', 'Auto-scaling'],
    jobs: [
      { name: 'CPU Intensive 1', type: 'data-processing', behavior: 'memory-leak', duration: 15000, priority: 'normal' },
      { name: 'CPU Intensive 2', type: 'data-processing', behavior: 'memory-leak', duration: 15000, priority: 'normal' },
      { name: 'Unstable Service 1', type: 'custom', behavior: 'unstable', duration: 8000, priority: 'high' },
      { name: 'Unstable Service 2', type: 'custom', behavior: 'unstable', duration: 8000, priority: 'high' },
      { name: 'Burst Upload 1', type: 'file-upload', behavior: 'burst', duration: 6000, priority: 'normal' },
      { name: 'Burst Upload 2', type: 'file-upload', behavior: 'burst', duration: 6000, priority: 'normal' },
      { name: 'Slow Process 1', type: 'backup', behavior: 'slow-start', duration: 20000, priority: 'low' },
      { name: 'Slow Process 2', type: 'backup', behavior: 'slow-start', duration: 20000, priority: 'low' }
    ],
    config: {
      maxWorkers: 2, // Intentionally low to create pressure
      techniques: {
        client: { priorityQueue: true, jobBatching: true, adaptiveRetry: true, loadBalancing: true },
        server: { connectionPooling: true, rateLimiting: true, circuitBreaker: true, bulkProcessing: true }
      }
    }
  },
  {
    id: 'microservices',
    name: 'Microservices Architecture',
    description: 'Distributed system simulation with service communication',
    icon: <Cloud className="h-5 w-5" />,
    difficulty: 'hard',
    features: ['Service mesh', 'Distributed processing', 'API orchestration', 'Load balancing'],
    jobs: [
      { name: 'User Service', type: 'custom', behavior: 'standard', duration: 2000, priority: 'high' },
      { name: 'Auth Service', type: 'custom', behavior: 'standard', duration: 1500, priority: 'high' },
      { name: 'Payment Service', type: 'custom', behavior: 'unstable', duration: 4000, priority: 'high' },
      { name: 'Inventory Service', type: 'data-processing', behavior: 'burst', duration: 3000, priority: 'normal' },
      { name: 'Notification Service', type: 'email-batch', behavior: 'standard', duration: 2500, priority: 'normal' },
      { name: 'Analytics Service', type: 'data-processing', behavior: 'slow-start', duration: 8000, priority: 'low' },
      { name: 'Logging Service', type: 'custom', behavior: 'standard', duration: 1000, priority: 'low' }
    ],
    config: {
      maxWorkers: 6,
      techniques: {
        client: { priorityQueue: true, jobBatching: true, adaptiveRetry: true, loadBalancing: true },
        server: { connectionPooling: true, rateLimiting: true, circuitBreaker: true, bulkProcessing: true }
      }
    }
  }
]

interface SimulationScenariosProps {
  onAddJob: (job: Job) => void
  onConfigChange: (config: any) => void
}

export function SimulationScenarios({ onAddJob, onConfigChange }: SimulationScenariosProps) {
  const [isLoading, setIsLoading] = useState<string | null>(null)

  const loadScenario = async (scenario: ScenarioTemplate) => {
    setIsLoading(scenario.id)
    
    try {
      // Apply configuration first
      onConfigChange(scenario.config)
      
      // Wait a bit for config to apply
      await new Promise(resolve => setTimeout(resolve, 500))
      
      // Create jobs with proper IDs and dependencies
      const jobMap = new Map<string, Job>()
      
      // First pass: create all jobs without dependencies
      scenario.jobs.forEach(jobTemplate => {
        const job = createJob({
          name: jobTemplate.name,
          type: jobTemplate.type,
          behavior: jobTemplate.behavior,
          duration: jobTemplate.duration,
          priority: jobTemplate.priority
        })
        jobMap.set(jobTemplate.name, job)
      })
      
      // Second pass: add dependencies
      scenario.jobs.forEach(jobTemplate => {
        if (jobTemplate.dependencies) {
          const job = jobMap.get(jobTemplate.name)!
          const dependencyIds = jobTemplate.dependencies
            .map(depName => jobMap.get(depName)?.id)
            .filter(Boolean) as string[]
          
          job.dependencies = dependencyIds
          
          // Update dependents in dependency jobs
          dependencyIds.forEach(depId => {
            const depJob = Array.from(jobMap.values()).find(j => j.id === depId)
            if (depJob) {
              if (!depJob.dependents) depJob.dependents = []
              depJob.dependents.push(job.id)
            }
          })
        }
      })
      
      // Add jobs with small delays to simulate realistic job submission
      const jobs = Array.from(jobMap.values())
      for (let i = 0; i < jobs.length; i++) {
        onAddJob(jobs[i])
        if (i < jobs.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 200))
        }
      }
    } catch (error) {
      console.error('Error loading scenario:', error)
    } finally {
      setIsLoading(null)
    }
  }

  const getDifficultyColor = (difficulty: 'easy' | 'medium' | 'hard') => {
    switch (difficulty) {
      case 'easy': return 'bg-success/10 text-success border-success/20'
      case 'medium': return 'bg-warning/10 text-warning border-warning/20'
      case 'hard': return 'bg-destructive/10 text-destructive border-destructive/20'
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5" />
          Simulation Scenarios
        </CardTitle>
        <CardDescription>
          Pre-configured scenarios to test different aspects of job processing
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.map(scenario => (
            <Card key={scenario.id} className="cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    {scenario.icon}
                    <CardTitle className="text-base">{scenario.name}</CardTitle>
                  </div>
                  <Badge className={getDifficultyColor(scenario.difficulty)}>
                    {scenario.difficulty}
                  </Badge>
                </div>
                <CardDescription className="text-sm">
                  {scenario.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0 space-y-4">
                <div>
                  <div className="text-sm font-medium mb-2">Features</div>
                  <div className="flex flex-wrap gap-1">
                    {scenario.features.map(feature => (
                      <Badge key={feature} variant="outline" className="text-xs">
                        {feature}
                      </Badge>
                    ))}
                  </div>
                </div>
                
                <div>
                  <div className="text-sm font-medium mb-2">Jobs ({scenario.jobs.length})</div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    {scenario.jobs.slice(0, 3).map(job => (
                      <div key={job.name} className="flex justify-between">
                        <span>{job.name}</span>
                        <span>{job.type}</span>
                      </div>
                    ))}
                    {scenario.jobs.length > 3 && (
                      <div className="text-muted-foreground">
                        +{scenario.jobs.length - 3} more...
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="text-xs text-muted-foreground">
                    Workers: {scenario.config.maxWorkers} | 
                    Techniques: {Object.values(scenario.config.techniques.client).filter(Boolean).length + 
                               Object.values(scenario.config.techniques.server).filter(Boolean).length}
                  </div>
                  
                  <Button 
                    className="w-full" 
                    onClick={() => loadScenario(scenario)}
                    disabled={isLoading === scenario.id}
                  >
                    {isLoading === scenario.id ? 'Loading...' : 'Load Scenario'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}