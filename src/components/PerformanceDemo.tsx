import React from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { createJob, JOB_TEMPLATES, Job } from '@/lib/job-utils'
import { PlayCircle, PlusCircle } from '@phosphor-icons/react'

interface PerformanceDemoProps {
  onAddJob: (job: Job) => void
}

export function PerformanceDemo({ onAddJob }: PerformanceDemoProps) {
  const generateSampleJobs = () => {
    // Generate a mix of different job types for performance analysis
    const sampleTemplates = [
      JOB_TEMPLATES.find(t => t.name === 'Process Customer Data'),
      JOB_TEMPLATES.find(t => t.name === 'Send Email Campaign'),
      JOB_TEMPLATES.find(t => t.name === 'Resize Product Images'),
      JOB_TEMPLATES.find(t => t.name === 'Upload Large Files'),
      JOB_TEMPLATES.find(t => t.name === 'Database Backup')
    ].filter(Boolean)
    
    sampleTemplates.forEach((template, index) => {
      if (template) {
        setTimeout(() => {
          const job = createJob(template, undefined, index % 2 === 0 ? 'high' : 'normal')
          onAddJob(job)
        }, index * 500) // Stagger job creation
      }
    })
  }
  
  const generateHighVolumeTest = () => {
    // Generate multiple batches of jobs to test performance under load
    const fastTemplates = JOB_TEMPLATES.filter(t => t.duration < 8000 && !t.isWorkflowTemplate)
    
    for (let batch = 0; batch < 3; batch++) {
      setTimeout(() => {
        fastTemplates.slice(0, 4).forEach((template, index) => {
          setTimeout(() => {
            const job = createJob(template, `Batch ${batch + 1} - ${template.name}`, 'normal')
            onAddJob(job)
          }, index * 200)
        })
      }, batch * 2000)
    }
  }
  
  return (
    <Card className="border-dashed">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <PlayCircle className="h-5 w-5 text-primary" />
          Performance Testing
          <Badge variant="outline">Demo Tools</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Use these tools to generate jobs and test the performance tracking capabilities.
        </p>
        
        <div className="flex flex-wrap gap-3">
          <Button 
            variant="outline" 
            onClick={generateSampleJobs}
            className="flex items-center gap-2"
          >
            <PlusCircle className="h-4 w-4" />
            Generate Sample Jobs
          </Button>
          
          <Button 
            variant="outline" 
            onClick={generateHighVolumeTest}
            className="flex items-center gap-2"
          >
            <PlayCircle className="h-4 w-4" />
            High Volume Test
          </Button>
        </div>
        
        <div className="text-xs text-muted-foreground space-y-1">
          <p>• <strong>Sample Jobs:</strong> Creates 5 different job types to demonstrate basic performance tracking</p>
          <p>• <strong>High Volume Test:</strong> Creates 12 jobs in batches to test throughput and concurrency metrics</p>
        </div>
      </CardContent>
    </Card>
  )
}