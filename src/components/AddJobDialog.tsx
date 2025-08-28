import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { JOB_TEMPLATES, JobTemplate, createJob } from '@/lib/job-utils'
import { Plus } from '@phosphor-icons/react'

interface AddJobDialogProps {
  onAddJob: (job: any) => void
}

export function AddJobDialog({ onAddJob }: AddJobDialogProps) {
  const [open, setOpen] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<JobTemplate | null>(null)
  const [customName, setCustomName] = useState('')
  const [customDuration, setCustomDuration] = useState('5000')

  const handleQuickAdd = (template: JobTemplate) => {
    const job = createJob(template)
    onAddJob(job)
  }

  const handleCustomAdd = () => {
    if (!selectedTemplate) return
    
    const template = {
      ...selectedTemplate,
      duration: parseInt(customDuration) || 5000
    }
    
    const job = createJob(template, customName || template.name)
    onAddJob(job)
    
    setSelectedTemplate(null)
    setCustomName('')
    setCustomDuration('5000')
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Job
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Background Job</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-medium mb-3">Quick Add Templates</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {JOB_TEMPLATES.map((template) => (
                <Card 
                  key={template.name} 
                  className="cursor-pointer transition-colors hover:bg-muted/50"
                  onClick={() => handleQuickAdd(template)}
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{template.name}</CardTitle>
                    <CardDescription className="text-xs">
                      {(template.duration / 1000).toFixed(1)}s • {(template.failureRate * 100).toFixed(0)}% failure rate
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
          
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium mb-4">Custom Job</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="template">Job Template</Label>
                <Select onValueChange={(value) => {
                  const template = JOB_TEMPLATES.find(t => t.name === value)
                  setSelectedTemplate(template || null)
                }}>
                  <SelectTrigger id="template">
                    <SelectValue placeholder="Select a job template" />
                  </SelectTrigger>
                  <SelectContent>
                    {JOB_TEMPLATES.map((template) => (
                      <SelectItem key={template.name} value={template.name}>
                        {template.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {selectedTemplate && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="name">Custom Name (optional)</Label>
                    <Input
                      id="name"
                      placeholder={selectedTemplate.name}
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="duration">Duration (milliseconds)</Label>
                    <Input
                      id="duration"
                      type="number"
                      min="1000"
                      max="60000"
                      step="1000"
                      value={customDuration}
                      onChange={(e) => setCustomDuration(e.target.value)}
                    />
                  </div>
                  
                  <Button onClick={handleCustomAdd} className="w-full">
                    Create Custom Job
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}