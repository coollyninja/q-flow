# Q Flow Examples Directory

Production-ready code examples, configurations, and templates for implementing Q Flow with Amazon Q Developer.

## Directory Structure

```
examples/
├── agents/               # Custom agent configurations
│   ├── planner.json      # Strategic planning agent
│   ├── coder.json        # Code implementation agent
│   ├── tester.json       # Testing and quality agent
│   ├── reviewer.json     # Code review agent
│   └── documenter.json   # Documentation agent
│
├── flows/                # Sample flow definitions
│   ├── feature-development.yaml      # End-to-end feature development
│   ├── code-review.yaml              # Automated code review
│   └── documentation-generation.yaml # Documentation workflow
│
├── mcp/                  # MCP server configurations
│   ├── register-servers.sh           # Server registration script
│   ├── mcp-config.json               # Central MCP configuration
│   └── sample-mcp-server.js          # Custom MCP server template
│
├── integration/          # Integration code examples
│   ├── orchestrator.ts               # Flow execution engine
│   └── memory-service.ts             # Memory and context management
│
├── templates/            # Starter templates
│   └── q-cli-commands.sh             # Q CLI command examples
│
├── CODE_EXAMPLES.md      # Comprehensive usage guide
└── README.md             # This file
```

## Quick Start

### 1. Setup Agent Configurations

```bash
# Copy agent configs to your project
mkdir -p .qflow/agents
cp agents/*.json .qflow/agents/

# Test an agent
q chat --agent .qflow/agents/planner.json "Create a plan for user authentication"
```

### 2. Register MCP Servers

```bash
# Run registration script
bash mcp/register-servers.sh

# Verify registration
q mcp list
q mcp status
```

### 3. Run Sample Flows

```bash
# Create flows directory
mkdir -p .qflow/flows
cp flows/*.yaml .qflow/flows/

# Execute a flow (requires qflow CLI)
qflow run .qflow/flows/feature-development.yaml \
  --input repository=/path/to/repo \
  --input featureDescription="Add user profile page"
```

### 4. Integrate Components

```bash
# Copy integration examples
cp -r integration/ /path/to/your/project/src/

# Install dependencies
npm install pg @modelcontextprotocol/sdk

# Use in your application
import { FlowOrchestrator } from './integration/orchestrator';
import { MemoryService } from './integration/memory-service';
```

## Examples Overview

### Agent Configurations

Each agent is configured for a specific role in the development workflow:

- **Planner** (`agents/planner.json`)
  - Task decomposition and strategic planning
  - Read-only access to codebase
  - Memory integration for context
  - Risk assessment capabilities

- **Coder** (`agents/coder.json`)
  - Code implementation and refactoring
  - File read/write with path restrictions
  - Automatic linting and formatting
  - Git integration for diffs

- **Tester** (`agents/tester.json`)
  - Test generation and execution
  - Coverage analysis
  - Test debugging and fixing
  - Multiple framework support

- **Reviewer** (`agents/reviewer.json`)
  - Code quality analysis
  - Security vulnerability scanning
  - Performance analysis
  - Best practices enforcement

- **Documenter** (`agents/documenter.json`)
  - API documentation generation
  - User guide creation
  - Architecture diagrams
  - Changelog maintenance

### Flow Definitions

Production-ready workflow orchestration:

- **Feature Development** (`flows/feature-development.yaml`)
  - Complete feature implementation workflow
  - 14 nodes with conditional logic
  - Parallel testing and review
  - Automated PR creation

- **Code Review** (`flows/code-review.yaml`)
  - Comprehensive automated review
  - Parallel security, performance, and quality checks
  - Auto-fix capabilities
  - PR commenting integration

- **Documentation Generation** (`flows/documentation-generation.yaml`)
  - Full documentation suite
  - Parallel doc generation
  - Architecture diagrams
  - Validation and coverage

### MCP Server Setup

Model Context Protocol server configurations and templates:

- **Registration Script** (`mcp/register-servers.sh`)
  - Automated registration of 13 common servers
  - Environment-aware configuration
  - Verification and status checks

- **Configuration File** (`mcp/mcp-config.json`)
  - Central MCP server definitions
  - Trust policies and path restrictions
  - Timeout and retry settings

- **Custom Server Template** (`mcp/sample-mcp-server.js`)
  - Starter template for custom servers
  - Tool definition examples
  - Error handling patterns

### Integration Examples

TypeScript implementations of core Q Flow components:

- **Orchestrator** (`integration/orchestrator.ts`)
  - Flow execution engine
  - Node orchestration
  - Q CLI adapter
  - Event-driven architecture
  - Variable resolution

- **Memory Service** (`integration/memory-service.ts`)
  - Vector search for semantic queries
  - Relational storage for exact matches
  - Namespace organization
  - Context generation for agents

### Templates

Reusable code templates and command references:

- **Q CLI Commands** (`templates/q-cli-commands.sh`)
  - 100+ command examples
  - Agent execution patterns
  - MCP management
  - CI/CD integration
  - Error handling

## Usage Patterns

### Pattern 1: Single Agent Execution

