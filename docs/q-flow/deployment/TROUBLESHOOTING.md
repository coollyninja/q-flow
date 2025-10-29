# Q Flow MCP Server - Troubleshooting Guide

## Common Issues and Solutions

### Deployment Issues

#### Pod Stuck in Pending State

**Symptoms**:
```bash
$ kubectl get pods -n q-flow
NAME                    READY   STATUS    RESTARTS   AGE
q-mcp-7d8f9c5b-xyz      0/1     Pending   0          5m
```

**Possible Causes**:

1. **Insufficient Resources**
```bash
# Check node resources
kubectl describe nodes | grep -A 5 "Allocated resources"

# Check pod resource requests
kubectl describe pod <pod-name> -n q-flow | grep -A 5 "Requests"

# Solution: Scale down or add nodes
kubectl scale deployment q-mcp --replicas=2 -n q-flow
```

2. **PersistentVolume Not Available**
```bash
# Check PVC status
kubectl get pvc -n q-flow

# Check PV status
kubectl get pv

# Solution: Create PV or use dynamic provisioning
kubectl apply -f pv.yaml
```

3. **Node Selector Mismatch**
```bash
# Check node labels
kubectl get nodes --show-labels

# Update deployment node selector
kubectl edit deployment q-mcp -n q-flow
```

#### CrashLoopBackOff

**Symptoms**:
```bash
$ kubectl get pods -n q-flow
NAME                    READY   STATUS             RESTARTS   AGE
q-mcp-7d8f9c5b-xyz      0/1     CrashLoopBackOff   5          10m
```

**Diagnosis**:
```bash
# Check logs
kubectl logs <pod-name> -n q-flow
kubectl logs <pod-name> -n q-flow --previous

# Check events
kubectl describe pod <pod-name> -n q-flow

# Common errors and solutions:
```

**Error**: `Error: Cannot find module...`
```bash
# Solution: Rebuild container image
docker build -t q-flow-mcp:latest -f docker/q-mcp/Dockerfile .
docker push q-flow-mcp:latest
kubectl rollout restart deployment/q-mcp -n q-flow
```

**Error**: `ECONNREFUSED: Connection refused (database)`
```bash
# Check database connectivity
kubectl run psql-test --rm -it --restart=Never \
  --image=postgres:16-alpine \
  -- psql -h postgres -U qflow_user -d qflow -c "SELECT 1;"

# Check database service
kubectl get svc postgres -n q-flow

# Check database logs
kubectl logs statefulset/postgres -n q-flow
```

**Error**: `Out of memory`
```bash
# Increase memory limits
kubectl set resources deployment q-mcp \
  --limits=memory=2Gi \
  --requests=memory=1Gi \
  -n q-flow
```

#### ImagePullBackOff

**Symptoms**:
```bash
$ kubectl get pods -n q-flow
NAME                    READY   STATUS             RESTARTS   AGE
q-mcp-7d8f9c5b-xyz      0/1     ImagePullBackOff   0          2m
```

**Solutions**:

1. **Check Image Name**
```bash
kubectl describe pod <pod-name> -n q-flow | grep Image

# Fix typo in deployment
kubectl edit deployment q-mcp -n q-flow
```

2. **Registry Authentication**
```bash
# Create image pull secret
kubectl create secret docker-registry regcred \
  --docker-server=ghcr.io \
  --docker-username=USERNAME \
  --docker-password=PAT \
  -n q-flow

# Add to deployment
kubectl patch serviceaccount default \
  -p '{"imagePullSecrets": [{"name": "regcred"}]}' \
  -n q-flow
```

3. **Network Issues**
```bash
# Test registry connectivity
kubectl run curl --rm -it --restart=Never \
  --image=curlimages/curl:latest \
  -- curl -I https://ghcr.io/v2/

# Check DNS resolution
kubectl run dnsutils --rm -it --restart=Never \
  --image=gcr.io/kubernetes-e2e-test-images/dnsutils:1.3 \
  -- nslookup ghcr.io
```

### Application Issues

#### High Latency

**Diagnosis**:
```bash
# Check metrics
curl http://localhost:9090/api/v1/query?query=histogram_quantile(0.95,rate(http_request_duration_seconds_bucket[5m]))

# Check database performance
kubectl exec -it postgres-0 -n q-flow -- psql -U qflow_user -d qflow -c "
SELECT query, calls, mean_time, total_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;"

# Check Redis performance
kubectl exec -it redis-0 -n q-flow -- redis-cli --latency

# Check resource usage
kubectl top pods -n q-flow
```

**Solutions**:

1. **Enable Caching**
```bash
# Update environment variable
kubectl set env deployment/q-mcp \
  REDIS_CACHE_ENABLED=true \
  -n q-flow
```

