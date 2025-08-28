import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Job } from '@/lib/job-utils'
import { 
  Lightbulb, 
  TrendingUp, 
  Clock, 
  Network, 
  Zap,
  AlertTriangle,
  CheckCircle,
  Target
} from '@phosphor-icons/react'

interface Recommendation {
  id: string
  type: 'performance' | 'dependency' | 'resource' | 'reliability'
  priority: 'high' | 'medium' | 'low'
  title: string
  description: string
  impact: string
  action?: string
  affectedJobs?: string[]
  estimatedImprovement?: string
}

interface OptimizationRecommendationsProps {
  jobs: Job[]
  onApplyRecommendation?: (recommendationId: string) => void
}

function generateRecommendations(jobs: Job[]): Recommendation[] {
  const recommendations: Recommendation[] = []
  
  // Performance Analysis
  const completedJobs = jobs.filter(job => job.status === 'completed')
  const failedJobs = jobs.filter(job => job.status === 'failed')
  const averageExecutionTime = completedJobs.reduce((sum, job) => {
    return sum + (job.executionTime || 0)
  }, 0) / (completedJobs.length || 1)

  // High failure rate detection
  const failureRate = failedJobs.length / (jobs.length || 1)
  if (failureRate > 0.2) {
    recommendations.push({
      id: 'high-failure-rate',
      type: 'reliability',
      priority: 'high',
      title: 'High Job Failure Rate Detected',
      description: `${Math.round(failureRate * 100)}% of jobs are failing. This indicates potential system issues or inadequate error handling.`,
      impact: 'Critical system reliability concern',
      action: 'Review error patterns and implement better retry mechanisms',
      affectedJobs: failedJobs.map(job => job.id),
      estimatedImprovement: `Reduce failure rate by 60-80%`
    })
  }

  // Long execution time detection
  const longRunningJobs = completedJobs.filter(job => 
    (job.executionTime || 0) > averageExecutionTime * 2
  )
  if (longRunningJobs.length > 0) {
    recommendations.push({
      id: 'optimize-long-running',
      type: 'performance',
      priority: 'medium',
      title: 'Optimize Long-Running Jobs',
      description: `${longRunningJobs.length} jobs are taking significantly longer than average (${Math.round(averageExecutionTime)}ms).`,
      impact: 'Improved throughput and resource utilization',
      action: 'Consider breaking down large jobs or optimizing algorithms',
      affectedJobs: longRunningJobs.map(job => job.id),
      estimatedImprovement: `25-40% faster execution`
    })
  }

  // Dependency bottleneck detection
  const jobsWithDependencies = jobs.filter(job => job.dependencies && job.dependencies.length > 0)
  const criticalPath = findCriticalPath(jobs)
  if (criticalPath.length > 3) {
    recommendations.push({
      id: 'reduce-dependency-chain',
      type: 'dependency',
      priority: 'medium',
      title: 'Simplify Dependency Chains',
      description: `Critical path contains ${criticalPath.length} sequential dependencies, creating potential bottlenecks.`,
      impact: 'Faster overall workflow completion',
      action: 'Identify jobs that can run in parallel',
      affectedJobs: criticalPath,
      estimatedImprovement: `30-50% faster workflow completion`
    })
  }

  // Resource optimization
  const highPriorityJobs = jobs.filter(job => job.priority === 'high')
  const normalPriorityJobs = jobs.filter(job => job.priority === 'normal')
  if (highPriorityJobs.length > normalPriorityJobs.length * 0.5) {
    recommendations.push({
      id: 'rebalance-priorities',
      type: 'resource',
      priority: 'low',
      title: 'Rebalance Job Priorities',
      description: `${Math.round((highPriorityJobs.length / jobs.length) * 100)}% of jobs are marked as high priority, which may reduce effectiveness.`,
      impact: 'Better resource allocation and queue management',
      action: 'Review and adjust job priorities based on business impact',
      estimatedImprovement: `15-25% better queue efficiency`
    })
  }

  // Batch processing opportunities
  const similarJobs = findSimilarJobs(jobs)
  if (similarJobs.length > 1) {
    recommendations.push({
      id: 'batch-similar-jobs',
      type: 'performance',
      priority: 'medium',
      title: 'Implement Batch Processing',
      description: `${similarJobs.length} similar jobs could be processed together for better efficiency.`,
      impact: 'Reduced overhead and improved throughput',
      action: 'Group similar job types into batches',
      affectedJobs: similarJobs,
      estimatedImprovement: `20-35% improved efficiency`
    })
  }

  // Retry pattern analysis
  const jobsWithRetries = jobs.filter(job => job.retryCount && job.retryCount > 0)
  if (jobsWithRetries.length > jobs.length * 0.3) {
    recommendations.push({
      id: 'improve-retry-strategy',
      type: 'reliability',
      priority: 'medium',
      title: 'Optimize Retry Strategy',
      description: `${Math.round((jobsWithRetries.length / jobs.length) * 100)}% of jobs required retries, indicating potential stability issues.`,
      impact: 'Reduced retry overhead and faster completion',
      action: 'Implement exponential backoff and better error detection',
      estimatedImprovement: `40-60% fewer retries needed`
    })
  }

  return recommendations.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 }
    return priorityOrder[b.priority] - priorityOrder[a.priority]
  })
}