```bash
# Use a single agent for a specific task
q chat \
  --agent .qflow/agents/coder.json \
  --trust-tools=fs_read,fs_write \
  --no-interactive \
  "Refactor the authentication module to use async/await"
```

### Pattern 2: Agent Chain

```bash
# Chain multiple agents in sequence
PLAN=$(q chat --agent .qflow/agents/planner.json --no-interactive "Plan feature X")
CODE=$(q chat --agent .qflow/agents/coder.json --no-interactive "Implement: $PLAN")
TESTS=$(q chat --agent .qflow/agents/tester.json --no-interactive "Test: $CODE")
```

### Pattern 3: Flow Orchestration

```yaml
# Use flow definitions for complex workflows
qflow run feature-development.yaml \
  --input repository=/path/to/repo \
  --input featureDescription="Add two-factor authentication" \
  --input requireTests=true \
  --input requireReview=true
```

### Pattern 4: Custom Integration

```typescript
// Integrate Q Flow components into your application
const orchestrator = new FlowOrchestrator('/workspace');
const memory = new MemoryService('postgresql://localhost/qflow');

orchestrator.on('node:complete', async (data) => {
  await memory.write('execution', `Node ${data.nodeId} completed`, {
    runId: data.runId,
    outputs: data.result.outputs
  });
});

await orchestrator.executeFlow(flowDef, inputs);
```

## Configuration Guidelines

### Security Best Practices

1. **Tool Trust**: Use explicit trust lists, avoid `--trust-all-tools`
2. **Path Restrictions**: Limit file access with `allowedPaths` and `deniedPaths`
3. **Secrets**: Never commit `.env` files or credentials
4. **Approval**: Require approval for destructive operations
5. **Audit**: Enable comprehensive logging

### Performance Optimization

1. **Parallelization**: Run independent nodes in parallel
2. **Caching**: Cache agent outputs and tool results
3. **Timeouts**: Set appropriate timeouts (120-600s)
4. **Memory**: Use namespaces and tags for efficient retrieval
5. **Streaming**: Enable streaming for real-time feedback

### Development Workflow

1. **Test Locally**: Test agents and flows in development
2. **Version Control**: Commit agent configs and flow definitions
3. **Environment Variables**: Use env vars for sensitive data
4. **Incremental**: Build flows incrementally, testing each node
5. **Documentation**: Document custom agents and flows

## Integration Checklist

- [ ] Install Amazon Q Developer CLI
- [ ] Copy agent configurations to `.qflow/agents/`
- [ ] Run MCP server registration script
- [ ] Verify MCP servers with `q mcp status`
- [ ] Test each agent individually
- [ ] Copy flow definitions to `.qflow/flows/`
- [ ] Set up PostgreSQL for memory service
- [ ] Configure environment variables
- [ ] Test flows with sample data
- [ ] Set up CI/CD integration
- [ ] Configure monitoring and logging
- [ ] Document custom configurations

## Customization

### Modifying Agents

1. Copy agent template to new file
2. Update `agentId`, `agentName`, and `description`
3. Modify `tools` and `allowedTools` lists
4. Configure `toolsSettings` for path restrictions
5. Customize `systemPrompt` for behavior
6. Add custom `hooks` for lifecycle actions

### Creating Flows

1. Define flow metadata (id, name, version)
2. Specify input parameters
3. Configure policies (tool trust, path restrictions)
4. Design node graph with dependencies
5. Add conditional logic with Decision nodes
6. Set error handling strategies
7. Configure execution settings

### Building MCP Servers

1. Use `mcp/sample-mcp-server.js` as template
2. Define tools with input schemas
3. Implement tool handlers
4. Add safety checks and validation
5. Test server independently
6. Register with `q mcp add`
7. Configure in agent tool lists

## Troubleshooting

### Agent Issues

```bash
# Verify agent configuration
cat .qflow/agents/planner.json | jq

# Test agent with simple prompt
q chat --agent .qflow/agents/planner.json "Hello"

# Check for syntax errors
jq . .qflow/agents/planner.json
```

### MCP Server Issues

```bash
# Check server status
q mcp status

# View server logs
tail -f ~/.config/q/logs/mcp.log

# Re-register server
q mcp remove --name git
bash mcp/register-servers.sh
```

### Flow Execution Issues

```bash
# Validate flow definition
qflow validate feature-development.yaml

# Run with verbose logging
qflow run --verbose feature-development.yaml

# Check flow logs
tail -f .qflow/logs/orchestrator.log
```

## Resources

- **Main Guide**: [CODE_EXAMPLES.md](CODE_EXAMPLES.md)
- **Design Spec**: [../DESIGN_SPEC.md](../DESIGN_SPEC.md)
- **Q CLI Docs**: [AWS Documentation](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-reference.html)
- **MCP Spec**: [Model Context Protocol](https://modelcontextprotocol.io/)

## Support

For issues, questions, or contributions:

1. Check [CODE_EXAMPLES.md](CODE_EXAMPLES.md) for detailed documentation
2. Review [DESIGN_SPEC.md](../DESIGN_SPEC.md) for architecture
3. Search existing issues in the repository
4. File a new issue with example details

---

**Q Flow Examples** | Production-Ready | Amazon Q Developer Integration
