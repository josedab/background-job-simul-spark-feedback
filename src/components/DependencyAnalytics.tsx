import { useState, useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Job, formatDuration } from '@/lib/job-utils'
import { 
  ChartLine, 
  Clock, 
  AlertTriangle, 
  TrendUp, 
  Target,
  Gauge,
  GitBranch,
  Zap,
  Timer,
  Activity,
  BarChart3,
  Info
} from '@phosphor-icons/react'

interface DependencyAnalyticsProps {
  jobs: Job[]
}

interface AnalyticsData {
  totalJobs: number
  dependentJobs: number
  parallelizableJobs: number
  bottleneckJobs: Job[]
  criticalPath: Job[]
  avgWaitTime: number
  maxWaitTime: number
  parallelismScore: number
  efficiencyScore: number
  dependencyDepth: number
  networkComplexity: number
}

interface JobMetrics {
  job: Job
  waitTime: number
  dependencyCount: number
  dependentCount: number
  isCriticalPath: boolean
  isBottleneck: boolean
  parallelismPotential: number
}

export function DependencyAnalytics({ jobs }: DependencyAnalyticsProps) {
  const [selectedTab, setSelectedTab] = useState('overview')

  const analytics = useMemo((): AnalyticsData => {
    const completedJobs = jobs.filter(job => job.endTime && job.startTime)
    const totalJobs = jobs.length
    const dependentJobs = jobs.filter(job => job.dependencies && job.dependencies.length > 0).length
    
    // Calculate wait times for completed jobs
    const jobWaitTimes = completedJobs.map(job => {
      if (!job.dependencies || job.dependencies.length === 0) return 0
      
      const lastDependencyEnd = Math.max(
        ...job.dependencies.map(depId => {
          const depJob = jobs.find(j => j.id === depId)
          return depJob?.endTime || 0
        })
      )
      
      return Math.max(0, (job.startTime || 0) - lastDependencyEnd)
    })

    const avgWaitTime = jobWaitTimes.length > 0 
      ? jobWaitTimes.reduce((sum, time) => sum + time, 0) / jobWaitTimes.length 
      : 0
    const maxWaitTime = jobWaitTimes.length > 0 ? Math.max(...jobWaitTimes) : 0

    // Find critical path (longest dependency chain)
    const criticalPath = findCriticalPath(jobs)
    
    // Identify bottlenecks (jobs with many dependents)
    const bottleneckJobs = jobs
      .filter(job => job.dependents && job.dependents.length >= 2)
      .sort((a, b) => (b.dependents?.length || 0) - (a.dependents?.length || 0))
      .slice(0, 5)

    // Calculate parallelizable jobs (jobs that could run in parallel)
    const parallelizableJobs = calculateParallelizableJobs(jobs)

    // Calculate scores
    const parallelismScore = totalJobs > 0 ? (parallelizableJobs / totalJobs) * 100 : 0
    const efficiencyScore = calculateEfficiencyScore(jobs)
    const dependencyDepth = calculateMaxDependencyDepth(jobs)
    const networkComplexity = calculateNetworkComplexity(jobs)

    return {
      totalJobs,
      dependentJobs,
      parallelizableJobs,
      bottleneckJobs,
      criticalPath,
      avgWaitTime,
      maxWaitTime,
      parallelismScore,
      efficiencyScore,
      dependencyDepth,
      networkComplexity
    }
  }, [jobs])

  const jobMetrics = useMemo((): JobMetrics[] => {
    return jobs.map(job => {
      const waitTime = calculateJobWaitTime(job, jobs)
      const dependencyCount = job.dependencies?.length || 0
      const dependentCount = job.dependents?.length || 0
      const isCriticalPath = analytics.criticalPath.some(cpJob => cpJob.id === job.id)
      const isBottleneck = analytics.bottleneckJobs.some(bJob => bJob.id === job.id)
      const parallelismPotential = calculateParallelismPotential(job, jobs)

      return {
        job,
        waitTime,
        dependencyCount,
        dependentCount,
        isCriticalPath,
        isBottleneck,
        parallelismPotential
      }
    }).sort((a, b) => b.dependentCount - a.dependentCount)
  }, [jobs, analytics])

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          <CardTitle>Dependency Analytics</CardTitle>
        </div>
        <CardDescription>
          Execution efficiency and bottleneck analysis
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={selectedTab} onValueChange={setSelectedTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="bottlenecks">Bottlenecks</TabsTrigger>
            <TabsTrigger value="efficiency">Efficiency</TabsTrigger>
            <TabsTrigger value="jobs">Job Details</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-muted-foreground" />
                    <div className="text-sm font-medium">Total Jobs</div>
                  </div>
                  <div className="text-2xl font-bold">{analytics.totalJobs}</div>
                  <div className="text-xs text-muted-foreground">
                    {analytics.dependentJobs} with dependencies
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-muted-foreground" />
                    <div className="text-sm font-medium">Parallelism</div>
                  </div>
                  <div className="text-2xl font-bold">{analytics.parallelismScore.toFixed(0)}%</div>
                  <div className="text-xs text-muted-foreground">
                    {analytics.parallelizableJobs} parallelizable
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Gauge className="h-4 w-4 text-muted-foreground" />
                    <div className="text-sm font-medium">Efficiency</div>
                  </div>
                  <div className="text-2xl font-bold">{analytics.efficiencyScore.toFixed(0)}%</div>
                  <div className="text-xs text-muted-foreground">
                    Processing efficiency
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Timer className="h-4 w-4 text-muted-foreground" />
                    <div className="text-sm font-medium">Avg Wait</div>
                  </div>
                  <div className="text-2xl font-bold">{formatDuration(analytics.avgWaitTime)}</div>
                  <div className="text-xs text-muted-foreground">
                    Max: {formatDuration(analytics.maxWaitTime)}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Critical Path</CardTitle>
                  <CardDescription>Longest dependency chain affecting completion time</CardDescription>
                </CardHeader>
                <CardContent>
                  {analytics.criticalPath.length > 0 ? (
                    <div className="space-y-2">
                      {analytics.criticalPath.map((job, index) => (
                        <div key={job.id} className="flex items-center gap-2">
                          <div className="text-sm font-mono text-muted-foreground">
                            {index + 1}.
                          </div>
                          <div className="flex-1">
                            <div className="text-sm font-medium">{job.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {formatDuration(job.duration)}
                            </div>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {job.status}
                          </Badge>
                        </div>
                      ))}
                      <div className="pt-2 border-t">
                        <div className="text-sm text-muted-foreground">
                          Total estimated time: {formatDuration(
                            analytics.criticalPath.reduce((sum, job) => sum + job.duration, 0)
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">No dependency chains found</div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Network Complexity</CardTitle>
                  <CardDescription>Dependency network analysis</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Dependency Depth</span>
                    <span className="font-mono text-sm">{analytics.dependencyDepth}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Network Complexity</span>
                    <span className="font-mono text-sm">{analytics.networkComplexity.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Bottleneck Jobs</span>
                    <span className="font-mono text-sm">{analytics.bottleneckJobs.length}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="bottlenecks" className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="h-4 w-4 text-warning" />
              <h3 className="font-medium">Identified Bottlenecks</h3>
            </div>
            
            {analytics.bottleneckJobs.length > 0 ? (
              <div className="space-y-3">
                {analytics.bottleneckJobs.map(job => {
                  const dependentCount = job.dependents?.length || 0
                  const avgDependentDuration = job.dependents 
                    ? job.dependents.reduce((sum, depId) => {
                        const depJob = jobs.find(j => j.id === depId)
                        return sum + (depJob?.duration || 0)
                      }, 0) / job.dependents.length
                    : 0

                  return (
                    <Card key={job.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="font-medium">{job.name}</div>
                            <div className="text-sm text-muted-foreground mt-1">
                              Blocking {dependentCount} jobs • {formatDuration(job.duration)} duration
                            </div>
                            <div className="flex items-center gap-4 mt-2">
                              <Badge variant="outline">
                                {job.status}
                              </Badge>
                              {job.priority !== 'normal' && (
                                <Badge variant="secondary">
                                  {job.priority} priority
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-medium text-destructive">
                              {dependentCount} dependents
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Avg impact: {formatDuration(avgDependentDuration)}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <Target className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <div className="text-sm text-muted-foreground">
                    No significant bottlenecks detected
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="efficiency" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Efficiency Metrics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Parallelism Score</span>
                      <span>{analytics.parallelismScore.toFixed(1)}%</span>
                    </div>
                    <Progress value={analytics.parallelismScore} className="h-2" />
                  </div>
                  
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Overall Efficiency</span>
                      <span>{analytics.efficiencyScore.toFixed(1)}%</span>
                    </div>
                    <Progress value={analytics.efficiencyScore} className="h-2" />
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Dependency Optimization</span>
                      <span>{Math.max(0, 100 - analytics.dependencyDepth * 10).toFixed(1)}%</span>
                    </div>
                    <Progress value={Math.max(0, 100 - analytics.dependencyDepth * 10)} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Optimization Opportunities</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analytics.parallelismScore < 50 && (
                      <div className="flex items-start gap-2">
                        <Info className="h-4 w-4 text-info mt-0.5" />
                        <div className="text-sm">
                          <div className="font-medium">Low Parallelism</div>
                          <div className="text-muted-foreground">
                            Consider reducing dependencies to enable parallel execution
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {analytics.bottleneckJobs.length > 0 && (
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-warning mt-0.5" />
                        <div className="text-sm">
                          <div className="font-medium">Bottlenecks Detected</div>
                          <div className="text-muted-foreground">
                            Optimize or break down high-dependency jobs
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {analytics.avgWaitTime > 5000 && (
                      <div className="flex items-start gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div className="text-sm">
                          <div className="font-medium">High Wait Times</div>
                          <div className="text-muted-foreground">
                            Review dependency ordering and job priorities
                          </div>
                        </div>
                      </div>
                    )}

                    {analytics.dependencyDepth > 5 && (
                      <div className="flex items-start gap-2">
                        <GitBranch className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div className="text-sm">
                          <div className="font-medium">Deep Dependencies</div>
                          <div className="text-muted-foreground">
                            Consider flattening dependency chains
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="jobs" className="space-y-4">
            <div className="space-y-3">
              {jobMetrics.map(metric => (
                <Card key={metric.job.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{metric.job.name}</span>
                          {metric.isCriticalPath && (
                            <Badge variant="destructive" className="text-xs">Critical Path</Badge>
                          )}
                          {metric.isBottleneck && (
                            <Badge variant="secondary" className="text-xs">Bottleneck</Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {formatDuration(metric.job.duration)} • {metric.job.status}
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        <div className="text-xs text-muted-foreground">
                          Dependencies: {metric.dependencyCount} | Dependents: {metric.dependentCount}
                        </div>
                        {metric.waitTime > 0 && (
                          <div className="text-xs text-warning">
                            Wait time: {formatDuration(metric.waitTime)}
                          </div>
                        )}
                        <div className="text-xs text-muted-foreground">
                          Parallelism: {metric.parallelismPotential.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

// Helper functions for analytics calculations

function findCriticalPath(jobs: Job[]): Job[] {
  // Find the longest path through dependencies
  const memo = new Map<string, Job[]>()
  
  function getLongestPath(jobId: string): Job[] {
    if (memo.has(jobId)) return memo.get(jobId)!
    
    const job = jobs.find(j => j.id === jobId)
    if (!job) return []
    
    if (!job.dependents || job.dependents.length === 0) {
      memo.set(jobId, [job])
      return [job]
    }
    
    let longestPath = [job]
    for (const dependentId of job.dependents) {
      const dependentPath = getLongestPath(dependentId)
      if (dependentPath.length + 1 > longestPath.length) {
        longestPath = [job, ...dependentPath]
      }
    }
    
    memo.set(jobId, longestPath)
    return longestPath
  }
  
  // Find root jobs (no dependencies)
  const rootJobs = jobs.filter(job => !job.dependencies || job.dependencies.length === 0)
  
  let criticalPath: Job[] = []
  for (const rootJob of rootJobs) {
    const path = getLongestPath(rootJob.id)
    if (path.length > criticalPath.length) {
      criticalPath = path
    }
  }
  
  return criticalPath
}

function calculateParallelizableJobs(jobs: Job[]): number {
  // Count jobs that could potentially run in parallel
  const dependencyLevels = new Map<string, number>()
  
  function getLevel(jobId: string): number {
    if (dependencyLevels.has(jobId)) return dependencyLevels.get(jobId)!
    
    const job = jobs.find(j => j.id === jobId)
    if (!job || !job.dependencies || job.dependencies.length === 0) {
      dependencyLevels.set(jobId, 0)
      return 0
    }
    
    const maxDepLevel = Math.max(...job.dependencies.map(depId => getLevel(depId)))
    const level = maxDepLevel + 1
    dependencyLevels.set(jobId, level)
    return level
  }
  
  jobs.forEach(job => getLevel(job.id))
  
  const levelCounts = new Map<number, number>()
  for (const level of dependencyLevels.values()) {
    levelCounts.set(level, (levelCounts.get(level) || 0) + 1)
  }
  
  // Jobs that could run in parallel are those at the same dependency level
  let parallelizable = 0
  for (const count of levelCounts.values()) {
    if (count > 1) parallelizable += count
  }
  
  return parallelizable
}

function calculateEfficiencyScore(jobs: Job[]): number {
  if (jobs.length === 0) return 100
  
  const completedJobs = jobs.filter(job => job.status === 'completed')
  if (completedJobs.length === 0) return 0
  
  // Base efficiency on successful completion rate and execution patterns
  const successRate = completedJobs.length / jobs.length
  const avgFailureRate = jobs.reduce((sum, job) => sum + (job.failureRate || 0), 0) / jobs.length
  const dependencyEfficiency = 1 - (jobs.filter(job => job.dependencies?.length || 0 > 3).length / jobs.length)
  
  return Math.round((successRate * 60 + (1 - avgFailureRate) * 25 + dependencyEfficiency * 15) * 100)
}

function calculateMaxDependencyDepth(jobs: Job[]): number {
  const depths = new Map<string, number>()
  
  function getDepth(jobId: string): number {
    if (depths.has(jobId)) return depths.get(jobId)!
    
    const job = jobs.find(j => j.id === jobId)
    if (!job || !job.dependencies || job.dependencies.length === 0) {
      depths.set(jobId, 0)
      return 0
    }
    
    const maxDepDepth = Math.max(...job.dependencies.map(depId => getDepth(depId)))
    const depth = maxDepDepth + 1
    depths.set(jobId, depth)
    return depth
  }
  
  return Math.max(0, ...jobs.map(job => getDepth(job.id)))
}

function calculateNetworkComplexity(jobs: Job[]): number {
  const totalConnections = jobs.reduce((sum, job) => {
    return sum + (job.dependencies?.length || 0) + (job.dependents?.length || 0)
  }, 0)
  
  return jobs.length > 0 ? totalConnections / jobs.length : 0
}

function calculateJobWaitTime(job: Job, allJobs: Job[]): number {
  if (!job.dependencies || job.dependencies.length === 0 || !job.startTime) return 0
  
  const lastDependencyEnd = Math.max(
    ...job.dependencies.map(depId => {
      const depJob = allJobs.find(j => j.id === depId)
      return depJob?.endTime || 0
    })
  )
  
  return Math.max(0, job.startTime - lastDependencyEnd)
}

function calculateParallelismPotential(job: Job, allJobs: Job[]): number {
  // Calculate how much this job could benefit from parallel execution
  const dependencyCount = job.dependencies?.length || 0
  const maxPossibleParallel = Math.max(1, dependencyCount)
  
  if (dependencyCount === 0) return 100 // Can run immediately
  if (dependencyCount === 1) return 75  // Simple chain
  if (dependencyCount <= 3) return 50   // Some parallelism possible
  return 25 // Complex dependencies limit parallelism
}