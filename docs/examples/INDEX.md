# Q Flow Examples Index

**Complete reference of all code examples and templates**

## Overview

This directory contains **4,670+ lines** of production-ready code examples, configurations, and templates for implementing Q Flow with Amazon Q Developer.

### Quick Navigation

- **[CODE_EXAMPLES.md](CODE_EXAMPLES.md)** - Comprehensive usage guide (recommended starting point)
- **[README.md](README.md)** - Directory overview and quick start
- **[DESIGN_SPEC.md](../DESIGN_SPEC.md)** - Architecture and design specification

---

## File Index

### Agent Configurations (`agents/`)

Custom agent configurations for specialized workflow roles:

| File | Purpose | Lines | Key Features |
|------|---------|-------|--------------|
| **planner.json** | Strategic planning & task decomposition | 152 | Read-only access, memory integration, risk assessment |
| **coder.json** | Code implementation & refactoring | 196 | File operations, linting, formatting, git integration |
| **tester.json** | Test generation & execution | 191 | Coverage analysis, multiple frameworks, auto-debugging |
| **reviewer.json** | Code review & security analysis | 241 | Security scanning, performance analysis, static analysis |
| **documenter.json** | Documentation generation | 235 | API docs, diagrams, changelogs, validation |

**Total:** 1,015 lines | **Usage:** `q chat --agent .qflow/agents/<agent>.json`

### Flow Definitions (`flows/`)

Production-ready workflow orchestrations:

| File | Purpose | Nodes | Lines | Duration Estimate |
|------|---------|-------|-------|-------------------|
| **feature-development.yaml** | End-to-end feature implementation | 14 | 424 | 15-45 min |
| **code-review.yaml** | Automated code review with parallel checks | 12 | 338 | 5-15 min |
| **documentation-generation.yaml** | Complete documentation suite | 12 | 386 | 10-30 min |

**Total:** 1,148 lines | **Usage:** `qflow run .qflow/flows/<flow>.yaml`

**Features:**
- Conditional logic and decision nodes
- Parallel execution for performance
- Error handling and retry strategies
- Memory persistence
- Artifact generation
- CI/CD integration ready

### MCP Server Setup (`mcp/`)

Model Context Protocol server configurations:

| File | Purpose | Lines | Key Features |
|------|---------|-------|--------------|
| **register-servers.sh** | Automated server registration | 245 | 13 pre-configured servers, environment-aware, verification |
| **mcp-config.json** | Central MCP configuration | 251 | Trust policies, path restrictions, server definitions |
| **sample-mcp-server.js** | Custom server template | 201 | Tool implementation, safety checks, error handling |

**Total:** 697 lines | **Usage:** `bash mcp/register-servers.sh`

**Registered Servers:**
- Git operations (status, diff, log, commit)
- File system operations
- GitHub API integration
- Code search and semantic search
- Testing and coverage
- Linting and formatting
- Documentation generation
- Security scanning
- Code review and analysis
- Memory management
- HTTP/fetch operations
- AWS SDK integration (optional)

### Integration Code (`integration/`)

TypeScript implementations of core Q Flow components:

| File | Purpose | Lines | Key Components |
|------|---------|-------|----------------|
| **orchestrator.ts** | Flow execution engine | 427 | FlowOrchestrator, QCLIAdapter, node execution, event system |
| **memory-service.ts** | Memory & context management | 526 | MemoryService, VectorStore, search, context generation |

**Total:** 953 lines | **Usage:** Import into TypeScript/JavaScript applications

**Features:**
- Event-driven architecture
- Variable resolution
- Topological sorting
- Q CLI integration
- Vector search (semantic)
- Relational storage (exact)
- Namespace organization
- Tag-based filtering

### Templates (`templates/`)

Reusable code templates and command references:

| File | Purpose | Lines | Content |
|------|---------|-------|---------|
| **q-cli-commands.sh** | Q CLI command examples | 457 | 100+ commands, patterns, CI/CD integration, error handling |

**Total:** 457 lines | **Categories:**
- Basic Q CLI commands
- Custom agent usage
- Tool trust configuration
- MCP server management
- Agent workflows (Plan → Code → Test → Review → Doc)
- Batch processing
- CI/CD integration
- Debugging and troubleshooting
- Helper functions

### Documentation

| File | Purpose | Content |
|------|---------|---------|
| **CODE_EXAMPLES.md** | Comprehensive usage guide | Full documentation with examples, best practices, troubleshooting |
| **README.md** | Quick start and overview | Setup instructions, usage patterns, configuration guidelines |
| **INDEX.md** | This file | Complete reference index |

---

## Usage Scenarios

### Scenario 1: Feature Development

```bash
# 1. Plan the feature
q chat --agent agents/planner.json "Plan user authentication feature"

# 2. Implement the code
q chat --agent agents/coder.json --trust-tools=fs_read,fs_write "Implement auth"

# 3. Generate tests
q chat --agent agents/tester.json --trust-tools=fs_write,execute_bash "Test auth"

# 4. Review the code
q chat --agent agents/reviewer.json --trust-tools=fs_read,@review/security_scan "Review auth"

# 5. Generate documentation
q chat --agent agents/documenter.json --trust-tools=fs_write "Document auth"
```

**Or use the complete flow:**
```bash
qflow run flows/feature-development.yaml \
  --input featureDescription="User authentication with JWT"
```

### Scenario 2: Code Review in CI/CD

