# Q Flow MCP Server - Deployment Infrastructure

## Overview

Complete deployment infrastructure for Q Flow MCP Server, including configurations for Amazon Q Developer, containerization, CI/CD pipelines, Kubernetes orchestration, and comprehensive monitoring.

## What's Included

### 1. Amazon Q Developer Configurations (`/config/q-developer/`)

- **stdio.json** - Local development with STDIO transport
- **http.json** - Team collaboration with HTTP transport
- **oauth.json** - OAuth 2.0/AWS Cognito authentication
- **permissions.json** - Tool permission management

### 2. Docker Deployment (`/docker/q-mcp/`)

- **Dockerfile** - Multi-stage production build
- **docker-compose.yml** - Local development environment
- **docker-compose.prod.yml** - Production deployment with PostgreSQL, Redis, Nginx
- **.dockerignore** - Build optimization

### 3. CI/CD Pipelines (`/.github/workflows/`)

- **q-mcp-test.yml** - Automated testing on pull requests
- **q-mcp-build.yml** - Build and publish to npm/Docker registry
- **q-mcp-deploy.yml** - Automated deployment to staging/production
- **q-mcp-security.yml** - Security scanning (SAST, dependency, container, secrets)

### 4. Kubernetes Manifests (`/k8s/q-mcp/`)

- **deployment.yaml** - Blue-green deployment configuration
- **service.yaml** - Service exposure (LoadBalancer, ClusterIP, headless)
- **ingress.yaml** - HTTPS ingress with cert-manager
- **configmap.yaml** - Application and nginx configuration
- **secret.yaml** - Secrets management templates (External Secrets, Sealed Secrets)

### 5. Monitoring Setup (`/monitoring/q-mcp/`)

- **prometheus.yml** - Metrics collection configuration
- **alerts.yml** - Alert rules for critical conditions
- **grafana-dashboard.json** - Pre-built Grafana dashboard
- **logging.yml** - Structured logging with Fluent Bit

### 6. Documentation (`/docs/q-flow/deployment/`)

- **STDIO_DEPLOYMENT.md** - Local development guide
- **HTTP_DEPLOYMENT.md** - Team/HTTP server deployment
- **KUBERNETES_DEPLOYMENT.md** - Enterprise Kubernetes deployment
- **MONITORING.md** - Observability and monitoring guide
- **TROUBLESHOOTING.md** - Common issues and solutions

## Quick Start

### Local Development (STDIO)

```bash
# Build Q Flow
npm install
npm run build

# Configure Amazon Q Developer
cp config/q-developer/stdio.json ~/.aws/amazon-q/mcp-config.json

# Update path in config to point to your installation
# Restart IDE
```

See: [STDIO_DEPLOYMENT.md](STDIO_DEPLOYMENT.md)

### Team Deployment (HTTP)

```bash
# Using Docker Compose
docker-compose -f docker/q-mcp/docker-compose.prod.yml up -d

# Check health
curl http://localhost:3000/health

# Configure Amazon Q Developer
cp config/q-developer/http.json ~/.aws/amazon-q/mcp-config.json
```

See: [HTTP_DEPLOYMENT.md](HTTP_DEPLOYMENT.md)

### Enterprise Deployment (Kubernetes)

```bash
# Create namespace
kubectl create namespace q-flow

# Deploy infrastructure
kubectl apply -f k8s/q-mcp/

# Check status
kubectl get pods -n q-flow
kubectl get svc -n q-flow
```

See: [KUBERNETES_DEPLOYMENT.md](KUBERNETES_DEPLOYMENT.md)

## Deployment Modes Comparison

| Feature | STDIO | HTTP | Kubernetes |
|---------|-------|------|------------|
| **Use Case** | Local development | Team collaboration | Enterprise production |
| **Complexity** | Low | Medium | High |
| **Scalability** | Single instance | Manual scaling | Auto-scaling |
| **High Availability** | No | Limited | Yes |
| **Monitoring** | Basic logs | Metrics + Logs | Full observability |
| **Security** | Local only | API keys, OAuth | RBAC, Network policies |
| **Cost** | Free | Low | Medium-High |

## Architecture

### STDIO Mode
```
┌─────────────────┐
│  Amazon Q       │
│  Developer IDE  │
└────────┬────────┘
         │ STDIO
┌────────▼────────┐
│  Q Flow MCP     │
│  Local Process  │
└────────┬────────┘
         │
   ┌─────▼─────┐
   │  SQLite   │
   └───────────┘
```

