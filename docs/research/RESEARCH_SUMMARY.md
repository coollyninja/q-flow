# Amazon Q Developer Research Summary

**Quick Reference Guide for Q Flow Documentation Project**

## Executive Overview

Amazon Q Developer is AWS's AI-powered development assistant available as VS Code extension and CLI tool. In 2025, it evolved into a comprehensive agentic platform with:

- Enhanced CLI powered by Claude 3.7 Sonnet (March 2025)
- Model Context Protocol (MCP) integration (April 2025)
- Custom agent configuration (July 2025)

## Key Capabilities

### 1. Agentic Development
- Autonomous file read/write
- System command execution
- AWS service interaction
- Iterative debugging and testing
- Tool orchestration

### 2. MCP Integration
- Connect to external tools and services
- Standardized protocol for extensibility
- Supports stdio and HTTP transports
- Growing ecosystem of MCP servers

### 3. Custom Agents
- Specialized agents for specific workflows
- Configurable tools and permissions
- Team-shareable configurations
- Role-based access controls

## Critical File Locations

### VS Code
```
~/.aws/amazonq/agents/default.json       # IDE MCP config
```

### CLI
```
~/.aws/amazonq/mcp.json                  # Global MCP config
~/.aws/amazonq/cli-agents/               # Global agents
.amazonq/mcp.json                        # Project MCP config
.amazonq/agents/                         # Project agents
```

## Essential Commands

### CLI Installation
```bash
# macOS
brew install amazon-q

# Linux
curl --proto '=https' --tlsv1.2 -sSf \
  "https://desktop-release.q.us-east-1.amazonaws.com/latest/q-x86_64-linux.zip" \
  -o "q.zip"
unzip q.zip && ./q/install.sh

# Authenticate
q login

# Verify
q doctor
```

### Chat Commands
```bash
q chat                          # Start chat
q chat --resume                 # Resume conversation
q chat --agent <name>           # Use custom agent
/tools                          # Manage tool permissions
/save                           # Save conversation
/usage                          # Check context usage
/compact                        # Summarize conversation
```

### MCP Management
```bash
q mcp list                      # List MCP servers
```

### Agent Management
```bash
q agent list                    # List custom agents
q agent generate                # AI-assisted agent creation
```

## Quick Start Configurations

### Minimal MCP Server (Git)
```json
{
  "mcpServers": {
    "git": {
      "command": "git-mcp-server",
      "args": [],
      "timeout": 30000
    }
  }
}
```

### Minimal Custom Agent
```json
{
  "name": "developer",
  "description": "General development assistant",
  "prompt": "You are a helpful coding assistant",
  "model": "claude-sonnet-4",
  "tools": ["fs_read", "fs_write", "execute_bash"],
  "allowedTools": ["fs_read"],
  "toolsSettings": {
    "fs_write": {
      "allowedPaths": ["src/**", "tests/**", "docs/**"],
      "deniedPaths": [".env*", "*.key", "secrets/**"]
    }
  }
}
```

## Security Essentials

### Critical Denied Paths
```json
{
  "deniedPaths": [
    ".env*",
    "*.key",
    "*.pem",
    "*.p12",
    "secrets/**",
    ".aws/**",
    "credentials.json"
  ]
}
```

### Critical Denied Commands
```json
{
  "deniedCommands": [
    "rm -rf *",
    "dd *",
    "sudo *",
    "curl * | bash",
    "chmod *"
  ]
}
```

### AWS Service Controls
```json
{
  "use_aws": {
    "allowedServices": ["s3", "lambda", "dynamodb"],
    "deniedServices": ["iam", "organizations", "account"]
  }
}
```

## Multi-Agent Patterns

### 1. Hierarchical
Supervisor coordinates specialist agents
- Use case: Full-stack development
- Pattern: Central agent delegates to specialists

### 2. Swarms
Autonomous parallel collaboration
- Use case: Large-scale refactoring
- Pattern: Independent agents, shared context via git

### 3. Graphs
Deterministic sequential workflows
- Use case: CI/CD pipelines
- Pattern: Step-by-step with dependencies

### 4. Meta Agents
Self-modifying dynamic agents
- Use case: Exploratory development
- Pattern: Agent creates specialists as needed

### 5. Model-Driven
Model acts as own orchestrator
- Use case: Adaptive workflows
- Pattern: No rigid framework, model decides

## Authentication

### AWS Builder ID (Free)
- No AWS account needed
- IDE and CLI only
- 90-day session

### IAM Identity Center (Pro)
- Enterprise controls
- Full platform access
- SSO integration
- MFA support

## Best Practices

### DO
✓ Start with restrictive permissions
✓ Use environment variables for credentials
✓ Review tool permissions regularly
✓ Treat agent configs as code
✓ Document agent purposes
✓ Test agents before deployment
✓ Use MCP from trusted sources
✓ Enable MFA for production

### DON'T
✗ Use `/tools trust-all` in production
✗ Hardcode credentials in configs
✗ Grant excessive AWS service permissions
✗ Skip security reviews
✗ Ignore CloudTrail logs

## Popular MCP Servers

### AWS
```bash
uvx awslabs.aws-documentation-mcp-server@latest
```

### PostgreSQL
```bash
npx -y @modelcontextprotocol/server-postgres
```

### Figma
```bash
npx -y @figma/mcp-server
```

### Git
```bash
git-mcp-server
```

## Monitoring & Auditing

### CloudTrail Query
```bash
aws cloudtrail lookup-events \
  --lookup-attributes AttributeKey=Username,AttributeValue=amazon-q-developer \
  --max-results 50
```

### Check Tool Permissions
```bash
# In q chat
/tools
```

### Verify Installation
```bash
q doctor
q --version
```

## Common Issues & Solutions

### Authentication Failed
```bash
rm -rf ~/.aws/sso/cache
q login
```

### MCP Server Not Loading
```bash
# Validate JSON
cat ~/.aws/amazonq/mcp.json | jq .

# Test server manually
git-mcp-server
```

### Agent Not Found
```bash
q agent list
ls ~/.aws/amazonq/cli-agents/
cat ~/.aws/amazonq/cli-agents/my-agent.json | jq .
```

## Important Dates (2025)

- **March 2025**: Enhanced CLI with agentic capabilities
- **April 29, 2025**: MCP support announced
- **June 2025**: Java transformation CLI GA
- **July 31, 2025**: Custom agents released

## Links

- Full Research Report: `amazon-q-research.md`
- Official Docs: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/
- CLI Docs: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line.html
- GitHub: https://github.com/aws/amazon-q-developer-cli
- MCP Spec: https://modelcontextprotocol.io/

## For Q Flow Project

This research supports the Q Flow documentation initiative by providing:

1. **Comprehensive understanding** of Amazon Q Developer's capabilities
2. **Configuration examples** for custom agents and MCP integration
3. **Security best practices** for enterprise deployment
4. **Multi-agent patterns** applicable to documentation workflows
5. **Practical examples** for getting started

### Recommended Q Flow Agents

Based on this research, suggested agents for Q Flow:

- **researcher**: Information gathering with web search integration
- **architect**: System design and documentation structure
- **writer**: Content creation with style guide adherence
- **reviewer**: Quality assurance and consistency checking
- **integrator**: Coordination and final assembly

---

**Research Agent: RESEARCHER**
**Project: Q Flow Documentation - Hive Mind Collective**
**Date: October 30, 2025**
