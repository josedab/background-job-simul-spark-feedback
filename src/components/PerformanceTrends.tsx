import React, { useMemo } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Job } from '@/lib/job-utils'
import { 
  TrendingUp, 
  TrendingDown,
  Clock, 
  Activity,
  AlertTriangle,
  CheckCircle,
  Target,
  BarChart3,
  Calendar,
  Zap
} from '@phosphor-icons/react'

interface PerformanceMetric {
  timestamp: number
  totalJobs: number
  completedJobs: number
  failedJobs: number
  avgExecutionTime: number
  throughput: number // jobs per hour
  failureRate: number
  avgQueueTime: number
  peakConcurrency: number
}

interface TrendData {
  metric: keyof PerformanceMetric
  label: string
  icon: React.ReactNode
  format: (value: number) => string
  color: string
  trend: 'up' | 'down' | 'stable'
  change: number
}

interface PerformanceTrendsProps {
  jobs: Job[]
}

function calculateMetrics(jobs: Job[], timeWindow: number): PerformanceMetric[] {
  const now = Date.now()
  const windowSize = 60 * 60 * 1000 // 1 hour windows
  const metrics: PerformanceMetric[] = []
  
  // Create time buckets for the last timeWindow hours
  for (let i = timeWindow; i >= 0; i--) {
    const bucketEnd = now - (i * windowSize)
    const bucketStart = bucketEnd - windowSize
    
    const bucketJobs = jobs.filter(job => {
      const jobTime = job.endTime || job.startTime || now
      return jobTime >= bucketStart && jobTime < bucketEnd
    })
    
    if (bucketJobs.length === 0) {
      metrics.push({
        timestamp: bucketEnd,
        totalJobs: 0,
        completedJobs: 0,
        failedJobs: 0,
        avgExecutionTime: 0,
        throughput: 0,
        failureRate: 0,
        avgQueueTime: 0,
        peakConcurrency: 0
      })
      continue
    }
    
    const completedJobs = bucketJobs.filter(job => job.status === 'completed')
    const failedJobs = bucketJobs.filter(job => job.status === 'failed')
    
    const executionTimes = completedJobs
      .filter(job => job.startTime && job.endTime)
      .map(job => job.endTime! - job.startTime!)
    
    const queueTimes = bucketJobs
      .filter(job => job.startTime)
      .map(job => {
        // Estimate queue time (this would be more accurate with actual queue timestamps)
        const estimatedQueueTime = Math.max(0, (job.startTime! - bucketStart) / bucketJobs.length)
        return estimatedQueueTime
      })
    
    metrics.push({
      timestamp: bucketEnd,
      totalJobs: bucketJobs.length,
      completedJobs: completedJobs.length,
      failedJobs: failedJobs.length,
      avgExecutionTime: executionTimes.length > 0 
        ? executionTimes.reduce((sum, time) => sum + time, 0) / executionTimes.length 
        : 0,
      throughput: bucketJobs.length, // jobs per hour window
      failureRate: bucketJobs.length > 0 ? failedJobs.length / bucketJobs.length : 0,
      avgQueueTime: queueTimes.length > 0 
        ? queueTimes.reduce((sum, time) => sum + time, 0) / queueTimes.length 
        : 0,
      peakConcurrency: Math.max(1, Math.ceil(bucketJobs.length / 3)) // Estimate based on job count
    })
  }
  
  return metrics
}

function calculateTrend(current: number, previous: number): { trend: 'up' | 'down' | 'stable', change: number } {
  if (previous === 0) return { trend: 'stable', change: 0 }
  
  const change = ((current - previous) / previous) * 100
  
  if (Math.abs(change) < 5) return { trend: 'stable', change }
  return { trend: change > 0 ? 'up' : 'down', change }
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
  return `${(ms / 60000).toFixed(1)}m`
}

function formatPercentage(value: number): string {
  return `${(value * 100).toFixed(1)}%`
}

function formatNumber(value: number): string {
  return Math.round(value).toString()
}

function formatThroughput(value: number): string {
  return `${Math.round(value)}/hr`
}

// Simple mini chart component for trend visualization
function MiniChart({ data, color = 'rgb(59, 130, 246)' }: { data: number[], color?: string }) {
  if (data.length < 2) return null
  
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * 100
    const y = 100 - ((value - min) / range) * 100
    return `${x},${y}`
  }).join(' ')
  
  return (
    <div className="h-8 w-16">
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2"
          points={points}
        />
      </svg>
    </div>
  )
}