```bash
# Automated PR review
q chat \
  --agent agents/reviewer.json \
  --trust-tools=fs_read,@git/git_diff,@review/security_scan \
  --no-interactive \
  --output-format=json \
  "Review PR #${PR_NUMBER}" > review-results.json

# Or use the flow
qflow run flows/code-review.yaml \
  --input target=${PR_NUMBER} \
  --input autoFix=false \
  --input commentOnPR=true
```

### Scenario 3: Documentation Maintenance

```bash
# Generate complete documentation suite
qflow run flows/documentation-generation.yaml \
  --input scope=full \
  --input includeArchitecture=true \
  --input updateChangelog=true
```

### Scenario 4: Custom Integration

```typescript
import { FlowOrchestrator } from './integration/orchestrator';
import { MemoryService } from './integration/memory-service';

// Initialize services
const orchestrator = new FlowOrchestrator('/workspace');
const memory = new MemoryService('postgresql://localhost/qflow');

// Execute flow with memory
orchestrator.on('node:complete', async (data) => {
  await memory.write('execution', `${data.nodeId} completed`, {
    runId: data.runId,
    outputs: data.result.outputs
  });
});

await orchestrator.executeFlow(flowDefinition, inputs);
```

---

## File Statistics

### By Category

| Category | Files | Lines | Purpose |
|----------|-------|-------|---------|
| Agents | 5 | 1,015 | Custom agent configurations |
| Flows | 3 | 1,148 | Workflow orchestrations |
| MCP | 3 | 697 | Server setup and configuration |
| Integration | 2 | 953 | Core component implementations |
| Templates | 1 | 457 | Command examples and patterns |
| Documentation | 3 | 400+ | Guides and references |

### By Language

| Language | Files | Lines | Usage |
|----------|-------|-------|-------|
| JSON | 6 | 1,266 | Agent configs, MCP config |
| YAML | 3 | 1,148 | Flow definitions |
| TypeScript | 2 | 953 | Integration code |
| JavaScript | 1 | 201 | MCP server template |
| Shell | 2 | 702 | Scripts and commands |
| Markdown | 3 | 400+ | Documentation |

**Total:** 16 files, 4,670+ lines of code

---

## Configuration Paths

### Recommended Directory Structure

```
your-project/
├── .qflow/
│   ├── agents/           # Copy from examples/agents/
│   ├── flows/            # Copy from examples/flows/
│   ├── mcp-servers/      # Custom MCP servers
│   ├── logs/             # Execution logs
│   └── backups/          # File backups
├── src/
│   └── qflow/            # Copy from examples/integration/
├── .env                  # Environment variables
└── package.json
```

### Environment Variables

```bash
# Required
export WORKSPACE_ROOT=/path/to/workspace
export QFLOW_DB_URL=postgresql://localhost:5432/qflow

# Optional
export GITHUB_TOKEN=ghp_xxxxx          # For GitHub integration
export AWS_PROFILE=default             # For AWS integration
export AWS_REGION=us-east-1
```

---

## Integration Checklist

### Initial Setup
- [ ] Copy agent configurations to `.qflow/agents/`
- [ ] Run MCP server registration script
- [ ] Verify MCP servers with `q mcp status`
- [ ] Copy flow definitions to `.qflow/flows/`
- [ ] Set up PostgreSQL for memory service
- [ ] Configure environment variables

### Development
- [ ] Test each agent individually
- [ ] Customize agent configurations for your needs
- [ ] Create custom flows for your workflows
- [ ] Develop custom MCP servers if needed
- [ ] Implement orchestrator integration
- [ ] Set up memory service

### Production
- [ ] Configure CI/CD integration
- [ ] Set up monitoring and logging
- [ ] Implement error handling
- [ ] Configure security policies
- [ ] Set up approval workflows
- [ ] Document custom configurations

---

## Support & Resources

### Documentation
- **Main Guide**: [CODE_EXAMPLES.md](CODE_EXAMPLES.md)
- **Quick Start**: [README.md](README.md)
- **Architecture**: [../DESIGN_SPEC.md](../DESIGN_SPEC.md)

### External Resources
- [Amazon Q Developer Documentation](https://docs.aws.amazon.com/amazonq/)
- [Q CLI Command Reference](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-reference.html)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [Amazon Q Custom Agents](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-custom-agents-configuration.html)

### Getting Help
1. Check [CODE_EXAMPLES.md](CODE_EXAMPLES.md) for detailed documentation
2. Review [DESIGN_SPEC.md](../DESIGN_SPEC.md) for architecture details
3. Search existing issues in the repository
4. File a new issue with example code and error details

---

## Version History

- **v1.0.0** (2025-10-30)
  - Initial release
  - 5 custom agent configurations
  - 3 production-ready flow definitions
  - MCP server setup with 13 pre-configured servers
  - 2 integration components (Orchestrator, Memory Service)
  - Comprehensive documentation and examples
  - 4,670+ lines of production-ready code

---

## License & Attribution

**Q Flow Examples** - Production-Ready Amazon Q Developer Integration

Generated by the CODER agent in the Hive Mind collective working on Q Flow documentation.

For more information, see the main [Q Flow repository](#).

---

**Quick Links**

- [Usage Guide](CODE_EXAMPLES.md)
- [Quick Start](README.md)
- [Design Specification](../DESIGN_SPEC.md)
- [Agent Configurations](agents/)
- [Flow Definitions](flows/)
- [MCP Setup](mcp/)
- [Integration Code](integration/)
- [Command Templates](templates/)
