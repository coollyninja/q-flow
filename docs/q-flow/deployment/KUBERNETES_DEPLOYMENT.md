# Q Flow MCP Server - Kubernetes Deployment Guide

## Overview

This guide covers deploying Q Flow MCP Server on Kubernetes for enterprise-scale production environments.

## Architecture

```
                          ┌─────────────────┐
                          │   Ingress       │
                          │   Controller    │
                          └────────┬────────┘
                                   │
                          ┌────────▼────────┐
                          │   Service       │
                          │   (Blue/Green)  │
                          └────────┬────────┘
                                   │
              ┌────────────────────┼────────────────────┐
              │                    │                    │
        ┌─────▼─────┐        ┌─────▼─────┐      ┌─────▼─────┐
        │  Q MCP    │        │  Q MCP    │      │  Q MCP    │
        │  Pod 1    │        │  Pod 2    │      │  Pod 3    │
        └─────┬─────┘        └─────┬─────┘      └─────┬─────┘
              │                    │                    │
              └────────────────────┼────────────────────┘
                                   │
                          ┌────────▼────────┐
                          │   PostgreSQL    │
                          │   StatefulSet   │
                          └─────────────────┘
```

## Prerequisites

- Kubernetes 1.24+ cluster
- kubectl configured
- Helm 3+ (optional)
- Container registry access (Docker Hub, ECR, GCR)
- Persistent volume provisioner
- Ingress controller (nginx, Traefik)

## Quick Start

### 1. Create Namespace

```bash
kubectl create namespace q-flow
kubectl config set-context --current --namespace=q-flow
```

### 2. Deploy Using Manifests

```bash
# Apply all configurations
kubectl apply -f k8s/q-mcp/

# Watch deployment
kubectl rollout status deployment/q-mcp
```

### 3. Verify Deployment

```bash
# Check pods
kubectl get pods -n q-flow

# Check services
kubectl get svc -n q-flow

# Test health endpoint
kubectl run curl --rm -it --restart=Never \
  --image=curlimages/curl:latest \
  -- curl http://q-mcp-service:3000/health
```

## Detailed Deployment

### Step 1: Secrets Management

#### Option A: Manual Secrets

```bash
# Create secrets from files
kubectl create secret generic q-mcp-secrets \
  --from-literal=database-url='postgresql://user:pass@postgres:5432/qflow' \
  --from-literal=redis-url='redis://:pass@redis:6379' \
  --from-literal=session-secret='your-random-secret' \
  --from-literal=q-flow-api-key='your-api-key' \
  -n q-flow
```

#### Option B: External Secrets Operator

```bash
# Install External Secrets Operator
helm repo add external-secrets https://charts.external-secrets.io
helm install external-secrets external-secrets/external-secrets -n external-secrets-system --create-namespace

# Create SecretStore for AWS Secrets Manager
kubectl apply -f - <<EOF
apiVersion: external-secrets.io/v1beta1
kind: SecretStore
metadata:
  name: aws-secrets-manager
  namespace: q-flow
spec:
  provider:
    aws:
      service: SecretsManager
      region: us-east-1
      auth:
        jwt:
          serviceAccountRef:
            name: q-mcp
EOF

# Create ExternalSecret
kubectl apply -f k8s/q-mcp/secret.yaml
```

#### Option C: Sealed Secrets

```bash
# Install kubeseal
wget https://github.com/bitnami-labs/sealed-secrets/releases/download/v0.18.0/kubeseal-linux-amd64
sudo install -m 755 kubeseal-linux-amd64 /usr/local/bin/kubeseal

# Create sealed secret
kubectl create secret generic q-mcp-secrets \
  --from-literal=database-url='...' \
  --dry-run=client -o yaml | \
  kubeseal -o yaml > sealed-secret.yaml

# Apply sealed secret
kubectl apply -f sealed-secret.yaml -n q-flow
```

### Step 2: ConfigMaps

```bash
# Apply configuration
kubectl apply -f k8s/q-mcp/configmap.yaml

# Verify
kubectl get configmap q-mcp-config -n q-flow -o yaml
```

### Step 3: Deploy Database (PostgreSQL)

