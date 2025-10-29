# Operations Guide

Production deployment, monitoring, and maintenance for Claude Flow with Amazon Q Developer.

## Overview

This section provides comprehensive operational guidance for deploying, monitoring, securing, and maintaining Claude Flow in production environments. It covers testing strategies, deployment patterns, security hardening, and troubleshooting.

## Quick Navigation

### Testing
- [Testing Guide](./TESTING.md) - Comprehensive testing strategies
- [Unit Testing](./UNIT_TESTING.md) - Unit test patterns
- [Integration Testing](./INTEGRATION_TESTING.md) - Integration tests
- [Swarm Testing](./SWARM_TESTING.md) - Multi-agent testing
- [Validation](./VALIDATION.md) - Validation strategies
- [MCP Inspector](./MCP_INSPECTOR.md) - Using MCP Inspector

### Monitoring
- [Monitoring Guide](./MONITORING.md) - Complete monitoring
- [Metrics](./METRICS.md) - Metrics collection
- [Logging](./LOGGING.md) - Logging strategies
- [Tracing](./TRACING.md) - Distributed tracing
- [Alerting](./ALERTING.md) - Alert configuration
- [Dashboards](./DASHBOARDS.md) - Dashboard creation

### Deployment
- [Deployment Patterns](./DEPLOYMENT.md) - Deployment architectures
- [STDIO Deployment](./STDIO_DEPLOYMENT.md) - Local deployment
- [HTTP Deployment](./HTTP_DEPLOYMENT.md) - Remote deployment
- [OAuth Setup](./OAUTH_SETUP.md) - OAuth configuration
- [AWS Deployment](./AWS_DEPLOYMENT.md) - AWS-specific
- [Docker](./DOCKER.md) - Docker containerization
- [Kubernetes](./KUBERNETES.md) - Kubernetes orchestration

### Security
- [Security Hardening](./SECURITY.md) - Complete security guide
- [Permissions](./PERMISSIONS.md) - Permission management
- [Secrets Management](./SECRETS_MANAGEMENT.md) - Secrets handling
- [Audit Logging](./AUDIT_LOGGING.md) - Audit trails
- [Compliance](./COMPLIANCE.md) - Compliance requirements
- [Vulnerability Scanning](./VULNERABILITY_SCANNING.md) - Security scanning

### Troubleshooting
- [Troubleshooting Guide](./TROUBLESHOOTING.md) - Common issues
- [FAQ](./FAQ.md) - Frequently asked questions
- [Error Codes](./ERROR_CODES.md) - Error reference
- [Debug Guide](./DEBUG_GUIDE.md) - Debugging techniques
- [Performance Issues](./PERFORMANCE_ISSUES.md) - Performance troubleshooting

## Deployment Patterns

### Pattern 1: Local STDIO (Air-Gapped)

**Best For**:
- Air-gapped environments
- Developer workstations
- Offline operation

**Architecture**:
```
Q Developer (IDE/CLI)
    ↓ STDIO pipes
Claude Flow MCP Server (local process)
    ↓
ReasoningBank (local SQLite)
```

**Deployment Time**: 1 hour
**See**: [STDIO Deployment](./STDIO_DEPLOYMENT.md)

### Pattern 2: Remote HTTP with OAuth

**Best For**:
- Team deployments
- Enterprise environments
- Central policy management

**Architecture**:
```
Q Developer (IDE/CLI)
    ↓ HTTPS + OAuth
Cloud Load Balancer
    ↓
Claude Flow MCP Server (ECS/Functions)
    ↓
ReasoningBank (RDS/S3)
```

**Deployment Time**: 3-4 hours
**See**: [HTTP Deployment](./HTTP_DEPLOYMENT.md)

### Pattern 3: AWS Production

**Best For**:
- Production workloads
- High availability
- Auto-scaling

**Architecture**:
```
Q Developer
    ↓ HTTPS + OAuth
CloudFront + WAF
    ↓
ALB (multi-AZ)
    ↓
ECS Fargate (auto-scaling)
    ↓
Aurora Serverless (ReasoningBank)
```

**Deployment Time**: 1-2 days
**See**: [AWS Deployment](./AWS_DEPLOYMENT.md)

### Pattern 4: Kubernetes

**Best For**:
- Multi-cloud
- Container orchestration
- Advanced scaling

**Architecture**:
```
Q Developer
    ↓ HTTPS + OAuth
Ingress Controller
    ↓
Service (LoadBalancer)
    ↓
Deployment (replicas: 3+)
    ↓
StatefulSet (ReasoningBank)
```

