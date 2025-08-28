import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Job, getStatusColor } from '@/lib/job-utils'
import { GitBranch, ArrowRight } from '@phosphor-icons/react'

interface DependencyGraphProps {
  jobs: Job[]
}

interface GraphNode {
  id: string
  job: Job
  level: number
  x: number
  y: number
  dependencies: string[]
  dependents: string[]
}

interface GraphEdge {
  from: string
  to: string
  fromX: number
  fromY: number
  toX: number
  toY: number
}

export function DependencyGraph({ jobs }: DependencyGraphProps) {
  const { nodes, edges, maxLevel } = useMemo(() => {
    // Filter individual jobs only (no workflow jobs)
    const individualJobs = jobs.filter(job => !job.workflowId && (job.dependencies?.length || job.dependents?.length))
    
    if (individualJobs.length === 0) {
      return { nodes: [], edges: [], maxLevel: 0 }
    }

    // Calculate dependency levels
    const levelMap = new Map<string, number>()
    const visited = new Set<string>()
    
    const calculateLevel = (jobId: string): number => {
      if (visited.has(jobId)) return levelMap.get(jobId) || 0
      visited.add(jobId)
      
      const job = individualJobs.find(j => j.id === jobId)
      if (!job || !job.dependencies || job.dependencies.length === 0) {
        levelMap.set(jobId, 0)
        return 0
      }
      
      const maxDepLevel = Math.max(...job.dependencies.map(depId => calculateLevel(depId)))
      const level = maxDepLevel + 1
      levelMap.set(jobId, level)
      return level
    }
    
    // Calculate levels for all jobs
    individualJobs.forEach(job => calculateLevel(job.id))
    
    const maxLevel = Math.max(...Array.from(levelMap.values()))
    
    // Group jobs by level
    const levelGroups = new Map<number, Job[]>()
    for (let i = 0; i <= maxLevel; i++) {
      levelGroups.set(i, [])
    }
    
    individualJobs.forEach(job => {
      const level = levelMap.get(job.id) || 0
      levelGroups.get(level)?.push(job)
    })
    
    // Position nodes
    const nodeWidth = 200
    const nodeHeight = 60
    const levelSpacing = 250
    const nodeSpacing = 80
    
    const nodes: GraphNode[] = []
    
    levelGroups.forEach((jobsInLevel, level) => {
      const startY = -(jobsInLevel.length - 1) * (nodeHeight + nodeSpacing) / 2
      
      jobsInLevel.forEach((job, index) => {
        nodes.push({
          id: job.id,
          job,
          level,
          x: level * levelSpacing,
          y: startY + index * (nodeHeight + nodeSpacing),
          dependencies: job.dependencies || [],
          dependents: job.dependents || []
        })
      })
    })
    
    // Create edges
    const edges: GraphEdge[] = []
    nodes.forEach(node => {
      node.dependencies.forEach(depId => {
        const depNode = nodes.find(n => n.id === depId)
        if (depNode) {
          edges.push({
            from: depNode.id,
            to: node.id,
            fromX: depNode.x + nodeWidth,
            fromY: depNode.y + nodeHeight / 2,
            toX: node.x,
            toY: node.y + nodeHeight / 2
          })
        }
      })
    })
    
    return { nodes, edges, maxLevel }
  }, [jobs])

  if (nodes.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5" />
            Dependency Graph
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <GitBranch className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No job dependencies to visualize</p>
            <p className="text-sm">Add dependencies between jobs to see the execution graph</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const svgWidth = Math.max(800, (maxLevel + 1) * 250)
  const svgHeight = Math.max(400, Math.max(...nodes.map(n => Math.abs(n.y))) * 2 + 200)
  const viewBoxX = -50
  const viewBoxY = -svgHeight / 2
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <GitBranch className="h-5 w-5" />
          Dependency Graph ({nodes.length} jobs)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <svg 
            width={svgWidth} 
            height={svgHeight}
            viewBox={`${viewBoxX} ${viewBoxY} ${svgWidth} ${svgHeight}`}
            className="border rounded"
          >
            {/* Grid lines */}
            <defs>
              <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.1"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
            
            {/* Edges */}
            <g className="text-muted-foreground">
              {edges.map((edge, index) => (
                <g key={index}>
                  <path
                    d={`M ${edge.fromX} ${edge.fromY} L ${edge.toX} ${edge.toY}`}
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeDasharray="5,5"
                    fill="none"
                    opacity="0.6"
                  />
                  <polygon
                    points={`${edge.toX-8},${edge.toY-4} ${edge.toX-8},${edge.toY+4} ${edge.toX},${edge.toY}`}
                    fill="currentColor"
                    opacity="0.6"
                  />
                </g>
              ))}
            </g>
            
            {/* Nodes */}
            {nodes.map(node => (
              <g key={node.id}>
                <foreignObject
                  x={node.x}
                  y={node.y}
                  width="180"
                  height="60"
                >
                  <div className="w-full h-full">
                    <div className={`
                      w-full h-full p-2 rounded border-2 bg-card text-card-foreground
                      ${node.job.status === 'running' ? 'border-info shadow-lg' : 
                        node.job.status === 'completed' ? 'border-success' :
                        node.job.status === 'failed' ? 'border-destructive' :
                        node.job.status === 'cancelled' ? 'border-warning' :
                        'border-border'}
                    `}>
                      <div className="flex items-start justify-between h-full">
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium truncate mb-1">
                            {node.job.name}
                          </div>
                          <div className="flex items-center gap-1">
                            <Badge className={`${getStatusColor(node.job.status)} text-xs px-1 py-0`}>
                              {node.job.status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </foreignObject>
              </g>
            ))}
            
            {/* Level labels */}
            {Array.from({ length: maxLevel + 1 }, (_, level) => (
              <text
                key={level}
                x={level * 250 + 90}
                y={viewBoxY + 20}
                textAnchor="middle"
                className="fill-muted-foreground text-xs font-medium"
              >
                Level {level}
              </text>
            ))}
          </svg>
        </div>
        
        <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-current opacity-60" style={{ borderTop: '2px dashed' }} />
            <span>Dependency</span>
          </div>
          <div className="flex items-center gap-2">
            <ArrowRight className="h-3 w-3" />
            <span>Execution flow</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}