```yaml
# postgres-statefulset.yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
  namespace: q-flow
spec:
  serviceName: postgres
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:16-alpine
        ports:
        - containerPort: 5432
        env:
        - name: POSTGRES_DB
          value: qflow
        - name: POSTGRES_USER
          valueFrom:
            secretKeyRef:
              name: postgres-secrets
              key: username
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: postgres-secrets
              key: password
        volumeMounts:
        - name: postgres-storage
          mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
  - metadata:
      name: postgres-storage
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 20Gi
```

```bash
kubectl apply -f postgres-statefulset.yaml
```

### Step 4: Deploy Redis

```yaml
# redis-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: redis
  namespace: q-flow
spec:
  replicas: 1
  selector:
    matchLabels:
      app: redis
  template:
    metadata:
      labels:
        app: redis
    spec:
      containers:
      - name: redis
        image: redis:7-alpine
        ports:
        - containerPort: 6379
        command:
        - redis-server
        - --requirepass
        - $(REDIS_PASSWORD)
        env:
        - name: REDIS_PASSWORD
          valueFrom:
            secretKeyRef:
              name: q-mcp-secrets
              key: redis-password
        volumeMounts:
        - name: redis-storage
          mountPath: /data
      volumes:
      - name: redis-storage
        persistentVolumeClaim:
          claimName: redis-pvc
```

### Step 5: Deploy Q MCP Application

```bash
# Apply deployment
kubectl apply -f k8s/q-mcp/deployment.yaml

# Apply service
kubectl apply -f k8s/q-mcp/service.yaml

# Apply ingress
kubectl apply -f k8s/q-mcp/ingress.yaml
```

### Step 6: Configure Ingress

#### Using nginx-ingress

```bash
# Install nginx-ingress controller
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm install ingress-nginx ingress-nginx/ingress-nginx \
  --namespace ingress-nginx \
  --create-namespace \
  --set controller.service.type=LoadBalancer

# Install cert-manager for TLS
helm repo add jetstack https://charts.jetstack.io
helm install cert-manager jetstack/cert-manager \
  --namespace cert-manager \
  --create-namespace \
  --set installCRDs=true

# Create ClusterIssuer
kubectl apply -f - <<EOF
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: your-email@example.com
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
    - http01:
        ingress:
          class: nginx
EOF
```

## Blue-Green Deployment

### Initial Deployment (Blue)

```bash
# Deploy blue version
kubectl apply -f k8s/q-mcp/deployment.yaml

# Service points to blue
kubectl get svc q-mcp-service -o yaml
```

### Deploy Green Version

```bash
# Update image in deployment
kubectl set image deployment/q-mcp-green \
  q-mcp=ghcr.io/q-flow/q-mcp:v2.0.0 \
  -n q-flow

# Scale up green
kubectl scale deployment/q-mcp-green --replicas=3 -n q-flow

# Wait for green to be ready
kubectl rollout status deployment/q-mcp-green -n q-flow

# Smoke test green
kubectl run smoke-test --rm -i --restart=Never \
  --image=curlimages/curl:latest \
  -- curl -f http://q-mcp-green-service:3000/health
```

### Switch Traffic

```bash
# Update service selector to point to green
kubectl patch service q-mcp-service \
  -p '{"spec":{"selector":{"version":"green"}}}' \
  -n q-flow

# Monitor traffic
kubectl logs -f deployment/q-mcp-green -n q-flow

# Keep blue for quick rollback
kubectl scale deployment/q-mcp-blue --replicas=1 -n q-flow
```

### Rollback if Needed

```bash
# Switch back to blue
kubectl patch service q-mcp-service \
  -p '{"spec":{"selector":{"version":"blue"}}}' \
  -n q-flow

# Scale up blue
kubectl scale deployment/q-mcp-blue --replicas=3 -n q-flow
```

## Auto-Scaling

### Horizontal Pod Autoscaler

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: q-mcp-hpa
  namespace: q-flow
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: q-mcp
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  - type: Pods
    pods:
      metric:
        name: http_requests_per_second
      target:
        type: AverageValue
        averageValue: "1000"