export function PerformanceTrends({ jobs }: PerformanceTrendsProps) {
  const [timeWindow, setTimeWindow] = useKV('performance-time-window', 24) // hours
  const [historicalMetrics, setHistoricalMetrics] = useKV<PerformanceMetric[]>('performance-metrics', [])
  
  const metrics = useMemo(() => calculateMetrics(jobs, timeWindow), [jobs, timeWindow])
  
  const currentMetrics = metrics[metrics.length - 1] || {
    timestamp: Date.now(),
    totalJobs: 0,
    completedJobs: 0,
    failedJobs: 0,
    avgExecutionTime: 0,
    throughput: 0,
    failureRate: 0,
    avgQueueTime: 0,
    peakConcurrency: 0
  }
  
  const previousMetrics = metrics[metrics.length - 2] || currentMetrics
  
  const trendData: TrendData[] = [
    {
      metric: 'throughput',
      label: 'Throughput',
      icon: <Zap className="h-4 w-4" />,
      format: formatThroughput,
      color: 'text-success',
      ...calculateTrend(currentMetrics.throughput, previousMetrics.throughput)
    },
    {
      metric: 'avgExecutionTime',
      label: 'Avg Execution Time',
      icon: <Clock className="h-4 w-4" />,
      format: formatDuration,
      color: 'text-info',
      ...calculateTrend(currentMetrics.avgExecutionTime, previousMetrics.avgExecutionTime)
    },
    {
      metric: 'failureRate',
      label: 'Failure Rate',
      icon: <AlertTriangle className="h-4 w-4" />,
      format: formatPercentage,
      color: 'text-destructive',
      ...calculateTrend(currentMetrics.failureRate, previousMetrics.failureRate)
    },
    {
      metric: 'avgQueueTime',
      label: 'Avg Queue Time',
      icon: <Activity className="h-4 w-4" />,
      format: formatDuration,
      color: 'text-warning',
      ...calculateTrend(currentMetrics.avgQueueTime, previousMetrics.avgQueueTime)
    },
    {
      metric: 'peakConcurrency',
      label: 'Peak Concurrency',
      icon: <Target className="h-4 w-4" />,
      format: formatNumber,
      color: 'text-accent',
      ...calculateTrend(currentMetrics.peakConcurrency, previousMetrics.peakConcurrency)
    }
  ]
  
  // Get trend data for mini charts
  const getTrendChartData = (metric: keyof PerformanceMetric) => {
    return metrics.slice(-8).map(m => m[metric] as number)
  }
  
  // Store current metrics for historical tracking
  React.useEffect(() => {
    if (jobs.length > 0) {
      const latestMetric = currentMetrics
      setHistoricalMetrics(prev => {
        const updated = [...prev, latestMetric]
        // Keep only last 100 data points
        return updated.slice(-100)
      })
    }
  }, [jobs.length, currentMetrics, setHistoricalMetrics])
  
  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return <TrendingUp className="h-3 w-3 text-success" />
      case 'down': return <TrendingDown className="h-3 w-3 text-destructive" />
      case 'stable': return <Activity className="h-3 w-3 text-muted-foreground" />
    }
  }
  
  const getPerformanceInsights = (metrics: PerformanceMetric[], currentMetrics: PerformanceMetric) => {
    const insights: string[] = []
    
    if (metrics.length < 3) return insights
    
    // Throughput analysis
    const avgThroughput = metrics.reduce((sum, m) => sum + m.throughput, 0) / metrics.length
    if (currentMetrics.throughput > avgThroughput * 1.5) {
      insights.push('🚀 Exceptional throughput - ' + Math.round(((currentMetrics.throughput / avgThroughput - 1) * 100)) + '% above average')
    } else if (currentMetrics.throughput < avgThroughput * 0.5) {
      insights.push('⚠️ Low throughput detected - consider investigating system performance')
    }
    
    // Failure rate analysis
    const avgFailureRate = metrics.reduce((sum, m) => sum + m.failureRate, 0) / metrics.length
    if (currentMetrics.failureRate > avgFailureRate * 2 && currentMetrics.failureRate > 0.1) {
      insights.push('🔥 Failure rate spike - ' + Math.round(currentMetrics.failureRate * 100) + '% failure rate detected')
    } else if (currentMetrics.failureRate < 0.05 && avgFailureRate > 0.1) {
      insights.push('✅ Excellent reliability - failure rate improved significantly')
    }
    
    // Execution time analysis
    const executionTimes = metrics.filter(m => m.avgExecutionTime > 0)
    if (executionTimes.length > 0) {
      const avgExecutionTime = executionTimes.reduce((sum, m) => sum + m.avgExecutionTime, 0) / executionTimes.length
      if (currentMetrics.avgExecutionTime > avgExecutionTime * 1.8) {
        insights.push('🐌 Jobs running slower than usual - average execution time increased')
      } else if (currentMetrics.avgExecutionTime < avgExecutionTime * 0.6 && currentMetrics.avgExecutionTime > 0) {
        insights.push('⚡ Performance boost detected - jobs completing faster than average')
      }
    }
    
    // Concurrency analysis
    const maxConcurrency = Math.max(...metrics.map(m => m.peakConcurrency))
    if (currentMetrics.peakConcurrency === maxConcurrency && maxConcurrency > 1) {
      insights.push('📈 Peak concurrency reached - system operating at maximum capacity')
    }
    
    return insights
  }
  
  const getPerformanceStatus = () => {
    const failureRate = currentMetrics.failureRate
    const throughput = currentMetrics.throughput
    
    if (failureRate > 0.3) return { status: 'critical', color: 'destructive', message: 'High failure rate detected' }
    if (failureRate > 0.15) return { status: 'warning', color: 'warning', message: 'Elevated failure rate' }
    if (throughput < 5) return { status: 'warning', color: 'warning', message: 'Low throughput' }
    return { status: 'good', color: 'success', message: 'Performance is healthy' }
  }
  
  const performanceStatus = getPerformanceStatus()
  const insights = getPerformanceInsights(metrics, currentMetrics)
  
  const timeWindowOptions = [
    { value: 1, label: '1 Hour' },
    { value: 6, label: '6 Hours' },
    { value: 24, label: '24 Hours' },
    { value: 168, label: '7 Days' }
  ]
  
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            Performance Trends
            <Badge variant={performanceStatus.color as any}>
              {performanceStatus.status === 'good' && <CheckCircle className="h-3 w-3 mr-1" />}
              {performanceStatus.status === 'warning' && <AlertTriangle className="h-3 w-3 mr-1" />}
              {performanceStatus.status === 'critical' && <AlertTriangle className="h-3 w-3 mr-1" />}
              {performanceStatus.message}
            </Badge>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <select 
              value={timeWindow} 
              onChange={(e) => setTimeWindow(Number(e.target.value))}
              className="text-sm border rounded px-2 py-1 bg-background"
            >
              {timeWindowOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {trendData.map((trend) => (
            <div key={trend.metric} className="border rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  {trend.icon}
                  {trend.label}
                </div>
                <div className="flex items-center gap-2">
                  <MiniChart 
                    data={getTrendChartData(trend.metric)}
                    color={
                      trend.trend === 'up' ? 'rgb(34, 197, 94)' : 
                      trend.trend === 'down' ? 'rgb(239, 68, 68)' : 
                      'rgb(107, 114, 128)'
                    }
                  />
                  <div className="flex items-center gap-1">
                    {getTrendIcon(trend.trend)}
                    <span className={`text-xs ${
                      trend.trend === 'up' ? 'text-success' : 
                      trend.trend === 'down' ? 'text-destructive' : 
                      'text-muted-foreground'
                    }`}>
                      {trend.change !== 0 && `${trend.change > 0 ? '+' : ''}${trend.change.toFixed(1)}%`}
                    </span>
                  </div>
                </div>
              </div>
              <div className={`text-2xl font-bold ${trend.color}`}>
                {trend.format(currentMetrics[trend.metric] as number)}
              </div>
            </div>
          ))}
        </div>
        
        {/* Performance Insights */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm text-muted-foreground">Key Insights</h4>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Job Distribution */}
            <div className="border rounded-lg p-4">
              <h5 className="font-medium mb-2">Job Distribution</h5>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Jobs:</span>
                  <span className="font-medium">{currentMetrics.totalJobs}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Completed:</span>
                  <span className="text-success font-medium">{currentMetrics.completedJobs}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Failed:</span>
                  <span className="text-destructive font-medium">{currentMetrics.failedJobs}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Success Rate:</span>
                  <span className="font-medium">
                    {currentMetrics.totalJobs > 0 
                      ? formatPercentage(currentMetrics.completedJobs / currentMetrics.totalJobs)
                      : '0%'
                    }
                  </span>
                </div>
              </div>
            </div>
            
            {/* Performance Summary */}
            <div className="border rounded-lg p-4">
              <h5 className="font-medium mb-2">Performance Summary</h5>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Best Hour:</span>
                  <span className="text-success font-medium">
                    {Math.max(...metrics.map(m => m.throughput))} jobs/hr
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Fastest Job:</span>
                  <span className="text-success font-medium">
                    {formatDuration(Math.min(...metrics.map(m => m.avgExecutionTime).filter(t => t > 0)))}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Peak Concurrency:</span>
                  <span className="font-medium">
                    {Math.max(...metrics.map(m => m.peakConcurrency))} jobs
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Reliability:</span>
                  <span className={`font-medium ${
                    currentMetrics.failureRate < 0.1 ? 'text-success' :
                    currentMetrics.failureRate < 0.2 ? 'text-warning' : 'text-destructive'
                  }`}>
                    {currentMetrics.failureRate < 0.05 ? 'Excellent' :
                     currentMetrics.failureRate < 0.15 ? 'Good' :
                     currentMetrics.failureRate < 0.25 ? 'Fair' : 'Poor'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Performance Insights */}
          {insights.length > 0 && (
            <div className="border rounded-lg p-4">
              <h5 className="font-medium mb-3">Smart Insights</h5>
              <div className="space-y-2">
                {insights.map((insight, index) => (
                  <div key={index} className="text-sm p-2 bg-muted/30 rounded text-foreground">
                    {insight}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        
        {/* Historical Data Actions */}
        {historicalMetrics.length > 10 && (
          <div className="mt-6 p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h5 className="font-medium">Historical Data</h5>
                <p className="text-sm text-muted-foreground">
                  {historicalMetrics.length} data points collected
                </p>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setHistoricalMetrics([])}
              >
                Clear History
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}