import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Job } from '@/lib/job-utils'
import { 
  Comparison, 
  TrendUp, 
  TrendDown, 
  Equals,
  Trophy,
  Target,
  Clock,
  CheckCircle,
  XCircle
} from '@phosphor-icons/react'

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

interface Benchmark {
  id: string
  name: string
  description?: string
  jobType: string
  priority: string
  behavior: string
  iterations: number
  createdAt: number
  results?: BenchmarkResult[]
}

interface ComparisonMetric {
  name: string
  value1: number | string
  value2: number | string
  unit: string
  type: 'higher_better' | 'lower_better' | 'neutral'
  improvement?: number
}

interface PerformanceComparisonProps {
  jobs: Job[]
}

export function PerformanceComparison({ jobs }: PerformanceComparisonProps) {
  const [benchmarks] = useKV<Benchmark[]>('performance-benchmarks', [])
  const [selectedBenchmark1, setSelectedBenchmark1] = useState<string>('')
  const [selectedBenchmark2, setSelectedBenchmark2] = useState<string>('')
  const [selectedRun1, setSelectedRun1] = useState<string>('')
  const [selectedRun2, setSelectedRun2] = useState<string>('')

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
    return `${(ms / 60000).toFixed(1)}m`
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString() + ' ' + new Date(timestamp).toLocaleTimeString()
  }

  const calculateImprovement = (value1: number, value2: number, type: 'higher_better' | 'lower_better' | 'neutral') => {
    if (type === 'neutral' || value1 === 0) return 0
    
    if (type === 'higher_better') {
      return ((value2 - value1) / value1) * 100
    } else {
      return ((value1 - value2) / value1) * 100
    }
  }

  const getImprovementIcon = (improvement: number) => {
    if (Math.abs(improvement) < 1) return <Equals className="h-4 w-4 text-muted-foreground" />
    if (improvement > 0) return <TrendUp className="h-4 w-4 text-success" />
    return <TrendDown className="h-4 w-4 text-destructive" />
  }

  const getImprovementColor = (improvement: number) => {
    if (Math.abs(improvement) < 1) return 'text-muted-foreground'
    if (improvement > 0) return 'text-success'
    return 'text-destructive'
  }

  const getMetrics = (result1: BenchmarkResult | null, result2: BenchmarkResult | null): ComparisonMetric[] => {
    if (!result1 || !result2) return []

    return [
      {
        name: 'Throughput',
        value1: result1.throughput,
        value2: result2.throughput,
        unit: 'jobs/sec',
        type: 'higher_better',
        improvement: calculateImprovement(result1.throughput, result2.throughput, 'higher_better')
      },
      {
        name: 'Success Rate',
        value1: `${result1.successRate}%`,
        value2: `${result2.successRate}%`,
        unit: '',
        type: 'higher_better',
        improvement: calculateImprovement(result1.successRate, result2.successRate, 'higher_better')
      },
      {
        name: 'Avg Execution Time',
        value1: formatDuration(result1.averageExecutionTime),
        value2: formatDuration(result2.averageExecutionTime),
        unit: '',
        type: 'lower_better',
        improvement: calculateImprovement(result1.averageExecutionTime, result2.averageExecutionTime, 'lower_better')
      },
      {
        name: 'Min Execution Time',
        value1: formatDuration(result1.minExecutionTime),
        value2: formatDuration(result2.minExecutionTime),
        unit: '',
        type: 'lower_better',
        improvement: calculateImprovement(result1.minExecutionTime, result2.minExecutionTime, 'lower_better')
      },
      {
        name: 'Max Execution Time',
        value1: formatDuration(result1.maxExecutionTime),
        value2: formatDuration(result2.maxExecutionTime),
        unit: '',
        type: 'lower_better',
        improvement: calculateImprovement(result1.maxExecutionTime, result2.maxExecutionTime, 'lower_better')
      },
      {
        name: 'Avg Queue Time',
        value1: formatDuration(result1.avgQueueTime),
        value2: formatDuration(result2.avgQueueTime),
        unit: '',
        type: 'lower_better',
        improvement: calculateImprovement(result1.avgQueueTime, result2.avgQueueTime, 'lower_better')
      },
      {
        name: 'Total Runtime',
        value1: formatDuration(result1.totalRuntime),
        value2: formatDuration(result2.totalRuntime),
        unit: '',
        type: 'lower_better',
        improvement: calculateImprovement(result1.totalRuntime, result2.totalRuntime, 'lower_better')
      },
      {
        name: 'Jobs Completed',
        value1: result1.completedJobs,
        value2: result2.completedJobs,
        unit: '',
        type: 'higher_better',
        improvement: calculateImprovement(result1.completedJobs, result2.completedJobs, 'higher_better')
      },
      {
        name: 'Jobs Failed',
        value1: result1.failedJobs,
        value2: result2.failedJobs,
        unit: '',
        type: 'lower_better',
        improvement: calculateImprovement(result1.failedJobs, result2.failedJobs, 'lower_better')
      }
    ]
  }

  const availableBenchmarks = benchmarks.filter(b => b.results && b.results.length > 0)
  const benchmark1 = availableBenchmarks.find(b => b.id === selectedBenchmark1)
  const benchmark2 = availableBenchmarks.find(b => b.id === selectedBenchmark2)
  const result1 = benchmark1?.results?.find(r => r.id === selectedRun1) || null
  const result2 = benchmark2?.results?.find(r => r.id === selectedRun2) || null

  const metrics = getMetrics(result1, result2)
  const overallImprovement = metrics.reduce((sum, metric) => sum + (metric.improvement || 0), 0) / metrics.length

  if (availableBenchmarks.length === 0) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Comparison className="h-5 w-5 text-primary" />
            <div>
              <CardTitle>Performance Comparison</CardTitle>
              <CardDescription>
                Compare benchmark results to analyze performance differences
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No benchmark results available</p>
            <p className="text-sm">Run some benchmarks first to enable comparisons</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Comparison className="h-5 w-5 text-primary" />
          <div>
            <CardTitle>Performance Comparison</CardTitle>
            <CardDescription>
              Compare benchmark results to analyze performance differences and identify improvements
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Benchmark Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* First Benchmark */}
          <div className="space-y-4">
            <h3 className="font-medium flex items-center gap-2">
              <div className="w-3 h-3 bg-primary rounded-full" />
              Baseline
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">Benchmark</label>
                <Select value={selectedBenchmark1} onValueChange={setSelectedBenchmark1}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select benchmark" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableBenchmarks.map(benchmark => (
                      <SelectItem key={benchmark.id} value={benchmark.id}>
                        {benchmark.name} ({benchmark.results?.length || 0} runs)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {benchmark1 && benchmark1.results && (
                <div>
                  <label className="text-sm font-medium">Run</label>
                  <Select value={selectedRun1} onValueChange={setSelectedRun1}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select run" />
                    </SelectTrigger>
                    <SelectContent>
                      {benchmark1.results.map((result, index) => (
                        <SelectItem key={result.id} value={result.id}>
                          {formatDate(result.runDate)} {index === benchmark1.results!.length - 1 && '(Latest)'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>

          {/* Second Benchmark */}
          <div className="space-y-4">
            <h3 className="font-medium flex items-center gap-2">
              <div className="w-3 h-3 bg-accent rounded-full" />
              Comparison
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">Benchmark</label>
                <Select value={selectedBenchmark2} onValueChange={setSelectedBenchmark2}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select benchmark" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableBenchmarks.map(benchmark => (
                      <SelectItem key={benchmark.id} value={benchmark.id}>
                        {benchmark.name} ({benchmark.results?.length || 0} runs)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {benchmark2 && benchmark2.results && (
                <div>
                  <label className="text-sm font-medium">Run</label>
                  <Select value={selectedRun2} onValueChange={setSelectedRun2}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select run" />
                    </SelectTrigger>
                    <SelectContent>
                      {benchmark2.results.map((result, index) => (
                        <SelectItem key={result.id} value={result.id}>
                          {formatDate(result.runDate)} {index === benchmark2.results!.length - 1 && '(Latest)'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Comparison Results */}
        {result1 && result2 && (
          <div className="space-y-6">
            {/* Overall Summary */}
            <div className="p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">Overall Performance</h3>
                  <p className="text-sm text-muted-foreground">
                    Comparison vs Baseline
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {getImprovementIcon(overallImprovement)}
                  <span className={`font-bold ${getImprovementColor(overallImprovement)}`}>
                    {overallImprovement > 0 ? '+' : ''}{overallImprovement.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Detailed Metrics Comparison */}
            <div className="space-y-3">
              <h3 className="font-medium">Detailed Metrics</h3>
              <div className="space-y-2">
                {metrics.map((metric, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-card border rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="font-medium min-w-0 flex-1">{metric.name}</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <div className="text-center min-w-[80px]">
                        <div className="font-mono">{metric.value1}</div>
                        <div className="text-xs text-muted-foreground">Baseline</div>
                      </div>
                      <div className="text-center min-w-[80px]">
                        <div className="font-mono">{metric.value2}</div>
                        <div className="text-xs text-muted-foreground">Comparison</div>
                      </div>
                      <div className="flex items-center gap-1 min-w-[80px] justify-end">
                        {getImprovementIcon(metric.improvement || 0)}
                        <span className={`font-bold ${getImprovementColor(metric.improvement || 0)}`}>
                          {(metric.improvement || 0) > 0 ? '+' : ''}{(metric.improvement || 0).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Insights */}
            <div className="space-y-3">
              <h3 className="font-medium">Key Insights</h3>
              <div className="grid gap-3">
                {/* Best Improvements */}
                {(() => {
                  const improvements = metrics
                    .filter(m => (m.improvement || 0) > 5)
                    .sort((a, b) => (b.improvement || 0) - (a.improvement || 0))
                    .slice(0, 3)
                  
                  if (improvements.length > 0) {
                    return (
                      <div className="p-3 bg-success/10 border border-success/20 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <Trophy className="h-4 w-4 text-success" />
                          <span className="font-medium text-success">Significant Improvements</span>
                        </div>
                        <div className="space-y-1 text-sm">
                          {improvements.map((metric, index) => (
                            <div key={index} className="flex items-center justify-between">
                              <span>{metric.name}</span>
                              <span className="font-bold text-success">
                                +{(metric.improvement || 0).toFixed(1)}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  }
                  return null
                })()}

                {/* Areas for Improvement */}
                {(() => {
                  const regressions = metrics
                    .filter(m => (m.improvement || 0) < -5)
                    .sort((a, b) => (a.improvement || 0) - (b.improvement || 0))
                    .slice(0, 3)
                  
                  if (regressions.length > 0) {
                    return (
                      <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <XCircle className="h-4 w-4 text-destructive" />
                          <span className="font-medium text-destructive">Areas for Improvement</span>
                        </div>
                        <div className="space-y-1 text-sm">
                          {regressions.map((metric, index) => (
                            <div key={index} className="flex items-center justify-between">
                              <span>{metric.name}</span>
                              <span className="font-bold text-destructive">
                                {(metric.improvement || 0).toFixed(1)}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  }
                  return null
                })()}

                {/* Benchmark Context */}
                <div className="p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Benchmark Context</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="font-medium">{benchmark1?.name}</div>
                      <div className="text-muted-foreground">
                        {benchmark1?.jobType} • {benchmark1?.priority} priority • {benchmark1?.behavior}
                      </div>
                      <div className="text-muted-foreground">
                        {result1.totalJobs} jobs • {formatDate(result1.runDate)}
                      </div>
                    </div>
                    <div>
                      <div className="font-medium">{benchmark2?.name}</div>
                      <div className="text-muted-foreground">
                        {benchmark2?.jobType} • {benchmark2?.priority} priority • {benchmark2?.behavior}
                      </div>
                      <div className="text-muted-foreground">
                        {result2.totalJobs} jobs • {formatDate(result2.runDate)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {(!result1 || !result2) && (selectedBenchmark1 || selectedBenchmark2) && (
          <div className="text-center py-8 text-muted-foreground">
            <Comparison className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Select both benchmarks and runs to compare</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}