```

```bash
kubectl apply -f hpa.yaml
kubectl get hpa -n q-flow -w
```

### Vertical Pod Autoscaler

```yaml
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: q-mcp-vpa
  namespace: q-flow
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: q-mcp
  updatePolicy:
    updateMode: "Auto"
  resourcePolicy:
    containerPolicies:
    - containerName: q-mcp
      minAllowed:
        cpu: 500m
        memory: 512Mi
      maxAllowed:
        cpu: 4000m
        memory: 4Gi
```

## Monitoring Setup

### Deploy Prometheus Stack

```bash
# Add helm repo
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

# Install kube-prometheus-stack
helm install prometheus prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace \
  --values - <<EOF
prometheus:
  prometheusSpec:
    serviceMonitorSelectorNilUsesHelmValues: false
    additionalScrapeConfigs:
    - job_name: 'q-mcp'
      kubernetes_sd_configs:
      - role: pod
        namespaces:
          names:
          - q-flow
      relabel_configs:
      - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
        action: keep
        regex: true
grafana:
  adminPassword: admin
  dashboardProviders:
    dashboardproviders.yaml:
      apiVersion: 1
      providers:
      - name: 'q-flow'
        folder: 'Q Flow'
        type: file
        options:
          path: /var/lib/grafana/dashboards/q-flow
  dashboards:
    q-flow:
      q-mcp-dashboard:
        file: dashboards/q-mcp-dashboard.json
EOF
```

### ServiceMonitor for Q MCP

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: q-mcp
  namespace: q-flow
spec:
  selector:
    matchLabels:
      app: q-mcp
  endpoints:
  - port: http
    path: /metrics
    interval: 30s
```

## Backup and Disaster Recovery

### Database Backup

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: postgres-backup
  namespace: q-flow
spec:
  schedule: "0 2 * * *"  # Daily at 2 AM
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: backup
            image: postgres:16-alpine
            command:
            - /bin/sh
            - -c
            - |
              pg_dump -h postgres -U $POSTGRES_USER -d qflow | \
              gzip > /backup/qflow-$(date +%Y%m%d-%H%M%S).sql.gz
              # Upload to S3
              aws s3 cp /backup/*.sql.gz s3://your-bucket/q-flow-backups/
            env:
            - name: POSTGRES_USER
              valueFrom:
                secretKeyRef:
                  name: postgres-secrets
                  key: username
            - name: PGPASSWORD
              valueFrom:
                secretKeyRef:
                  name: postgres-secrets
                  key: password
            volumeMounts:
            - name: backup-storage
              mountPath: /backup
          restartPolicy: OnFailure
          volumes:
          - name: backup-storage
            emptyDir: {}
```

### Velero for Cluster Backup

```bash
# Install Velero
velero install \
  --provider aws \
  --bucket q-flow-backups \
  --secret-file ./credentials-velero \
  --backup-location-config region=us-east-1 \
  --snapshot-location-config region=us-east-1

# Create backup schedule
velero create schedule q-flow-daily \
  --schedule="@daily" \
  --include-namespaces q-flow

# Manual backup
velero backup create q-flow-$(date +%Y%m%d) \
  --include-namespaces q-flow
```

## Troubleshooting

### Pod Not Starting

```bash
# Describe pod
kubectl describe pod <pod-name> -n q-flow

# Check logs
kubectl logs <pod-name> -n q-flow

# Check events
kubectl get events -n q-flow --sort-by='.lastTimestamp'
```

### Database Connection Issues

```bash
# Test database connectivity
kubectl run psql-test --rm -it --restart=Never \
  --image=postgres:16-alpine \
  --env="PGPASSWORD=yourpass" \
  -- psql -h postgres -U qflow_user -d qflow -c "SELECT 1;"

# Check database logs
kubectl logs statefulset/postgres -n q-flow
```

### Performance Issues

```bash
# Check resource usage
kubectl top pods -n q-flow

# Check HPA status
kubectl get hpa -n q-flow

# Check for throttling
kubectl describe pod <pod-name> -n q-flow | grep -i throttl
```

## Next Steps

- [Monitoring Guide](MONITORING.md) - Comprehensive monitoring
- [Troubleshooting Guide](TROUBLESHOOTING.md) - Common issues
- [Performance Tuning](../performance/OPTIMIZATION.md) - Optimization guide