**Deployment Time**: 2-3 days
**See**: [Kubernetes](./KUBERNETES.md)

## Testing Strategy

### Testing Pyramid

```
        /\
       /E2E\        10% - Full swarm workflows
      /------\
     /Integr.\     30% - Multi-agent coordination
    /----------\
   /Unit Tests \   60% - Individual components
  /--------------\
```

### Test Levels

**Unit Tests (60%)**:
- Individual tool functions
- Agent spawning logic
- Memory operations
- Hook execution

**Integration Tests (30%)**:
- MCP server communication
- Agent coordination
- Memory persistence
- Q Developer integration

**E2E Tests (10%)**:
- Complete workflows
- Swarm orchestration
- Production scenarios
- Failure recovery

**See**: [Testing Guide](./TESTING.md)

### Testing Tools

1. **MCP Inspector**: Visual MCP server testing
2. **Jest/Vitest**: Unit and integration tests
3. **Docker Compose**: Integration environment
4. **K6/Artillery**: Load testing
5. **Chaos Engineering**: Failure testing

## Monitoring Stack

### Metrics Collection

**System Metrics**:
- CPU, memory, disk usage
- Network I/O
- Process count
- File descriptors

**Application Metrics**:
- Request rate, latency, errors
- Agent spawn/completion rate
- Tool invocation counts
- Memory operations/sec

**Business Metrics**:
- Tasks completed
- Success rate
- Swarm efficiency
- Neural model accuracy

**See**: [Metrics](./METRICS.md)

### Logging Strategy

**Log Levels**:
- ERROR: System errors, failures
- WARN: Potential issues, retries
- INFO: Key operations, state changes
- DEBUG: Detailed execution flow
- TRACE: Complete request/response

**Log Aggregation**:
- Centralized logging (CloudWatch, ELK, Loki)
- Structured JSON logs
- Correlation IDs
- Agent/task tagging

**See**: [Logging](./LOGGING.md)

### Alerting

**Critical Alerts** (immediate response):
- Server down
- Database unreachable
- Authentication failures
- Error rate > 10%

**Warning Alerts** (investigate):
- High latency (> 5s)
- Memory usage > 80%
- Disk usage > 85%
- Agent timeout rate > 5%

**Info Alerts** (awareness):
- Deployment completed
- Configuration changed
- Scale events
- Backup completed

**See**: [Alerting](./ALERTING.md)

## Security Checklist

### Pre-Deployment

- [ ] Security assessment complete
- [ ] Threat model documented
- [ ] Secrets in secure store (not in code)
- [ ] Minimum permissions configured
- [ ] Network security reviewed
- [ ] Compliance requirements met

### Server Security

- [ ] TLS/mTLS enabled
- [ ] OAuth properly configured
- [ ] Short token lifetimes
- [ ] CORS restrictions set
- [ ] Rate limiting enabled
- [ ] Input validation implemented

### Q Developer Configuration

- [ ] Tool allow-lists defined
- [ ] Path restrictions set
- [ ] Command deny-lists configured
- [ ] Sensitive paths blocked
- [ ] Auto-allow limited
- [ ] Audit logging enabled

### Operational Security

- [ ] Audit logs reviewed regularly
- [ ] Vulnerability scanning automated
- [ ] Dependencies updated
- [ ] Incident response plan exists
- [ ] Access reviews scheduled
- [ ] Backup and recovery tested

**See**: [Security Hardening](./SECURITY.md)

## Performance Targets

### Latency Targets

| Operation | Target | Max |
|-----------|--------|-----|
| Tool invocation | < 100ms | 500ms |
| Agent spawn | < 500ms | 2s |
| Memory search | < 50ms | 200ms |
| Vector search (AgentDB) | < 10ms | 50ms |
| Swarm coordination | < 1s | 5s |

### Throughput Targets

| Metric | Target | Notes |
|--------|--------|-------|
| Concurrent agents | 8+ | Per server instance |
| Requests/sec | 100+ | Per server instance |
| Memory ops/sec | 1000+ | With caching |
| Vector searches/sec | 10,000+ | With HNSW index |

### Resource Targets

| Resource | Baseline | With 8 Agents | Max |
|----------|----------|---------------|-----|
| CPU | 10% | 40-60% | 80% |
| Memory | 256MB | 1-2GB | 4GB |
| Disk I/O | < 10MB/s | 20-50MB/s | 100MB/s |
| Network | < 1MB/s | 5-10MB/s | 50MB/s |

**See**: [Performance Issues](./PERFORMANCE_ISSUES.md)

