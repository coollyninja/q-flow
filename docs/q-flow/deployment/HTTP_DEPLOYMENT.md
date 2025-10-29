# Q Flow MCP Server - HTTP Deployment Guide

## Overview

This guide covers deploying Q Flow MCP Server in HTTP mode for team collaboration and shared infrastructure.

## Architecture

```
┌─────────────────┐      HTTP/HTTPS      ┌──────────────────┐
│  Amazon Q       │ ─────────────────────>│  Q Flow MCP      │
│  Developer      │                       │  HTTP Server     │
└─────────────────┘                       └──────────────────┘
                                                   │
                                          ┌────────┴────────┐
                                          │                 │
                                    ┌─────▼────┐     ┌─────▼─────┐
                                    │PostgreSQL│     │   Redis   │
                                    └──────────┘     └───────────┘
```

## Prerequisites

- Node.js 18+
- PostgreSQL 14+ (or MySQL/MariaDB)
- Redis 6+ (optional, for caching)
- Reverse proxy (nginx, Caddy, or Traefik)
- SSL certificate (Let's Encrypt recommended)

## Quick Start with Docker

### 1. Using Docker Compose

```bash
# Clone the repository
git clone https://github.com/your-org/q-flow.git
cd q-flow

# Copy and configure environment
cp .env.example .env
# Edit .env with your settings

# Start services
docker-compose -f docker/q-mcp/docker-compose.prod.yml up -d

# Check status
docker-compose ps
```

### 2. Verify Deployment

```bash
# Health check
curl http://localhost:3000/health

# Test MCP endpoint
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

## Manual Deployment

### 1. Database Setup

#### PostgreSQL

```bash
# Create database and user
sudo -u postgres psql <<EOF
CREATE DATABASE qflow;
CREATE USER qflow_user WITH ENCRYPTED PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE qflow TO qflow_user;
\c qflow
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
EOF

# Run migrations
npm run migrate
```

#### Redis (Optional)

```bash
# Install Redis
sudo apt install redis-server  # Ubuntu/Debian
brew install redis             # macOS

# Configure Redis
sudo nano /etc/redis/redis.conf
# Set: requirepass your_redis_password

# Restart Redis
sudo systemctl restart redis
```

### 2. Build Application

```bash
# Install dependencies
npm ci --production

# Build TypeScript
npm run build

# Generate configuration
npm run setup
```

### 3. Environment Configuration

Create `/etc/q-flow/production.env`:

```bash
# Application
NODE_ENV=production
LOG_LEVEL=info
Q_FLOW_MODE=http
PORT=3000
HOST=0.0.0.0

# Database
DATABASE_URL=postgresql://qflow_user:password@localhost:5432/qflow
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10

# Redis Cache
REDIS_URL=redis://:password@localhost:6379
REDIS_CACHE_TTL=3600

# Authentication
SESSION_SECRET=your_random_secret_here
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRY=24h

# AWS Cognito (if using OAuth)
AWS_REGION=us-east-1
AWS_COGNITO_CLIENT_ID=your_client_id
AWS_COGNITO_CLIENT_SECRET=your_client_secret
AWS_COGNITO_ISSUER_URL=https://cognito-idp.us-east-1.amazonaws.com/your_pool_id

# API Keys
Q_FLOW_API_KEY=your_generated_api_key

# Security
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW_MS=60000
CORS_ORIGIN=https://your-domain.com

# Monitoring
PROMETHEUS_ENABLED=true
METRICS_PORT=9090
```

### 4. Systemd Service

Create `/etc/systemd/system/q-flow-mcp.service`:

```ini
[Unit]
Description=Q Flow MCP Server
After=network.target postgresql.service redis.service
Wants=postgresql.service redis.service

[Service]
Type=simple
User=qflow
Group=qflow
WorkingDirectory=/opt/q-flow
EnvironmentFile=/etc/q-flow/production.env
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=q-flow-mcp

# Security hardening
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/lib/q-flow /var/log/q-flow

# Resource limits
LimitNOFILE=65535
LimitNPROC=512

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable q-flow-mcp
sudo systemctl start q-flow-mcp
sudo systemctl status q-flow-mcp
```

## Reverse Proxy Setup

### Nginx Configuration

Create `/etc/nginx/sites-available/q-flow-mcp`:

```nginx
upstream q_flow_backend {
    least_conn;
    server localhost:3000 max_fails=3 fail_timeout=30s;
    # Add more servers for load balancing
    # server localhost:3001 max_fails=3 fail_timeout=30s;
}

# Rate limiting
limit_req_zone $binary_remote_addr zone=q_flow_limit:10m rate=10r/s;
limit_conn_zone $binary_remote_addr zone=q_flow_conn:10m;

server {
    listen 80;
    server_name api.q-flow.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.q-flow.example.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/api.q-flow.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.q-flow.example.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;

    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Logging
    access_log /var/log/nginx/q-flow-access.log;
    error_log /var/log/nginx/q-flow-error.log;

    # Rate limiting
    limit_req zone=q_flow_limit burst=20 nodelay;
    limit_conn q_flow_conn 10;

    # MCP Endpoint
    location /mcp {
        proxy_pass http://q_flow_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        proxy_connect_timeout 30s;
        proxy_send_timeout 30s;
        proxy_read_timeout 30s;

        client_max_body_size 10M;
    }

    # Health Check (no auth required)
    location /health {
        proxy_pass http://q_flow_backend;
        access_log off;
    }

    # Metrics (internal only)
    location /metrics {
        proxy_pass http://q_flow_backend;
        allow 10.0.0.0/8;
        deny all;
    }
}
```

Enable and test:

```bash
sudo ln -s /etc/nginx/sites-available/q-flow-mcp /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### Caddy Configuration

Alternatively, use Caddy for automatic HTTPS:

```caddy
api.q-flow.example.com {
    reverse_proxy localhost:3000 {
        health_uri /health
        health_interval 10s
        health_timeout 5s
    }

    # Rate limiting
    rate_limit {
        zone q_flow {
            match {
                path /mcp
            }
            rate 10r/s
            burst 20
        }
    }

    # Logging
    log {
        output file /var/log/caddy/q-flow-access.log
    }

    # Security headers
    header {
        Strict-Transport-Security "max-age=31536000;"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "SAMEORIGIN"
        X-XSS-Protection "1; mode=block"
    }
}
```

## Amazon Q Developer Configuration

### HTTP Mode Configuration

Update Amazon Q Developer to use HTTP transport:

```json
{
  "mcpServers": {
    "q-flow": {
      "url": "https://api.q-flow.example.com/mcp",
      "transport": "http",
      "headers": {
        "Authorization": "Bearer YOUR_API_KEY"
      },
      "timeout": 30000,
      "retries": 3
    }
  },
  "allowedTools": [
    "q-flow:*"
  ],
  "security": {
    "requireAuth": true,
    "allowedOrigins": [
      "https://api.q-flow.example.com"
    ]
  }
}
```

### Authentication Methods

#### 1. API Key Authentication

```bash
# Generate API key
npm run generate-api-key

# Use in configuration
curl -X POST https://api.q-flow.example.com/mcp \
  -H "Authorization: Bearer sk_live_abc123..." \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

#### 2. OAuth 2.0 / AWS Cognito

```json
{
  "oauth": {
    "provider": "amazon-cognito",
    "clientId": "your_client_id",
    "authorizationUrl": "https://your-domain.auth.region.amazoncognito.com/oauth2/authorize",
    "tokenUrl": "https://your-domain.auth.region.amazoncognito.com/oauth2/token",
    "scopes": ["openid", "profile"]
  }
}
```

## Monitoring and Health Checks

### Health Check Endpoint

```bash
curl https://api.q-flow.example.com/health
```

Response:

```json
{
  "status": "healthy",
  "uptime": 86400,
  "database": "connected",
  "redis": "connected",
  "memory": {
    "used": "256MB",
    "total": "2GB"
  }
}
```

### Metrics Endpoint

```bash
curl https://api.q-flow.example.com/metrics
```

## Load Balancing

### Multiple Instances

Run multiple Q Flow instances:

```bash
# Instance 1 (port 3000)
PORT=3000 node dist/index.js &

# Instance 2 (port 3001)
PORT=3001 node dist/index.js &

# Instance 3 (port 3002)
PORT=3002 node dist/index.js &
```

Update nginx upstream:

```nginx
upstream q_flow_backend {
    least_conn;
    server localhost:3000 max_fails=3 fail_timeout=30s;
    server localhost:3001 max_fails=3 fail_timeout=30s;
    server localhost:3002 max_fails=3 fail_timeout=30s;
}
```

## Troubleshooting

### Connection Refused

```bash
# Check service status
sudo systemctl status q-flow-mcp

# Check logs
sudo journalctl -u q-flow-mcp -n 100 -f

# Verify port is listening
sudo netstat -tlnp | grep 3000
```

### Database Connection Issues

```bash
# Test database connection
psql -h localhost -U qflow_user -d qflow -c "SELECT 1;"

# Check connection pool
curl http://localhost:3000/metrics | grep database_connections
```

### High Latency

```bash
# Check Redis connection
redis-cli ping

# Monitor slow queries
psql -c "SELECT * FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10;"

# Check Nginx logs
tail -f /var/log/nginx/q-flow-access.log
```

## Security Hardening

### 1. Enable Firewall

```bash
# Allow HTTPS only
sudo ufw allow 443/tcp
sudo ufw allow 80/tcp  # For redirect only
sudo ufw enable
```

### 2. Fail2Ban

Create `/etc/fail2ban/filter.d/q-flow-mcp.conf`:

```ini
[Definition]
failregex = ^<HOST>.*"(GET|POST).*" 401
            ^<HOST>.*"(GET|POST).*" 403
ignoreregex =
```

### 3. Security Scanning

```bash
# Run security audit
npm audit

# Check for vulnerabilities
snyk test
```

## Next Steps

- [Kubernetes Deployment](KUBERNETES_DEPLOYMENT.md) - Enterprise scale
- [Monitoring Guide](MONITORING.md) - Observability
- [Troubleshooting](TROUBLESHOOTING.md) - Common issues