2. **Optimize Database**
```bash
# Add indexes
kubectl exec -it postgres-0 -n q-flow -- psql -U qflow_user -d qflow -c "
CREATE INDEX CONCURRENTLY idx_swarms_status ON swarms(status);
CREATE INDEX CONCURRENTLY idx_tasks_created_at ON tasks(created_at DESC);"
```

3. **Scale Horizontally**
```bash
# Increase replicas
kubectl scale deployment q-mcp --replicas=5 -n q-flow

# Enable HPA
kubectl autoscale deployment q-mcp \
  --min=3 --max=10 \
  --cpu-percent=70 \
  -n q-flow
```

#### High Error Rate

**Diagnosis**:
```bash
# Check error logs
kubectl logs -l app=q-mcp -n q-flow | grep -i error

# Check error rate metric
curl 'http://localhost:9090/api/v1/query?query=sum(rate(http_requests_total{status=~"5.."}[5m]))/sum(rate(http_requests_total[5m]))'

# Check application metrics
kubectl port-forward svc/q-mcp-service 3000:3000 -n q-flow
curl http://localhost:3000/metrics | grep error
```

**Common Errors**:

**Database Connection Pool Exhausted**:
```bash
# Increase pool size
kubectl set env deployment/q-mcp \
  DATABASE_POOL_MAX=20 \
  -n q-flow

# Or scale database
kubectl scale statefulset postgres --replicas=3 -n q-flow
```

**Rate Limiting**:
```bash
# Increase rate limit
kubectl edit configmap q-mcp-config -n q-flow
# Update RATE_LIMIT_MAX value

# Reload config
kubectl rollout restart deployment/q-mcp -n q-flow
```

**Circuit Breaker Open**:
```bash
# Check circuit breaker status
curl http://localhost:3000/metrics | grep circuit_breaker

# Reset circuit breaker (if safe)
kubectl exec <pod-name> -n q-flow -- curl -X POST http://localhost:3000/admin/circuit-breaker/reset
```

#### Memory Leaks

**Diagnosis**:
```bash
# Check memory usage over time
kubectl top pod <pod-name> -n q-flow --containers

# Get heap snapshot
kubectl exec <pod-name> -n q-flow -- node --heap-prof

# Check for memory warnings
kubectl logs <pod-name> -n q-flow | grep -i "memory"
```

**Solutions**:

1. **Increase Memory Limits**
```bash
kubectl set resources deployment q-mcp \
  --limits=memory=4Gi \
  --requests=memory=2Gi \
  -n q-flow
```

2. **Enable Garbage Collection Logging**
```bash
kubectl set env deployment/q-mcp \
  NODE_OPTIONS="--max-old-space-size=2048 --trace-gc" \
  -n q-flow
```

3. **Restart Pods Periodically**
```yaml
# Add lifecycle hook
lifecycle:
  preStop:
    exec:
      command: ["/bin/sh", "-c", "sleep 15"]
```

### Network Issues

#### Service Unreachable

**Diagnosis**:
```bash
# Check service
kubectl get svc q-mcp-service -n q-flow

# Check endpoints
kubectl get endpoints q-mcp-service -n q-flow

# Test from another pod
kubectl run curl --rm -it --restart=Never \
  --image=curlimages/curl:latest \
  -- curl http://q-mcp-service.q-flow.svc.cluster.local:3000/health
```

**Solutions**:

1. **Check Service Selector**
```bash
kubectl describe svc q-mcp-service -n q-flow
kubectl get pods -n q-flow --show-labels

# Fix selector mismatch
kubectl edit svc q-mcp-service -n q-flow
```

2. **Check Network Policies**
```bash
kubectl get networkpolicy -n q-flow

# Temporarily remove for testing
kubectl delete networkpolicy q-mcp-network-policy -n q-flow
```

#### Ingress Issues

**Diagnosis**:
```bash
# Check ingress
kubectl get ingress -n q-flow
kubectl describe ingress q-mcp-ingress -n q-flow

# Check ingress controller logs
kubectl logs -n ingress-nginx -l app.kubernetes.io/name=ingress-nginx

# Test ingress endpoint
curl -v https://api.q-flow.example.com/health
```

**Solutions**:

1. **SSL Certificate Issues**
```bash
# Check certificate
kubectl get certificate -n q-flow
kubectl describe certificate q-mcp-tls -n q-flow

# Manually create certificate
kubectl create -f - <<EOF
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: q-mcp-tls
  namespace: q-flow
spec:
  secretName: q-mcp-tls
  issuerRef:
    name: letsencrypt-prod
    kind: ClusterIssuer
  dnsNames:
  - api.q-flow.example.com
EOF
```

2. **DNS Issues**
```bash
# Check DNS resolution
nslookup api.q-flow.example.com

# Check DNS configuration
kubectl get ingress q-mcp-ingress -n q-flow -o yaml | grep host
```

### Storage Issues

#### PersistentVolume Claims Pending

**Diagnosis**:
```bash
# Check PVC status
kubectl get pvc -n q-flow
kubectl describe pvc <pvc-name> -n q-flow

# Check available PVs
kubectl get pv
```

