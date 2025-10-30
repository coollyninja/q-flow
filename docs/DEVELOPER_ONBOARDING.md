# Developer Onboarding Guide

Welcome to the Q Flow project! This guide will help you get up and running quickly and provide you with the knowledge you need to contribute effectively.

## Table of Contents

- [Welcome to Q Flow](#welcome-to-q-flow)
- [Quick Start (30 Minutes)](#quick-start-30-minutes)
- [Development Environment Setup](#development-environment-setup)
- [Project Architecture Overview](#project-architecture-overview)
- [Codebase Structure](#codebase-structure)
- [Amazon Q Developer Workflow](#amazon-q-developer-workflow)
- [Development Workflows](#development-workflows)
- [Testing and Quality Guidelines](#testing-and-quality-guidelines)
- [Code Review Process](#code-review-process)
- [Contributing Guidelines](#contributing-guidelines)
- [Troubleshooting and FAQ](#troubleshooting-and-faq)
- [Additional Resources](#additional-resources)

---

## Welcome to Q Flow

**Q Flow** is a node-based, multi-agent orchestration platform that uses **Amazon Q Developer** to plan, implement, review, test, and operate software—end-to-end. We're building the future of AI-orchestrated software development.

### Project Mission

Our goal is to enable teams to orchestrate parallel agent workflows for complex software tasks while maintaining project memory, artifacts, and strong governance. Q Flow transforms individual AI copilot capabilities into reliable, repeatable flows with memory and governance.

### Core Values

- **Quality First**: We build robust, well-tested, and maintainable code
- **Collaboration**: We leverage collective intelligence through multi-agent orchestration
- **Security**: We implement strong tool governance and security controls
- **Innovation**: We push the boundaries of AI-assisted development

---

## Quick Start (30 Minutes)

Follow these steps to get Q Flow running on your local machine in 30 minutes or less.

### Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **Git**
- **VS Code** (recommended IDE)
- **Amazon Q Developer** extension for VS Code
- **AWS Account** with Amazon Q Developer access (Builder ID or IAM Identity Center)

### Initial Setup

```bash
# 1. Clone the repository
git clone <repository-url>
cd q-flow

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# 4. Initialize the database
npm run db:migrate

# 5. Start the development server
npm run dev

# 6. Verify installation
npm test
```

### Verify Your Setup

Open your browser and navigate to `http://localhost:3000`. You should see the Q Flow interface.

Run a simple flow to verify everything is working:

```bash
# Run a basic "Hello World" flow
npm run flow:test
```

If you see a successful completion message, you're ready to start developing!

---

## Development Environment Setup

### Required Tools

#### 1. Amazon Q Developer Setup

Amazon Q Developer is the core AI engine for Q Flow. Follow these steps to set it up:

**In VS Code:**

1. Install the **Amazon Q** extension from the VS Code marketplace
2. Sign in with your AWS Builder ID or IAM Identity Center credentials
3. Configure your Q CLI access:

```bash
# Install Q CLI (if not already installed)
# Follow AWS documentation for your OS

# Verify installation
q --version

# Configure Q CLI for headless mode
q configure

# Test basic functionality
q chat --no-interactive "Hello, Q!"
```

**Configure Custom Agents:**

Q Flow uses custom agents for different node types. Set up the base agent configurations:

```bash
# Create agent configurations directory
mkdir -p ~/.q-flow/agents

# Copy default agent presets
cp config/agents/*.json ~/.q-flow/agents/
```

#### 2. MCP (Model Context Protocol) Tools

Q Flow integrates with MCP servers for extended tool capabilities:

```bash
# Install core MCP servers
q mcp add --name git --command git-mcp-server --scope workspace
q mcp add --name http --command http-mcp-server --scope workspace

# Verify MCP servers
q mcp list
q mcp status
```

#### 3. Recommended VS Code Extensions

Install these extensions for the best development experience:

- **Amazon Q** - AI assistant
- **ESLint** - Code linting
- **Prettier** - Code formatting
- **GitLens** - Git supercharged
- **Thunder Client** - API testing
- **Error Lens** - Inline error highlighting
- **TODO Highlight** - Highlight TODOs in code

#### 4. Environment Configuration

Create and configure your `.env` file:

```bash
# Core Settings
NODE_ENV=development
PORT=3000
LOG_LEVEL=debug

# Database
DATABASE_URL=postgresql://localhost:5432/qflow_dev
REDIS_URL=redis://localhost:6379

# Amazon Q Developer
Q_CLI_PATH=/usr/local/bin/q
Q_AGENT_CONFIG_DIR=~/.q-flow/agents

# MCP Configuration
MCP_SERVERS_CONFIG=~/.q-flow/mcp-servers.json

# Security
TOOL_TRUST_POLICY=strict
ALLOW_DESTRUCTIVE_OPS=false

# Vector Store
VECTOR_STORE_TYPE=faiss
VECTOR_STORE_PATH=./data/vectors

# Artifact Storage
ARTIFACT_STORE_TYPE=local
ARTIFACT_STORE_PATH=./data/artifacts
```

---

## Project Architecture Overview

Q Flow follows a modular, service-oriented architecture. Understanding the high-level architecture is essential for effective development.

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                      Flow Studio (Web UI)                    │
│              React/TypeScript SPA with Real-time Updates     │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                      API Gateway / Router                     │
│              GraphQL & REST APIs, WebSocket Support          │
└────────────────────────┬────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
┌───────▼──────┐  ┌─────▼─────┐  ┌──────▼──────┐
│ Orchestrator │  │  Memory   │  │   Policy &  │
│   Service    │  │  Service  │  │    Audit    │
└───────┬──────┘  └─────┬─────┘  └──────┬──────┘
        │                │                │
┌───────▼──────────────────────────────────┐
│        Agent Runner Pool                  │
│  ┌──────────┐  ┌──────────┐  ┌─────────┐│
│  │ Q Adapter│  │ Q Adapter│  │Q Adapter││
│  │ (Planner)│  │  (Coder) │  │(Tester) ││
│  └──────────┘  └──────────┘  └─────────┘│
└───────┬──────────────────────────────────┘
        │
┌───────▼──────────────────────────────────┐
│      Tool Registry & MCP Runtime          │
│  ┌─────────┐  ┌──────────┐  ┌─────────┐ │
│  │FS Tools │  │Git Tools │  │AWS Tools│ │
│  └─────────┘  └──────────┘  └─────────┘ │
└───────────────────────────────────────────┘
```

### Key Components

1. **Flow Studio (Web)**: React/TypeScript SPA for visual flow editing and monitoring
2. **Orchestrator Service**: Coordinates task execution, manages agents, consolidates results
3. **Agent Runner Pool**: Spawns and manages specialized agents (Planner, Coder, Tester, etc.)
4. **Q Adapter**: Integration layer for Amazon Q Developer CLI and custom agents
5. **Memory Service**: Hybrid vector + relational store for project knowledge
6. **Artifact Store**: Versioned storage for files, diffs, test reports
7. **Tool Registry & MCP Runtime**: Manages built-in and external tools with policy controls
8. **Policy & Audit**: Enforces security policies and maintains audit trails

### Data Flow

A typical flow execution follows this path:

1. **User triggers flow** (via UI, CLI, or chat)
2. **Orchestrator expands** flow into tasks and assigns to agents
3. **Agent Runners** launch Q Adapter sessions with appropriate configurations
4. **Agents retrieve context** from Memory Service and execute tasks via tools
5. **Results aggregated** and stored in Artifact Store
6. **Connectors push** results to Git/CI/chat platforms
7. **Run completes** with immutable audit log

For more details, see the [Design Specification](/Users/b/src/coollyninja/q-flow/docs/DESIGN_SPEC.md).

---

## Codebase Structure

Understanding the codebase organization will help you navigate and contribute effectively.

```
q-flow/
├── .claude-flow/          # Claude Flow configuration
│   └── metrics/           # Flow execution metrics
├── .hive-mind/            # Hive Mind collective intelligence system
│   ├── hive.db            # Swarm coordination database
│   ├── memory.db          # Shared memory store
│   └── sessions/          # Agent session logs
├── docs/                  # Project documentation
│   ├── DESIGN_SPEC.md     # Complete design specification
│   ├── DEVELOPER_ONBOARDING.md  # This document
│   ├── architecture/      # Architecture documentation
│   ├── examples/          # Example configurations
│   │   ├── agents/        # Example agent configs
│   │   ├── flows/         # Example flow definitions
│   │   ├── integration/   # Integration examples
│   │   ├── mcp/           # MCP server examples
│   │   └── templates/     # Reusable templates
│   └── strategy/          # Strategic planning docs
├── src/                   # Source code (to be created)
│   ├── orchestrator/      # Orchestrator service
│   ├── agents/            # Agent implementations
│   ├── adapters/          # Q Developer & MCP adapters
│   ├── memory/            # Memory service
│   ├── artifacts/         # Artifact store
│   ├── policy/            # Policy engine
│   ├── tools/             # Tool registry
│   ├── api/               # API layer
│   └── ui/                # Flow Studio UI
├── config/                # Configuration files
│   ├── agents/            # Agent presets
│   ├── policies/          # Policy definitions
│   └── mcp-servers/       # MCP server configs
├── test/                  # Test suites
│   ├── unit/              # Unit tests
│   ├── integration/       # Integration tests
│   └── e2e/               # End-to-end tests
├── scripts/               # Development scripts
├── migrations/            # Database migrations
└── data/                  # Local data (gitignored)
    ├── vectors/           # Vector embeddings
    └── artifacts/         # Flow artifacts
```

### Key Directories

- **`docs/`**: All project documentation lives here. Always update docs when making significant changes.
- **`src/`**: Core application source code, organized by domain.
- **`config/`**: Configuration files for agents, policies, and tools.
- **`test/`**: Comprehensive test suites at all levels.
- **`.hive-mind/`**: Hive Mind coordination system for multi-agent collaboration.

### Naming Conventions

- **Files**: Use kebab-case for file names (e.g., `agent-runner.ts`)
- **Classes**: Use PascalCase (e.g., `AgentRunner`)
- **Functions**: Use camelCase (e.g., `executeFlow`)
- **Constants**: Use UPPER_SNAKE_CASE (e.g., `MAX_RETRIES`)
- **Interfaces**: Prefix with `I` (e.g., `IFlowConfig`)
- **Types**: Use PascalCase (e.g., `NodeType`)

---

## Amazon Q Developer Workflow

Amazon Q Developer is central to how Q Flow operates. Here's how to use it effectively in this project.

### Core Concepts

1. **Headless Mode**: Q Flow runs Q CLI in non-interactive mode for automation
2. **Custom Agents**: Each node type has a specialized agent configuration
3. **Tool Trust**: Tools are pre-authorized based on security policies
4. **MCP Integration**: External capabilities exposed via MCP servers

### Using Q Developer in Development

#### Interactive Development

When developing features, use Q Developer interactively in VS Code:

```bash
# In VS Code, open Q chat panel and use:
/dev "Implement the CodeEdit node for Q Flow"

# For documentation:
/doc "Document the Agent Runner Pool architecture"

# For code review:
/review "Review the orchestrator service implementation"

# For tests:
/test "Generate tests for the Memory Service"
```

#### Headless Execution (How Q Flow Uses Q)

Q Flow executes Q Developer headlessly for automation:

```bash
# Single-turn execution (Plan node)
q chat --no-interactive \
  --agent planner.json \
  --trust-tools fs_read,@git/git_status \
  "Create a plan for implementing user authentication"

# With MCP tools (CodeEdit node)
q chat --no-interactive \
  --agent coder.json \
  --trust-tools fs_read,fs_write,@git/git_status \
  --trust-all-tools \
  "Implement the authentication service based on the plan"
```

### Custom Agent Configurations

Q Flow uses custom agent configs for each node type. Here's an example:

**`config/agents/coder.json`**:
```json
{
  "name": "Q Flow Coder",
  "description": "Specialized agent for code implementation",
  "tools": [
    "fs_read",
    "fs_write",
    "execute_bash"
  ],
  "allowedTools": [
    "fs_read",
    "fs_write",
    "execute_bash",
    "@git/git_status",
    "@git/git_diff"
  ],
  "toolsSettings": {
    "fs_write": {
      "allowedPaths": ["./src/**", "./test/**"],
      "deniedPaths": [".env", "*.key", "*.pem"]
    },
    "execute_bash": {
      "allowedCommands": ["npm test", "npm run lint", "git status", "git diff"],
      "deniedCommands": ["rm -rf", "git push", "npm publish"]
    }
  },
  "resources": [
    {
      "type": "file",
      "path": "./docs/DESIGN_SPEC.md"
    }
  ],
  "hooks": {
    "agentSpawn": "Load project context and coding standards",
    "userPromptSubmit": "Validate against security policies"
  }
}
```

### Best Practices for Q Developer in Q Flow

1. **Always use custom agents**: Never use the default Q agent for production flows
2. **Minimize tool permissions**: Grant only the tools needed for each task
3. **Use path restrictions**: Limit file system access to necessary directories
4. **Leverage hooks**: Use hooks to inject context and enforce policies
5. **Test headless execution**: Always test agent configs in headless mode before deploying
6. **Monitor token usage**: Track Q API usage to optimize costs

### MCP Tool Development

When adding new capabilities, create MCP servers:

```typescript
// Example: Custom MCP server for Q Flow
import { MCPServer } from '@modelcontextprotocol/sdk';

const server = new MCPServer({
  name: 'qflow-custom-tools',
  version: '1.0.0',
  tools: [
    {
      name: 'flow_status',
      description: 'Get the status of a running flow',
      inputSchema: {
        type: 'object',
        properties: {
          flowId: { type: 'string' }
        },
        required: ['flowId']
      },
      handler: async ({ flowId }) => {
        // Implementation
        return { status: 'running', progress: 75 };
      }
    }
  ]
});

server.start();
```

Register the MCP server:

```bash
q mcp add --name qflow-tools --command node ./mcp-servers/qflow-custom.js --scope workspace
```

---

## Development Workflows

### Common Tasks and Recipes

#### 1. Creating a New Node Type

When adding a new node type to Q Flow:

```bash
# 1. Create the agent configuration
cp config/agents/template.json config/agents/my-node.json
# Edit my-node.json with appropriate tools and permissions

# 2. Implement the node handler
# Create src/nodes/my-node-handler.ts

# 3. Add tests
# Create test/unit/nodes/my-node-handler.test.ts

# 4. Update the node registry
# Edit src/orchestrator/node-registry.ts

# 5. Test the node
npm run test:node my-node

# 6. Document the node
# Add documentation to docs/nodes/my-node.md
```

#### 2. Developing a New Flow

Create and test a new flow:

```bash
# 1. Create flow definition
# Edit config/flows/my-flow.yaml

# 2. Validate the flow
npm run flow:validate config/flows/my-flow.yaml

# 3. Test the flow in dry-run mode
npm run flow:test config/flows/my-flow.yaml --dry-run

# 4. Run the flow with monitoring
npm run flow:run config/flows/my-flow.yaml --watch

# 5. Review artifacts
npm run flow:artifacts my-flow-run-id
```

#### 3. Debugging Agent Issues

When an agent isn't behaving as expected:

```bash
# 1. Enable debug logging
export Q_FLOW_LOG_LEVEL=debug

# 2. Run the flow with verbose output
npm run flow:run --verbose --debug-agent

# 3. Inspect agent session logs
cat .hive-mind/sessions/session-<id>.json

# 4. Test the agent configuration directly
q chat --no-interactive --agent config/agents/my-agent.json --debug "Test prompt"

# 5. Check tool invocations
npm run tools:audit --agent my-agent --run-id <run-id>
```

#### 4. Adding a New MCP Server

Integrate a new external tool:

```bash
# 1. Create the MCP server implementation
# See examples in docs/examples/mcp/

# 2. Test the server locally
node mcp-servers/my-server.js --test

# 3. Register with Q CLI
q mcp add --name my-tool --command node ./mcp-servers/my-server.js --scope workspace

# 4. Verify registration
q mcp list
q mcp status my-tool

# 5. Add to agent configurations that need it
# Edit config/agents/*.json to include "@my-tool/method_name"

# 6. Test integration
npm run test:mcp my-tool
```

#### 5. Working with Memory Service

Store and retrieve project knowledge:

```typescript
// Store a decision in memory
await memoryService.store({
  namespace: 'architecture',
  text: 'Decided to use PostgreSQL for primary storage',
  metadata: {
    source: 'architect-agent',
    tags: ['decision', 'database'],
    timestamp: new Date()
  }
});

// Semantic search
const results = await memoryService.search({
  query: 'database choice rationale',
  namespace: 'architecture',
  limit: 5
});

// Exact lookup
const decision = await memoryService.get({
  id: 'mem_12345'
});
```

#### 6. Managing Artifacts

Work with flow artifacts:

```bash
# List artifacts for a run
npm run artifacts:list --run-id run_12345

# Download an artifact
npm run artifacts:get --path artifact://diffs/feature-x.patch --output ./local.patch

# Store a new artifact
npm run artifacts:store --type diff --file ./changes.patch --run-id run_12345

# Clean up old artifacts
npm run artifacts:prune --older-than 30d
```

---

## Testing and Quality Guidelines

Q Flow maintains high standards for code quality and testing.

### Testing Pyramid

```
           ┌─────────────┐
           │     E2E     │  (10% - Full flow execution)
           │   Tests     │
           └─────────────┘
         ┌─────────────────┐
         │   Integration   │  (30% - Service interactions)
         │     Tests       │
         └─────────────────┘
       ┌───────────────────────┐
       │     Unit Tests        │  (60% - Individual components)
       └───────────────────────┘
```

### Running Tests

```bash
# Run all tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests
npm run test:integration

# Run e2e tests
npm run test:e2e

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch

# Run specific test file
npm test -- agent-runner.test.ts
```

### Writing Tests

#### Unit Test Example

```typescript
// test/unit/agents/agent-runner.test.ts
import { AgentRunner } from '../../../src/agents/agent-runner';
import { QAdapter } from '../../../src/adapters/q-adapter';

describe('AgentRunner', () => {
  let runner: AgentRunner;
  let mockQAdapter: jest.Mocked<QAdapter>;

  beforeEach(() => {
    mockQAdapter = {
      execute: jest.fn(),
      getStatus: jest.fn()
    } as any;

    runner = new AgentRunner(mockQAdapter);
  });

  describe('execute', () => {
    it('should execute agent with correct configuration', async () => {
      const task = {
        type: 'plan',
        prompt: 'Create a plan for feature X',
        agentConfig: 'planner.json'
      };

      mockQAdapter.execute.mockResolvedValue({
        success: true,
        output: 'Plan created successfully'
      });

      const result = await runner.execute(task);

      expect(mockQAdapter.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          agent: 'planner.json',
          prompt: task.prompt
        })
      );
      expect(result.success).toBe(true);
    });

    it('should handle agent execution failures', async () => {
      mockQAdapter.execute.mockRejectedValue(new Error('Q CLI error'));

      await expect(runner.execute({
        type: 'plan',
        prompt: 'Test',
        agentConfig: 'planner.json'
      })).rejects.toThrow('Q CLI error');
    });
  });
});
```

#### Integration Test Example

```typescript
// test/integration/flows/plan-execute-test.integration.test.ts
import { Orchestrator } from '../../../src/orchestrator';
import { MemoryService } from '../../../src/memory';
import { setupTestDatabase, teardownTestDatabase } from '../../helpers/db';

describe('Plan-Execute-Test Flow Integration', () => {
  let orchestrator: Orchestrator;
  let memoryService: MemoryService;

  beforeAll(async () => {
    await setupTestDatabase();
    memoryService = new MemoryService();
    orchestrator = new Orchestrator({ memoryService });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('should complete plan-execute-test flow successfully', async () => {
    const flow = {
      nodes: [
        { id: 'plan', type: 'Plan', params: { goal: 'Add logger' } },
        { id: 'code', type: 'CodeEdit', params: { taskRef: 'plan' } },
        { id: 'test', type: 'Test', params: { targetRef: 'code' } }
      ],
      edges: [
        { from: 'plan', to: 'code' },
        { from: 'code', to: 'test' }
      ]
    };

    const run = await orchestrator.execute(flow);

    expect(run.status).toBe('Succeeded');
    expect(run.artifacts).toHaveLength(3); // Plan, diff, test report

    // Verify memory was updated
    const memories = await memoryService.search({
      query: 'logger implementation',
      namespace: run.id
    });
    expect(memories.length).toBeGreaterThan(0);
  });
});
```

### Code Quality Standards

#### Linting and Formatting

```bash
# Run ESLint
npm run lint

# Fix auto-fixable issues
npm run lint:fix

# Run Prettier
npm run format

# Check formatting
npm run format:check
```

#### Type Checking

```bash
# Run TypeScript type checker
npm run type-check

# Watch mode
npm run type-check:watch
```

#### Code Coverage Requirements

- **Overall coverage**: Minimum 80%
- **Critical paths**: Minimum 90%
- **New code**: Minimum 85%

```bash
# Generate coverage report
npm run test:coverage

# View coverage in browser
npm run coverage:open
```

### Pre-commit Checks

We use Git hooks to ensure quality:

```bash
# Install Git hooks
npm run prepare

# Manually run pre-commit checks
npm run pre-commit
```

The pre-commit hook runs:
1. ESLint on staged files
2. TypeScript type checking
3. Unit tests for affected files
4. Prettier formatting check

---

## Code Review Process

### Submitting Code for Review

1. **Create a feature branch**:
   ```bash
   git checkout -b feature/my-feature
   ```

2. **Make your changes** following coding standards

3. **Write comprehensive tests**

4. **Update documentation** if needed

5. **Commit with meaningful messages**:
   ```bash
   git commit -m "feat(orchestrator): Add parallel node execution

   - Implement parallel execution for independent nodes
   - Add execution graph topological sort
   - Include retry logic with exponential backoff

   Closes #123"
   ```

6. **Push and create a pull request**:
   ```bash
   git push -u origin feature/my-feature
   ```

7. **Fill out the PR template** with:
   - Summary of changes
   - Testing performed
   - Breaking changes (if any)
   - Related issues

### Review Checklist

Reviewers should check:

- [ ] Code follows project conventions and style guide
- [ ] All tests pass and coverage meets requirements
- [ ] Documentation is updated
- [ ] Security policies are respected (tool permissions, path restrictions)
- [ ] Performance considerations are addressed
- [ ] Error handling is comprehensive
- [ ] Commit messages are clear and follow convention
- [ ] No secrets or sensitive data in code
- [ ] Agent configurations are validated
- [ ] MCP tools are properly registered

### Using Amazon Q for Code Review

Leverage Q Developer's review capabilities:

```bash
# In VS Code Q panel
/review "Review this pull request for security and best practices"

# Or via CLI (automated)
q chat --no-interactive --agent reviewer.json "Review PR #123 for code quality"
```

### Review Response Time

- **Critical fixes**: Within 4 hours
- **Features**: Within 24 hours
- **Documentation**: Within 48 hours

### Addressing Review Comments

1. Make requested changes in new commits (don't force-push)
2. Respond to each comment (agree, clarify, or discuss)
3. Mark conversations as resolved when addressed
4. Request re-review when ready

---

## Contributing Guidelines

### Branching Strategy

We use a simplified Git Flow:

- **`main`**: Production-ready code, always stable
- **`develop`**: Integration branch for features
- **`feature/*`**: New features and enhancements
- **`fix/*`**: Bug fixes
- **`docs/*`**: Documentation updates
- **`refactor/*`**: Code refactoring
- **`test/*`**: Test improvements

### Branch Naming

```bash
# Features
feature/node-retry-logic
feature/memory-search-optimization

# Fixes
fix/agent-spawn-race-condition
fix/memory-leak-orchestrator

# Documentation
docs/api-reference
docs/mcp-server-guide

# Refactoring
refactor/orchestrator-service
refactor/memory-storage-layer
```

### Commit Message Format

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types**:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, semicolons, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks
- `perf`: Performance improvements

**Examples**:

```bash
feat(agents): Add Transform node for code migrations

Implement the Transform node type that uses Q Developer's
transformation capabilities for Java/.NET upgrades.

- Add transform agent configuration
- Implement TransformNodeHandler
- Add comprehensive tests
- Update node registry

Closes #45

---

fix(orchestrator): Prevent race condition in parallel execution

Fixed a race condition where parallel nodes could access shared
memory simultaneously, causing inconsistent state.

- Add mutex lock for memory access
- Update parallel execution logic
- Add integration test for concurrent access

Fixes #78
```

### Pull Request Guidelines

1. **Keep PRs focused**: One feature or fix per PR
2. **Write descriptive titles**: Clear, concise summary
3. **Fill out the template**: Don't skip sections
4. **Link related issues**: Use "Closes #123" or "Fixes #456"
5. **Add screenshots**: For UI changes
6. **Request specific reviewers**: Tag domain experts
7. **Keep PRs small**: Aim for < 400 lines of changes
8. **Update CHANGELOG**: For user-facing changes

### Documentation Requirements

Update documentation for:

- New features or node types
- API changes
- Configuration changes
- Breaking changes
- Architecture changes
- New MCP servers or tools

### Security Considerations

Always consider security when contributing:

1. **Never commit secrets**: Use environment variables
2. **Validate tool permissions**: Ensure least-privilege access
3. **Audit external dependencies**: Check for vulnerabilities
4. **Follow secure coding practices**: Input validation, error handling
5. **Test security policies**: Verify path restrictions and command allow-lists
6. **Review MCP servers**: Validate external tool integrations

---

## Troubleshooting and FAQ

### Common Issues

#### Q CLI Not Found

**Problem**: `q: command not found`

**Solution**:
```bash
# Install Q CLI following AWS documentation
# Verify installation
which q
q --version

# Add to PATH if needed
export PATH=$PATH:/usr/local/bin
```

#### Agent Configuration Not Loading

**Problem**: Custom agent config is not being used

**Solution**:
```bash
# Verify config file exists
ls -la config/agents/my-agent.json

# Validate JSON syntax
npm run validate:agent config/agents/my-agent.json

# Check Q_AGENT_CONFIG_DIR environment variable
echo $Q_AGENT_CONFIG_DIR

# Test agent config directly
q chat --agent config/agents/my-agent.json "test"
```

#### MCP Server Not Responding

**Problem**: MCP server shows as inactive

**Solution**:
```bash
# Check server status
q mcp status

# Restart the server
q mcp restart my-server

# Check server logs
q mcp logs my-server

# Re-register if needed
q mcp remove my-server
q mcp add --name my-server --command node ./mcp-servers/my-server.js --scope workspace
```

#### Memory Service Connection Error

**Problem**: Cannot connect to vector store

**Solution**:
```bash
# Check if vector store is running
ps aux | grep faiss

# Verify connection settings
cat .env | grep VECTOR

# Reset vector store
npm run vector:reset

# Rebuild index
npm run vector:rebuild
```

#### Flow Execution Timeout

**Problem**: Flow times out during execution

**Solution**:
```bash
# Increase timeout in flow config
# Edit config/flows/my-flow.yaml:
# timeout: 600  # 10 minutes

# Check agent logs for bottlenecks
npm run flow:logs --run-id <run-id>

# Run with verbose logging
npm run flow:run --verbose my-flow.yaml

# Monitor resource usage
npm run flow:stats --run-id <run-id>
```

### FAQ

#### Q: How do I add a new tool to an agent?

**A:**
1. Register the tool in the Tool Registry
2. Add tool to agent's `allowedTools` in config
3. Configure tool permissions in `toolsSettings`
4. Test the agent with the new tool

```json
{
  "allowedTools": ["fs_read", "fs_write", "my_new_tool"],
  "toolsSettings": {
    "my_new_tool": {
      "maxCalls": 10,
      "timeout": 30000
    }
  }
}
```

#### Q: How do I debug a failing flow?

**A:**
1. Enable debug logging: `export Q_FLOW_LOG_LEVEL=debug`
2. Run flow with verbose output: `npm run flow:run --verbose`
3. Check individual node logs in `.hive-mind/sessions/`
4. Review agent tool invocations in audit logs
5. Use flow visualization to identify bottlenecks

#### Q: What's the difference between Builder ID and IAM Identity Center?

**A:**
- **Builder ID**: Free tier, personal use, limited features
- **IAM Identity Center**: Pro tier, team use, full features, SSO

For Q Flow development, IAM Identity Center (Pro) is recommended for access to all Amazon Q Developer features.

#### Q: How do I test changes to an agent configuration?

**A:**
```bash
# Validate JSON syntax
npm run validate:agent config/agents/my-agent.json

# Test in interactive mode
q chat --agent config/agents/my-agent.json

# Test in headless mode (how Q Flow uses it)
q chat --no-interactive --agent config/agents/my-agent.json "test prompt"

# Run integration test
npm run test:integration agents/my-agent
```

#### Q: How do I contribute a new flow example?

**A:**
1. Create flow YAML in `config/flows/examples/`
2. Add documentation in `docs/examples/flows/`
3. Include sample inputs and expected outputs
4. Write integration test
5. Submit PR with "docs" tag

#### Q: What should I do if I encounter a security policy violation?

**A:**
1. Review the policy in `config/policies/`
2. If the operation is legitimate, request policy update
3. Document the rationale in your PR
4. Get approval from security team (@security-reviewers)
5. Update policy with minimal necessary permissions

#### Q: How can I improve flow performance?

**A:**
1. Enable parallel execution for independent nodes
2. Optimize memory queries (use proper indexing)
3. Cache frequently accessed artifacts
4. Reduce agent context size
5. Use streaming for large outputs
6. Profile with: `npm run flow:profile --run-id <id>`

---

## Additional Resources

### Internal Documentation

- [Design Specification](/Users/b/src/coollyninja/q-flow/docs/DESIGN_SPEC.md) - Complete technical design
- [Architecture Documentation](/Users/b/src/coollyninja/q-flow/docs/architecture/) - Detailed architecture docs
- [Example Configurations](/Users/b/src/coollyninja/q-flow/docs/examples/) - Sample flows, agents, and integrations
- [Strategy Documents](/Users/b/src/coollyninja/q-flow/docs/strategy/) - Project roadmap and phasing

### External Resources

#### Amazon Q Developer Documentation
- [Amazon Q Developer Overview](https://aws.amazon.com/q/developer/)
- [Q Developer CLI Reference](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-reference.html)
- [Custom Agents Configuration](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-custom-agents-configuration.html)
- [Q Developer Agent Capabilities](https://aws.amazon.com/blogs/aws/new-amazon-q-developer-agent-capabilities-include-generating-documentation-code-reviews-and-unit-tests/)

#### Model Context Protocol (MCP)
- [MCP Specification](https://modelcontextprotocol.io/)
- [MCP SDK Documentation](https://github.com/modelcontextprotocol/sdk)
- [Building MCP Servers](https://modelcontextprotocol.io/docs/building-servers)

#### Development Best Practices
- [Conventional Commits](https://www.conventionalcommits.org/)
- [TypeScript Best Practices](https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html)
- [Jest Testing Guide](https://jestjs.io/docs/getting-started)

### Community and Support

- **Team Chat**: #q-flow on Slack
- **Office Hours**: Tuesdays and Thursdays, 2-3 PM
- **Tech Lead**: @tech-lead
- **Architecture Questions**: @architect-team
- **Security Questions**: @security-team

### Getting Help

1. **Check documentation**: Search docs first
2. **Ask in Slack**: #q-flow-dev channel
3. **Create an issue**: For bugs or feature requests
4. **Use Q Developer**: Ask Amazon Q for help
5. **Attend office hours**: For in-depth discussions

### Next Steps

Now that you've completed the onboarding guide:

1. **Set up your environment**: Follow the setup instructions
2. **Read the design spec**: Understand the architecture
3. **Run a sample flow**: Get hands-on experience
4. **Pick a starter task**: Look for "good first issue" labels
5. **Join the team chat**: Introduce yourself in #q-flow
6. **Attend the next standup**: Wednesday at 10 AM

---

## Welcome to the Team!

You're now part of building the future of AI-orchestrated software development. We're excited to have you here!

Remember:
- Ask questions early and often
- Leverage Amazon Q Developer as your coding companion
- Follow security best practices always
- Write tests for everything
- Document as you go
- Collaborate with the hive mind

**Happy coding!**

---

*Last updated: 2025-10-30*
*Version: 1.0.0*
*Maintainers: Q Flow Documentation Team*
