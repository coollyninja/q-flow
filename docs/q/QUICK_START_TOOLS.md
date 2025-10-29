# Q Flow Advanced Tools - Quick Start Guide

**Quick reference for using the 19 new advanced MCP tools in Q Developer**

## Tool Categories

### 🤝 Coordination Tools (3)

#### `q_flow/coordination/swarm_init`
Initialize swarm coordination topology.

```typescript
// Adaptive swarm with auto-scaling
{
  "topology": "adaptive",  // hierarchical | mesh | adaptive | ring | star
  "maxAgents": 10,
  "config": {
    "autoSpawn": true,
    "loadBalancing": true,
    "faultTolerance": true,
    "syncMemory": true
  }
}
// Returns: { swarmId, topology, maxAgents, status }
```

#### `q_flow/coordination/agent_spawn`
Spawn specialized agent in swarm.

```typescript
{
  "type": "backend-dev",  // coder | reviewer | tester | researcher | planner | etc.
  "config": {
    "priority": 8,        // 1-10
    "maxConcurrency": 3
  },
  "swarmId": "swarm-123"
}
// Returns: { agentId, type, status, capabilities }
```

#### `q_flow/coordination/task_orchestrate`
Orchestrate multi-agent task execution.

```typescript
{
  "task": {
    "description": "Build REST API with authentication",
    "requirements": ["Express", "JWT", "PostgreSQL"],
    "priority": "high"
  },
  "swarmId": "swarm-123",
  "parallel": true
}
// Returns: { taskId, swarmId, agentsSpawned, status }
```

### 🧠 Memory Tools (2)

#### `q_flow/memory/trajectory_store`
Store decision trajectory for learning.

```typescript
{
  "agentId": "agent-123",
  "taskId": "task-456",
  "step": 0,
  "state": { "phase": "planning" },
  "action": "Design API endpoints",
  "reasoning": "RESTful design provides clarity",
  "outcome": "success",  // success | failure | pending
  "reward": 0.9          // -1 to 1
}
// Returns: { id, agentId, taskId, timestamp }
```

#### `q_flow/memory/trajectory_query`
Query stored trajectories for patterns.

```typescript
{
  "taskId": "task-456",      // optional
  "agentId": "agent-123",    // optional
  "outcome": "success",      // optional
  "minReward": 0.8,          // optional
  "limit": 10
}
// Returns: { trajectories[], total, successRate, averageReward }
```

### 🎯 Neural Tools (1)

#### `q_flow/neural/pattern_learn`
Learn patterns from execution history.

```typescript
{
  "data": {
    "inputs": [{ "task": "api", "complexity": "medium" }],
    "outputs": ["express", "jwt", "validation"]
  },
  "model": "auto",  // decision-tree | neural-network | reinforcement | auto
  "config": {
    "learningRate": 0.01,
    "epochs": 100
  }
}
// Returns: { patternId, confidence, accuracy, trainingTime }
```

### 🐙 GitHub Tools (1)

#### `q_flow/github/repo_analyze`
Analyze GitHub repository metrics.

```typescript
{
  "owner": "ruvnet",
  "repo": "claude-flow",
  "depth": "detailed"  // basic | detailed | comprehensive
}
// Returns: { stars, forks, language, contributors, commits, etc. }
```

**Note**: Requires GitHub CLI (`gh`) authenticated.

### ⚡ System Tools (1)

#### `q_flow/system/benchmark_run`
Run performance benchmarks.

```typescript
{
  "suite": "swarm-operations",
  "iterations": 100,
  "warmup": 10
}
// Returns: { results[], totalDuration, timestamp }
```

### 🔍 AgentDB Tools (1)

#### `q_flow/agentdb/vector_search`
Semantic vector search.

```typescript
{
  "query": [0.1, 0.2, 0.3, ...],  // Vector array
  "limit": 10,
  "threshold": 0.7,  // Similarity threshold
  "filter": { "type": "code-pattern" }
}
// Returns: [{ id, score, metadata, vector }]
```

### 🪝 Hooks Tools (2)

#### `q_flow/hooks/pre_task`
Pre-task automation and validation.

```typescript
{
  "taskId": "task-123",
  "description": "Implement JWT authentication",
  "validation": true,
  "autoAssign": true
}
// Returns: { prepared, validations[], assignments[], optimizations[] }
```

#### `q_flow/hooks/post_task`
Post-task metrics and summary.

```typescript
{
  "taskId": "task-123",
  "success": true,
  "exportMetrics": true,
  "generateSummary": true
}
// Returns: { metrics, summary, nextSteps[] }
```

## Common Workflows

### 1. Full-Stack Development with Swarm

