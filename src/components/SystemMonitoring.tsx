import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { 
  Cpu, 
  Database, 
  Zap, 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Users,
  Timer,
  TrendingUp,
  Shield
} from '@phosphor-icons/react'

interface Worker {
  id: string
  isActive: boolean
  currentJob?: string
  completedJobs: number
  failedJobs: number
  totalExecutionTime: number
  lastActivity: number
}

interface SystemStats {
  workers: {
    total: number
    active: number
    idle: number
    avgJobsCompleted: number
    avgExecutionTime: number
  }
  circuitBreaker: {
    isOpen: boolean
    failureCount: number
    timeSinceLastFailure: number
  }
  connectionPool: {
    active: number
    idle: number
    max: number
  }
  rateLimiter: {
    requests: number
    window: number
    lastReset: number
  }
  techniques: {
    client: {
      priorityQueue: boolean
      jobBatching: boolean
      adaptiveRetry: boolean
      loadBalancing: boolean
    }
    server: {
      connectionPooling: boolean
      rateLimiting: boolean
      circuitBreaker: boolean
      bulkProcessing: boolean
    }
  }
}

interface SystemMonitoringProps {
  workers: Worker[]
  systemStats: SystemStats
  isSimulationRunning: boolean
}

export function SystemMonitoring({ workers, systemStats, isSimulationRunning }: SystemMonitoringProps) {
  const [realTimeMetrics, setRealTimeMetrics] = useState({
    cpuUsage: 0,
    memoryUsage: 0,
    networkLatency: 0,
    errorRate: 0
  })

  useEffect(() => {
    if (!isSimulationRunning) return

    const interval = setInterval(() => {
      // Simulate real-time metrics based on system activity
      const activeWorkers = systemStats.workers.active
      const totalWorkers = systemStats.workers.total
      
      setRealTimeMetrics({
        cpuUsage: Math.min(90, (activeWorkers / totalWorkers) * 100 + Math.random() * 10),
        memoryUsage: Math.min(85, 30 + (activeWorkers * 15) + Math.random() * 10),
        networkLatency: Math.max(10, 50 + Math.random() * 30 - (systemStats.connectionPool.idle * 2)),
        errorRate: systemStats.circuitBreaker.isOpen ? Math.random() * 20 : Math.random() * 5
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [isSimulationRunning, systemStats])

  const getWorkerEfficiency = (worker: Worker) => {
    const total = worker.completedJobs + worker.failedJobs
    return total > 0 ? (worker.completedJobs / total) * 100 : 0
  }

  const getAvgResponseTime = (worker: Worker) => {
    return worker.completedJobs > 0 ? worker.totalExecutionTime / worker.completedJobs : 0
  }

  const connectionPoolUtilization = systemStats.connectionPool.max > 0 
    ? (systemStats.connectionPool.active / systemStats.connectionPool.max) * 100 
    : 0

  const rateLimitUtilization = systemStats.rateLimiter.window > 0
    ? (systemStats.rateLimiter.requests / systemStats.rateLimiter.window) * 100
    : 0

  return (
    <div className="space-y-6">
      {/* System Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            System Overview
          </CardTitle>
          <CardDescription>
            Real-time monitoring of simulation infrastructure
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">CPU Usage</span>
              </div>
              <div className="space-y-1">
                <Progress value={realTimeMetrics.cpuUsage} className="h-2" />
                <span className="text-xs text-muted-foreground">
                  {realTimeMetrics.cpuUsage.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Memory</span>
              </div>
              <div className="space-y-1">
                <Progress value={realTimeMetrics.memoryUsage} className="h-2" />
                <span className="text-xs text-muted-foreground">
                  {realTimeMetrics.memoryUsage.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Network</span>
              </div>
              <div className="space-y-1">
                <div className="text-lg font-semibold">
                  {realTimeMetrics.networkLatency.toFixed(0)}ms
                </div>
                <span className="text-xs text-muted-foreground">latency</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Error Rate</span>
              </div>
              <div className="space-y-1">
                <div className="text-lg font-semibold">
                  {realTimeMetrics.errorRate.toFixed(1)}%
                </div>
                <span className="text-xs text-muted-foreground">last minute</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Worker Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Worker Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-success">{systemStats.workers.active}</div>
                <div className="text-xs text-muted-foreground">Active</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-muted-foreground">{systemStats.workers.idle}</div>
                <div className="text-xs text-muted-foreground">Idle</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{systemStats.workers.total}</div>
                <div className="text-xs text-muted-foreground">Total</div>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              {workers.map(worker => (
                <div key={worker.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${worker.isActive ? 'bg-success' : 'bg-muted-foreground'}`} />
                    <span className="font-medium">{worker.id}</span>
                    {worker.isActive && worker.currentJob && (
                      <Badge variant="secondary" className="text-xs">
                        {worker.currentJob.slice(0, 8)}...
                      </Badge>
                    )}
                  </div>
                  <div className="text-right space-y-1">
                    <div className="text-sm">
                      {worker.completedJobs} completed / {worker.failedJobs} failed
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {getWorkerEfficiency(worker).toFixed(1)}% efficiency
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Infrastructure Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Infrastructure Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Connection Pool */}
            {systemStats.techniques.server.connectionPooling && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Connection Pool</span>
                  <span className="text-xs text-muted-foreground">
                    {systemStats.connectionPool.active}/{systemStats.connectionPool.max}
                  </span>
                </div>
                <Progress value={connectionPoolUtilization} className="h-2" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Active: {systemStats.connectionPool.active}</span>
                  <span>Idle: {systemStats.connectionPool.idle}</span>
                </div>
              </div>
            )}

            {/* Rate Limiter */}
            {systemStats.techniques.server.rateLimiting && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Rate Limiter</span>
                  <span className="text-xs text-muted-foreground">
                    {systemStats.rateLimiter.requests}/{systemStats.rateLimiter.window}/sec
                  </span>
                </div>
                <Progress value={rateLimitUtilization} className="h-2" />
              </div>
            )}

            {/* Circuit Breaker */}
            {systemStats.techniques.server.circuitBreaker && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Circuit Breaker</span>
                  <div className="flex items-center gap-2">
                    {systemStats.circuitBreaker.isOpen ? (
                      <Badge variant="destructive" className="flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Open
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Closed
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">
                  Failures: {systemStats.circuitBreaker.failureCount} | 
                  Last failure: {Math.round(systemStats.circuitBreaker.timeSinceLastFailure / 1000)}s ago
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Performance Metrics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Performance Metrics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">Avg Jobs/Worker</div>
                <div className="text-2xl font-bold">
                  {systemStats.workers.avgJobsCompleted.toFixed(1)}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">Avg Exec Time</div>
                <div className="text-2xl font-bold">
                  {Math.round(systemStats.workers.avgExecutionTime)}ms
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              {workers.map(worker => (
                <div key={worker.id} className="flex items-center justify-between">
                  <span className="text-sm">{worker.id}</span>
                  <div className="text-right">
                    <div className="text-sm font-medium">
                      {Math.round(getAvgResponseTime(worker))}ms
                    </div>
                    <div className="text-xs text-muted-foreground">
                      avg response
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Active Optimizations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Active Optimizations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="text-sm font-medium mb-2">Client-Side</div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(systemStats.techniques.client)
                    .filter(([_, enabled]) => enabled)
                    .map(([technique]) => (
                      <Badge key={technique} variant="secondary">
                        {technique.replace(/([A-Z])/g, ' $1').toLowerCase()}
                      </Badge>
                    ))}
                  {Object.values(systemStats.techniques.client).every(v => !v) && (
                    <span className="text-sm text-muted-foreground">None active</span>
                  )}
                </div>
              </div>

              <div>
                <div className="text-sm font-medium mb-2">Server-Side</div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(systemStats.techniques.server)
                    .filter(([_, enabled]) => enabled)
                    .map(([technique]) => (
                      <Badge key={technique} variant="secondary">
                        {technique.replace(/([A-Z])/g, ' $1').toLowerCase()}
                      </Badge>
                    ))}
                  {Object.values(systemStats.techniques.server).every(v => !v) && (
                    <span className="text-sm text-muted-foreground">None active</span>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Alerts */}
      {(realTimeMetrics.cpuUsage > 80 || realTimeMetrics.memoryUsage > 75 || systemStats.circuitBreaker.isOpen) && (
        <Card className="border-warning">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-warning">
              <AlertTriangle className="h-5 w-5" />
              Performance Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {realTimeMetrics.cpuUsage > 80 && (
                <div className="flex items-center gap-2 text-sm">
                  <Cpu className="h-4 w-4" />
                  High CPU usage detected ({realTimeMetrics.cpuUsage.toFixed(1)}%)
                </div>
              )}
              {realTimeMetrics.memoryUsage > 75 && (
                <div className="flex items-center gap-2 text-sm">
                  <Database className="h-4 w-4" />
                  High memory usage detected ({realTimeMetrics.memoryUsage.toFixed(1)}%)
                </div>
              )}
              {systemStats.circuitBreaker.isOpen && (
                <div className="flex items-center gap-2 text-sm">
                  <AlertTriangle className="h-4 w-4" />
                  Circuit breaker is open - requests being blocked
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}