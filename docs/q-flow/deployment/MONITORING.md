# Q Flow MCP Server - Monitoring and Observability Guide

## Overview

Comprehensive monitoring and observability setup for Q Flow MCP Server using Prometheus, Grafana, and distributed tracing.

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│  Q MCP      │────>│  Prometheus  │────>│   Grafana   │
│  Metrics    │     │   (TSDB)     │     │ (Dashboards)│
└─────────────┘     └──────────────┘     └─────────────┘
       │
       │            ┌──────────────┐     ┌─────────────┐
       ├───────────>│ Elasticsearch│────>│   Kibana    │
       │            │   (Logs)     │     │   (Search)  │
       │            └──────────────┘     └─────────────┘
       │
       │            ┌──────────────┐     ┌─────────────┐
       └───────────>│    Jaeger    │────>│  Jaeger UI  │
                    │  (Traces)    │     │  (Tracing)  │
                    └──────────────┘     └─────────────┘
```

## Metrics Collection

### Application Metrics

Q Flow MCP exposes metrics at `/metrics` endpoint in Prometheus format.

#### Key Metrics

**HTTP Metrics**:
- `http_requests_total` - Total HTTP requests by method, status
- `http_request_duration_seconds` - Request latency histogram
- `http_request_size_bytes` - Request size histogram
- `http_response_size_bytes` - Response size histogram

**Swarm Metrics**:
- `swarm_active_count` - Number of active swarms
- `swarm_coordination_errors_total` - Coordination failures
- `swarm_task_duration_seconds` - Task execution time

**Agent Metrics**:
- `agent_active_count` - Number of active agents
- `agent_spawn_total` - Total agents spawned
- `agent_spawn_failures_total` - Failed agent spawns
- `agent_task_duration_seconds` - Agent task execution time

**Memory Metrics**:
- `memory_operations_total` - Memory operations by type
- `memory_size_bytes` - Total memory usage
- `memory_query_duration_seconds` - Memory query latency

**Neural Metrics**:
- `neural_training_total` - Training sessions
- `neural_training_duration_seconds` - Training duration
- `neural_training_failures_total` - Failed training sessions
- `neural_inference_total` - Inference requests

**Database Metrics**:
- `database_connection_pool_active` - Active connections
- `database_connection_pool_idle` - Idle connections
- `database_query_duration_seconds` - Query latency
- `database_errors_total` - Database errors

### Custom Metrics

Add custom metrics in your code:

```typescript
import { metrics } from '@q-flow/monitoring';

// Counter
metrics.counter('custom_operations_total', {
  help: 'Total custom operations',
  labelNames: ['operation', 'status']
}).inc({ operation: 'task', status: 'success' });

// Gauge
metrics.gauge('custom_queue_size', {
  help: 'Current queue size'
}).set(42);

// Histogram
metrics.histogram('custom_duration_seconds', {
  help: 'Operation duration',
  buckets: [0.1, 0.5, 1, 2, 5]
}).observe(1.2);

// Summary
metrics.summary('custom_response_time', {
  help: 'Response time summary',
  percentiles: [0.5, 0.9, 0.95, 0.99]
}).observe(0.8);
```

## Prometheus Setup

### Configuration

The Prometheus configuration is in `/Users/b/src/coollyninja/q-flow/monitoring/q-mcp/prometheus.yml`.

### Querying Metrics

```promql
# Request rate
rate(http_requests_total{job="q-mcp"}[5m])

# Error rate
sum(rate(http_requests_total{status=~"5..", job="q-mcp"}[5m])) /
sum(rate(http_requests_total{job="q-mcp"}[5m]))

# 95th percentile latency
histogram_quantile(0.95,
  rate(http_request_duration_seconds_bucket{job="q-mcp"}[5m])
)

# Active swarms
swarm_active_count

# Memory usage
process_resident_memory_bytes / 1024 / 1024

