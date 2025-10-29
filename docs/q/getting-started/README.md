# Getting Started with Claude Flow for Amazon Q Developer

Fast-track guide to deploying and using Claude Flow with Amazon Q Developer.

## Quick Navigation

- [Quick Start Guide](./QUICK_START.md) - Deploy in 15 minutes
- [Installation Options](./INSTALLATION.md) - Detailed setup for STDIO and HTTP
- [Configuration Guide](./CONFIGURATION.md) - Q Developer configuration
- [First Project](./FIRST_PROJECT.md) - Your first multi-agent workflow
- [Requirements](./REQUIREMENTS.md) - Prerequisites and dependencies
- [Security Checklist](./SECURITY_CHECKLIST.md) - Pre-deployment security review

## Overview

This section provides everything needed to get Claude Flow running with Amazon Q Developer in a production-ready environment. Choose your path based on your deployment needs:

### Path 1: Quick Start (15 minutes)
Best for: Initial evaluation, development environments
- [Quick Start Guide](./QUICK_START.md)

### Path 2: Local STDIO (1 hour)
Best for: Air-gapped environments, developer workstations
- [Installation - STDIO Mode](./INSTALLATION.md#stdio-mode)
- [Configuration - Local Setup](./CONFIGURATION.md#local-configuration)

### Path 3: Remote HTTP (2-3 hours)
Best for: Team deployments, enterprise environments
- [Installation - HTTP Mode](./INSTALLATION.md#http-mode)
- [Configuration - OAuth Setup](./CONFIGURATION.md#oauth-configuration)

## What You'll Learn

By completing this section, you will:

1. Understand deployment options (STDIO vs HTTP)
2. Install and configure Claude Flow MCP server
3. Connect Amazon Q Developer to the server
4. Execute your first agent workflow
5. Implement security best practices
6. Troubleshoot common setup issues

## Prerequisites

Before starting, ensure you have:

- Amazon Q Developer installed (CLI or IDE)
- Node.js 18+ installed
- Git command-line tools
- Basic understanding of MCP (Model Context Protocol)
- Network access (for HTTP mode) or local execution rights (STDIO mode)

See [Requirements](./REQUIREMENTS.md) for detailed prerequisites.

## Documents in This Section

### [QUICK_START.md](./QUICK_START.md)
15-minute deployment guide covering:
- Fastest path to running system
- Single-command setup
- First agent execution
- Basic troubleshooting

**Audience**: All users
**Time**: 15 minutes
**Prerequisites**: None

### [INSTALLATION.md](./INSTALLATION.md)
Detailed installation guide covering:
- STDIO mode (local execution)
- HTTP mode (remote server with OAuth)
- Package configuration
- Environment setup
- Verification steps

**Audience**: Developers, DevOps
**Time**: 1-3 hours depending on mode
**Prerequisites**: System access, package management

### [CONFIGURATION.md](./CONFIGURATION.md)
Q Developer configuration guide covering:
- CLI configuration (mcp.json, default.json)
- IDE configuration (VS Code, JetBrains)
- Tool permissions and allow-lists
- OAuth setup (HTTP mode)
- Environment variables

**Audience**: Developers, DevOps
**Time**: 30-60 minutes
**Prerequisites**: Installation complete

### [FIRST_PROJECT.md](./FIRST_PROJECT.md)
Step-by-step tutorial covering:
- Creating a basic agent workflow
- Using core MCP tools
- Memory and state management
- Multi-agent coordination
- Error handling

**Audience**: Developers
**Time**: 1-2 hours
**Prerequisites**: Installation and configuration complete

### [REQUIREMENTS.md](./REQUIREMENTS.md)
Prerequisites guide covering:
- System requirements
- Software dependencies
- Network requirements
- Access permissions
- Security requirements

**Audience**: All users, Security teams
**Time**: 15 minutes
**Prerequisites**: None

### [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md)
Pre-deployment security review covering:
- Security assessment
- Permission configuration
- Secrets management
- Network security
- Compliance verification

**Audience**: Security teams, DevOps
**Time**: 30-60 minutes
**Prerequisites**: Security policies defined

## Common Scenarios

### Scenario 1: Developer Evaluation
**Goal**: Test Claude Flow quickly

1. [Quick Start Guide](./QUICK_START.md)
2. [First Project](./FIRST_PROJECT.md)

**Time**: 30 minutes

### Scenario 2: Air-Gapped Production
**Goal**: Deploy to secure environment without internet access

1. [Requirements](./REQUIREMENTS.md)
2. [Installation - STDIO Mode](./INSTALLATION.md#stdio-mode)
3. [Security Checklist](./SECURITY_CHECKLIST.md)
4. [Configuration - Local](./CONFIGURATION.md#local-configuration)

**Time**: 2-3 hours

### Scenario 3: Team Deployment
**Goal**: Deploy for multiple developers with central control

1. [Requirements](./REQUIREMENTS.md)
2. [Installation - HTTP Mode](./INSTALLATION.md#http-mode)
3. [Configuration - OAuth](./CONFIGURATION.md#oauth-configuration)
4. [Security Checklist](./SECURITY_CHECKLIST.md)

**Time**: 3-4 hours

### Scenario 4: Enterprise Production
**Goal**: Full production deployment with compliance

1. [Requirements](./REQUIREMENTS.md)
2. [Security Checklist](./SECURITY_CHECKLIST.md)
3. [Installation - HTTP Mode](./INSTALLATION.md#http-mode)
4. [Configuration - Enterprise](./CONFIGURATION.md#enterprise-configuration)
5. See also: [Operations - Deployment](../operations/DEPLOYMENT.md)

**Time**: 1-2 days

## Troubleshooting Quick Reference

### Server Not Loading
- Check MCP server is running: `q mcp status`
- Verify configuration: `cat ~/.aws/amazonq/mcp.json`
- See: [Troubleshooting](../operations/TROUBLESHOOTING.md#server-not-loading)

### Tools Not Visible
- Run `/tools` in Q to list available tools
- Check tool permissions in configuration
- See: [Configuration - Permissions](./CONFIGURATION.md#tool-permissions)

### OAuth Issues (HTTP mode)
- Run `/mcp` in Q CLI to reinitiate OAuth flow
- Check OAuth configuration and redirect URLs
- See: [Configuration - OAuth](./CONFIGURATION.md#oauth-troubleshooting)

### Permission Denied Errors
- Review tool allow-lists and deny-lists
- Check file path permissions
- See: [Security Checklist](./SECURITY_CHECKLIST.md#permissions)

## Next Steps

After completing getting started:

1. **Learn Core Features**: [Core Features Overview](../core-features/README.md)
2. **Explore Agents**: [Agent Documentation](../agents/README.md)
3. **Try Examples**: [Examples](../examples/README.md)
4. **Deploy to Production**: [Operations Guide](../operations/README.md)

## Support Resources

- **Complete Index**: [INDEX.md](../INDEX.md)
- **Main Documentation**: [README.md](../README.md)
- **Troubleshooting**: [Operations - Troubleshooting](../operations/TROUBLESHOOTING.md)
- **FAQ**: [Operations - FAQ](../operations/FAQ.md)

---

**Last Updated**: 2025-10-28
**Version**: 2.7.15
**Status**: Stable
