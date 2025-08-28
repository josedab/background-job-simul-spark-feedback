import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Job, JobType, JobPriority } from '@/lib/job-utils'
import { 
  FlaskConical, 
  Play, 
  Stop,
  Gauge,
  Timer,
  CheckCircle,
  XCircle,
  Clock
} from '@phosphor-icons/react'
import { toast } from 'sonner'

interface LoadTestConfig {
  jobType: JobType
  priority: JobPriority
  behavior: 'standard' | 'slow' | 'unpredictable' | 'memory-intensive'
  concurrency: number
  duration: number // in seconds
  rampUp: number // ramp up time in seconds
  targetThroughput: number // jobs per second
}

interface LoadTestResult {
  startTime: number
  endTime: number
  totalJobs: number
  completedJobs: number
  failedJobs: number
  averageResponseTime: number
  minResponseTime: number
  maxResponseTime: number
  throughput: number
  errorRate: number
  p95ResponseTime: number
  p99ResponseTime: number
}

interface LoadTestingProps {
  onAddJob: (job: Job) => void
}

export function LoadTesting({ onAddJob }: LoadTestingProps) {
  const [config, setConfig] = useState<LoadTestConfig>({
    jobType: 'data-processing',
    priority: 'normal',
    behavior: 'standard',
    concurrency: 5,
    duration: 30,
    rampUp: 5,
    targetThroughput: 2
  })
  
  const [isRunning, setIsRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentStats, setCurrentStats] = useState({
    jobsCreated: 0,
    jobsCompleted: 0,
    jobsFailed: 0,
    currentThroughput: 0,
    avgResponseTime: 0
  })
  const [result, setResult] = useState<LoadTestResult | null>(null)

  const runLoadTest = async () => {
    setIsRunning(true)
    setProgress(0)
    setResult(null)
    setCurrentStats({
      jobsCreated: 0,
      jobsCompleted: 0,
      jobsFailed: 0,
      currentThroughput: 0,
      avgResponseTime: 0
    })

    const startTime = Date.now()
    const testDurationMs = config.duration * 1000
    const rampUpMs = config.rampUp * 1000
    const jobsCreated: Job[] = []
    const responseTimes: number[] = []
    
    try {
      // Simulate load test execution
      const totalExpectedJobs = Math.ceil(config.targetThroughput * config.duration)
      let jobsCreatedCount = 0
      let completedCount = 0
      let failedCount = 0

      const updateInterval = setInterval(() => {
        const elapsed = Date.now() - startTime
        const progressPercent = Math.min((elapsed / testDurationMs) * 100, 100)
        setProgress(progressPercent)

        // Calculate current phase (ramp-up, steady state, or complete)
        let currentConcurrency = config.concurrency
        if (elapsed < rampUpMs) {
          currentConcurrency = Math.ceil((elapsed / rampUpMs) * config.concurrency)
        }

        // Create jobs at target rate during the test
        if (elapsed < testDurationMs) {
          const jobsToCreate = Math.min(
            Math.ceil((elapsed / 1000) * config.targetThroughput) - jobsCreatedCount,
            currentConcurrency
          )

          for (let i = 0; i < jobsToCreate; i++) {
            const job: Job = {
              id: `load-test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              name: `Load Test Job ${jobsCreatedCount + i + 1}`,
              type: config.jobType,
              status: 'pending',
              priority: config.priority,
              behavior: config.behavior,
              duration: Math.floor(Math.random() * 3000) + 500, // 0.5-3.5 seconds
              failureRate: getFailureRateForBehavior(config.behavior),
              progress: 0,
              queuedTime: Date.now(),
              dependencies: [],
              dependents: [],
              tags: ['load-test', `concurrency-${currentConcurrency}`],
              retryCount: 0
            }
            
            jobsCreated.push(job)
            onAddJob(job)
            jobsCreatedCount++
          }
        }

        // Simulate job completion (in real scenario, this would be tracked from actual job status)
        const expectedCompleted = Math.floor(jobsCreatedCount * 0.8) // Assume 80% completion rate
        const expectedFailed = Math.floor(jobsCreatedCount * 0.1) // Assume 10% failure rate
        
        completedCount = Math.min(expectedCompleted, completedCount + Math.ceil(Math.random() * 3))
        failedCount = Math.min(expectedFailed, failedCount + Math.ceil(Math.random() * 1))

        // Generate response times
        const baseResponseTime = getBehaviorResponseTime(config.behavior)
        const responseTime = baseResponseTime + (Math.random() * 1000)
        responseTimes.push(responseTime)

        // Calculate current throughput
        const currentThroughput = elapsed > 0 ? (completedCount / (elapsed / 1000)) : 0
        const avgResponseTime = responseTimes.length > 0 
          ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
          : 0

        setCurrentStats({
          jobsCreated: jobsCreatedCount,
          jobsCompleted: completedCount,
          jobsFailed: failedCount,
          currentThroughput: Math.round(currentThroughput * 100) / 100,
          avgResponseTime: Math.round(avgResponseTime)
        })

        // Complete the test
        if (elapsed >= testDurationMs) {
          clearInterval(updateInterval)
          
          const endTime = Date.now()
          const totalRuntime = endTime - startTime
          
          // Calculate final statistics
          responseTimes.sort((a, b) => a - b)
          const p95Index = Math.floor(responseTimes.length * 0.95)
          const p99Index = Math.floor(responseTimes.length * 0.99)

          const finalResult: LoadTestResult = {
            startTime,
            endTime,
            totalJobs: jobsCreatedCount,
            completedJobs: completedCount,
            failedJobs: failedCount,
            averageResponseTime: Math.round(avgResponseTime),
            minResponseTime: Math.min(...responseTimes) || 0,
            maxResponseTime: Math.max(...responseTimes) || 0,
            throughput: Math.round((completedCount / (totalRuntime / 1000)) * 100) / 100,
            errorRate: Math.round((failedCount / jobsCreatedCount) * 100),
            p95ResponseTime: responseTimes[p95Index] || 0,
            p99ResponseTime: responseTimes[p99Index] || 0
          }

          setResult(finalResult)
          setIsRunning(false)
          toast.success('Load test completed successfully')
        }
      }, 200)

    } catch (error) {
      setIsRunning(false)
      toast.error('Load test failed: ' + (error as Error).message)
    }
  }

  const stopLoadTest = () => {
    setIsRunning(false)
    toast.info('Load test stopped')
  }

  const getFailureRateForBehavior = (behavior: string): number => {
    const rates = {
      'standard': 0.05,
      'slow': 0.08,
      'unpredictable': 0.15,
      'memory-intensive': 0.12
    }
    return rates[behavior as keyof typeof rates] || 0.05
  }

  const getBehaviorResponseTime = (behavior: string): number => {
    const baseTimes = {
      'standard': 1000,
      'slow': 3000,
      'unpredictable': 2000,
      'memory-intensive': 2500
    }
    return baseTimes[behavior as keyof typeof baseTimes] || 1000
  }

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${Math.round(ms)}ms`
    return `${(ms / 1000).toFixed(1)}s`
  }

  const getPerformanceColor = (value: number, metric: 'throughput' | 'errorRate' | 'responseTime') => {
    switch (metric) {
      case 'throughput':
        if (value >= config.targetThroughput * 0.9) return 'text-success'
        if (value >= config.targetThroughput * 0.7) return 'text-warning'
        return 'text-destructive'
      case 'errorRate':
        if (value <= 5) return 'text-success'
        if (value <= 15) return 'text-warning'
        return 'text-destructive'
      case 'responseTime':
        if (value <= 2000) return 'text-success'
        if (value <= 5000) return 'text-warning'
        return 'text-destructive'
      default:
        return 'text-foreground'
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <FlaskConical className="h-5 w-5 text-primary" />
          <div>
            <CardTitle>Load Testing</CardTitle>
            <CardDescription>
              Test system performance under various load conditions to identify bottlenecks
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Configuration */}
        <div className="space-y-4">
          <h3 className="font-medium">Test Configuration</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Label>Job Type</Label>
              <Select
                value={config.jobType}
                onValueChange={(value) => setConfig(prev => ({ ...prev, jobType: value as JobType }))}
                disabled={isRunning}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="data-processing">Data Processing</SelectItem>
                  <SelectItem value="file-upload">File Upload</SelectItem>
                  <SelectItem value="email-batch">Email Batch</SelectItem>
                  <SelectItem value="image-resize">Image Resize</SelectItem>
                  <SelectItem value="backup">Backup</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Priority</Label>
              <Select
                value={config.priority}
                onValueChange={(value) => setConfig(prev => ({ ...prev, priority: value as JobPriority }))}
                disabled={isRunning}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Behavior</Label>
              <Select
                value={config.behavior}
                onValueChange={(value) => setConfig(prev => ({ ...prev, behavior: value as any }))}
                disabled={isRunning}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">Standard</SelectItem>
                  <SelectItem value="slow">Slow</SelectItem>
                  <SelectItem value="unpredictable">Unpredictable</SelectItem>
                  <SelectItem value="memory-intensive">Memory Intensive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Concurrency</Label>
              <Input
                type="number"
                min="1"
                max="50"
                value={config.concurrency}
                onChange={(e) => setConfig(prev => ({ ...prev, concurrency: parseInt(e.target.value) || 1 }))}
                disabled={isRunning}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Duration (seconds)</Label>
              <Input
                type="number"
                min="10"
                max="300"
                value={config.duration}
                onChange={(e) => setConfig(prev => ({ ...prev, duration: parseInt(e.target.value) || 30 }))}
                disabled={isRunning}
              />
            </div>

            <div>
              <Label>Ramp-up (seconds)</Label>
              <Input
                type="number"
                min="0"
                max="60"
                value={config.rampUp}
                onChange={(e) => setConfig(prev => ({ ...prev, rampUp: parseInt(e.target.value) || 5 }))}
                disabled={isRunning}
              />
            </div>

            <div>
              <Label>Target Throughput (jobs/sec)</Label>
              <Input
                type="number"
                min="0.1"
                max="50"
                step="0.1"
                value={config.targetThroughput}
                onChange={(e) => setConfig(prev => ({ ...prev, targetThroughput: parseFloat(e.target.value) || 1 }))}
                disabled={isRunning}
              />
            </div>
          </div>
        </div>

        {/* Control */}
        <div className="flex items-center gap-3">
          {!isRunning ? (
            <Button onClick={runLoadTest}>
              <Play className="h-4 w-4 mr-2" />
              Start Load Test
            </Button>
          ) : (
            <Button variant="destructive" onClick={stopLoadTest}>
              <Stop className="h-4 w-4 mr-2" />
              Stop Test
            </Button>
          )}
          
          {isRunning && (
            <div className="flex-1 max-w-md">
              <div className="flex items-center justify-between text-sm mb-1">
                <span>Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}
        </div>

        {/* Real-time Stats */}
        {isRunning && (
          <div className="space-y-3">
            <h3 className="font-medium flex items-center gap-2">
              <Gauge className="h-4 w-4" />
              Real-time Statistics
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-primary">{currentStats.jobsCreated}</div>
                <div className="text-xs text-muted-foreground">Jobs Created</div>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-success">{currentStats.jobsCompleted}</div>
                <div className="text-xs text-muted-foreground">Completed</div>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-destructive">{currentStats.jobsFailed}</div>
                <div className="text-xs text-muted-foreground">Failed</div>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className={`text-2xl font-bold ${getPerformanceColor(currentStats.currentThroughput, 'throughput')}`}>
                  {currentStats.currentThroughput}
                </div>
                <div className="text-xs text-muted-foreground">Throughput (j/s)</div>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className={`text-2xl font-bold ${getPerformanceColor(currentStats.avgResponseTime, 'responseTime')}`}>
                  {formatDuration(currentStats.avgResponseTime)}
                </div>
                <div className="text-xs text-muted-foreground">Avg Response</div>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-4">
            <h3 className="font-medium flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-success" />
              Test Results
            </h3>
            
            <div className="grid gap-4">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 bg-card border rounded-lg text-center">
                  <div className={`text-3xl font-bold ${getPerformanceColor(result.throughput, 'throughput')}`}>
                    {result.throughput}
                  </div>
                  <div className="text-sm text-muted-foreground">Throughput (jobs/sec)</div>
                  <Badge variant={result.throughput >= config.targetThroughput * 0.9 ? 'default' : 'destructive'} className="mt-1">
                    Target: {config.targetThroughput}
                  </Badge>
                </div>
                
                <div className="p-4 bg-card border rounded-lg text-center">
                  <div className={`text-3xl font-bold ${getPerformanceColor(result.errorRate, 'errorRate')}`}>
                    {result.errorRate}%
                  </div>
                  <div className="text-sm text-muted-foreground">Error Rate</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {result.failedJobs}/{result.totalJobs} failed
                  </div>
                </div>
                
                <div className="p-4 bg-card border rounded-lg text-center">
                  <div className={`text-3xl font-bold ${getPerformanceColor(result.averageResponseTime, 'responseTime')}`}>
                    {formatDuration(result.averageResponseTime)}
                  </div>
                  <div className="text-sm text-muted-foreground">Avg Response Time</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {formatDuration(result.minResponseTime)} - {formatDuration(result.maxResponseTime)}
                  </div>
                </div>
                
                <div className="p-4 bg-card border rounded-lg text-center">
                  <div className="text-3xl font-bold text-foreground">
                    {result.completedJobs}
                  </div>
                  <div className="text-sm text-muted-foreground">Jobs Completed</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {Math.round((result.completedJobs / result.totalJobs) * 100)}% success rate
                  </div>
                </div>
              </div>

              {/* Detailed Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <Timer className="h-4 w-4" />
                    Response Time Percentiles
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Average:</span>
                      <span className="font-mono">{formatDuration(result.averageResponseTime)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>95th Percentile:</span>
                      <span className="font-mono">{formatDuration(result.p95ResponseTime)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>99th Percentile:</span>
                      <span className="font-mono">{formatDuration(result.p99ResponseTime)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Maximum:</span>
                      <span className="font-mono">{formatDuration(result.maxResponseTime)}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Test Summary
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Duration:</span>
                      <span className="font-mono">{formatDuration(result.endTime - result.startTime)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Jobs:</span>
                      <span className="font-mono">{result.totalJobs}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Concurrency:</span>
                      <span className="font-mono">{config.concurrency}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Ramp-up:</span>
                      <span className="font-mono">{config.rampUp}s</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}