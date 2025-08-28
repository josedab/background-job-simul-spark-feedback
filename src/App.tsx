import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { QueueStats } from '@/components/QueueStats'
import { JobCard } from '@/components/JobCard'
import { PendingJobsQueue } from '@/components/PendingJobsQueue'
import { AddJobDialog } from '@/components/AddJobDialog'
import { AddWorkflowDialog } from '@/components/AddWorkflowDialog'
import { WorkflowCard } from '@/components/WorkflowCard'
import { DependencyManager } from '@/components/DependencyManager'
import { DependencyGraph } from '@/components/DependencyGraph'
import { DependencyAnalytics } from '@/components/DependencyAnalytics'
import { OptimizationRecommendations } from '@/components/OptimizationRecommendations'
import { PerformanceTrends } from '@/components/PerformanceTrends'
import { PerformanceDemo } from '@/components/PerformanceDemo'
import { PerformanceBenchmarks } from '@/components/PerformanceBenchmarks'
import { PerformanceComparison } from '@/components/PerformanceComparison'
import { LoadTesting } from '@/components/LoadTesting'
import { SimulationControls } from '@/components/SimulationControls'
import { SystemMonitoring } from '@/components/SystemMonitoring'
import { AdvancedJobSimulator } from '@/lib/advanced-job-simulator'
import { Job, JobPriority, Workflow } from '@/lib/job-utils'
import { Trash2, RefreshCw, Workflow as WorkflowIcon, Settings, Activity } from '@phosphor-icons/react'

// Create singleton simulator instance
const simulator = new AdvancedJobSimulator()

