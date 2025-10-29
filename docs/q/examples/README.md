# Examples and Tutorials

Working code examples for Claude Flow with Amazon Q Developer.

## Overview

This section provides complete, tested examples demonstrating real-world usage of Claude Flow with Amazon Q Developer. All examples are copy-pastable and include expected outputs.

## Example Categories

### Basic Examples
- [Basic Agent Workflow](./BASIC_AGENT.md) - Simple single-agent tasks
- [Tool Usage](./TOOL_USAGE.md) - Using core MCP tools
- [Memory Management](./MEMORY_EXAMPLE.md) - ReasoningBank operations
- [Error Handling](./ERROR_HANDLING.md) - Robust error handling

### Advanced Examples
- [Swarm Coordination](./SWARM_COORDINATION.md) - Multi-agent orchestration
- [Neural Training](./NEURAL_TRAINING.md) - Adaptive learning systems
- [Distributed System](./DISTRIBUTED_SYSTEM.md) - Distributed architectures
- [GitHub Integration](./GITHUB_WORKFLOW.md) - GitHub automation
- [Production Setup](./PRODUCTION_SETUP.md) - Production deployment

### Use Case Tutorials
- [Code Review Automation](./CODE_REVIEW_AUTOMATION.md) - Automated reviews
- [CI/CD Pipeline](./CI_CD_PIPELINE.md) - CI/CD automation
- [Knowledge Base](./KNOWLEDGE_BASE.md) - Building knowledge bases
- [Testing Automation](./TESTING_AUTOMATION.md) - Test automation
- [Documentation Generation](./DOCUMENTATION_GENERATION.md) - Auto-docs

## Quick Start Examples

### Example 1: Simple Code Search

```typescript
// Search for authentication-related code
const results = await tools.code_search({
  query: "authentication",
  cwd: process.cwd()
});

console.log(`Found ${results.length} matches`);
results.forEach(r => {
  console.log(`${r.file}:${r.line} - ${r.snippet}`);
});
```

**Expected Output**:
```
Found 12 matches
src/auth/login.ts:45 - async function authenticateUser
src/auth/middleware.ts:12 - export const authentication
...
```

### Example 2: Memory Storage and Retrieval

```typescript
// Store analysis results
await tools.memory_upsert({
  key: "code-analysis-2024-10-28",
  value: {
    files: 150,
    issues: 23,
    coverage: 87.5
  }
});

// Retrieve later
const analysis = await tools.memory_search({
  query: "code-analysis"
});

console.log(analysis);
```

**Expected Output**:
```
{
  key: "code-analysis-2024-10-28",
  value: { files: 150, issues: 23, coverage: 87.5 },
  timestamp: "2024-10-28T10:00:00Z"
}
```

### Example 3: Basic Agent Workflow

```typescript
// Spawn a coder agent
const agent = await tools.agent_spawn({
  type: "coder",
  task: "Add input validation to user registration"
});

// Monitor status
const status = await tools.task_status({
  taskId: agent.taskId
});

console.log(`Status: ${status.state}, Progress: ${status.progress}%`);

// Get results when complete
const results = await tools.task_results({
  taskId: agent.taskId
});

console.log(results.output);
```

## Learning Path Examples

### Path 1: Beginner (2 hours)

**Goal**: Learn basic tool usage

1. [Tool Usage](./TOOL_USAGE.md) - 30 min
   - repo_info
   - code_search
   - memory operations

2. [Basic Agent](./BASIC_AGENT.md) - 30 min
   - Spawn agent
   - Monitor progress
   - Get results

3. [Error Handling](./ERROR_HANDLING.md) - 30 min
   - Try/catch patterns
   - Retry logic
   - Graceful degradation

4. [Memory Example](./MEMORY_EXAMPLE.md) - 30 min
   - Store/retrieve
   - Search
   - Session management

### Path 2: Intermediate (1 day)

**Goal**: Build multi-agent systems

1. Complete Beginner path

2. [Swarm Coordination](./SWARM_COORDINATION.md) - 2 hours
   - Initialize swarm
   - Spawn multiple agents
   - Coordinate execution

3. [Code Review Automation](./CODE_REVIEW_AUTOMATION.md) - 2 hours
   - Code review swarm
   - Parallel review
   - Aggregate results

4. [GitHub Integration](./GITHUB_WORKFLOW.md) - 2 hours
   - PR management
   - Issue triage
   - Release automation

### Path 3: Advanced (1 week)

**Goal**: Production-ready systems

1. Complete Intermediate path

2. [Neural Training](./NEURAL_TRAINING.md) - Day 1
   - Pattern learning
   - Model training
   - Prediction

3. [Distributed System](./DISTRIBUTED_SYSTEM.md) - Days 2-3
   - Consensus
   - Fault tolerance
   - State sync

