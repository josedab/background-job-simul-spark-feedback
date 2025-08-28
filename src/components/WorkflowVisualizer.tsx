import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Job, Workflow, getStatusColor } from '@/lib/job-utils'
import { 
  CheckCircle, 
  Clock, 
  Play, 
  XCircle, 
  Pause,
  ArrowDown
} from '@phosphor-icons/react'
import { useMemo } from 'react'

interface WorkflowVisualizerProps {
  workflow: Workflow
}

export function WorkflowVisualizer({ workflow }: WorkflowVisualizerProps) {
  // Create a dependency graph to visualize the workflow
  const dependencyLevels = useMemo(() => {
    const jobMap = new Map(workflow.jobs.map(job => [job.id, job]))
    const levels: Job[][] = []
    const processed = new Set<string>()
    
    // Find jobs with no dependencies (root level)
    const rootJobs = workflow.jobs.filter(job => 
      !job.dependencies || job.dependencies.length === 0
    )
    
    if (rootJobs.length > 0) {
      levels.push(rootJobs)
      rootJobs.forEach(job => processed.add(job.id))
    }
    
    // Iteratively find jobs whose dependencies are all processed
    let changed = true
    while (changed && processed.size < workflow.jobs.length) {
      changed = false
      const nextLevel: Job[] = []
      
      workflow.jobs.forEach(job => {
        if (processed.has(job.id)) return
        
        if (job.dependencies && job.dependencies.every(depId => processed.has(depId))) {
          nextLevel.push(job)
          processed.add(job.id)
          changed = true
        }
      })
      
      if (nextLevel.length > 0) {
        levels.push(nextLevel)
      }
    }
    
    // Add any remaining jobs (in case of circular dependencies)
    const remaining = workflow.jobs.filter(job => !processed.has(job.id))
    if (remaining.length > 0) {
      levels.push(remaining)
    }
    
    return levels
  }, [workflow.jobs])

  const getJobIcon = (status: Job['status']) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />
      case 'running': return <Play className="h-4 w-4 animate-pulse" />
      case 'completed': return <CheckCircle className="h-4 w-4" />
      case 'failed': return <XCircle className="h-4 w-4" />
      case 'cancelled': return <Pause className="h-4 w-4" />
    }
  }

  const getJobDependencies = (job: Job) => {
    if (!job.dependencies || job.dependencies.length === 0) return []
    return job.dependencies
      .map(depId => workflow.jobs.find(j => j.id === depId))
      .filter(Boolean) as Job[]
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Workflow Dependencies</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {dependencyLevels.map((level, levelIndex) => (
            <div key={levelIndex}>
              {levelIndex > 0 && (
                <div className="flex justify-center py-2">
                  <ArrowDown className="h-5 w-5 text-muted-foreground" />
                </div>
              )}
              
              <div className="space-y-2">
                <div className="text-sm font-medium text-muted-foreground">
                  Level {levelIndex + 1}
                  {levelIndex === 0 && ' (Root)'}
                </div>
                
                <div className="grid gap-3" style={{
                  gridTemplateColumns: `repeat(${Math.min(level.length, 3)}, 1fr)`
                }}>
                  {level.map(job => {
                    const dependencies = getJobDependencies(job)
                    
                    return (
                      <div
                        key={job.id}
                        className="p-3 border rounded-lg bg-card"
                      >
                        <div className="flex items-start gap-2 mb-2">
                          {getJobIcon(job.status)}
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm truncate">
                              {job.name}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {job.type}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <Badge className={`text-xs ${getStatusColor(job.status)}`}>
                            {job.status}
                          </Badge>
                          
                          {job.status === 'running' && (
                            <div className="text-xs text-muted-foreground">
                              {job.progress}%
                            </div>
                          )}
                        </div>
                        
                        {dependencies.length > 0 && (
                          <div className="mt-2 pt-2 border-t">
                            <div className="text-xs text-muted-foreground mb-1">
                              Depends on:
                            </div>
                            <div className="space-y-1">
                              {dependencies.map(dep => (
                                <div key={dep.id} className="flex items-center gap-1">
                                  {getJobIcon(dep.status)}
                                  <span className="text-xs truncate">
                                    {dep.name}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {job.error && (
                          <div className="mt-2 p-2 bg-destructive/10 border border-destructive/20 rounded text-xs text-destructive">
                            {job.error}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          ))}
          
          {dependencyLevels.length === 0 && (
            <div className="text-center py-6 text-muted-foreground">
              No jobs in this workflow
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}