function App() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [workers, setWorkers] = useState<any[]>([])
  const [systemStats, setSystemStats] = useState<any>({})
  const [isSimulationRunning, setIsSimulationRunning] = useState(false)
  const [persistedJobs, setPersistedJobs] = useKV<Job[]>('background-jobs', [])
  const [persistedWorkflows, setPersistedWorkflows] = useKV<Workflow[]>('background-workflows', [])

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
      // Ensure dependency fields exist for backwards compatibility
      if (!job.dependencies) job.dependencies = []
      if (!job.dependents) job.dependents = []
      if (!job.tags) job.tags = []
      // Ensure executionTime and queuedTime and retryCount exist for backwards compatibility
      if (job.executionTime === undefined && job.startTime && job.endTime) {
        job.executionTime = job.endTime - job.startTime
      }
      if (!job.queuedTime) {
        job.queuedTime = Date.now() - (job.duration || 0) // Estimate
      }
      if (job.retryCount === undefined) {
        job.retryCount = 0
      }
      
      simulator.addJob(job)
    })

    // Load persisted workflows into simulator
    persistedWorkflows.forEach(workflow => {
      simulator.addWorkflow(workflow)
    })

    // Subscribe to simulator updates
    const unsubscribe = simulator.subscribe((updatedJobs, updatedWorkflows) => {
      setJobs(updatedJobs)
      setWorkflows(updatedWorkflows)
      // Persist jobs and workflows to storage
      setPersistedJobs(updatedJobs)
      setPersistedWorkflows(updatedWorkflows)
    })

    // Update system stats periodically
    const statsInterval = setInterval(() => {
      setWorkers(simulator.getWorkers())
      setSystemStats(simulator.getSystemStats())
    }, 1000)

    // Initial load
    setJobs(simulator.getJobs())
    setWorkflows(simulator.getWorkflows())
    setWorkers(simulator.getWorkers())
    setSystemStats(simulator.getSystemStats())

    return () => {
      unsubscribe()
      clearInterval(statsInterval)
    }
  }, [])

  const handleAddJob = (job: Job) => {
    simulator.addJob(job)
  }

  const handleAddWorkflow = (workflow: Workflow) => {
    simulator.addWorkflow(workflow)
  }

  const handleCancelJob = (jobId: string) => {
    simulator.cancelJob(jobId)
  }

  const handleRetryJob = (jobId: string) => {
    simulator.retryJob(jobId)
  }

  const handleConfigChange = (config: any) => {
    simulator.updateConfig(config)
    if (config.maxWorkers !== undefined) {
      setWorkers(simulator.getWorkers())
    }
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

  const handleUpdateDependencies = (jobId: string, dependencies: string[], dependents: string[]) => {
    simulator.updateJobDependencies(jobId, dependencies, dependents)
  }

  const handleRetryWorkflow = (workflowId: string) => {
    const workflow = workflows.find(w => w.id === workflowId)
    if (workflow) {
      workflow.jobs.forEach(job => {
        if (job.status === 'failed' || job.status === 'cancelled') {
          simulator.retryJob(job.id)
        }
      })
    }
  }

  const handleCancelWorkflow = (workflowId: string) => {
    const workflow = workflows.find(w => w.id === workflowId)
    if (workflow) {
      workflow.jobs.forEach(job => {
        if (job.status === 'pending' || job.status === 'running') {
          simulator.cancelJob(job.id)
        }
      })
    }
  }

  const handleRemoveWorkflow = (workflowId: string) => {
    const workflow = workflows.find(w => w.id === workflowId)
    if (workflow) {
      workflow.jobs.forEach(job => {
        simulator.removeJob(job.id)
      })
    }
  }

  const pendingJobs = jobs.filter(job => job.status === 'pending')
  const runningJobs = jobs.filter(job => job.status === 'running')
  const completedJobs = jobs.filter(job => job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled')
  
  // Filter out workflow jobs from individual job displays
  const individualPendingJobs = pendingJobs.filter(job => !job.workflowId)
  const individualRunningJobs = runningJobs.filter(job => !job.workflowId)
  const individualCompletedJobs = completedJobs.filter(job => !job.workflowId)

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Background Job Simulator</h1>
            <p className="text-muted-foreground">Advanced simulation with configurable workers, optimization techniques, and monitoring</p>
          </div>
          <div className="flex items-center gap-3">
            <AddJobDialog onAddJob={handleAddJob} />
            <AddWorkflowDialog onAddWorkflow={handleAddWorkflow} />
            <DependencyManager jobs={jobs} onUpdateDependencies={handleUpdateDependencies} />
            {completedJobs.length > 0 && (
              <Button variant="outline" onClick={handleClearCompleted}>
                <Trash2 className="h-4 w-4 mr-2" />
                Clear Completed
              </Button>
            )}
          </div>
        </div>

        <Tabs defaultValue="simulation" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="simulation" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Simulation Controls
            </TabsTrigger>
            <TabsTrigger value="monitoring" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              System Monitoring
            </TabsTrigger>
            <TabsTrigger value="jobs" className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              Jobs & Workflows
            </TabsTrigger>
          </TabsList>

          <TabsContent value="simulation">
            <SimulationControls 
              onAddJob={handleAddJob}
              onConfigChange={handleConfigChange}
              jobs={jobs}
            />
          </TabsContent>

          <TabsContent value="monitoring">
            <SystemMonitoring 
              workers={workers}
              systemStats={systemStats}
              isSimulationRunning={isSimulationRunning}
            />
          </TabsContent>

          <TabsContent value="jobs" className="space-y-6">
            <QueueStats jobs={jobs} />

            {/* Dependency Graph - Show if there are jobs with dependencies */}
            {jobs.some(job => !job.workflowId && (job.dependencies?.length || job.dependents?.length)) && (
              <DependencyGraph jobs={jobs} />
            )}

            {/* Dependency Analytics - Show if there are multiple jobs */}
            {jobs.length > 1 && (
              <DependencyAnalytics jobs={jobs} />
            )}

            {/* Performance Trends - Show if there are completed jobs */}
            {jobs.some(job => job.status === 'completed' || job.status === 'failed') && (
              <PerformanceTrends jobs={jobs} />
            )}

            {/* Performance Benchmarks - Always show for creating and running tests */}
            <PerformanceBenchmarks onAddJob={handleAddJob} />

            {/* Performance Comparison - Show if benchmarks exist */}
            <PerformanceComparison jobs={jobs} />

            {/* Load Testing - Always show for stress testing */}
            <LoadTesting onAddJob={handleAddJob} />

            {/* Optimization Recommendations - Show if there are jobs to analyze */}
            {jobs.length > 0 && (
              <OptimizationRecommendations jobs={jobs} />
            )}

            <div className="space-y-6">
              {/* Active Workflows */}
              {workflows.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <WorkflowIcon className="h-5 w-5 text-primary" />
                    <h2 className="text-xl font-semibold">Workflows</h2>
                    <span className="text-sm text-muted-foreground">({workflows.length})</span>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {workflows.map(workflow => (
                      <WorkflowCard
                        key={workflow.id}
                        workflow={workflow}
                        onRetryWorkflow={handleRetryWorkflow}
                        onCancelWorkflow={handleCancelWorkflow}
                        onRemoveWorkflow={handleRemoveWorkflow}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Individual Running Jobs */}
              {individualRunningJobs.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <RefreshCw className="h-5 w-5 text-info animate-spin" />
                    <h2 className="text-xl font-semibold">Running Jobs</h2>
                    <span className="text-sm text-muted-foreground">({individualRunningJobs.length})</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {individualRunningJobs.map(job => (
                      <JobCard
                        key={job.id}
                        job={job}
                        onCancel={handleCancelJob}
                        onRetry={handleRetryJob}
                        onRemove={handleRemoveJob}
                        allJobs={jobs}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Individual Pending Jobs */}
              {individualPendingJobs.length > 0 && (
                <PendingJobsQueue
                  jobs={individualPendingJobs}
                  allJobs={jobs}
                  onCancel={handleCancelJob}
                  onRetry={handleRetryJob}
                  onRemove={handleRemoveJob}
                  onReorder={handleReorderJob}
                  onPriorityChange={handlePriorityChange}
                />
              )}

              {/* Individual Completed Jobs */}
              {individualCompletedJobs.length > 0 && (
                <div>
                  <h2 className="text-xl font-semibold mb-4">
                    Completed Jobs ({individualCompletedJobs.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {individualCompletedJobs.map(job => (
                      <JobCard
                        key={job.id}
                        job={job}
                        onCancel={handleCancelJob}
                        onRetry={handleRetryJob}
                        onRemove={handleRemoveJob}
                        allJobs={jobs}
                      />
                    ))}
                  </div>
                </div>
              )}

              {jobs.length === 0 && workflows.length === 0 && (
                <div className="text-center py-12">
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <h3 className="text-lg font-medium">No jobs or workflows in queue</h3>
                      <p className="text-muted-foreground">Add your first background job or workflow to get started</p>
                      <div className="flex justify-center gap-3">
                        <AddJobDialog onAddJob={handleAddJob} />
                        <AddWorkflowDialog onAddWorkflow={handleAddWorkflow} />
                      </div>
                    </div>
                    
                    {/* Demo Tools */}
                    <div className="max-w-lg mx-auto">
                      <PerformanceDemo onAddJob={handleAddJob} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default App