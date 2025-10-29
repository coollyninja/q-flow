# Core Features

Essential concepts and features for using Claude Flow with Amazon Q Developer.

## Overview

This section covers the fundamental features that every user should understand. These represent the original 25% coverage from PORT_TO_Q.md, providing the foundation for all advanced capabilities.

## Quick Navigation

### MCP Integration
- [MCP Server Architecture](./MCP_SERVER.md) - How the MCP server works
- [Tools System](./TOOLS.md) - Core tool capabilities
- [Prompts](./PROMPTS.md) - MCP prompt patterns
- [Resources](./RESOURCES.md) - Resource exposure

### Agent Fundamentals
- [Agent Basics](./AGENTS.md) - Single agent workflows
- [Agent Lifecycle](./AGENT_LIFECYCLE.md) - Spawning, execution, termination
- [Agent Communication](./AGENT_COMMUNICATION.md) - Inter-agent messaging

### Memory and State
- [Memory System](./MEMORY.md) - ReasoningBank basics
- [State Management](./STATE_MANAGEMENT.md) - Session persistence
- [Context Propagation](./CONTEXT.md) - Context handling

### Security
- [Security Model](./SECURITY.md) - Security architecture
- [Permissions](./PERMISSIONS.md) - Access control
- [Authentication](./AUTHENTICATION.md) - OAuth and credentials

## Core Concepts

### MCP (Model Context Protocol)

Claude Flow integrates with Amazon Q Developer through the Model Context Protocol (MCP), which provides:

- **Tools**: Callable functions for operations
- **Prompts**: Reusable prompt templates
- **Resources**: Accessible data and context
- **Sampling**: Model interaction patterns

Learn more: [MCP Server Architecture](./MCP_SERVER.md)

### Agents

Agents are specialized AI workers that perform specific tasks:

- **Single Agent**: Individual task execution
- **Agent Types**: 54 specialized roles
- **Lifecycle**: Creation, execution, termination
- **Communication**: Message passing between agents

Learn more: [Agent Basics](./AGENTS.md)

### Memory (ReasoningBank)

ReasoningBank provides persistent memory:

- **Storage**: SQLite-based persistence
- **Search**: Semantic memory retrieval
- **Context**: Session state management
- **Learning**: Pattern accumulation

Learn more: [Memory System](./MEMORY.md)

### Security Model

Enterprise-grade security with fine-grained control:

- **Tool Permissions**: Allow-lists and deny-lists
- **Path Restrictions**: File system access control
- **Command Control**: Shell command filtering
- **OAuth**: Remote authentication (HTTP mode)

Learn more: [Security Model](./SECURITY.md)

## Documents in This Section

### MCP Integration (4 documents)

#### [MCP_SERVER.md](./MCP_SERVER.md)
Complete MCP server architecture:
- Server design and components
- Tool registration
- Prompt management
- Resource exposure
- Transport layers (STDIO vs HTTP)

**Audience**: Developers, Architects
**Prerequisites**: Basic MCP understanding

#### [TOOLS.md](./TOOLS.md)
Core tool system:
- 6 essential tools overview
- Tool invocation patterns
- Error handling
- Best practices
- Tool composition

**Audience**: Developers
**Prerequisites**: MCP Server basics

#### [PROMPTS.md](./PROMPTS.md)
MCP prompt system:
- Prompt templates
- Dynamic prompts
- Prompt composition
- Use cases
- Examples

**Audience**: Developers
**Prerequisites**: Tool system

#### [RESOURCES.md](./RESOURCES.md)
MCP resource system:
- Resource types
- Resource URIs
- Dynamic resources
- Caching strategies
- Examples

**Audience**: Developers
**Prerequisites**: MCP Server basics

### Agent Fundamentals (3 documents)

#### [AGENTS.md](./AGENTS.md)
Single agent workflows:
- Agent concept and design
- Basic agent patterns
- Task execution
- Error handling
- Examples

**Audience**: All developers
**Prerequisites**: Getting Started

#### [AGENT_LIFECYCLE.md](./AGENT_LIFECYCLE.md)
Agent lifecycle management:
- Spawning agents
- Execution phases
- State transitions
- Termination
- Resource cleanup

**Audience**: Developers
**Prerequisites**: Agent basics

#### [AGENT_COMMUNICATION.md](./AGENT_COMMUNICATION.md)
Inter-agent messaging:
- Message passing patterns
- Synchronous vs asynchronous
- Broadcasting
- Error propagation
- Examples

**Audience**: Advanced developers
**Prerequisites**: Agent lifecycle

### Memory and State (3 documents)

#### [MEMORY.md](./MEMORY.md)
ReasoningBank basics:
- Memory architecture
- Storage operations
- Search capabilities
- Memory types
- Examples

**Audience**: All developers
**Prerequisites**: Agent basics

#### [STATE_MANAGEMENT.md](./STATE_MANAGEMENT.md)
Session and persistence:
- Session lifecycle
- State serialization
- Cross-session memory
- Restoration
- Examples

**Audience**: Developers
**Prerequisites**: Memory basics

#### [CONTEXT.md](./CONTEXT.md)
Context propagation:
- Context structure
- Propagation patterns
- Context isolation
- Sharing strategies
- Examples

**Audience**: Advanced developers
**Prerequisites**: State management