### HTTP Mode
```
┌─────────────┐      HTTPS       ┌──────────────┐
│  Amazon Q   │─────────────────>│    Nginx     │
│  Developer  │                  │ (Reverse     │
└─────────────┘                  │  Proxy)      │
                                 └──────┬───────┘
                                        │
                                 ┌──────▼───────┐
                                 │  Q Flow MCP  │
                                 │  HTTP Server │
                                 └──────┬───────┘
                                        │
                           ┌────────────┴────────────┐
                           │                         │
                    ┌──────▼──────┐          ┌──────▼──────┐
                    │ PostgreSQL  │          │    Redis    │
                    └─────────────┘          └─────────────┘
```

### Kubernetes Mode
```
                    ┌─────────────────┐
                    │  Load Balancer  │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │   Ingress       │
                    │   Controller    │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              │         Service             │
              │      (Blue/Green)           │
              └──────────────┬──────────────┘
                             │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
    ┌────▼────┐         ┌────▼────┐        ┌────▼────┐
    │ Q MCP 1 │         │ Q MCP 2 │        │ Q MCP 3 │
    └────┬────┘         └────┬────┘        └────┬────┘
         │                   │                   │
         └───────────────────┼───────────────────┘
                             │
              ┌──────────────┴──────────────┐
              │                             │
         ┌────▼────┐                   ┌────▼────┐
         │Postgres │                   │  Redis  │
         │StatefulSet                  │ Cluster │
         └─────────┘                   └─────────┘
              │                             │
         ┌────▼────┐                   ┌────▼────┐
         │ Volume  │                   │ Volume  │
         └─────────┘                   └─────────┘
```

## CI/CD Pipeline Flow

```
┌──────────────┐
│  Git Push    │
└──────┬───────┘
       │
       ▼
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Lint &     │────>│    Build     │────>│   Security   │
│   Test       │     │   & Publish  │     │    Scan      │
└──────────────┘     └──────┬───────┘     └──────────────┘
                             │
                             ▼
                     ┌──────────────┐
                     │   Deploy     │
                     │   Staging    │
                     └──────┬───────┘
                             │
                     ┌───────▼───────┐
                     │  Smoke Tests  │
                     └───────┬───────┘
                             │
                     ┌───────▼───────┐
                     │   Deploy      │
                     │  Production   │
                     │ (Blue-Green)  │
                     └───────────────┘
```

## Monitoring Stack

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│  Q MCP      │────>│  Prometheus  │────>│   Grafana   │
│  /metrics   │     │   (TSDB)     │     │ (Dashboards)│
└─────────────┘     └──────────────┘     └─────────────┘
       │
       │            ┌──────────────┐     ┌─────────────┐
       ├───────────>│Elasticsearch │────>│   Kibana    │
       │            │   (Logs)     │     │   (Search)  │
       │            └──────────────┘     └─────────────┘
       │
       │            ┌──────────────┐     ┌─────────────┐
       └───────────>│AlertManager  │────>│   Slack     │
                    │   (Alerts)   │     │  PagerDuty  │
                    └──────────────┘     └─────────────┘
