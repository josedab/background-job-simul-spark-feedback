import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { SimulationScenarios } from '@/components/SimulationScenarios'
import { Job, JobType, JobBehavior, createJob } from '@/lib/job-utils'
import { Play, Square, Settings, BarChart3, Cpu, Users, Zap, Database, CloudLightning } from '@phosphor-icons/react'

interface SimulationConfig {
  maxWorkers: number
  jobGeneration: {
    enabled: boolean
    interval: number
    batchSize: number
    jobTypes: JobType[]
    behaviors: JobBehavior[]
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

interface SimulationStats {
  totalJobs: number
  completedJobs: number
  failedJobs: number
  avgExecutionTime: number
  throughputPerSecond: number
  queueUtilization: number
  workerUtilization: number
}

interface SimulationControlsProps {
  onAddJob: (job: Job) => void
  onConfigChange: (config: SimulationConfig) => void
  jobs: Job[]
}

export function SimulationControls({ onAddJob, onConfigChange, jobs }: SimulationControlsProps) {
  const [isRunning, setIsRunning] = useState(false)
  const [config, setConfig] = useState<SimulationConfig>({
    maxWorkers: 3,
    jobGeneration: {
      enabled: false,
      interval: 2000,
      batchSize: 1,
      jobTypes: ['data-processing'],
      behaviors: ['standard']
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
    }
  })
  
  const [stats, setStats] = useState<SimulationStats>({
    totalJobs: 0,
    completedJobs: 0,
    failedJobs: 0,
    avgExecutionTime: 0,
    throughputPerSecond: 0,
    queueUtilization: 0,
    workerUtilization: 0
  })

  const [generationInterval, setGenerationInterval] = useState<NodeJS.Timeout | null>(null)

  useEffect(() => {
    onConfigChange(config)
  }, [config, onConfigChange])

  useEffect(() => {
    // Calculate stats based on current jobs
    const completed = jobs.filter(j => j.status === 'completed')
    const failed = jobs.filter(j => j.status === 'failed')
    const running = jobs.filter(j => j.status === 'running')
    const pending = jobs.filter(j => j.status === 'pending')

    const avgExecTime = completed.length > 0 
      ? completed.reduce((sum, job) => sum + (job.executionTime || 0), 0) / completed.length
      : 0

    // Calculate throughput (jobs completed in last minute)
    const oneMinuteAgo = Date.now() - 60000
    const recentCompleted = completed.filter(job => (job.endTime || 0) > oneMinuteAgo)
    const throughput = recentCompleted.length / 60 // per second

    setStats({
      totalJobs: jobs.length,
      completedJobs: completed.length,
      failedJobs: failed.length,
      avgExecutionTime: avgExecTime,
      throughputPerSecond: throughput,
      queueUtilization: (pending.length / Math.max(jobs.length, 1)) * 100,
      workerUtilization: (running.length / config.maxWorkers) * 100
    })
  }, [jobs, config.maxWorkers])

  const startSimulation = () => {
    setIsRunning(true)
    
    if (config.jobGeneration.enabled) {
      const interval = setInterval(() => {
        const batch = Array.from({ length: config.jobGeneration.batchSize }, () => {
          const randomType = config.jobGeneration.jobTypes[
            Math.floor(Math.random() * config.jobGeneration.jobTypes.length)
          ]
          const randomBehavior = config.jobGeneration.behaviors[
            Math.floor(Math.random() * config.jobGeneration.behaviors.length)
          ]
          
          return createJob({
            name: `Auto Job ${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type: randomType,
            behavior: randomBehavior,
            priority: Math.random() > 0.7 ? 'high' : Math.random() > 0.3 ? 'normal' : 'low'
          })
        })
        
        batch.forEach(job => onAddJob(job))
      }, config.jobGeneration.interval)
      
      setGenerationInterval(interval)
    }
  }

  const stopSimulation = () => {
    setIsRunning(false)
    if (generationInterval) {
      clearInterval(generationInterval)
      setGenerationInterval(null)
    }
  }

  const updateConfig = (path: string, value: any) => {
    setConfig(prev => {
      const keys = path.split('.')
      const newConfig = { ...prev }
      let current: any = newConfig
      
      for (let i = 0; i < keys.length - 1; i++) {
        current[keys[i]] = { ...current[keys[i]] }
        current = current[keys[i]]
      }
      
      current[keys[keys.length - 1]] = value
      return newConfig
    })
  }

  const toggleJobType = (type: JobType) => {
    const current = config.jobGeneration.jobTypes
    const updated = current.includes(type)
      ? current.filter(t => t !== type)
      : [...current, type]
    updateConfig('jobGeneration.jobTypes', updated.length > 0 ? updated : [type])
  }

  const toggleBehavior = (behavior: JobBehavior) => {
    const current = config.jobGeneration.behaviors
    const updated = current.includes(behavior)
      ? current.filter(b => b !== behavior)
      : [...current, behavior]
    updateConfig('jobGeneration.behaviors', updated.length > 0 ? updated : [behavior])
  }

  return (
    <div className="space-y-6">
      {/* Pre-configured Scenarios */}
      <SimulationScenarios onAddJob={onAddJob} onConfigChange={onConfigChange} />
      
      {/* Simulation Control Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Simulation Controls
              </CardTitle>
              <CardDescription>
                Configure workers, job generation, and optimization techniques
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {isRunning ? (
                <Button onClick={stopSimulation} variant="destructive">
                  <Square className="h-4 w-4 mr-2" />
                  Stop
                </Button>
              ) : (
                <Button onClick={startSimulation}>
                  <Play className="h-4 w-4 mr-2" />
                  Start
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Worker Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cpu className="h-5 w-5" />
              Worker Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Maximum Concurrent Workers: {config.maxWorkers}</Label>
              <Slider
                value={[config.maxWorkers]}
                onValueChange={([value]) => updateConfig('maxWorkers', value)}
                min={1}
                max={10}
                step={1}
                className="w-full"
              />
            </div>
          </CardContent>
        </Card>

        {/* Job Generation */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Job Generation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Auto Generate Jobs</Label>
              <Switch
                checked={config.jobGeneration.enabled}
                onCheckedChange={(enabled) => updateConfig('jobGeneration.enabled', enabled)}
              />
            </div>
            
            {config.jobGeneration.enabled && (
              <>
                <div className="space-y-2">
                  <Label>Generation Interval (ms)</Label>
                  <Input
                    type="number"
                    value={config.jobGeneration.interval}
                    onChange={(e) => updateConfig('jobGeneration.interval', parseInt(e.target.value))}
                    min={500}
                    max={10000}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Batch Size</Label>
                  <Input
                    type="number"
                    value={config.jobGeneration.batchSize}
                    onChange={(e) => updateConfig('jobGeneration.batchSize', parseInt(e.target.value))}
                    min={1}
                    max={5}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Job Types</Label>
                  <div className="flex flex-wrap gap-2">
                    {(['data-processing', 'file-upload', 'email-batch', 'image-resize', 'backup', 'custom'] as JobType[]).map(type => (
                      <Badge
                        key={type}
                        variant={config.jobGeneration.jobTypes.includes(type) ? 'default' : 'outline'}
                        className="cursor-pointer"
                        onClick={() => toggleJobType(type)}
                      >
                        {type}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Behaviors</Label>
                  <div className="flex flex-wrap gap-2">
                    {(['standard', 'slow-start', 'burst', 'memory-leak', 'unstable'] as JobBehavior[]).map(behavior => (
                      <Badge
                        key={behavior}
                        variant={config.jobGeneration.behaviors.includes(behavior) ? 'default' : 'outline'}
                        className="cursor-pointer"
                        onClick={() => toggleBehavior(behavior)}
                      >
                        {behavior}
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Client-Side Techniques */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Client-Side Techniques
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Priority Queue</Label>
                <p className="text-sm text-muted-foreground">Process high-priority jobs first</p>
              </div>
              <Switch
                checked={config.techniques.client.priorityQueue}
                onCheckedChange={(enabled) => updateConfig('techniques.client.priorityQueue', enabled)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Job Batching</Label>
                <p className="text-sm text-muted-foreground">Group similar jobs together</p>
              </div>
              <Switch
                checked={config.techniques.client.jobBatching}
                onCheckedChange={(enabled) => updateConfig('techniques.client.jobBatching', enabled)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Adaptive Retry</Label>
                <p className="text-sm text-muted-foreground">Smart retry with backoff</p>
              </div>
              <Switch
                checked={config.techniques.client.adaptiveRetry}
                onCheckedChange={(enabled) => updateConfig('techniques.client.adaptiveRetry', enabled)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Load Balancing</Label>
                <p className="text-sm text-muted-foreground">Distribute jobs across workers</p>
              </div>
              <Switch
                checked={config.techniques.client.loadBalancing}
                onCheckedChange={(enabled) => updateConfig('techniques.client.loadBalancing', enabled)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Server-Side Techniques */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Server-Side Techniques
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Connection Pooling</Label>
                <p className="text-sm text-muted-foreground">Reuse database connections</p>
              </div>
              <Switch
                checked={config.techniques.server.connectionPooling}
                onCheckedChange={(enabled) => updateConfig('techniques.server.connectionPooling', enabled)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Rate Limiting</Label>
                <p className="text-sm text-muted-foreground">Control request frequency</p>
              </div>
              <Switch
                checked={config.techniques.server.rateLimiting}
                onCheckedChange={(enabled) => updateConfig('techniques.server.rateLimiting', enabled)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Circuit Breaker</Label>
                <p className="text-sm text-muted-foreground">Prevent cascade failures</p>
              </div>
              <Switch
                checked={config.techniques.server.circuitBreaker}
                onCheckedChange={(enabled) => updateConfig('techniques.server.circuitBreaker', enabled)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Bulk Processing</Label>
                <p className="text-sm text-muted-foreground">Process multiple jobs together</p>
              </div>
              <Switch
                checked={config.techniques.server.bulkProcessing}
                onCheckedChange={(enabled) => updateConfig('techniques.server.bulkProcessing', enabled)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Real-Time Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Simulation Statistics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Total Jobs</Label>
              <div className="text-2xl font-bold">{stats.totalJobs}</div>
            </div>
            
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Completed</Label>
              <div className="text-2xl font-bold text-success">{stats.completedJobs}</div>
            </div>
            
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Failed</Label>
              <div className="text-2xl font-bold text-destructive">{stats.failedJobs}</div>
            </div>
            
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Avg Execution (ms)</Label>
              <div className="text-2xl font-bold">{Math.round(stats.avgExecutionTime)}</div>
            </div>
          </div>

          <Separator className="my-4" />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label className="text-sm text-muted-foreground">Queue Utilization</Label>
                <span className="text-sm">{Math.round(stats.queueUtilization)}%</span>
              </div>
              <Progress value={stats.queueUtilization} className="h-2" />
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label className="text-sm text-muted-foreground">Worker Utilization</Label>
                <span className="text-sm">{Math.round(stats.workerUtilization)}%</span>
              </div>
              <Progress value={stats.workerUtilization} className="h-2" />
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label className="text-sm text-muted-foreground">Throughput</Label>
                <span className="text-sm">{stats.throughputPerSecond.toFixed(2)} jobs/sec</span>
              </div>
              <Progress value={Math.min(stats.throughputPerSecond * 10, 100)} className="h-2" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Techniques Summary */}
      {(Object.values(config.techniques.client).some(Boolean) || Object.values(config.techniques.server).some(Boolean)) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CloudLightning className="h-5 w-5" />
              Active Optimization Techniques
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Client-Side</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {Object.entries(config.techniques.client)
                    .filter(([_, enabled]) => enabled)
                    .map(([technique]) => (
                      <Badge key={technique} variant="secondary">
                        {technique.replace(/([A-Z])/g, ' $1').toLowerCase()}
                      </Badge>
                    ))}
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-medium">Server-Side</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {Object.entries(config.techniques.server)
                    .filter(([_, enabled]) => enabled)
                    .map(([technique]) => (
                      <Badge key={technique} variant="secondary">
                        {technique.replace(/([A-Z])/g, ' $1').toLowerCase()}
                      </Badge>
                    ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}