# CPU usage
rate(process_cpu_seconds_total[5m]) * 100
```

## Grafana Dashboards

### Pre-built Dashboard

Import the dashboard from `/Users/b/src/coollyninja/q-flow/monitoring/q-mcp/grafana-dashboard.json`.

### Dashboard Panels

1. **Request Rate** - HTTP requests per second
2. **Response Time** - Latency percentiles (p50, p95, p99)
3. **Error Rate** - 4xx and 5xx errors
4. **Active Swarms** - Current swarm count
5. **Active Agents** - Current agent count
6. **Memory Usage** - Application memory consumption
7. **CPU Usage** - CPU utilization
8. **Database Connections** - Connection pool stats
9. **Task Duration** - Task execution time
10. **Neural Training** - Training activity

### Creating Custom Panels

1. Navigate to Grafana UI: `http://localhost:3001`
2. Login (default: admin/admin)
3. Create new panel with PromQL query:

```promql
# Request rate by endpoint
sum by (path) (rate(http_requests_total{job="q-mcp"}[5m]))
```

## Alerting

### Alert Rules

Alerts are defined in `/Users/b/src/coollyninja/q-flow/monitoring/q-mcp/alerts.yml`.

### Key Alerts

**Critical Alerts**:
- `QMCPServiceDown` - Service unavailable
- `SwarmCoordinationFailure` - Swarm coordination errors
- `DatabaseConnectionPoolExhausted` - No available connections

**Warning Alerts**:
- `QMCPHighErrorRate` - Error rate > 5%
- `QMCPHighLatency` - P95 latency > 1s
- `QMCPHighMemoryUsage` - Memory usage > 90%

### Alert Notification

Configure Alertmanager:

```yaml
# alertmanager.yml
global:
  resolve_timeout: 5m

route:
  group_by: ['alertname', 'cluster']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 12h
  receiver: 'default'
  routes:
  - match:
      severity: critical
    receiver: 'pagerduty'
  - match:
      severity: warning
    receiver: 'slack'

receivers:
- name: 'default'
  email_configs:
  - to: 'ops@example.com'
    from: 'alertmanager@example.com'
    smarthost: 'smtp.example.com:587'

- name: 'slack'
  slack_configs:
  - api_url: 'https://hooks.slack.com/services/YOUR/WEBHOOK/URL'
    channel: '#alerts'
    title: 'Q Flow Alert: {{ .GroupLabels.alertname }}'
    text: '{{ range .Alerts }}{{ .Annotations.description }}{{ end }}'

- name: 'pagerduty'
  pagerduty_configs:
  - service_key: 'YOUR_PAGERDUTY_KEY'
    description: '{{ .GroupLabels.alertname }}'
```

## Logging

### Structured Logging

Q Flow uses structured JSON logging:

```json
{
  "timestamp": "2025-10-28T12:34:56.789Z",
  "level": "info",
  "service": "q-mcp",
  "correlationId": "abc-123-def",
  "message": "Swarm initialized",
  "swarmId": "swarm-12345",
  "topology": "mesh",
  "agentCount": 5
}
```

### Log Levels

- `error` - Errors requiring attention
- `warn` - Warning conditions
- `info` - Informational messages
- `debug` - Detailed debugging information

### Log Aggregation

#### Elasticsearch + Kibana

```bash
# Start Elasticsearch and Kibana
docker-compose -f docker/logging/docker-compose.yml up -d

# Configure Fluent Bit to ship logs
kubectl apply -f monitoring/q-mcp/logging.yml
```

Access Kibana: `http://localhost:5601`

Create index pattern: `q-flow-logs-*`

#### CloudWatch Logs

```typescript
// Configure CloudWatch logging
import { CloudWatchLogger } from '@aws/cloudwatch-logger';

const logger = new CloudWatchLogger({
  logGroupName: '/aws/q-flow/production',
  logStreamName: `q-mcp-${hostname}`,
  region: 'us-east-1'
});
```

### Useful Log Queries

**Kibana/Elasticsearch**:

```
# Find errors in last hour
level:error AND timestamp:[now-1h TO now]

# Search by correlation ID
correlationId:"abc-123-def"

# Swarm coordination failures
message:"coordination failed" AND swarmId:*

# Slow requests
http.duration_ms:>1000
```

## Distributed Tracing

### Jaeger Setup

```bash
# Deploy Jaeger all-in-one
docker run -d --name jaeger \
  -p 5775:5775/udp \
  -p 6831:6831/udp \
  -p 6832:6832/udp \
  -p 5778:5778 \
  -p 16686:16686 \
  -p 14268:14268 \
  -p 14250:14250 \
  jaegertracing/all-in-one:latest
```

Access Jaeger UI: `http://localhost:16686`

