import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { WorkflowVisualizer } from '@/components/WorkflowVisualizer'
import { Workflow, Job, getStatusColor, formatDuration } from '@/lib/job-utils'
import { 
  Play, 
  Pause, 
  CheckCircle, 
  XCircle, 
  Clock,
  Trash2,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Workflow as WorkflowIcon
} from '@phosphor-icons/react'
import { useState } from 'react'

interface WorkflowCardProps {
  workflow: Workflow
  onRetryWorkflow?: (workflowId: string) => void
  onCancelWorkflow?: (workflowId: string) => void
  onRemoveWorkflow?: (workflowId: string) => void
}

export function WorkflowCard({ 
  workflow, 
  onRetryWorkflow,
  onCancelWorkflow,
  onRemoveWorkflow 
}: WorkflowCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [showVisualizer, setShowVisualizer] = useState(false)

  const getWorkflowIcon = () => {
    switch (workflow.status) {
      case 'pending': return <Clock className="h-4 w-4" />
      case 'running': return <Play className="h-4 w-4 animate-pulse" />
      case 'completed': return <CheckCircle className="h-4 w-4" />
      case 'failed': return <XCircle className="h-4 w-4" />
      case 'cancelled': return <Pause className="h-4 w-4" />
    }
  }

  const getWorkflowStatusColor = () => {
    switch (workflow.status) {
      case 'pending': return 'bg-muted text-muted-foreground'
      case 'running': return 'bg-info text-info-foreground'
      case 'completed': return 'bg-success text-success-foreground'
      case 'failed': return 'bg-destructive text-destructive-foreground'
      case 'cancelled': return 'bg-warning text-warning-foreground'
    }
  }

  const totalDuration = workflow.jobs.reduce((sum, job) => sum + job.duration, 0)
  const completedJobs = workflow.jobs.filter(job => job.status === 'completed').length
  const failedJobs = workflow.jobs.filter(job => job.status === 'failed').length
  const runningJobs = workflow.jobs.filter(job => job.status === 'running').length

  const canRetry = workflow.status === 'failed' || workflow.status === 'cancelled'
  const canCancel = workflow.status === 'running' || workflow.status === 'pending'

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-semibold truncate flex items-center gap-2">
              {getWorkflowIcon()}
              {workflow.name}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {workflow.description}
            </p>
          </div>
          <div className="flex items-center gap-2 ml-4">
            <Badge className={getWorkflowStatusColor()}>
              {workflow.status}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span>{workflow.progress}%</span>
          </div>
          <Progress value={workflow.progress} className="h-2" />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-muted-foreground">Jobs</div>
            <div className="font-medium">
              {completedJobs + failedJobs + runningJobs} / {workflow.jobs.length}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Est. Duration</div>
            <div className="font-medium">{formatDuration(totalDuration)}</div>
          </div>
        </div>

        {/* Job Status Summary */}
        <div className="flex gap-2 flex-wrap">
          {completedJobs > 0 && (
            <Badge variant="outline" className="bg-success/10 text-success border-success/20">
              {completedJobs} completed
            </Badge>
          )}
          {runningJobs > 0 && (
            <Badge variant="outline" className="bg-info/10 text-info border-info/20">
              {runningJobs} running
            </Badge>
          )}
          {failedJobs > 0 && (
            <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">
              {failedJobs} failed
            </Badge>
          )}
        </div>

        {/* Workflow Tags */}
        {workflow.tags && workflow.tags.length > 0 && (
          <div className="flex gap-1 flex-wrap">
            {workflow.tags.map(tag => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Expandable Job List */}
        <div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex-1 justify-between p-2 h-auto"
            >
              <span className="text-sm font-medium">
                View Jobs ({workflow.jobs.length})
              </span>
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowVisualizer(!showVisualizer)}
              className="p-2 h-auto"
            >
              <WorkflowIcon className="h-4 w-4" />
            </Button>
          </div>

          {isExpanded && (
            <div className="mt-3 space-y-2 border-t pt-3">
              {workflow.jobs.map((job, index) => (
                <JobInWorkflow key={job.id} job={job} index={index + 1} />
              ))}
            </div>
          )}

          {showVisualizer && (
            <div className="mt-3 border-t pt-3">
              <WorkflowVisualizer workflow={workflow} />
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-between items-center pt-2 border-t">
          <div className="text-xs text-muted-foreground">
            Created {new Date(workflow.createdAt).toLocaleString()}
          </div>
          <div className="flex gap-2">
            {canRetry && onRetryWorkflow && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onRetryWorkflow(workflow.id)}
              >
                <RefreshCw className="h-4 w-4 mr-1" />
                Retry
              </Button>
            )}
            {canCancel && onCancelWorkflow && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onCancelWorkflow(workflow.id)}
              >
                <Pause className="h-4 w-4 mr-1" />
                Cancel
              </Button>
            )}
            {onRemoveWorkflow && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onRemoveWorkflow(workflow.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function JobInWorkflow({ job, index }: { job: Job; index: number }) {
  const getJobIcon = () => {
    switch (job.status) {
      case 'pending': return <Clock className="h-3 w-3" />
      case 'running': return <Play className="h-3 w-3 animate-pulse" />
      case 'completed': return <CheckCircle className="h-3 w-3" />
      case 'failed': return <XCircle className="h-3 w-3" />
      case 'cancelled': return <Pause className="h-3 w-3" />
    }
  }

  const hasDependencies = job.dependencies && job.dependencies.length > 0

  return (
    <div className="flex items-center gap-3 p-2 rounded-md bg-muted/30">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span className="text-xs font-mono text-muted-foreground w-6">
          {index}
        </span>
        {getJobIcon()}
        <span className="text-sm font-medium truncate">{job.name}</span>
        {hasDependencies && (
          <Badge variant="outline" className="text-xs">
            deps: {job.dependencies!.length}
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Badge className={`text-xs ${getStatusColor(job.status)}`}>
          {job.status}
        </Badge>
        {job.status === 'running' && (
          <span className="text-xs text-muted-foreground">
            {job.progress}%
          </span>
        )}
      </div>
    </div>
  )
}