import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Job, getStatusColor, formatDuration } from '@/lib/job-utils'
import { 
  GitBranch, 
  Plus, 
  Trash2, 
  ArrowRight, 
  AlertCircle,
  CheckCircle,
  Clock,
  X
} from '@phosphor-icons/react'

interface DependencyManagerProps {
  jobs: Job[]
  onUpdateDependencies: (jobId: string, dependencies: string[], dependents: string[]) => void
}

export function DependencyManager({ jobs, onUpdateDependencies }: DependencyManagerProps) {
  const [open, setOpen] = useState(false)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [localDependencies, setLocalDependencies] = useState<string[]>([])
  const [newDependencyId, setNewDependencyId] = useState('')

  // Filter out workflow jobs for dependency management
  const individualJobs = jobs.filter(job => !job.workflowId)
  
  useEffect(() => {
    if (selectedJob) {
      setLocalDependencies([...(selectedJob.dependencies || [])])
    }
  }, [selectedJob])

  const handleJobSelect = (job: Job) => {
    setSelectedJob(job)
    setLocalDependencies([...(job.dependencies || [])])
  }

  const handleAddDependency = () => {
    if (newDependencyId && !localDependencies.includes(newDependencyId)) {
      setLocalDependencies([...localDependencies, newDependencyId])
      setNewDependencyId('')
    }
  }

  const handleRemoveDependency = (depId: string) => {
    setLocalDependencies(localDependencies.filter(id => id !== depId))
  }

  const handleSave = () => {
    if (!selectedJob) return

    // Calculate new dependents for all affected jobs
    const oldDependencies = selectedJob.dependencies || []
    const removedDependencies = oldDependencies.filter(id => !localDependencies.includes(id))
    const addedDependencies = localDependencies.filter(id => !oldDependencies.includes(id))

    // Update the selected job's dependencies
    const updatedDependents = [...(selectedJob.dependents || [])]
    
    // For each added dependency, add this job as a dependent
    addedDependencies.forEach(depId => {
      const depJob = jobs.find(j => j.id === depId)
      if (depJob) {
        const newDependents = [...(depJob.dependents || []), selectedJob.id]
        onUpdateDependencies(depId, depJob.dependencies || [], newDependents)
      }
    })

    // For each removed dependency, remove this job as a dependent
    removedDependencies.forEach(depId => {
      const depJob = jobs.find(j => j.id === depId)
      if (depJob) {
        const newDependents = (depJob.dependents || []).filter(id => id !== selectedJob.id)
        onUpdateDependencies(depId, depJob.dependencies || [], newDependents)
      }
    })

    // Update the selected job
    onUpdateDependencies(selectedJob.id, localDependencies, updatedDependents)
    setOpen(false)
  }

  const validateDependencies = (dependencies: string[], jobId: string): { isValid: boolean; errors: string[] } => {
    const errors: string[] = []
    
    // Check for circular dependencies
    const checkCircular = (currentId: string, visited: Set<string>): boolean => {
      if (visited.has(currentId)) return true
      visited.add(currentId)
      
      const job = jobs.find(j => j.id === currentId)
      if (!job?.dependencies) return false
      
      return job.dependencies.some(depId => checkCircular(depId, new Set(visited)))
    }
    
    dependencies.forEach(depId => {
      const depJob = jobs.find(j => j.id === depId)
      if (!depJob) {
        errors.push(`Dependency job not found: ${depId}`)
        return
      }
      
      // Check if adding this dependency would create a cycle
      const testDependencies = [...dependencies]
      if (checkCircular(depId, new Set([jobId]))) {
        errors.push(`Circular dependency detected with "${depJob.name}"`)
      }
    })
    
    return { isValid: errors.length === 0, errors }
  }

  const getDependencyChain = (jobId: string, visited = new Set<string>()): Job[] => {
    if (visited.has(jobId)) return []
    visited.add(jobId)
    
    const job = jobs.find(j => j.id === jobId)
    if (!job?.dependencies) return []
    
    const chain: Job[] = []
    job.dependencies.forEach(depId => {
      const depJob = jobs.find(j => j.id === depId)
      if (depJob) {
        chain.push(depJob)
        chain.push(...getDependencyChain(depId, visited))
      }
    })
    
    return chain
  }

  const availableJobs = individualJobs.filter(job => 
    job.id !== selectedJob?.id && 
    !localDependencies.includes(job.id)
  )

  const validation = selectedJob ? validateDependencies(localDependencies, selectedJob.id) : { isValid: true, errors: [] }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <GitBranch className="h-4 w-4 mr-2" />
          Manage Dependencies
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-6xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Job Dependency Manager</DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Job List */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-medium mb-3">Individual Jobs</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Select a job to manage its dependencies. Workflow jobs cannot be managed here.
              </p>
            </div>
            
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {individualJobs.map(job => (
                <Card 
                  key={job.id}
                  className={`cursor-pointer transition-all hover:bg-muted/50 ${
                    selectedJob?.id === job.id ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => handleJobSelect(job)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm truncate">{job.name}</span>
                          <Badge className={`${getStatusColor(job.status)} text-xs`}>
                            {job.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>{formatDuration(job.duration)}</span>
                          {job.dependencies && job.dependencies.length > 0 && (
                            <span>{job.dependencies.length} dependencies</span>
                          )}
                          {job.dependents && job.dependents.length > 0 && (
                            <span>{job.dependents.length} dependents</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
          
          {/* Dependency Editor */}
          <div className="space-y-4">
            {selectedJob ? (
              <>
                <div>
                  <h3 className="text-lg font-medium mb-2">
                    Dependencies for "{selectedJob.name}"
                  </h3>
                  <Badge className={getStatusColor(selectedJob.status)}>
                    {selectedJob.status}
                  </Badge>
                </div>
                
                {/* Validation Errors */}
                {!validation.isValid && (
                  <Card className="border-destructive">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-destructive mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-destructive">Validation Errors:</p>
                          <ul className="text-xs text-destructive mt-1 space-y-1">
                            {validation.errors.map((error, index) => (
                              <li key={index}>• {error}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
                
                {/* Add New Dependency */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Add Dependency</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex gap-2">
                      <Select value={newDependencyId} onValueChange={setNewDependencyId}>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Select a job..." />
                        </SelectTrigger>
                        <SelectContent>
                          {availableJobs.map(job => (
                            <SelectItem key={job.id} value={job.id}>
                              <div className="flex items-center gap-2">
                                <Badge className={`${getStatusColor(job.status)} text-xs`}>
                                  {job.status}
                                </Badge>
                                <span className="truncate">{job.name}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button 
                        onClick={handleAddDependency} 
                        disabled={!newDependencyId}
                        size="sm"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                
                {/* Current Dependencies */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">
                      Current Dependencies ({localDependencies.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {localDependencies.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No dependencies. This job can start immediately.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {localDependencies.map(depId => {
                          const depJob = jobs.find(j => j.id === depId)
                          return depJob ? (
                            <div key={depId} className="flex items-center justify-between p-2 bg-muted rounded">
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <Badge className={`${getStatusColor(depJob.status)} text-xs`}>
                                  {depJob.status}
                                </Badge>
                                <span className="text-sm truncate">{depJob.name}</span>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveDependency(depId)}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          ) : (
                            <div key={depId} className="flex items-center justify-between p-2 bg-destructive/10 rounded">
                              <span className="text-sm text-destructive">Invalid dependency: {depId}</span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveDependency(depId)}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                {/* Dependency Chain Visualization */}
                {localDependencies.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Execution Chain Preview</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {localDependencies.map((depId, index) => {
                          const depJob = jobs.find(j => j.id === depId)
                          if (!depJob) return null
                          
                          return (
                            <div key={depId} className="flex items-center gap-2 text-sm">
                              <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center">
                                {index + 1}
                              </span>
                              <span className="font-medium">{depJob.name}</span>
                              <Badge className={`${getStatusColor(depJob.status)} text-xs`}>
                                {depJob.status}
                              </Badge>
                            </div>
                          )
                        })}
                        <div className="flex items-center gap-2 text-sm">
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-primary">{selectedJob.name}</span>
                          <Badge className={`${getStatusColor(selectedJob.status)} text-xs`}>
                            {selectedJob.status}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
                
                <div className="flex gap-2">
                  <Button 
                    onClick={handleSave} 
                    className="flex-1"
                    disabled={!validation.isValid}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Save Dependencies
                  </Button>
                  <Button variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <GitBranch className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">Select a Job</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Choose a job from the list to manage its dependencies and create custom execution chains.
                </p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}