### OpenTelemetry Integration

```typescript
// Initialize tracing
import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
import { JaegerExporter } from '@opentelemetry/exporter-jaeger';

const provider = new NodeTracerProvider();
const exporter = new JaegerExporter({
  serviceName: 'q-mcp',
  endpoint: 'http://localhost:14268/api/traces'
});

provider.addSpanProcessor(new BatchSpanProcessor(exporter));
provider.register();

// Create spans
import { trace } from '@opentelemetry/api';

const tracer = trace.getTracer('q-mcp');
const span = tracer.startSpan('swarm.initialize');
try {
  // Your code here
  span.setAttributes({
    'swarm.id': swarmId,
    'swarm.topology': topology,
    'agent.count': agentCount
  });
} finally {
  span.end();
}
```

### Trace Visualization

View traces in Jaeger UI to:
- Identify bottlenecks
- Debug distributed transactions
- Analyze service dependencies
- Track request flow across services

## Performance Monitoring

### Application Performance Monitoring (APM)

#### New Relic

```typescript
// newrelic.js
exports.config = {
  app_name: ['Q Flow MCP'],
  license_key: 'YOUR_LICENSE_KEY',
  logging: {
    level: 'info'
  },
  distributed_tracing: {
    enabled: true
  }
};

// Load at app start
require('newrelic');
```

#### Datadog

```typescript
// Initialize Datadog APM
const tracer = require('dd-trace').init({
  service: 'q-mcp',
  env: 'production',
  version: '2.0.0',
  logInjection: true
});
```

### Real User Monitoring (RUM)

Track client-side performance:

```html
<!-- Add to client HTML -->
<script>
  window.qFlowRUM = {
    apiKey: 'YOUR_RUM_KEY',
    applicationId: 'q-mcp',
    version: '2.0.0',
    sampleRate: 100
  };
</script>
<script src="https://cdn.q-flow.com/rum.js"></script>
```

## Health Checks

### Liveness Probe

```yaml
livenessProbe:
  httpGet:
    path: /health
    port: 3000
  initialDelaySeconds: 30
  periodSeconds: 10
  timeoutSeconds: 3
  failureThreshold: 3
```

### Readiness Probe

```yaml
readinessProbe:
  httpGet:
    path: /ready
    port: 3000
  initialDelaySeconds: 10
  periodSeconds: 5
  timeoutSeconds: 3
  failureThreshold: 3
```

### Health Check Endpoint

```typescript
// GET /health
{
  "status": "healthy",
  "uptime": 86400,
  "timestamp": "2025-10-28T12:34:56.789Z",
  "checks": {
    "database": {
      "status": "healthy",
      "latency": 5
    },
    "redis": {
      "status": "healthy",
      "latency": 2
    },
    "memory": {
      "status": "healthy",
      "used": 268435456,
      "total": 2147483648
    }
  }
}
```

## Monitoring Best Practices

1. **Use Labels Wisely** - Don't create high-cardinality labels
2. **Set Appropriate Retention** - Balance storage vs. history
3. **Alert on Symptoms** - Not causes (SLI-based alerting)
4. **Use Dashboards for Humans** - Clear, actionable visualizations
5. **Correlate Metrics/Logs/Traces** - Use correlation IDs
6. **Monitor the Monitoring** - Ensure observability stack is healthy

## Troubleshooting Monitoring

### Prometheus Not Scraping

```bash
# Check targets
curl http://localhost:9090/targets

# Check ServiceMonitor
kubectl get servicemonitor -n q-flow

# Check pod annotations
kubectl get pod <pod-name> -n q-flow -o yaml | grep prometheus
```

### High Cardinality Issues

```promql
# Find high cardinality metrics
topk(10, count by (__name__)({__name__=~".+"}))

# Check label cardinality
count by (label_name) (metric_name)
```

### Missing Logs

```bash
# Check Fluent Bit status
kubectl logs daemonset/fluent-bit -n q-flow

# Test log generation
kubectl exec <pod-name> -n q-flow -- sh -c 'echo "test log" >> /app/logs/q-mcp.log'
```

## Next Steps

- [Troubleshooting Guide](TROUBLESHOOTING.md)
- [Performance Optimization](../performance/OPTIMIZATION.md)
- [Security Best Practices](../security/BEST_PRACTICES.md)