### Security (3 documents)

#### [SECURITY.md](./SECURITY.md)
Security model overview:
- Security architecture
- Threat model
- Defense layers
- Compliance
- Best practices

**Audience**: All users, Security teams
**Prerequisites**: None

#### [PERMISSIONS.md](./PERMISSIONS.md)
Access control:
- Tool permissions
- Path allow-lists
- Command filtering
- Permission inheritance
- Examples

**Audience**: Developers, DevOps, Security
**Prerequisites**: Security model

#### [AUTHENTICATION.md](./AUTHENTICATION.md)
OAuth and credentials:
- OAuth 2.0 flow
- Token management
- Credential storage
- Refresh strategies
- Examples

**Audience**: DevOps, Security
**Prerequisites**: Permissions

## Learning Path

### Path 1: Developer Quick Start (2 hours)

1. [MCP Server Architecture](./MCP_SERVER.md) - 30 min
2. [Tools System](./TOOLS.md) - 30 min
3. [Agent Basics](./AGENTS.md) - 30 min
4. [Memory System](./MEMORY.md) - 30 min

**Outcome**: Understand core concepts, ready to build

### Path 2: Deep Dive (1 day)

1. Complete Path 1
2. [Agent Lifecycle](./AGENT_LIFECYCLE.md) - 1 hour
3. [State Management](./STATE_MANAGEMENT.md) - 1 hour
4. [Security Model](./SECURITY.md) - 1 hour
5. [Permissions](./PERMISSIONS.md) - 1 hour

**Outcome**: Production-ready understanding

### Path 3: Security Focus (4 hours)

1. [Security Model](./SECURITY.md) - 1 hour
2. [Permissions](./PERMISSIONS.md) - 1 hour
3. [Authentication](./AUTHENTICATION.md) - 1 hour
4. [MCP Server Architecture](./MCP_SERVER.md) - 1 hour

**Outcome**: Security deployment expertise

## Key Differences from Claude Code

| Feature | Claude Code | Amazon Q Developer |
|---------|-------------|-------------------|
| **Tool Access** | Direct | Through MCP server |
| **Permissions** | Implicit | Explicit allow-lists |
| **State** | Session-only | ReasoningBank persistence |
| **Deployment** | Desktop | STDIO or HTTP/OAuth |
| **Security** | User context | Enterprise controls |

## Common Patterns

### Pattern 1: Simple Agent Workflow

```typescript
// 1. Search codebase
await tools.code_search({ query: "authentication" });

// 2. Analyze results
const analysis = await agent.analyze(results);

// 3. Store findings
await tools.memory_upsert({ key: "auth-analysis", value: analysis });
```

### Pattern 2: Agent with Memory

```typescript
// 1. Restore context
const context = await tools.memory_search({ query: "previous-session" });

// 2. Execute with context
const result = await agent.execute({ context });

// 3. Update memory
await tools.memory_upsert({ key: "session-state", value: result });
```

### Pattern 3: Secure Tool Invocation

```typescript
// Configuration with permissions
const config = {
  allowedTools: ["fs_read", "code_search"],
  toolsSettings: {
    fs_read: {
      allowedPaths: ["${workspaceFolder}/**"]
    }
  }
};

// Tool invocation respects permissions
await tools.fs_read({ path: "./src/auth.ts" }); // Allowed
await tools.fs_read({ path: "/etc/passwd" }); // Denied
```

## Best Practices

### 1. Tool Usage
- Use specific tools for specific tasks
- Handle errors gracefully
- Validate inputs
- Respect permissions

### 2. Agent Design
- Single responsibility per agent
- Clear lifecycle management
- Proper error handling
- Resource cleanup

### 3. Memory Management
- Structured keys
- Regular cleanup
- Context isolation
- Efficient search

### 4. Security
- Principle of least privilege
- Explicit permissions
- Audit logging
- Regular reviews

## Common Issues

### Issue: Tools Not Available
**Symptom**: Q reports tool not found
**Solution**: Check MCP server status, verify configuration
**See**: [Troubleshooting](../operations/TROUBLESHOOTING.md#tools-not-available)

### Issue: Permission Denied
**Symptom**: Tool execution fails with permission error
**Solution**: Review allow-lists, check path restrictions
**See**: [Permissions](./PERMISSIONS.md#troubleshooting)

### Issue: Memory Not Persisting
**Symptom**: State lost between sessions
**Solution**: Verify ReasoningBank configuration, check storage
**See**: [State Management](./STATE_MANAGEMENT.md#troubleshooting)

## Next Steps

After mastering core features:

1. **Advanced Features**: [Swarm Orchestration](../advanced-features/SWARM_ORCHESTRATION.md)
2. **Specialized Agents**: [Agent Documentation](../agents/README.md)
3. **All Tools**: [MCP Tools Reference](../mcp-tools/README.md)
4. **Production**: [Operations Guide](../operations/README.md)

## See Also

- [Getting Started](../getting-started/README.md) - Installation and setup
- [Advanced Features](../advanced-features/README.md) - Power user capabilities
- [Complete Index](../INDEX.md) - All documentation
- [Examples](../examples/README.md) - Working code examples

---

**Last Updated**: 2025-10-28
**Version**: 2.7.15
**Coverage**: 25% (Original foundation)
**Status**: Stable
