import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  JOB_TEMPLATES, 
  createWorkflowFromTemplate, 
  Workflow,
  JobTemplate 
} from '@/lib/job-utils'
import { Plus, Workflow as WorkflowIcon } from '@phosphor-icons/react'
import * as Icons from '@phosphor-icons/react'

interface AddWorkflowDialogProps {
  onAddWorkflow: (workflow: Workflow) => void
}

export function AddWorkflowDialog({ onAddWorkflow }: AddWorkflowDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<JobTemplate | null>(null)
  const [customName, setCustomName] = useState('')

  const workflowTemplates = JOB_TEMPLATES.filter(template => template.isWorkflowTemplate)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTemplate) return

    try {
      const workflow = createWorkflowFromTemplate(
        selectedTemplate,
        customName.trim() || undefined
      )
      
      onAddWorkflow(workflow)
      setIsOpen(false)
      setSelectedTemplate(null)
      setCustomName('')
    } catch (error) {
      console.error('Failed to create workflow:', error)
    }
  }

  const renderIcon = (iconName: string) => {
    const IconComponent = (Icons as any)[iconName]
    return IconComponent ? <IconComponent className="h-8 w-8" /> : <WorkflowIcon className="h-8 w-8" />
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Workflow
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WorkflowIcon className="h-5 w-5" />
            Create New Workflow
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Template Selection */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Choose Workflow Template</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {workflowTemplates.map((template) => (
                <Card
                  key={template.name}
                  className={`cursor-pointer transition-all ${
                    selectedTemplate?.name === template.name
                      ? 'ring-2 ring-primary shadow-md'
                      : 'hover:shadow-sm'
                  }`}
                  onClick={() => setSelectedTemplate(template)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start gap-3">
                      <div className="text-primary">
                        {renderIcon(template.icon)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base">{template.name}</CardTitle>
                        <CardDescription className="text-sm mt-1">
                          {template.description}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-3">
                      <Badge variant="secondary">{template.category}</Badge>
                      
                      {template.workflowSteps && (
                        <div className="space-y-2">
                          <div className="text-sm font-medium text-muted-foreground">
                            Steps ({template.workflowSteps.length}):
                          </div>
                          <div className="space-y-1">
                            {template.workflowSteps.slice(0, 3).map((step, index) => (
                              <div key={index} className="flex items-center gap-2 text-sm">
                                <span className="w-5 h-5 rounded-full bg-muted text-muted-foreground text-xs flex items-center justify-center font-mono">
                                  {index + 1}
                                </span>
                                <span className="truncate">{step.name}</span>
                              </div>
                            ))}
                            {template.workflowSteps.length > 3 && (
                              <div className="text-xs text-muted-foreground pl-7">
                                +{template.workflowSteps.length - 3} more steps
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Custom Name Input */}
          {selectedTemplate && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Workflow Details</h3>
              <div className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="workflow-name">Custom Name (optional)</Label>
                  <Input
                    id="workflow-name"
                    placeholder={selectedTemplate.name}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                  />
                </div>

                {/* Workflow Preview */}
                <div className="p-4 border rounded-lg bg-muted/50">
                  <h4 className="font-medium mb-3">Workflow Preview</h4>
                  <div className="space-y-2">
                    {selectedTemplate.workflowSteps?.map((step, index) => (
                      <div key={index} className="flex items-center gap-3 p-2 bg-background rounded">
                        <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-mono">
                          {index + 1}
                        </span>
                        <div className="flex-1">
                          <div className="font-medium text-sm">{step.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {step.type} • {(step.duration / 1000).toFixed(1)}s
                            {step.dependencies && step.dependencies.length > 0 && (
                              <span> • depends on: {step.dependencies.map(d => d + 1).join(', ')}</span>
                            )}
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {step.failureRate ? `${(step.failureRate * 100).toFixed(0)}% fail` : '0% fail'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!selectedTemplate}>
              Create Workflow
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}