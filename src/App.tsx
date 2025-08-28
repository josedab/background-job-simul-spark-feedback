import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { QueueStats } from '@/components/QueueStats'
import { JobCard } from '@/components/JobCard'
import { PendingJobsQueue } from '@/components/PendingJobsQueue'
import { AddJobDialog } from '@/components/AddJobDialog'
import { JobSimulator } from '@/lib/job-simulator'
import { Job, JobPriority } from '@/lib/job-utils'
import { Trash2, RefreshCw } from '@phosphor-icons/react'

// Create singleton simulator instance
const simulator = new JobSimulator()

function App() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [persistedJobs, setPersistedJobs] = useKV<Job[]>('background-jobs', [])

  useEffect(() => {
    // Load persisted jobs into simulator
    persistedJobs.forEach(job => {
      if (job.status === 'running') {
        job.status = 'pending' // Reset running jobs to pending on reload
        job.progress = 0
        job.startTime = undefined
      }
      // Ensure priority exists for backwards compatibility
      if (!job.priority) {
        job.priority = 'normal'
      }
      // Ensure behavior and failureRate exist for backwards compatibility
      if (!job.behavior) {
        job.behavior = 'standard'
      }
      if (job.failureRate === undefined) {
        // Set default failure rate based on job type
        const defaultRates = {
          'data-processing': 0.1,
          'file-upload': 0.15,
          'email-batch': 0.05,
          'image-resize': 0.08,
          'backup': 0.02,
          'custom': 0.1
        }
        job.failureRate = defaultRates[job.type] || 0.1
      }
      simulator.addJob(job)
    })

    // Subscribe to simulator updates
    const unsubscribe = simulator.subscribe((updatedJobs) => {
      setJobs(updatedJobs)
      // Persist jobs to storage
      setPersistedJobs(updatedJobs)
    })

    // Initial jobs load
    setJobs(simulator.getJobs())

    return unsubscribe
  }, [])

  const handleAddJob = (job: Job) => {
    simulator.addJob(job)
  }

  const handleCancelJob = (jobId: string) => {
    simulator.cancelJob(jobId)
  }

  const handleRetryJob = (jobId: string) => {
    simulator.retryJob(jobId)
  }

  const handleRemoveJob = (jobId: string) => {
    simulator.removeJob(jobId)
  }

  const handleClearCompleted = () => {
    simulator.clearCompleted()
  }

  const handleReorderJob = (jobId: string, newPosition: number) => {
    simulator.reorderJob(jobId, newPosition)
  }

  const handlePriorityChange = (jobId: string, priority: JobPriority) => {
    simulator.updateJobPriority(jobId, priority)
  }

  const pendingJobs = jobs.filter(job => job.status === 'pending')
  const runningJobs = jobs.filter(job => job.status === 'running')
  const completedJobs = jobs.filter(job => job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled')

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Background Job Simulator</h1>
            <p className="text-muted-foreground">Monitor and manage background job processing in real-time</p>
          </div>
          <div className="flex items-center gap-3">
            <AddJobDialog onAddJob={handleAddJob} />
            {completedJobs.length > 0 && (
              <Button variant="outline" onClick={handleClearCompleted}>
                <Trash2 className="h-4 w-4 mr-2" />
                Clear Completed
              </Button>
            )}
          </div>
        </div>

        <QueueStats jobs={jobs} />

        <div className="space-y-6">
          {runningJobs.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <RefreshCw className="h-5 w-5 text-info animate-spin" />
                <h2 className="text-xl font-semibold">Running Jobs</h2>
                <span className="text-sm text-muted-foreground">({runningJobs.length})</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {runningJobs.map(job => (
                  <JobCard
                    key={job.id}
                    job={job}
                    onCancel={handleCancelJob}
                    onRetry={handleRetryJob}
                    onRemove={handleRemoveJob}
                  />
                ))}
              </div>
            </div>
          )}

          {pendingJobs.length > 0 && (
            <PendingJobsQueue
              jobs={pendingJobs}
              onCancel={handleCancelJob}
              onRetry={handleRetryJob}
              onRemove={handleRemoveJob}
              onReorder={handleReorderJob}
              onPriorityChange={handlePriorityChange}
            />
          )}

          {completedJobs.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">
                Completed Jobs ({completedJobs.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {completedJobs.map(job => (
                  <JobCard
                    key={job.id}
                    job={job}
                    onCancel={handleCancelJob}
                    onRetry={handleRetryJob}
                    onRemove={handleRemoveJob}
                  />
                ))}
              </div>
            </div>
          )}

          {jobs.length === 0 && (
            <div className="text-center py-12">
              <div className="space-y-3">
                <h3 className="text-lg font-medium">No jobs in queue</h3>
                <p className="text-muted-foreground">Add your first background job to get started</p>
                <AddJobDialog onAddJob={handleAddJob} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App