function findCriticalPath(jobs: Job[]): string[] {
  // Simple critical path detection - find longest dependency chain
  const visited = new Set<string>()
  let longestPath: string[] = []

  function dfs(jobId: string, currentPath: string[]): string[] {
    if (visited.has(jobId)) return currentPath
    visited.add(jobId)
    
    const job = jobs.find(j => j.id === jobId)
    if (!job || !job.dependents || job.dependents.length === 0) {
      return [...currentPath, jobId]
    }

    let maxPath = [...currentPath, jobId]
    for (const dependent of job.dependents) {
      const path = dfs(dependent, [...currentPath, jobId])
      if (path.length > maxPath.length) {
        maxPath = path
      }
    }
    return maxPath
  }

  for (const job of jobs) {
    if (!job.dependencies || job.dependencies.length === 0) {
      const path = dfs(job.id, [])
      if (path.length > longestPath.length) {
        longestPath = path
      }
    }
  }

  return longestPath
}

function findSimilarJobs(jobs: Job[]): string[] {
  const jobsByType = jobs.reduce((acc, job) => {
    if (!acc[job.type]) acc[job.type] = []
    acc[job.type].push(job.id)
    return acc
  }, {} as Record<string, string[]>)

  const largestGroup = Object.values(jobsByType)
    .sort((a, b) => b.length - a.length)[0]
  
  return largestGroup && largestGroup.length > 1 ? largestGroup : []
}

function getPriorityIcon(priority: string) {
  switch (priority) {
    case 'high': return <AlertTriangle className="h-4 w-4 text-destructive" />
    case 'medium': return <Target className="h-4 w-4 text-warning" />
    case 'low': return <CheckCircle className="h-4 w-4 text-success" />
    default: return <Lightbulb className="h-4 w-4" />
  }
}

function getTypeIcon(type: string) {
  switch (type) {
    case 'performance': return <TrendingUp className="h-4 w-4" />
    case 'dependency': return <Network className="h-4 w-4" />
    case 'resource': return <Zap className="h-4 w-4" />
    case 'reliability': return <Clock className="h-4 w-4" />
    default: return <Lightbulb className="h-4 w-4" />
  }
}

export function OptimizationRecommendations({ jobs, onApplyRecommendation }: OptimizationRecommendationsProps) {
  const recommendations = generateRecommendations(jobs)

  if (recommendations.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-success" />
            Optimization Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              No optimization opportunities detected. Your job queue is running efficiently!
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-accent" />
          Optimization Recommendations
          <Badge variant="secondary">{recommendations.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {recommendations.map((recommendation) => (
          <div 
            key={recommendation.id}
            className="border rounded-lg p-4 space-y-3 hover:shadow-sm transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3 flex-1">
                <div className="flex items-center gap-2 mt-1">
                  {getPriorityIcon(recommendation.priority)}
                  {getTypeIcon(recommendation.type)}
                </div>
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium">{recommendation.title}</h4>
                    <Badge 
                      variant={
                        recommendation.priority === 'high' ? 'destructive' :
                        recommendation.priority === 'medium' ? 'default' : 'secondary'
                      }
                      className="text-xs"
                    >
                      {recommendation.priority} priority
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {recommendation.type}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {recommendation.description}
                  </p>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">
                      <span className="text-muted-foreground">Impact:</span> {recommendation.impact}
                    </p>
                    {recommendation.action && (
                      <p className="text-sm">
                        <span className="text-muted-foreground">Action:</span> {recommendation.action}
                      </p>
                    )}
                    {recommendation.estimatedImprovement && (
                      <p className="text-sm text-success">
                        <span className="text-muted-foreground">Estimated improvement:</span> {recommendation.estimatedImprovement}
                      </p>
                    )}
                  </div>
                  {recommendation.affectedJobs && recommendation.affectedJobs.length > 0 && (
                    <div className="text-xs text-muted-foreground">
                      Affects {recommendation.affectedJobs.length} job{recommendation.affectedJobs.length !== 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              </div>
              {onApplyRecommendation && (
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => onApplyRecommendation(recommendation.id)}
                  className="ml-4"
                >
                  Apply
                </Button>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}