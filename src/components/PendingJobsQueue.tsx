import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { JobCard } from '@/components/JobCard'
import { Job, JobPriority } from '@/lib/job-utils'
import { List, ArrowsVertical } from '@phosphor-icons/react'

interface PendingJobsQueueProps {
  jobs: Job[]
  allJobs?: Job[]
  onCancel: (jobId: string) => void
  onRetry: (jobId: string) => void
  onRemove: (jobId: string) => void
  onReorder: (jobId: string, newPosition: number) => void
  onPriorityChange: (jobId: string, priority: JobPriority) => void
}

export function PendingJobsQueue({
  jobs,
  allJobs = [],
  onCancel,
  onRetry,
  onRemove,
  onReorder,
  onPriorityChange
}: PendingJobsQueueProps) {
  const [draggedJob, setDraggedJob] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<number | null>(null)

  const handleDragStart = (e: React.DragEvent, jobId: string) => {
    setDraggedJob(jobId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDropTarget(index)
  }

  const handleDragLeave = () => {
    setDropTarget(null)
  }

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault()
    
    if (!draggedJob) return
    
    const draggedIndex = jobs.findIndex(job => job.id === draggedJob)
    if (draggedIndex === -1 || draggedIndex === targetIndex) return
    
    onReorder(draggedJob, targetIndex)
    setDraggedJob(null)
    setDropTarget(null)
  }

  const handleMoveJob = (jobId: string, direction: 'up' | 'down') => {
    const currentIndex = jobs.findIndex(job => job.id === jobId)
    if (currentIndex === -1) return
    
    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
    if (newIndex < 0 || newIndex >= jobs.length) return
    
    onReorder(jobId, newIndex)
  }

  if (jobs.length === 0) return null

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <List className="h-5 w-5 text-muted-foreground" />
        <h2 className="text-xl font-semibold">Pending Jobs Queue</h2>
        <span className="text-sm text-muted-foreground">({jobs.length})</span>
        <ArrowsVertical className="h-4 w-4 text-muted-foreground ml-2" />
        <span className="text-xs text-muted-foreground">Drag to reorder</span>
      </div>
      
      <div className="space-y-2">
        {jobs.map((job, index) => (
          <div
            key={job.id}
            draggable
            onDragStart={(e) => handleDragStart(e, job.id)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, index)}
            className={`transition-all duration-200 ${
              draggedJob === job.id ? 'opacity-50 scale-95' : ''
            } ${
              dropTarget === index ? 'scale-105 ring-2 ring-primary ring-offset-2' : ''
            }`}
          >
            <div className="relative">
              {dropTarget === index && (
                <div className="absolute -top-1 left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
              
              <JobCard
                job={job}
                onCancel={onCancel}
                onRetry={onRetry}
                onRemove={onRemove}
                onReorder={handleMoveJob}
                onPriorityChange={onPriorityChange}
                canMoveUp={index > 0}
                canMoveDown={index < jobs.length - 1}
                allJobs={allJobs}
              />
              
              {dropTarget === index && (
                <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}