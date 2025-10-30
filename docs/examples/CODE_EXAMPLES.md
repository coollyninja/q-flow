# Q Flow Code Examples & Usage Guide

**Production-ready examples for implementing Q Flow with Amazon Q Developer**

This guide provides comprehensive code examples, configuration templates, and integration patterns for building multi-agent workflows with Q Flow and Amazon Q Developer.

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Agent Configurations](#agent-configurations)
3. [Flow Definitions](#flow-definitions)
4. [MCP Server Setup](#mcp-server-setup)
5. [Integration Examples](#integration-examples)
6. [Q CLI Commands](#q-cli-commands)
7. [Best Practices](#best-practices)
8. [Troubleshooting](#troubleshooting)

---

## Quick Start

### Prerequisites

- Amazon Q Developer CLI installed (`npm install -g @aws/amazon-q-developer-cli`)
- Node.js 18+ or Python 3.9+
- Git
- PostgreSQL (for memory service)

### Setup

```bash
# 1. Create Q Flow directory structure
mkdir -p .qflow/{agents,flows,mcp-servers,logs,backups}

# 2. Copy agent configurations
cp docs/examples/agents/*.json .qflow/agents/

# 3. Register MCP servers
bash docs/examples/mcp/register-servers.sh

# 4. Verify setup
q mcp status
q chat --agent .qflow/agents/planner.json "Hello, Q Flow!"
```

---

## Agent Configurations

Q Flow uses specialized agents for different workflow stages. Each agent is configured with specific tools, permissions, and behavior patterns.

### Available Agents

| Agent | Purpose | Key Tools | Config File |
|-------|---------|-----------|-------------|
| **Planner** | Strategic planning, task decomposition | `fs_read`, `@git/*`, `@memory/read_context` | `planner.json` |
| **Coder** | Code implementation, refactoring | `fs_read`, `fs_write`, `@git/*`, `@lint/*` | `coder.json` |
| **Tester** | Test generation, execution, coverage | `fs_write`, `execute_bash`, `@test/*` | `tester.json` |
| **Reviewer** | Code review, security analysis | `fs_read`, `@review/*`, `@security/*` | `reviewer.json` |
| **Documenter** | Documentation generation | `fs_write`, `@doc/*`, `@git/git_log` | `documenter.json` |

### Agent Configuration Structure

```json
{
  "agentId": "qflow-planner-v1",
  "agentName": "Q Flow Planner",
  "description": "Strategic planning agent for task decomposition",

  "model": {
    "provider": "amazon-q",
    "temperature": 0.7,
    "maxTokens": 4096
  },

  "tools": ["fs_read", "@git/git_status", "@memory/read_context"],
  "allowedTools": ["fs_read", "@git/git_status"],

  "toolsSettings": {
    "fs_read": {
      "allowedPaths": ["**/*.md", "src/**"],
      "deniedPaths": ["**/.env", "**/secrets/**"]
    }
  },

  "hooks": {
    "agentSpawn": {
      "actions": [
        {
          "type": "load_context",
          "source": "@memory/read_context",
          "filter": { "namespace": ["planning"], "recency": "30d" }
        }
      ]
    }
  }
}
```

### Using Agents

```bash
# Planning
q chat \
  --agent .qflow/agents/planner.json \
  --trust-tools=fs_read,@git/git_status \
  "Create a plan for implementing user authentication"

# Code Implementation
q chat \
  --agent .qflow/agents/coder.json \
  --trust-tools=fs_read,fs_write,@git/git_diff \
  "Implement the authentication module from the plan"

# Testing
q chat \
  --agent .qflow/agents/tester.json \
  --trust-tools=fs_read,fs_write,execute_bash \
  "Generate and run tests for the auth module"

# Code Review
q chat \
  --agent .qflow/agents/reviewer.json \
  --trust-tools=fs_read,@git/git_diff,@review/security_scan \
  "Review the authentication implementation for security issues"

# Documentation
q chat \
  --agent .qflow/agents/documenter.json \
  --trust-tools=fs_read,fs_write,@doc/generate_api_docs \
  "Generate API documentation for the auth module"
```

---

## Flow Definitions

Flows orchestrate multiple agents in coordinated workflows. Q Flow supports YAML/JSON flow definitions with node graphs, parallelization, and conditional logic.

### Flow Examples

#### 1. Feature Development Flow

**Location:** `/Users/b/src/coollyninja/q-flow/docs/examples/flows/feature-development.yaml`

Complete end-to-end feature development with planning, implementation, testing, review, and documentation.

**Key Features:**
- Strategic planning with task decomposition
- Automated code implementation
- Test generation and execution
- Code review with auto-fix
- Documentation generation
- Conditional logic for testing and review
- Pull request creation

**Usage:**
```bash
qflow run feature-development.yaml \
  --input repository=/path/to/repo \
  --input branch=main \
  --input featureDescription="Add user profile page" \
  --input requireTests=true \
  --input requireReview=true
```

#### 2. Code Review Flow

**Location:** `/Users/b/src/coollyninja/q-flow/docs/examples/flows/code-review.yaml`

Comprehensive automated code review with parallel analysis, security scanning, and PR comments.

**Key Features:**
- Parallel static analysis, security scanning, linting, and performance checks
- Finding aggregation and prioritization
- Auto-fix capabilities for simple issues
- Validation after fixes
- PR comment generation
- Blocking on critical issues

**Usage:**
```bash
qflow run code-review.yaml \
  --input repository=/path/to/repo \
  --input target=123 \
  --input baseBranch=main \
  --input reviewDepth=standard \
  --input autoFix=false
```

#### 3. Documentation Generation Flow

**Location:** `/Users/b/src/coollyninja/q-flow/docs/examples/flows/documentation-generation.yaml`

Automated documentation generation including README, API docs, guides, and architecture diagrams.

**Key Features:**
- Project structure analysis
- Parallel documentation generation
- Architecture diagram creation
- Changelog updates
- Contributing guide generation
- Documentation validation
- Coverage reporting

**Usage:**
```bash
qflow run documentation-generation.yaml \
  --input repository=/path/to/repo \
  --input scope=full \
  --input includeArchitecture=true \
  --input includeTutorials=true
```

### Flow Structure

```yaml
flow:
  id: feature-development-v1
  name: "Feature Development"
  version: "1.0.0"

inputs:
  repository:
    type: string
    required: true
  featureDescription:
    type: string
    required: true

policies:
  toolTrust:
    - fs_read
    - fs_write
    - "@git/git_status"

nodes:
  - id: plan
    type: Plan
    agent: planner
    inputs:
      goal: "${inputs.featureDescription}"
    onSuccess: code_implementation
    onFailure: halt

  - id: code_implementation
    type: CodeEdit
    agent: coder
    inputs:
      plan: "${nodes.plan.outputs.plan}"
    onSuccess: generate_tests
```

---

## MCP Server Setup

Model Context Protocol (MCP) servers provide tools and capabilities to agents. Q Flow includes scripts for registering common MCP servers.

### Registration Script

**Location:** `/Users/b/src/coollyninja/q-flow/docs/examples/mcp/register-servers.sh`

Automated registration of common MCP servers:

```bash
# Run the registration script
bash docs/examples/mcp/register-servers.sh

# Verify registered servers
q mcp list
q mcp status
```

### Registered Servers

| Server | Tools | Scope |
|--------|-------|-------|
| **git** | git_status, git_diff, git_log, git_commit | workspace |
| **filesystem** | read_file, write_file, list_directory | workspace |
| **github** | create_pr, comment_pr, list_prs | global |
| **search** | code_search, semantic_search | workspace |
| **testing** | run_tests, coverage_report, debug_test | workspace |
| **lint** | run_linter, auto_fix | workspace |
| **documentation** | extract_comments, generate_api_docs | workspace |
| **security** | security_scan, vulnerability_report | workspace |
| **review** | static_analysis, complexity_analysis | workspace |
| **memory** | read_context, write_context, search_memory | workspace |

### MCP Configuration

**Location:** `/Users/b/src/coollyninja/q-flow/docs/examples/mcp/mcp-config.json`

Central configuration for all MCP servers:

```json
{
  "mcpServers": {
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"],
      "scope": "workspace",
      "trustLevel": "workspace",
      "autoStart": true
    }
  },
  "globalSettings": {
    "trustModel": "explicit",
    "defaultTimeout": 120000
  }
}
```

### Custom MCP Server

**Location:** `/Users/b/src/coollyninja/q-flow/docs/examples/mcp/sample-mcp-server.js`

Template for creating custom MCP servers:

```javascript
const { Server } = require('@modelcontextprotocol/sdk/server');

class QFlowMCPServer {
  constructor(name, version = '1.0.0') {
    this.name = name;
    this.server = new Server({ name, version });
  }

  getTools() {
    return [
      {
        name: 'example_tool',
        description: 'Tool description',
        inputSchema: { /* ... */ }
      }
    ];
  }
}
```

---

## Integration Examples

### Orchestrator Implementation

**Location:** `/Users/b/src/coollyninja/q-flow/docs/examples/integration/orchestrator.ts`

Core flow execution engine that manages agent coordination and Q CLI integration:

```typescript
import { FlowOrchestrator } from './orchestrator';

const orchestrator = new FlowOrchestrator('/path/to/workspace');

// Listen to events
orchestrator.on('flow:start', (data) => {
  console.log('Flow started:', data);
});

orchestrator.on('node:complete', (data) => {
  console.log('Node completed:', data);
});

// Execute flow
const runId = await orchestrator.executeFlow(flowDefinition, {
  repository: '/path/to/repo',
  featureDescription: 'Add authentication'
});
```

**Key Features:**
- Flow execution management
- Node orchestration with topological sorting
- Q CLI adapter for agent execution
- Event-driven architecture
- Variable resolution and context management
- Error handling and retry logic

### Memory Service

**Location:** `/Users/b/src/coollyninja/q-flow/docs/examples/integration/memory-service.ts`

Hybrid memory system with vector search and relational storage:

```typescript
import { MemoryService } from './memory-service';

const memory = new MemoryService('postgresql://localhost:5432/qflow');

// Write memory
await memory.write(
  'planning',
  'Decision: Use tiered pricing model',
  { tags: ['decision', 'pricing'] }
);

// Search memory
const results = await memory.search('pricing decisions', {
  namespace: 'planning',
  topK: 5
});

// Get context for agents
const context = await memory.getContext({
  namespace: ['planning', 'implementation'],
  recency: '30d'
});
```

**Key Features:**
- Vector search for semantic similarity
- Relational storage for exact queries
- Namespace organization
- Tag-based filtering
- Recency-based retrieval
- Context generation for agents

---

## Q CLI Commands

**Location:** `/Users/b/src/coollyninja/q-flow/docs/examples/templates/q-cli-commands.sh`

Comprehensive collection of Q CLI commands for Q Flow integration.

### Basic Commands

```bash
# Interactive chat
q chat

# Non-interactive mode
q chat --no-interactive "Generate unit tests"

# Custom agent
q chat --agent .qflow/agents/planner.json "Create implementation plan"

# Tool trust
q chat --trust-tools=fs_read,fs_write,@git/git_status "Refactor code"
```

### MCP Management

```bash
# Add MCP server
q mcp add --name git --command "npx -y @modelcontextprotocol/server-git" --scope workspace

# List servers
q mcp list

# Check status
q mcp status
```

### Agent Workflows

```bash
# Planning → Implementation → Testing → Review → Documentation
PLAN=$(q chat --agent planner.json --no-interactive "Plan feature X")
CODE=$(q chat --agent coder.json --no-interactive "Implement: $PLAN")
TESTS=$(q chat --agent tester.json --no-interactive "Test: $CODE")
REVIEW=$(q chat --agent reviewer.json --no-interactive "Review: $CODE")
DOCS=$(q chat --agent documenter.json --no-interactive "Document: $CODE")
```

### CI/CD Integration

```bash
# CI mode with JSON output
q chat \
  --agent reviewer.json \
  --trust-tools=fs_read,@review/security_scan \
  --no-interactive \
  --output-format=json \
  "Review PR #${PR_NUMBER}" > review.json

# Exit on test failure
q chat --agent tester.json --no-interactive "Run all tests" || exit 1
```

---

## Best Practices

### 1. Agent Configuration

- **Principle of Least Privilege**: Grant only necessary tool permissions
- **Path Restrictions**: Use `allowedPaths` and `deniedPaths` to limit file access
- **Tool Trust**: Explicitly list trusted tools; avoid `--trust-all-tools` in production
- **Namespacing**: Organize memory by namespace (planning, implementation, testing)

### 2. Flow Design

- **Idempotency**: Design nodes to be rerunnable without side effects
- **Error Handling**: Use `onFailure` strategies (halt, retry, continue)
- **Parallelization**: Run independent nodes in parallel for performance
- **Timeouts**: Set appropriate timeouts for long-running operations
- **Conditional Logic**: Use Decision nodes for dynamic workflow paths

### 3. Security

- **Secrets Management**: Never commit `.env` files or credentials
- **Deny Lists**: Block dangerous commands (`rm -rf`, `sudo`, etc.)
- **Approval Workflows**: Require approval for destructive operations
- **Audit Logging**: Enable comprehensive logging for compliance
- **MCP Server Trust**: Use `trustLevel` to control server permissions

### 4. Memory Management

- **Retention Policies**: Set appropriate retention periods (30d, 60d, 90d)
- **Namespace Strategy**: Use hierarchical namespaces (project/feature/component)
- **Tagging**: Tag memories for efficient retrieval
- **Vector Search**: Leverage semantic search for context retrieval
- **Cleanup**: Regularly archive or delete stale memories

### 5. Performance

- **Streaming**: Use streaming for real-time feedback
- **Caching**: Cache agent outputs and tool results
- **Batch Operations**: Batch similar operations when possible
- **Resource Limits**: Set `maxConcurrent` for parallel execution
- **Token Management**: Monitor token usage for cost optimization

### 6. Testing

- **Flow Testing**: Test flows with sample data before production use
- **Agent Validation**: Verify agent configurations with test prompts
- **MCP Server Testing**: Test MCP servers independently
- **Integration Testing**: Test end-to-end workflows
- **Rollback Plans**: Maintain backups and rollback procedures

---

## Troubleshooting

### Common Issues

#### 1. Agent Not Found

```bash
# Error: Agent configuration not found
# Solution: Verify agent path
ls -la .qflow/agents/
q chat --agent $(pwd)/.qflow/agents/planner.json "Test"
```

#### 2. Tool Permission Denied

```bash
# Error: Tool not trusted
# Solution: Add tool to trust list
q chat --trust-tools=fs_read,fs_write,@git/git_status "Execute"
```

#### 3. MCP Server Not Responding

```bash
# Check server status
q mcp status

# Restart server
q mcp remove --name git
q mcp add --name git --command "npx -y @modelcontextprotocol/server-git" --scope workspace
```

#### 4. Memory Service Connection Error

```bash
# Verify PostgreSQL is running
pg_isready -h localhost -p 5432

# Check connection string
export QFLOW_DB_URL="postgresql://user:pass@localhost:5432/qflow"
```

#### 5. Flow Execution Timeout

```yaml
# Increase node timeout
nodes:
  - id: long_task
    timeout: 600000  # 10 minutes
```

### Debugging

```bash
# Enable verbose logging
q chat --verbose --agent planner.json "Debug test"

# Enable debug mode
q chat --debug --agent coder.json "Debug implementation"

# Check Q CLI logs
tail -f ~/.config/q/logs/cli.log

# Check MCP server logs
tail -f .qflow/logs/mcp.log
```

### Getting Help

- **Documentation**: [Amazon Q Developer Docs](https://docs.aws.amazon.com/amazonq/)
- **Q CLI Reference**: [Command Reference](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-reference.html)
- **MCP Specification**: [Model Context Protocol](https://modelcontextprotocol.io/)
- **Q Flow Issues**: File issues in the Q Flow repository

---

## Example Projects

### Starter Templates

```bash
# Create new Q Flow project
mkdir my-qflow-project
cd my-qflow-project

# Initialize Q Flow
mkdir -p .qflow/{agents,flows,mcp-servers,logs}

# Copy templates
cp -r /path/to/q-flow/docs/examples/agents .qflow/
cp -r /path/to/q-flow/docs/examples/flows .qflow/

# Register MCP servers
bash /path/to/q-flow/docs/examples/mcp/register-servers.sh

# Run first flow
qflow run .qflow/flows/feature-development.yaml \
  --input repository=$(pwd) \
  --input featureDescription="Hello World feature"
```

### Integration Patterns

#### 1. CI/CD Pipeline

```yaml
# .github/workflows/qflow-review.yml
name: Q Flow Code Review

on: [pull_request]

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Q CLI
        run: npm install -g @aws/amazon-q-developer-cli
      - name: Run Review
        run: |
          q chat \
            --agent .qflow/agents/reviewer.json \
            --trust-tools=fs_read,@git/git_diff \
            --no-interactive \
            "Review PR #${{ github.event.pull_request.number }}"
```

#### 2. Pre-commit Hook

```bash
#!/bin/bash
# .git/hooks/pre-commit

# Run code review before commit
q chat \
  --agent .qflow/agents/reviewer.json \
  --trust-tools=fs_read,@git/git_diff \
  --no-interactive \
  "Review staged changes" \
  || exit 1
```

---

## Next Steps

1. **Explore Examples**: Review all example files in `/Users/b/src/coollyninja/q-flow/docs/examples/`
2. **Customize Agents**: Modify agent configurations for your specific needs
3. **Create Flows**: Design custom flows for your workflows
4. **Develop MCP Servers**: Build custom MCP servers for specialized tools
5. **Integrate**: Add Q Flow to your CI/CD pipeline
6. **Monitor**: Set up monitoring and logging for production use
7. **Optimize**: Fine-tune agent configurations and flow definitions
8. **Scale**: Deploy orchestrator as a service for team use

---

## Resources

- **Agent Configs**: `/Users/b/src/coollyninja/q-flow/docs/examples/agents/`
- **Flow Definitions**: `/Users/b/src/coollyninja/q-flow/docs/examples/flows/`
- **MCP Setup**: `/Users/b/src/coollyninja/q-flow/docs/examples/mcp/`
- **Integration Code**: `/Users/b/src/coollyninja/q-flow/docs/examples/integration/`
- **Templates**: `/Users/b/src/coollyninja/q-flow/docs/examples/templates/`

---

**Generated with Q Flow** | [Documentation](../DESIGN_SPEC.md) | [GitHub](#)
