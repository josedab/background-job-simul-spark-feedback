import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  JOB_TEMPLATES, 
  JobTemplate, 
  createJob, 
  JobPriority, 
  getPriorityColor, 
  getPriorityLabel,
  getBehaviorColor,
  getBehaviorLabel,
  getTemplateCategories
} from '@/lib/job-utils'
import { 
  Plus, 
  Database, 
  Funnel, 
  ChartBar, 
  Upload, 
  VideoCamera, 
  Files, 
  Envelope, 
  ChatCircle, 
  Bell, 
  Image, 
  Squares, 
  Sparkle, 
  Archive, 
  Heart 
} from '@phosphor-icons/react'

const iconMap = {
  Database, Funnel, ChartBar, Upload, VideoCamera, Files,
  Envelope, ChatCircle, Bell, Image, Squares, Sparkle,
  Archive, Heart
} as const

interface AddJobDialogProps {
  onAddJob: (job: any) => void
}

export function AddJobDialog({ onAddJob }: AddJobDialogProps) {
  const [open, setOpen] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<JobTemplate | null>(null)
  const [customName, setCustomName] = useState('')
  const [customDuration, setCustomDuration] = useState('5000')
  const [priority, setPriority] = useState<JobPriority>('normal')
  const [activeCategory, setActiveCategory] = useState<string>(getTemplateCategories()[0])

  const handleQuickAdd = (template: JobTemplate) => {
    const job = createJob(template, undefined, priority)
    onAddJob(job)
  }

  const handleCustomAdd = () => {
    if (!selectedTemplate) return
    
    const template = {
      ...selectedTemplate,
      duration: parseInt(customDuration) || 5000
    }
    
    const job = createJob(template, customName || template.name, priority)
    onAddJob(job)
    
    setSelectedTemplate(null)
    setCustomName('')
    setCustomDuration('5000')
    setPriority('normal')
    setOpen(false)
  }

  const priorities: JobPriority[] = ['low', 'normal', 'high', 'urgent']
  const categories = getTemplateCategories()

  const getTemplateIcon = (iconName: string) => {
    const IconComponent = iconMap[iconName as keyof typeof iconMap]
    return IconComponent ? <IconComponent className="h-5 w-5" /> : <Database className="h-5 w-5" />
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Job
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Background Job</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="space-y-3">
            <Label>Job Priority</Label>
            <div className="flex flex-wrap gap-2">
              {priorities.map((p) => (
                <button
                  key={p}
                  onClick={() => setPriority(p)}
                  className={`rounded-md transition-colors ${
                    priority === p 
                      ? 'ring-2 ring-ring ring-offset-2' 
                      : ''
                  }`}
                >
                  <Badge className={getPriorityColor(p)}>
                    {getPriorityLabel(p)}
                  </Badge>
                </button>
              ))}
            </div>
          </div>
          
          <div>
            <h3 className="text-lg font-medium mb-3">Job Templates</h3>
            <Tabs value={activeCategory} onValueChange={setActiveCategory}>
              <TabsList className="grid grid-cols-5 w-full">
                {categories.map((category) => (
                  <TabsTrigger key={category} value={category} className="text-xs">
                    {category.split(' ')[0]}
                  </TabsTrigger>
                ))}
              </TabsList>
              
              {categories.map((category) => (
                <TabsContent key={category} value={category} className="mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {JOB_TEMPLATES.filter(t => t.category === category && !t.isWorkflowTemplate).map((template) => (
                      <Card 
                        key={template.name} 
                        className="cursor-pointer transition-all hover:bg-muted/50 hover:shadow-md"
                        onClick={() => handleQuickAdd(template)}
                      >
                        <CardHeader className="pb-3">
                          <div className="flex items-start gap-3">
                            <div className="text-muted-foreground">
                              {getTemplateIcon(template.icon)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <CardTitle className="text-sm font-medium">{template.name}</CardTitle>
                              <CardDescription className="text-xs mt-1 line-clamp-2">
                                {template.description}
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">
                                {(template.duration / 1000).toFixed(1)}s
                              </span>
                              <span className="text-muted-foreground">•</span>
                              <span className="text-destructive">
                                {(template.failureRate * 100).toFixed(0)}% fail
                              </span>
                            </div>
                            {template.behavior && (
                              <Badge 
                                variant="outline" 
                                className={`${getBehaviorColor(template.behavior)} text-xs px-1.5 py-0.5`}
                              >
                                {getBehaviorLabel(template.behavior)}
                              </Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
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
                    {categories.map((category) => (
                      <div key={category}>
                        <div className="px-2 py-1.5 text-sm font-medium text-muted-foreground">
                          {category}
                        </div>
                        {JOB_TEMPLATES.filter(t => t.category === category && !t.isWorkflowTemplate).map((template) => (
                          <SelectItem key={template.name} value={template.name}>
                            <div className="flex items-center gap-2">
                              {getTemplateIcon(template.icon)}
                              <span>{template.name}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {selectedTemplate && (
                <>
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      {getTemplateIcon(selectedTemplate.icon)}
                      <span className="font-medium">{selectedTemplate.name}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{selectedTemplate.description}</p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">
                        {(selectedTemplate.duration / 1000).toFixed(1)}s duration
                      </Badge>
                      <Badge variant="destructive" className="bg-destructive/10 text-destructive hover:bg-destructive/20">
                        {(selectedTemplate.failureRate * 100).toFixed(0)}% failure rate
                      </Badge>
                      {selectedTemplate.behavior && (
                        <Badge className={getBehaviorColor(selectedTemplate.behavior)}>
                          {getBehaviorLabel(selectedTemplate.behavior)}
                        </Badge>
                      )}
                    </div>
                  </div>
                  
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