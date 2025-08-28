import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Job, getStatusColor, formatDuration } from '@/lib/job-utils'
import { 
  Clock, 
  Play, 
  CheckCircle, 
  XCircle, 
  StopCircle, 
  X, 
  RotateCcw,
  Trash2 
} from '@phosphor-icons/react'

interface JobCardProps {
  job: Job
  onCancel: (jobId: string) => void
  onRetry: (jobId: string) => void
  onRemove: (jobId: string) => void
}

export function JobCard({ job, onCancel, onRetry, onRemove }: JobCardProps) {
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

  return (
    <Card className="transition-all duration-200 hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <h3 className="font-medium leading-none">{job.name}</h3>
            <p className="text-sm text-muted-foreground font-mono">{job.id}</p>
          </div>
          <Badge variant="outline" className={getStatusColor(job.status)}>
            {getStatusIcon()}
            <span className="ml-1 capitalize">{job.status}</span>
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {job.status === 'running' && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Progress</span>
              <span>{job.progress.toFixed(0)}%</span>
            </div>
            <Progress value={job.progress} className="h-2" />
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