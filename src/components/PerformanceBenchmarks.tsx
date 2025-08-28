import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Job, JobType } from '@/lib/job-utils'
import { 
  ChartBar, 
  Play, 
  Stop, 
  FloppyDisk, 
  Trash,
  Comparison,
  Target,
  Trophy,
  Clock,
  TrendUp
} from '@phosphor-icons/react'
import { toast } from 'sonner'

interface Benchmark {
  id: string
  name: string
  description?: string
  jobType: JobType
  priority: 'low' | 'normal' | 'high' | 'urgent'
  behavior: 'standard' | 'slow' | 'unpredictable' | 'memory-intensive'
  iterations: number
  createdAt: number
  results?: BenchmarkResult[]
}

interface BenchmarkResult {
  id: string
  runDate: number
  totalJobs: number
  completedJobs: number
  failedJobs: number
  averageExecutionTime: number
  minExecutionTime: number
  maxExecutionTime: number
  totalRuntime: number
  throughput: number
  successRate: number
  avgQueueTime: number
}

interface PerformanceBenchmarksProps {
  onAddJob: (job: Job) => void
}

export function PerformanceBenchmarks({ onAddJob }: PerformanceBenchmarksProps) {
  const [benchmarks, setBenchmarks] = useKV<Benchmark[]>('performance-benchmarks', [])
  const [runningBenchmark, setRunningBenchmark] = useState<string | null>(null)
  const [benchmarkProgress, setBenchmarkProgress] = useState(0)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [newBenchmark, setNewBenchmark] = useState<Partial<Benchmark>>({
    name: '',
    description: '',
    jobType: 'data-processing',
    priority: 'normal',
    behavior: 'standard',
    iterations: 10
  })

  const handleCreateBenchmark = () => {
    if (!newBenchmark.name?.trim()) {
      toast.error('Benchmark name is required')
      return
    }

    const benchmark: Benchmark = {
      id: `benchmark-${Date.now()}`,
      name: newBenchmark.name,
      description: newBenchmark.description,
      jobType: newBenchmark.jobType!,
      priority: newBenchmark.priority!,
      behavior: newBenchmark.behavior!,
      iterations: newBenchmark.iterations!,
      createdAt: Date.now(),
      results: []
    }

    setBenchmarks(prev => [...prev, benchmark])
    setShowCreateDialog(false)
    setNewBenchmark({
      name: '',
      description: '',
      jobType: 'data-processing',
      priority: 'normal',
      behavior: 'standard',
      iterations: 10
    })
    toast.success('Benchmark created successfully')
  }

  const runBenchmark = async (benchmark: Benchmark) => {
    setRunningBenchmark(benchmark.id)
    setBenchmarkProgress(0)
    
    const startTime = Date.now()
    const jobsCreated: Job[] = []
    
    // Create benchmark jobs
    for (let i = 0; i < benchmark.iterations; i++) {
      const job: Job = {
        id: `${benchmark.id}-job-${i + 1}`,
        name: `${benchmark.name} - Job ${i + 1}`,
        type: benchmark.jobType,
        status: 'pending',
        priority: benchmark.priority,
        behavior: benchmark.behavior,
        duration: Math.floor(Math.random() * 5000) + 1000, // 1-6 seconds
        failureRate: getFailureRateForType(benchmark.jobType),
        progress: 0,
        queuedTime: Date.now(),
        dependencies: [],
        dependents: [],
        tags: ['benchmark', benchmark.id],
        retryCount: 0
      }
      
      jobsCreated.push(job)
      onAddJob(job)
      setBenchmarkProgress((i + 1) / benchmark.iterations * 100)
      
      // Small delay between job creation to simulate realistic load
      await new Promise(resolve => setTimeout(resolve, 50))
    }

    // Wait for all jobs to complete with timeout
    let completedJobs = 0
    let failedJobs = 0
    const executionTimes: number[] = []
    const queueTimes: number[] = []
    const maxWaitTime = 60000 // 1 minute timeout
    const checkInterval = 500
    let elapsedTime = 0

    const checkCompletion = () => {
      return new Promise<void>((resolve) => {
        const interval = setInterval(() => {
          // In a real implementation, you'd check the actual job status
          // For demo purposes, we'll simulate completion
          elapsedTime += checkInterval
          const estimatedCompletion = Math.min(100, (elapsedTime / (benchmark.iterations * 2000)) * 100)
          setBenchmarkProgress(estimatedCompletion)
          
          if (elapsedTime >= maxWaitTime || estimatedCompletion >= 100) {
            clearInterval(interval)
            
            // Simulate results
            completedJobs = Math.floor(benchmark.iterations * (0.8 + Math.random() * 0.15)) // 80-95% success rate
            failedJobs = benchmark.iterations - completedJobs
            
            for (let i = 0; i < completedJobs; i++) {
              executionTimes.push(Math.floor(Math.random() * 4000) + 500) // 0.5-4.5 seconds
              queueTimes.push(Math.floor(Math.random() * 2000) + 100) // 0.1-2.1 seconds
            }
            
            resolve()
          }
        }, checkInterval)
      })
    }

    await checkCompletion()

    const endTime = Date.now()
    const totalRuntime = endTime - startTime
    
    const result: BenchmarkResult = {
      id: `result-${Date.now()}`,
      runDate: startTime,
      totalJobs: benchmark.iterations,
      completedJobs,
      failedJobs,
      averageExecutionTime: executionTimes.length > 0 ? Math.round(executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length) : 0,
      minExecutionTime: executionTimes.length > 0 ? Math.min(...executionTimes) : 0,
      maxExecutionTime: executionTimes.length > 0 ? Math.max(...executionTimes) : 0,
      totalRuntime,
      throughput: Math.round((completedJobs / (totalRuntime / 1000)) * 100) / 100, // jobs per second
      successRate: Math.round((completedJobs / benchmark.iterations) * 100),
      avgQueueTime: queueTimes.length > 0 ? Math.round(queueTimes.reduce((a, b) => a + b, 0) / queueTimes.length) : 0
    }

    // Update benchmark with new result
    setBenchmarks(prev => prev.map(b => 
      b.id === benchmark.id 
        ? { ...b, results: [...(b.results || []), result] }
        : b
    ))

    setRunningBenchmark(null)
    setBenchmarkProgress(0)
    toast.success(`Benchmark "${benchmark.name}" completed successfully`)
  }

  const deleteBenchmark = (benchmarkId: string) => {
    setBenchmarks(prev => prev.filter(b => b.id !== benchmarkId))
    toast.success('Benchmark deleted')
  }

  const getFailureRateForType = (type: JobType): number => {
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

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
    return `${(ms / 60000).toFixed(1)}m`
  }

  const getPerformanceColor = (value: number, type: 'throughput' | 'successRate' | 'executionTime') => {
    switch (type) {
      case 'throughput':
        if (value >= 1) return 'text-success'
        if (value >= 0.5) return 'text-warning'
        return 'text-destructive'
      case 'successRate':
        if (value >= 95) return 'text-success'
        if (value >= 85) return 'text-warning'
        return 'text-destructive'
      case 'executionTime':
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            <div>
              <CardTitle>Performance Benchmarks</CardTitle>
              <CardDescription>
                Create and run standardized performance tests to measure job processing efficiency
              </CardDescription>
            </div>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <ChartBar className="h-4 w-4 mr-2" />
                Create Benchmark
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create Performance Benchmark</DialogTitle>
                <DialogDescription>
                  Define a repeatable test to measure job processing performance
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="benchmark-name">Benchmark Name</Label>
                  <Input
                    id="benchmark-name"
                    value={newBenchmark.name || ''}
                    onChange={(e) => setNewBenchmark(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Data Processing Load Test"
                  />
                </div>
                <div>
                  <Label htmlFor="benchmark-description">Description (Optional)</Label>
                  <Textarea
                    id="benchmark-description"
                    value={newBenchmark.description || ''}
                    onChange={(e) => setNewBenchmark(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe what this benchmark tests..."
                    rows={2}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Job Type</Label>
                    <Select
                      value={newBenchmark.jobType}
                      onValueChange={(value) => setNewBenchmark(prev => ({ ...prev, jobType: value as JobType }))}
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
                      value={newBenchmark.priority}
                      onValueChange={(value) => setNewBenchmark(prev => ({ ...prev, priority: value as any }))}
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
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Behavior</Label>
                    <Select
                      value={newBenchmark.behavior}
                      onValueChange={(value) => setNewBenchmark(prev => ({ ...prev, behavior: value as any }))}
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
                    <Label>Iterations</Label>
                    <Input
                      type="number"
                      min="1"
                      max="100"
                      value={newBenchmark.iterations || 10}
                      onChange={(e) => setNewBenchmark(prev => ({ ...prev, iterations: parseInt(e.target.value) || 10 }))}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateBenchmark}>
                    <FloppyDisk className="h-4 w-4 mr-2" />
                    Create Benchmark
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {benchmarks.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No benchmarks created yet</p>
            <p className="text-sm">Create your first benchmark to start measuring performance</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {benchmarks.map(benchmark => (
              <Card key={benchmark.id} className="relative">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-lg">{benchmark.name}</CardTitle>
                        <Badge variant="outline">{benchmark.jobType}</Badge>
                        <Badge variant={
                          benchmark.priority === 'urgent' ? 'destructive' :
                          benchmark.priority === 'high' ? 'default' :
                          benchmark.priority === 'normal' ? 'secondary' : 'outline'
                        }>
                          {benchmark.priority}
                        </Badge>
                      </div>
                      {benchmark.description && (
                        <CardDescription>{benchmark.description}</CardDescription>
                      )}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{benchmark.iterations} iterations</span>
                        <span>Behavior: {benchmark.behavior}</span>
                        {benchmark.results && benchmark.results.length > 0 && (
                          <span>{benchmark.results.length} runs completed</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => runBenchmark(benchmark)}
                        disabled={runningBenchmark === benchmark.id}
                      >
                        {runningBenchmark === benchmark.id ? (
                          <Stop className="h-4 w-4 mr-2" />
                        ) : (
                          <Play className="h-4 w-4 mr-2" />
                        )}
                        {runningBenchmark === benchmark.id ? 'Running...' : 'Run Test'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteBenchmark(benchmark.id)}
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  {runningBenchmark === benchmark.id && (
                    <div className="space-y-2">
                      <Progress value={benchmarkProgress} className="w-full" />
                      <p className="text-sm text-muted-foreground">
                        Running benchmark... {Math.round(benchmarkProgress)}%
                      </p>
                    </div>
                  )}
                </CardHeader>
                
                {benchmark.results && benchmark.results.length > 0 && (
                  <CardContent className="pt-0">
                    <div className="space-y-4">
                      <h4 className="font-medium flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-primary" />
                        Benchmark Results
                      </h4>
                      
                      {/* Latest Result Summary */}
                      {benchmark.results.length > 0 && (
                        <div className="space-y-3">
                          {(() => {
                            const latest = benchmark.results[benchmark.results.length - 1]
                            return (
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg">
                                <div className="text-center">
                                  <div className={`text-2xl font-bold ${getPerformanceColor(latest.throughput, 'throughput')}`}>
                                    {latest.throughput}
                                  </div>
                                  <div className="text-xs text-muted-foreground">Jobs/sec</div>
                                </div>
                                <div className="text-center">
                                  <div className={`text-2xl font-bold ${getPerformanceColor(latest.successRate, 'successRate')}`}>
                                    {latest.successRate}%
                                  </div>
                                  <div className="text-xs text-muted-foreground">Success Rate</div>
                                </div>
                                <div className="text-center">
                                  <div className={`text-2xl font-bold ${getPerformanceColor(latest.averageExecutionTime, 'executionTime')}`}>
                                    {formatDuration(latest.averageExecutionTime)}
                                  </div>
                                  <div className="text-xs text-muted-foreground">Avg Execution</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-2xl font-bold text-foreground">
                                    {formatDuration(latest.avgQueueTime)}
                                  </div>
                                  <div className="text-xs text-muted-foreground">Avg Queue Time</div>
                                </div>
                              </div>
                            )
                          })()}
                        </div>
                      )}
                      
                      {/* Historical Results */}
                      {benchmark.results.length > 1 && (
                        <div className="space-y-2">
                          <h5 className="text-sm font-medium flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            Historical Results ({benchmark.results.length} runs)
                          </h5>
                          <div className="space-y-2 max-h-40 overflow-y-auto">
                            {benchmark.results.slice().reverse().map((result, index) => (
                              <div key={result.id} className="flex items-center justify-between p-3 bg-card border rounded-lg text-sm">
                                <div className="flex items-center gap-4">
                                  <span className="font-mono text-xs text-muted-foreground">
                                    {new Date(result.runDate).toLocaleDateString()} {new Date(result.runDate).toLocaleTimeString()}
                                  </span>
                                  <Badge variant={index === 0 ? 'default' : 'outline'} className="text-xs">
                                    {index === 0 ? 'Latest' : `${index + 1} runs ago`}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-4 text-xs">
                                  <span className={getPerformanceColor(result.throughput, 'throughput')}>
                                    {result.throughput} j/s
                                  </span>
                                  <span className={getPerformanceColor(result.successRate, 'successRate')}>
                                    {result.successRate}%
                                  </span>
                                  <span className={getPerformanceColor(result.averageExecutionTime, 'executionTime')}>
                                    {formatDuration(result.averageExecutionTime)}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}