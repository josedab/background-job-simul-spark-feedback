import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Job } from '@/lib/job-utils'
import { Clock, Play, CheckCircle, XCircle, StopCircle } from '@phosphor-icons/react'

interface QueueStatsProps {
  jobs: Job[]
}

export function QueueStats({ jobs }: QueueStatsProps) {
  const stats = {
    pending: jobs.filter(job => job.status === 'pending').length,
    running: jobs.filter(job => job.status === 'running').length,
    completed: jobs.filter(job => job.status === 'completed').length,
    failed: jobs.filter(job => job.status === 'failed').length,
    cancelled: jobs.filter(job => job.status === 'cancelled').length,
    total: jobs.length
  }

  const priorityStats = {
    urgent: jobs.filter(job => job.priority === 'urgent').length,
    high: jobs.filter(job => job.priority === 'high').length,
    normal: jobs.filter(job => job.priority === 'normal').length,
    low: jobs.filter(job => job.priority === 'low').length
  }

  const completedJobs = jobs.filter(job => job.status === 'completed')
  const averageTime = completedJobs.length > 0 
    ? completedJobs.reduce((sum, job) => {
        const duration = (job.endTime || 0) - (job.startTime || 0)
        return sum + duration
      }, 0) / completedJobs.length
    : 0

  const successRate = stats.total > 0 
    ? ((stats.completed / (stats.completed + stats.failed + stats.cancelled)) * 100) || 0
    : 0

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pending}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Running</CardTitle>
            <Play className="h-4 w-4 text-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-info">{stats.running}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">{stats.completed}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed</CardTitle>
            <XCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats.failed}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <div className="h-4 w-4 rounded-full bg-success/20 flex items-center justify-center">
              <div className="h-2 w-2 rounded-full bg-success" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{successRate.toFixed(0)}%</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Time</CardTitle>
            <div className="h-4 w-4 rounded-full bg-primary/20 flex items-center justify-center">
              <div className="h-2 w-2 rounded-full bg-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {averageTime > 0 ? `${(averageTime / 1000).toFixed(1)}s` : '—'}
            </div>
          </CardContent>
        </Card>
      </div>

      {stats.total > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Priority Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center space-y-1">
                <div className="text-xs font-medium text-destructive">Urgent</div>
                <div className="text-lg font-bold">{priorityStats.urgent}</div>
              </div>
              <div className="text-center space-y-1">
                <div className="text-xs font-medium text-warning">High</div>
                <div className="text-lg font-bold">{priorityStats.high}</div>
              </div>
              <div className="text-center space-y-1">
                <div className="text-xs font-medium">Normal</div>
                <div className="text-lg font-bold">{priorityStats.normal}</div>
              </div>
              <div className="text-center space-y-1">
                <div className="text-xs font-medium text-muted-foreground">Low</div>
                <div className="text-lg font-bold">{priorityStats.low}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}