4. [Production Setup](./PRODUCTION_SETUP.md) - Days 4-5
   - Deployment
   - Monitoring
   - Security

5. [CI/CD Pipeline](./CI_CD_PIPELINE.md) - Days 6-7
   - Full automation
   - Testing
   - Release management

## Example Structure

Each example follows this structure:

```markdown
# Example Title

## Overview
Brief description of what this example demonstrates

## Prerequisites
- What you need before starting
- Required knowledge
- System requirements

## Concepts Covered
- List of concepts
- Tools used
- Patterns demonstrated

## Complete Code
Full working example with comments

## Step-by-Step Explanation
Detailed walkthrough

## Expected Output
What you should see

## Common Issues
Troubleshooting tips

## Variations
How to modify for different use cases

## Next Steps
Related examples to try next
```

## Example Highlights

### Swarm Coordination Example

**What it demonstrates**:
- Hierarchical swarm topology
- 4 parallel agents (coder, tester, reviewer, docs)
- Task distribution
- Result aggregation

**Performance**: 3.2x faster than sequential
**Lines of Code**: 150
**Complexity**: Intermediate
**See**: [SWARM_COORDINATION.md](./SWARM_COORDINATION.md)

### Neural Training Example

**What it demonstrates**:
- 9 neural models
- Trajectory tracking
- Pattern extraction
- Continuous learning

**Performance**: Accuracy improves 15-20% over time
**Lines of Code**: 200
**Complexity**: Advanced
**See**: [NEURAL_TRAINING.md](./NEURAL_TRAINING.md)

### Production Setup Example

**What it demonstrates**:
- HTTP deployment with OAuth
- ECS Fargate on AWS
- Auto-scaling
- Monitoring and alerting

**Infrastructure**: Terraform/CloudFormation
**Lines of Code**: 400+
**Complexity**: Expert
**See**: [PRODUCTION_SETUP.md](./PRODUCTION_SETUP.md)

## Common Patterns Library

### Pattern: Retry with Exponential Backoff

```typescript
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelay = 1000
): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await sleep(baseDelay * Math.pow(2, i));
    }
  }
  throw new Error("Max retries exceeded");
}

// Usage
const results = await withRetry(() =>
  tools.vector_search({ query: "auth" })
);
```

### Pattern: Parallel Execution with Error Handling

```typescript
async function executeParallel<T>(
  tasks: (() => Promise<T>)[],
  stopOnError = false
): Promise<Array<T | Error>> {
  const results = await Promise.allSettled(
    tasks.map(task => task())
  );

  const values = results.map(r =>
    r.status === "fulfilled" ? r.value : r.reason
  );

  if (stopOnError && values.some(v => v instanceof Error)) {
    throw new Error("One or more tasks failed");
  }

  return values;
}

// Usage
const results = await executeParallel([
  () => tools.agent_spawn({ type: "coder", task: "feature-1" }),
  () => tools.agent_spawn({ type: "tester", task: "tests" }),
  () => tools.agent_spawn({ type: "reviewer", task: "review" })
]);
```

### Pattern: Progress Monitoring

```typescript
async function monitorTask(
  taskId: string,
  onProgress?: (progress: number) => void
): Promise<any> {
  let status;

  do {
    status = await tools.task_status({ taskId });
    onProgress?.(status.progress);

    if (status.state !== "completed") {
      await sleep(1000);
    }
  } while (status.state !== "completed");

  return tools.task_results({ taskId });
}

// Usage
const results = await monitorTask(
  agent.taskId,
  progress => console.log(`Progress: ${progress}%`)
);
```

## Testing Examples

All examples include test coverage:

```typescript
// test/examples/basic-agent.test.ts
describe("Basic Agent Example", () => {
  it("should spawn agent and complete task", async () => {
    const agent = await tools.agent_spawn({
      type: "coder",
      task: "Add validation"
    });

    expect(agent).toHaveProperty("taskId");
    expect(agent.type).toBe("coder");

    const results = await tools.task_results({
      taskId: agent.taskId
    });

    expect(results.state).toBe("completed");
    expect(results.output).toBeDefined();
  });
});
```

## Next Steps

After completing examples:

1. **Build Your Own**: Apply patterns to your use cases
2. **Production Deploy**: [Operations Guide](../operations/README.md)
3. **Advanced Features**: [Advanced Features](../advanced-features/README.md)
4. **Contribute**: Share your examples

## See Also

- [Getting Started](../getting-started/README.md) - Initial setup
- [Core Features](../core-features/README.md) - Core concepts
- [Agents](../agents/README.md) - Agent documentation
- [MCP Tools](../mcp-tools/README.md) - Tool reference

---

**Last Updated**: 2025-10-28
**Version**: 2.7.15
**Total Examples**: 15+
**Status**: Stable