```

## Key Features

### Security
- Multi-layer security scanning (SAST, dependency, container, secrets)
- Network policies for pod-to-pod communication
- RBAC with service accounts
- Secrets management (External Secrets, Sealed Secrets)
- TLS/SSL with automatic certificate management
- Rate limiting and DDoS protection

### High Availability
- Blue-green deployments for zero-downtime updates
- Horizontal Pod Autoscaling (HPA)
- Multi-replica deployments with anti-affinity
- Health checks (liveness, readiness, startup probes)
- Circuit breakers and graceful degradation

### Observability
- Prometheus metrics collection
- Grafana dashboards with key metrics
- Structured JSON logging
- Distributed tracing support (Jaeger)
- Alert rules for critical conditions
- Performance monitoring

### DevOps
- Automated testing on pull requests
- Automated builds and publishing
- Blue-green deployment automation
- Rollback capabilities
- Database migrations
- Backup and disaster recovery

## Metrics and Monitoring

### Key Metrics Exposed

**HTTP Metrics**:
- `http_requests_total` - Total requests by method/status
- `http_request_duration_seconds` - Request latency (histogram)

**Swarm Metrics**:
- `swarm_active_count` - Active swarms
- `swarm_coordination_errors_total` - Coordination failures

**Agent Metrics**:
- `agent_active_count` - Active agents
- `agent_spawn_total` - Agents spawned
- `agent_task_duration_seconds` - Task execution time

**Database Metrics**:
- `database_connection_pool_active` - Active connections
- `database_query_duration_seconds` - Query latency

**System Metrics**:
- `process_cpu_seconds_total` - CPU usage
- `process_resident_memory_bytes` - Memory usage
- `nodejs_heap_size_used_bytes` - Heap usage

### Pre-configured Alerts

**Critical**:
- Service down (> 2 minutes)
- High error rate (> 5%)
- Database connection pool exhausted
- Swarm coordination failures

**Warning**:
- High latency (p95 > 1s)
- High memory usage (> 90%)
- High CPU usage (> 80%)
- Frequent pod restarts

## Security Scanning

### Automated Scans

1. **SAST (Static Analysis)** - CodeQL
2. **Dependency Scanning** - npm audit, Snyk
3. **Container Scanning** - Trivy, Grype
4. **Secret Scanning** - GitGuardian, Gitleaks
5. **License Compliance** - license-checker

### Security Best Practices

- Non-root containers (UID 1001)
- Read-only root filesystem
- No privilege escalation
- Resource limits enforced
- Network policies enabled
- Secrets never in code
- TLS everywhere

## Performance Optimization

### Application Level
- Node.js cluster mode support
- Connection pooling (database, Redis)
- Response caching with Redis
- Gzip compression
- Request rate limiting

### Infrastructure Level
- Horizontal pod autoscaling (3-10 replicas)
- Vertical pod autoscaling (resource optimization)
- Database read replicas
- CDN for static assets
- Load balancing with session affinity

### Database Optimization
- Proper indexing
- Query optimization
- Connection pooling
- Read/write splitting
- Regular vacuum and analyze

## Backup and Disaster Recovery

### Database Backups
- Automated daily backups (CronJob)
- Backup retention (30 days)
- Point-in-time recovery
- Cross-region replication
- Backup verification

### Cluster Backups
- Velero for cluster state
- PersistentVolume snapshots
- Configuration backups
- Secrets backup (encrypted)

### Recovery Procedures
- Database restore process
- Cluster restore with Velero
- Blue-green rollback
- Point-in-time recovery

## Cost Optimization

### Resource Right-Sizing
- Vertical Pod Autoscaler recommendations
- Resource request/limit tuning
- Spot instances for non-critical workloads

### Storage Optimization
- Log rotation and compression
- PersistentVolume cleanup
- Snapshot lifecycle management

### Compute Optimization
- Horizontal autoscaling efficiency
- Node affinity and scheduling
- Cluster autoscaling

## Troubleshooting

Common issues and solutions are documented in [TROUBLESHOOTING.md](TROUBLESHOOTING.md):

- Pod lifecycle issues (Pending, CrashLoopBackOff, ImagePullBackOff)
- Application performance (high latency, errors, memory leaks)
- Network connectivity (service unreachable, ingress issues)
- Storage problems (PVC pending, disk full)
- Database issues (connection failures, slow queries)

## Next Steps

1. **Development**: Start with [STDIO_DEPLOYMENT.md](STDIO_DEPLOYMENT.md)
2. **Team Setup**: Deploy using [HTTP_DEPLOYMENT.md](HTTP_DEPLOYMENT.md)
3. **Production**: Scale with [KUBERNETES_DEPLOYMENT.md](KUBERNETES_DEPLOYMENT.md)
4. **Operations**: Monitor via [MONITORING.md](MONITORING.md)
5. **Issues**: Resolve with [TROUBLESHOOTING.md](TROUBLESHOOTING.md)

## Support

- **Documentation**: https://q-flow.docs.example.com
- **GitHub Issues**: https://github.com/your-org/q-flow/issues
- **Community**: https://discord.gg/q-flow
- **Email**: support@q-flow.example.com

## Contributing

Improvements to deployment infrastructure are welcome! Please:

1. Test changes in staging environment
2. Update relevant documentation
3. Add/update tests for CI/CD changes
4. Follow security best practices
5. Submit pull request with description

## License

See LICENSE file in repository root.

---

**Q Flow Deployment Infrastructure v1.0.0**
Built by the CI/CD Engineer agent in the Hive Mind swarm.