**Solutions**:

1. **Create PersistentVolume**
```yaml
apiVersion: v1
kind: PersistentVolume
metadata:
  name: q-flow-pv
spec:
  capacity:
    storage: 20Gi
  accessModes:
    - ReadWriteOnce
  persistentVolumeReclaimPolicy: Retain
  storageClassName: standard
  hostPath:
    path: /mnt/data/q-flow
```

2. **Use Dynamic Provisioning**
```bash
# Check storage classes
kubectl get storageclass

# Update PVC to use storage class
kubectl edit pvc <pvc-name> -n q-flow
# Add: storageClassName: gp2
```

#### Disk Full

**Diagnosis**:
```bash
# Check disk usage
kubectl exec <pod-name> -n q-flow -- df -h

# Check logs size
kubectl exec <pod-name> -n q-flow -- du -sh /app/logs/*
```

**Solutions**:

1. **Clean Up Logs**
```bash
kubectl exec <pod-name> -n q-flow -- find /app/logs -name "*.log" -mtime +7 -delete
```

2. **Increase Volume Size**
```bash
# Expand PVC (if supported by storage class)
kubectl edit pvc <pvc-name> -n q-flow
# Update: storage: 50Gi
```

### Database Issues

#### Connection Failures

**Diagnosis**:
```bash
# Test connection
kubectl exec <pod-name> -n q-flow -- \
  psql -h postgres -U qflow_user -d qflow -c "SELECT 1;"

# Check database logs
kubectl logs statefulset/postgres -n q-flow

# Check service
kubectl get svc postgres -n q-flow
```

**Solutions**:

1. **Check Credentials**
```bash
# Verify secrets
kubectl get secret q-mcp-secrets -n q-flow -o yaml

# Decode password
kubectl get secret q-mcp-secrets -n q-flow -o jsonpath='{.data.database-url}' | base64 -d
```

2. **Restart Database**
```bash
kubectl rollout restart statefulset/postgres -n q-flow
```

#### Slow Queries

**Diagnosis**:
```bash
# Enable slow query logging
kubectl exec -it postgres-0 -n q-flow -- psql -U qflow_user -d qflow -c "
ALTER DATABASE qflow SET log_min_duration_statement = 1000;
SELECT pg_reload_conf();"

# Check slow queries
kubectl exec -it postgres-0 -n q-flow -- psql -U qflow_user -d qflow -c "
SELECT query, calls, mean_time, total_time
FROM pg_stat_statements
ORDER BY total_time DESC
LIMIT 10;"
```

**Solutions**:

1. **Add Indexes**
```sql
-- Find missing indexes
SELECT schemaname, tablename, attname
FROM pg_stats
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
  AND n_distinct > 100
  AND correlation < 0.1;

-- Create indexes
CREATE INDEX CONCURRENTLY idx_name ON table_name(column_name);
```

2. **Optimize Queries**
```sql
-- Analyze query plan
EXPLAIN ANALYZE SELECT ...;

-- Update table statistics
ANALYZE table_name;
```

## Performance Tuning

### Application Tuning

```bash
# Adjust Node.js parameters
kubectl set env deployment/q-mcp \
  NODE_OPTIONS="--max-old-space-size=4096 --max-http-header-size=16384" \
  -n q-flow

# Enable cluster mode
kubectl set env deployment/q-mcp \
  NODE_CLUSTER_WORKERS=4 \
  -n q-flow
```

### Database Tuning

```sql
-- PostgreSQL configuration
ALTER SYSTEM SET shared_buffers = '2GB';
ALTER SYSTEM SET effective_cache_size = '6GB';
ALTER SYSTEM SET maintenance_work_mem = '512MB';
ALTER SYSTEM SET checkpoint_completion_target = 0.9;
ALTER SYSTEM SET wal_buffers = '16MB';
ALTER SYSTEM SET default_statistics_target = 100;
ALTER SYSTEM SET random_page_cost = 1.1;
ALTER SYSTEM SET effective_io_concurrency = 200;
ALTER SYSTEM SET work_mem = '64MB';
ALTER SYSTEM SET min_wal_size = '1GB';
ALTER SYSTEM SET max_wal_size = '4GB';

SELECT pg_reload_conf();
```

## Support Resources

- **Documentation**: https://q-flow.docs.example.com
- **GitHub Issues**: https://github.com/your-org/q-flow/issues
- **Community Discord**: https://discord.gg/q-flow
- **Stack Overflow**: Tag `q-flow`

## Escalation

For critical production issues:
1. Check [Status Page](https://status.q-flow.example.com)
2. Review [Known Issues](https://github.com/your-org/q-flow/issues?q=is%3Aissue+is%3Aopen+label%3Abug)
3. Contact support: support@q-flow.example.com
4. Emergency hotline: +1-XXX-XXX-XXXX (24/7)