## Troubleshooting Quick Reference

### Server Issues

**Server Won't Start**:
1. Check logs: `journalctl -u flow-mcp` or Docker logs
2. Verify port availability: `lsof -i :3000`
3. Check configuration: Validate JSON files
4. See: [Troubleshooting - Server](./TROUBLESHOOTING.md#server-issues)

**Server Crashes**:
1. Review crash logs and stack trace
2. Check memory usage (OOM?)
3. Verify database connectivity
4. See: [Troubleshooting - Crashes](./TROUBLESHOOTING.md#crashes)

### Q Developer Issues

**Tools Not Available**:
1. Verify MCP server connection: `q mcp status`
2. Check configuration files
3. Run `/tools` in Q to list available
4. See: [Troubleshooting - Tools](./TROUBLESHOOTING.md#tools)

**OAuth Failures**:
1. Run `/mcp` to reinitiate OAuth flow
2. Check redirect URLs
3. Verify token not expired
4. See: [OAuth Setup](./OAUTH_SETUP.md#troubleshooting)

### Agent Issues

**Agent Timeout**:
1. Check task complexity
2. Increase timeout setting
3. Review resource availability
4. See: [Troubleshooting - Agents](./TROUBLESHOOTING.md#agents)

**Coordination Failure**:
1. Verify coordinator health
2. Check topology configuration
3. Review agent logs
4. See: [Swarm Testing](./SWARM_TESTING.md#failures)

### Performance Issues

**High Latency**:
1. Enable caching
2. Check database performance
3. Profile slow operations
4. See: [Performance Issues](./PERFORMANCE_ISSUES.md#latency)

**Memory Leaks**:
1. Monitor memory over time
2. Check agent cleanup
3. Review connection pooling
4. See: [Performance Issues](./PERFORMANCE_ISSUES.md#memory)

## Maintenance Tasks

### Daily
- Monitor alerts and dashboards
- Review error logs
- Check resource usage
- Verify backup success

### Weekly
- Review performance metrics
- Analyze usage patterns
- Update agent configurations
- Test failover procedures

### Monthly
- Security updates
- Dependency updates
- Capacity planning review
- Disaster recovery drill

### Quarterly
- Security audit
- Performance benchmark
- Architecture review
- Compliance audit

**See**: [Monitoring Guide](./MONITORING.md)

## Operational Runbooks

### Runbook 1: New Deployment

1. Pre-deployment checks
2. Database migration (if needed)
3. Deploy to staging
4. Run smoke tests
5. Deploy to production
6. Monitor for 1 hour
7. Document deployment

**See**: [Deployment](./DEPLOYMENT.md#runbooks)

### Runbook 2: Incident Response

1. Detect and alert
2. Assess impact and severity
3. Engage on-call team
4. Mitigate immediate issue
5. Root cause analysis
6. Implement fix
7. Post-mortem document

**See**: [Troubleshooting](./TROUBLESHOOTING.md#incident-response)

### Runbook 3: Scaling Event

1. Monitor load trends
2. Predict capacity needs
3. Test scaling configuration
4. Execute scale operation
5. Validate new capacity
6. Update baselines

**See**: [AWS Deployment](./AWS_DEPLOYMENT.md#auto-scaling)

## Best Practices

### Deployment
1. Use infrastructure as code
2. Automate deployments
3. Blue-green deployments
4. Canary releases for major changes
5. Rollback procedures tested

### Monitoring
1. Implement observability from day 1
2. Monitor at all layers (infra, app, business)
3. Set actionable alerts
4. Regular dashboard reviews
5. Correlation between metrics

### Security
1. Principle of least privilege
2. Defense in depth
3. Regular security updates
4. Automated vulnerability scanning
5. Incident response ready

### Performance
1. Establish baselines
2. Profile before optimizing
3. Monitor continuously
4. Capacity planning
5. Load testing before releases

## Next Steps

After understanding operations:

1. **Deploy**: Choose deployment pattern and execute
2. **Monitor**: Set up monitoring and alerting
3. **Secure**: Implement security hardening
4. **Optimize**: Profile and optimize performance
5. **Scale**: Plan for growth and scaling

## See Also

- [Getting Started](../getting-started/README.md) - Initial setup
- [Advanced Features](../advanced-features/README.md) - Advanced capabilities
- [Examples](../examples/README.md) - Operational examples
- [Complete Index](../INDEX.md) - All documentation

---

**Last Updated**: 2025-10-28
**Version**: 2.7.15
**Status**: Stable
**Coverage**: Production operations
