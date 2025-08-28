import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Job, 
  getStatusColor, 
  formatDuration, 
  JobPriority, 
  getPriorityColor, 
  getPriorityLabel,
  getBehaviorColor,
  getBehaviorLabel
} from '@/lib/job-utils'
import { 
  Clock, 
  Play, 
  CheckCircle, 
  XCircle, 
  StopCircle, 
  X, 
  RotateCcw,
  Trash2,
  CaretUp,
  CaretDown,
  ArrowRight,
  GitBranch
} from '@phosphor-icons/react'

interface JobCardProps {
  job: Job
  onCancel: (jobId: string) => void
  onRetry: (jobId: string) => void
  onRemove: (jobId: string) => void
  onReorder?: (jobId: string, direction: 'up' | 'down') => void
  onPriorityChange?: (jobId: string, priority: JobPriority) => void
  canMoveUp?: boolean
  canMoveDown?: boolean
  allJobs?: Job[] // To resolve dependency names
}

export function JobCard({ 
  job, 
  onCancel, 
  onRetry, 
  onRemove, 
  onReorder,
  onPriorityChange,
  canMoveUp,
  canMoveDown,
  allJobs = []
}: JobCardProps) {
  const getStatusIcon = () => {
    switch (job.status) {
      case 'pending': return <Clock className="h-3 w-3" />
      case 'running': return <Play className="h-3 w-3" />
      case 'completed': return <CheckCircle className="h-3 w-3" />
      case 'failed': return <XCircle className="h-3 w-3" />
      case 'cancelled': return <StopCircle className="h-3 w-3" />
    }
  }

  const getElapsedTime = () => {
    if (!job.startTime) return null
    const end = job.endTime || Date.now()
    return formatDuration(end - job.startTime)
  }

  const canCancel = job.status === 'pending' || job.status === 'running'
  const canRetry = job.status === 'failed' || job.status === 'cancelled'
  const canRemove = job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled'
  const canReorder = job.status === 'pending' && onReorder
  const canChangePriority = job.status === 'pending' && onPriorityChange

  const priorities: JobPriority[] = ['low', 'normal', 'high', 'urgent']

  const getDependencyInfo = () => {
    const dependencies = job.dependencies || []
    const dependents = job.dependents || []
    
    const getJobName = (jobId: string) => {
      const foundJob = allJobs.find(j => j.id === jobId)
      return foundJob?.name || jobId.substring(0, 8) + '...'
    }
    
    const getJobStatus = (jobId: string) => {
      const foundJob = allJobs.find(j => j.id === jobId)
      return foundJob?.status || 'unknown'
    }
    
    return { dependencies, dependents, getJobName, getJobStatus }
  }

  const { dependencies, dependents, getJobName, getJobStatus } = getDependencyInfo()

  return (
    <Card className="transition-all duration-200 hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-medium leading-none">{job.name}</h3>
              <Badge className={getPriorityColor(job.priority)}>
                {getPriorityLabel(job.priority)}
              </Badge>
              {job.behavior && (
                <Badge variant="outline" className={getBehaviorColor(job.behavior)}>
                  {getBehaviorLabel(job.behavior)}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground font-mono">{job.id}</p>
            {job.status === 'pending' && typeof job.queuePosition === 'number' && (
              <p className="text-xs text-muted-foreground">Queue position: {job.queuePosition + 1}</p>
            )}
            {job.failureRate && (
              <p className="text-xs text-destructive">
                Failure rate: {(job.failureRate * 100).toFixed(0)}%
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {canReorder && (
              <div className="flex flex-col">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onReorder!(job.id, 'up')}
                  disabled={!canMoveUp}
                  className="h-6 w-6 p-0"
                >
                  <CaretUp className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onReorder!(job.id, 'down')}
                  disabled={!canMoveDown}
                  className="h-6 w-6 p-0"
                >
                  <CaretDown className="h-3 w-3" />
                </Button>
              </div>
            )}
            <Badge variant="outline" className={getStatusColor(job.status)}>
              {getStatusIcon()}
              <span className="ml-1 capitalize">{job.status}</span>
            </Badge>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {canChangePriority && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Priority</label>
            <Select
              value={job.priority}
              onValueChange={(value: JobPriority) => onPriorityChange!(job.id, value)}
            >
              <SelectTrigger className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {priorities.map((priority) => (
                  <SelectItem key={priority} value={priority}>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        priority === 'low' ? 'bg-muted' :
                        priority === 'normal' ? 'bg-secondary' :
                        priority === 'high' ? 'bg-warning' :
                        'bg-destructive'
                      }`} />
                      {getPriorityLabel(priority)}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {job.status === 'running' && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Progress</span>
              <span>{job.progress.toFixed(0)}%</span>
            </div>
            <Progress value={job.progress} className="h-2" />
          </div>
        )}

        {/* Dependencies Section */}
        {(dependencies.length > 0 || dependents.length > 0) && (
          <div className="space-y-3 pt-2 border-t">
            {dependencies.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <GitBranch className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground">
                    Dependencies ({dependencies.length})
                  </span>
                </div>
                <div className="space-y-1">
                  {dependencies.slice(0, 3).map(depId => {
                    const status = getJobStatus(depId)
                    return (
                      <div key={depId} className="flex items-center gap-2 text-xs">
                        <div className={`w-2 h-2 rounded-full ${
                          status === 'completed' ? 'bg-success' :
                          status === 'running' ? 'bg-info' :
                          status === 'failed' ? 'bg-destructive' :
                          status === 'cancelled' ? 'bg-warning' :
                          'bg-muted'
                        }`} />
                        <span className="truncate text-muted-foreground">
                          {getJobName(depId)}
                        </span>
                      </div>
                    )
                  })}
                  {dependencies.length > 3 && (
                    <div className="text-xs text-muted-foreground">
                      +{dependencies.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {dependents.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground">
                    Dependents ({dependents.length})
                  </span>
                </div>
                <div className="space-y-1">
                  {dependents.slice(0, 3).map(depId => {
                    const status = getJobStatus(depId)
                    return (
                      <div key={depId} className="flex items-center gap-2 text-xs">
                        <div className={`w-2 h-2 rounded-full ${
                          status === 'completed' ? 'bg-success' :
                          status === 'running' ? 'bg-info' :
                          status === 'failed' ? 'bg-destructive' :
                          status === 'cancelled' ? 'bg-warning' :
                          'bg-muted'
                        }`} />
                        <span className="truncate text-muted-foreground">
                          {getJobName(depId)}
                        </span>
                      </div>
                    )
                  })}
                  {dependents.length > 3 && (
                    <div className="text-xs text-muted-foreground">
                      +{dependents.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {job.error && (
          <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
            <p className="text-sm text-destructive">{job.error}</p>
          </div>
        )}

        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className="space-y-1">
            <div>Duration: {formatDuration(job.duration)}</div>
            {getElapsedTime() && (
              <div>Elapsed: {getElapsedTime()}</div>
            )}
          </div>
          
          <div className="flex items-center gap-1">
            {canCancel && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onCancel(job.id)}
                className="h-8 w-8 p-0"
              >
                <X className="h-3 w-3" />
              </Button>
            )}
            
            {canRetry && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onRetry(job.id)}
                className="h-8 w-8 p-0"
              >
                <RotateCcw className="h-3 w-3" />
              </Button>
            )}
            
            {canRemove && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onRemove(job.id)}
                className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}