```typescript
// Step 1: Initialize swarm
const swarm = await q_flow/coordination/swarm_init({
  topology: "adaptive",
  maxAgents: 10
});

// Step 2: Spawn specialized agents
const backend = await q_flow/coordination/agent_spawn({
  type: "backend-dev",
  swarmId: swarm.swarmId
});

const frontend = await q_flow/coordination/agent_spawn({
  type: "frontend-dev",
  swarmId: swarm.swarmId
});

const tester = await q_flow/coordination/agent_spawn({
  type: "tester",
  swarmId: swarm.swarmId
});

// Step 3: Orchestrate task
const task = await q_flow/coordination/task_orchestrate({
  task: {
    description: "Build user authentication system",
    requirements: ["REST API", "React UI", "JWT", "Tests"]
  },
  swarmId: swarm.swarmId,
  parallel: true
});
```

### 2. Learning from Execution

```typescript
// Step 1: Store successful decision
await q_flow/memory/trajectory_store({
  agentId: "backend-dev-123",
  taskId: "auth-implementation",
  step: 0,
  state: { phase: "design", context: "API security" },
  action: "Use JWT with refresh tokens",
  reasoning: "Stateless authentication with enhanced security",
  outcome: "success",
  reward: 0.95
});

// Step 2: Query successful patterns
const patterns = await q_flow/memory/trajectory_query({
  outcome: "success",
  minReward: 0.8,
  limit: 20
});

// Step 3: Train neural model
const learned = await q_flow/neural/pattern_learn({
  data: {
    inputs: patterns.trajectories.map(t => t.state),
    outputs: patterns.trajectories.map(t => t.action)
  },
  model: "auto"
});
```

### 3. Automated Task Workflow

```typescript
// Step 1: Pre-task validation
const prepared = await q_flow/hooks/pre_task({
  taskId: "api-v2",
  description: "Design and implement API v2 with GraphQL",
  validation: true,
  autoAssign: true
});

console.log("Auto-assigned:", prepared.assignments);
// [{ agentType: "backend-dev", reason: "Backend development" }]

// Step 2: Execute task...

// Step 3: Post-task summary
const completed = await q_flow/hooks/post_task({
  taskId: "api-v2",
  success: true,
  exportMetrics: true
});

console.log("Metrics:", completed.metrics);
// { duration: 180000, agentsUsed: 3, filesModified: 15, linesChanged: 450 }
```

## Agent Types Reference

| Type | Capabilities | Best For |
|------|--------------|----------|
| `coder` | Code generation, refactoring, debugging | General development |
| `reviewer` | Code review, security analysis | Quality assurance |
| `tester` | Unit, integration, e2e testing | Test automation |
| `researcher` | Analysis, documentation | Research tasks |
| `planner` | Task planning, architecture | Project planning |
| `backend-dev` | API design, databases, auth | Backend development |
| `frontend-dev` | UI, components, state | Frontend development |
| `ml-developer` | Model training, data processing | ML/AI tasks |
| `devops` | CI/CD, infrastructure | DevOps tasks |
| `security` | Security audits, scanning | Security tasks |
| `architect` | System design, patterns | Architecture design |

## Topology Comparison

| Topology | Best For | Pros | Cons |
|----------|----------|------|------|
| **hierarchical** | Complex projects | Clear command chain, organized | Single point of failure |
| **mesh** | Collaborative tasks | Peer-to-peer, resilient | Can be chaotic |
| **adaptive** | Dynamic workloads | Self-optimizing, flexible | Higher overhead |
| **ring** | Sequential workflows | Ordered execution | Slower for parallel tasks |
| **star** | Centralized control | Simple, fast coordination | Leader bottleneck |

## Error Handling

All tools return consistent error format:

```typescript
{
  "error": {
    "message": "User-friendly error message",
    "code": "ERROR_CODE",
    "details": "Technical details"
  }
}
```

Common error codes:
- `INVALID_INPUT` - Invalid parameters
- `SWARM_INIT_ERROR` - Swarm initialization failed
- `AGENT_SPAWN_ERROR` - Agent spawn failed
- `MEMORY_ERROR` - Memory operation failed
- `PATTERN_LEARN_ERROR` - Pattern learning failed

## Performance Tips

1. **Use adaptive topology** for dynamic workloads
2. **Enable auto-spawn** for automatic scaling
3. **Set appropriate priorities** (1-10) for agents
4. **Use parallel execution** for independent tasks
5. **Store trajectories** for continuous learning
6. **Query patterns** before making decisions
7. **Run benchmarks** to identify bottlenecks

## Storage Locations

- **Trajectories**: `.q-flow/trajectories/*.jsonl`
- **Patterns**: `.q-flow/neural/patterns/*.json`
- **Memory**: `.q-flow/memory.db`
- **Swarm State**: In-memory (managed by coordinator)

## Next Steps

1. **Explore**: Try different agent types and topologies
2. **Learn**: Store successful decisions for pattern learning
3. **Optimize**: Use benchmarks to improve performance
4. **Automate**: Leverage hooks for workflow automation
5. **Scale**: Use swarm coordination for complex projects

## Support

- **Documentation**: `/docs/q/implementation/`
- **Examples**: See `ADVANCED_TOOLS_IMPLEMENTATION.md`
- **Issues**: GitHub issue tracker

---

**Version**: 1.0
**Tools**: 27 total (8 core + 19 advanced)
**Status**: Production-ready
