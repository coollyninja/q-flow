# MCP Tools Reference

Complete reference for all 70+ MCP tools in Claude Flow for Amazon Q Developer.

## Overview

Claude Flow exposes 70+ MCP tools organized into 8 categories. Each tool provides specific functionality accessible through Amazon Q Developer's MCP integration.

## Tool Categories

### Core Tools (8 tools)
Essential tools from original PORT_TO_Q.md coverage
- [Core Tools Overview](./CORE.md)
- [repo_info](./REPO_INFO.md) - Repository information
- [code_search](./CODE_SEARCH.md) - Code search
- [plan_apply_patch](./PLAN_APPLY_PATCH.md) - Patch application
- [tests_run](./TESTS_RUN.md) - Test execution
- [git_ops](./GIT_OPS.md) - Git operations
- [memory_search](./MEMORY_SEARCH.md) - Memory search
- [memory_upsert](./MEMORY_UPSERT.md) - Memory updates

### Coordination Tools (10 tools)
Multi-agent orchestration
- [Coordination Tools Overview](./COORDINATION_TOOLS.md)
- [swarm_init](./SWARM_INIT.md) - Initialize swarm
- [agent_spawn](./AGENT_SPAWN.md) - Spawn agents
- [task_orchestrate](./TASK_ORCHESTRATE.md) - Orchestrate tasks
- [swarm_status](./SWARM_STATUS.md) - Swarm status
- [agent_list](./AGENT_LIST.md) - List agents
- [agent_metrics](./AGENT_METRICS.md) - Agent metrics
- [task_status](./TASK_STATUS.md) - Task status
- [task_results](./TASK_RESULTS.md) - Task results
- [swarm_monitor](./SWARM_MONITOR.md) - Monitor swarm
- [topology_configure](./TOPOLOGY_CONFIGURE.md) - Configure topology

### Memory and Neural Tools (15 tools)
Advanced memory and learning
- [Memory Tools Overview](./MEMORY_TOOLS.md)
- [memory_store](./MEMORY_STORE.md) - Store memories
- [memory_retrieve](./MEMORY_RETRIEVE.md) - Retrieve memories
- [memory_delete](./MEMORY_DELETE.md) - Delete memories
- [memory_usage](./MEMORY_USAGE.md) - Memory usage stats
- [Neural Tools Overview](./NEURAL_TOOLS.md)
- [neural_status](./NEURAL_STATUS.md) - Neural model status
- [neural_train](./NEURAL_TRAIN.md) - Train models
- [neural_patterns](./NEURAL_PATTERNS.md) - Pattern extraction
- [neural_predict](./NEURAL_PREDICT.md) - Predictions
- [trajectory_store](./TRAJECTORY_STORE.md) - Store trajectories
- [trajectory_retrieve](./TRAJECTORY_RETRIEVE.md) - Retrieve trajectories
- [verdict_judge](./VERDICT_JUDGE.md) - Judge outcomes
- [pattern_learn](./PATTERN_LEARN.md) - Learn patterns
- [experience_replay](./EXPERIENCE_REPLAY.md) - Replay experiences
- [distillation](./DISTILLATION.md) - Knowledge distillation

### GitHub Tools (12 tools)
Repository management
- [GitHub Tools Overview](./GITHUB_TOOLS.md)
- [github_swarm](./GITHUB_SWARM.md) - GitHub swarm
- [repo_analyze](./REPO_ANALYZE.md) - Analyze repositories
- [pr_enhance](./PR_ENHANCE.md) - Enhance PRs
- [issue_triage](./ISSUE_TRIAGE.md) - Triage issues
- [code_review](./CODE_REVIEW.md) - Code review
- [release_create](./RELEASE_CREATE.md) - Create releases
- [workflow_trigger](./WORKFLOW_TRIGGER.md) - Trigger workflows
- [project_update](./PROJECT_UPDATE.md) - Update projects
- [branch_manage](./BRANCH_MANAGE.md) - Manage branches
- [commit_analyze](./COMMIT_ANALYZE.md) - Analyze commits
- [dependency_update](./DEPENDENCY_UPDATE.md) - Update dependencies
- [security_scan](./SECURITY_SCAN.md) - Security scanning

### System Tools (10 tools)
System operations
- [System Tools Overview](./SYSTEM_TOOLS.md)
- [benchmark_run](./BENCHMARK_RUN.md) - Run benchmarks
- [features_detect](./FEATURES_DETECT.md) - Feature detection
- [performance_profile](./PERFORMANCE_PROFILE.md) - Performance profiling
- [health_check](./HEALTH_CHECK.md) - Health checks
- [metrics_collect](./METRICS_COLLECT.md) - Collect metrics
- [log_query](./LOG_QUERY.md) - Query logs
- [resource_monitor](./RESOURCE_MONITOR.md) - Monitor resources
- [alert_configure](./ALERT_CONFIGURE.md) - Configure alerts
- [diagnostic_run](./DIAGNOSTIC_RUN.md) - Run diagnostics
- [system_info](./SYSTEM_INFO.md) - System information

### AgentDB Tools (8 tools)
Vector database operations
- [AgentDB Tools Overview](./AGENTDB_TOOLS.md)
- [vector_store](./VECTOR_STORE.md) - Store vectors
- [vector_search](./VECTOR_SEARCH.md) - Search vectors (150x faster)
- [embedding_create](./EMBEDDING_CREATE.md) - Create embeddings
- [index_build](./INDEX_BUILD.md) - Build HNSW indexes
- [quantize](./QUANTIZE.md) - Quantization (4-32x reduction)
- [distance_compute](./DISTANCE_COMPUTE.md) - Compute distances
- [collection_manage](./COLLECTION_MANAGE.md) - Manage collections
- [sync_quic](./SYNC_QUIC.md) - QUIC synchronization

### Hooks Tools (9 tools)
Workflow automation
- [Hooks Tools Overview](./HOOKS_TOOLS.md)
- [hook_register](./HOOK_REGISTER.md) - Register hooks
- [pre_task](./PRE_TASK.md) - Pre-task hooks
- [post_task](./POST_TASK.md) - Post-task hooks
- [post_edit](./POST_EDIT.md) - Post-edit hooks
- [session_restore](./SESSION_RESTORE.md) - Session restore
- [session_end](./SESSION_END.md) - Session end
- [notify](./NOTIFY.md) - Notifications
- [format_auto](./FORMAT_AUTO.md) - Auto-formatting
- [validate](./VALIDATE.md) - Validation

### Complete Reference
- [All 70+ Tools](./COMPLETE_REFERENCE.md) - Comprehensive tool catalog with examples

## Tool Selection Guide

### By Use Case

| Use Case | Primary Tools | Supporting Tools |
|----------|---------------|------------------|
| Code Search | code_search | repo_info, vector_search |
| Code Review | code_review | pr_enhance, git_ops |
| Testing | tests_run | validate, health_check |
| Memory Operations | memory_store, memory_retrieve | memory_search, memory_upsert |
| Swarm Coordination | swarm_init, task_orchestrate | agent_spawn, swarm_status |
| Neural Learning | neural_train, neural_patterns | trajectory_store, pattern_learn |
| Vector Search | vector_search, embedding_create | index_build, quantize |
| GitHub Operations | github_swarm, repo_analyze | pr_enhance, issue_triage |
| Performance | benchmark_run, performance_profile | metrics_collect, resource_monitor |
| Automation | hook_register, format_auto | pre_task, post_task |

### By Complexity

**Beginner** (Core 8 tools):
- repo_info
- code_search
- memory_search
- memory_upsert
- tests_run
- git_ops
- plan_apply_patch

**Intermediate** (Add coordination):
- swarm_init
- agent_spawn
- task_orchestrate
- swarm_status

**Advanced** (Add neural/distributed):
- neural_train
- neural_patterns
- vector_search
- consensus_build

**Expert** (Full stack):
- All 70+ tools
- Custom tool composition
- Advanced orchestration

## Tool Permissions

### Permission Levels

**Always Allow** (safe, read-only):
- repo_info
- code_search
- memory_search
- swarm_status
- agent_list
- metrics_collect

**Ask First** (potentially modifying):
- memory_upsert
- agent_spawn
- task_orchestrate
- neural_train

**Explicit Approval** (high-impact):
- git_ops (push, force operations)
- plan_apply_patch (code changes)
- release_create
- workflow_trigger

**Never Auto-Allow** (dangerous):
- File deletion outside workspace
- System-wide changes
- Credential access
- Network access outside approved domains

**See**: [Core Features - Permissions](../core-features/PERMISSIONS.md)

## Usage Patterns

### Pattern 1: Basic Workflow

```typescript
// 1. Get repository context
const repoInfo = await tools.repo_info({ cwd: process.cwd() });

// 2. Search for relevant code
const searchResults = await tools.code_search({
  query: "authentication",
  cwd: repoInfo.root
});

// 3. Store findings
await tools.memory_upsert({
  key: "auth-analysis",
  value: { results: searchResults, timestamp: Date.now() }
});
```

### Pattern 2: Swarm Coordination

```typescript
// 1. Initialize swarm
await tools.swarm_init({
  topology: "hierarchical",
  maxAgents: 8
});

// 2. Spawn agents
await Promise.all([
  tools.agent_spawn({ type: "coder", task: "feature-1" }),
  tools.agent_spawn({ type: "tester", task: "tests" }),
  tools.agent_spawn({ type: "reviewer", task: "review" })
]);

// 3. Orchestrate execution
const results = await tools.task_orchestrate({
  strategy: "parallel",
  timeout: 300000
});

// 4. Monitor progress
const status = await tools.swarm_status();
```

### Pattern 3: Neural Learning

```typescript
// 1. Store execution trajectory
await tools.trajectory_store({
  taskType: "feature-implementation",
  steps: executionSteps,
  outcome: "success"
});

// 2. Train on successful patterns
await tools.neural_train({
  model: "decision_transformer",
  trajectories: "feature-implementation"
});

// 3. Extract learned patterns
const patterns = await tools.neural_patterns({
  category: "feature-implementation",
  minConfidence: 0.8
});

// 4. Apply to new tasks
const prediction = await tools.neural_predict({
  task: "new-feature",
  patterns: patterns
});
```

### Pattern 4: Vector Search

```typescript
// 1. Create embeddings
const embeddings = await tools.embedding_create({
  texts: codeSnippets,
  model: "text-embedding-ada-002"
});

// 2. Store in vector database
await tools.vector_store({
  collection: "codebase",
  vectors: embeddings,
  metadata: fileInfo
});

// 3. Build HNSW index for fast search
await tools.index_build({
  collection: "codebase",
  indexType: "hnsw",
  efConstruction: 200
});

// 4. Semantic search (150x faster)
const similar = await tools.vector_search({
  query: "authentication logic",
  collection: "codebase",
  k: 10,
  useIndex: true
});
```

### Pattern 5: Hooks Automation

```typescript
// 1. Register pre-task hook
await tools.hook_register({
  event: "pre-task",
  handler: "validate-environment"
});

// 2. Execute task (hooks auto-run)
await tools.pre_task({
  description: "Implement feature",
  taskId: "task-123"
});

// 3. Auto-format after edit
await tools.post_edit({
  file: "src/auth.ts",
  memoryKey: "swarm/coder/auth-implementation"
});

// 4. Clean up after task
await tools.post_task({
  taskId: "task-123"
});
```

## Performance Characteristics

### Latency

| Tool Category | Typical Latency | Notes |
|---------------|-----------------|-------|
| Core tools | 10-100ms | Filesystem/git operations |
| Memory tools | 5-50ms | SQLite queries |
| Vector search | 1-10ms | With HNSW index |
| Neural tools | 100-1000ms | Model inference |
| GitHub tools | 200-2000ms | Network calls |
| Swarm tools | 500-5000ms | Multi-agent coordination |

### Throughput

| Tool Category | Ops/Second | Scalability |
|---------------|------------|-------------|
| Memory search | 1000+ | Excellent |
| Vector search | 10,000+ | Excellent (with index) |
| Code search | 100+ | Good |
| Agent spawn | 10+ | Limited by resources |
| Git operations | 50+ | Good |

## Error Handling

### Common Error Patterns

```typescript
// Pattern 1: Retry on transient failures
async function withRetry(fn, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1 || !isTransient(error)) throw error;
      await sleep(1000 * Math.pow(2, i)); // Exponential backoff
    }
  }
}

// Pattern 2: Graceful degradation
async function searchCode(query) {
  try {
    // Try fast vector search first
    return await tools.vector_search({ query });
  } catch (error) {
    // Fall back to traditional code search
    return await tools.code_search({ query });
  }
}

// Pattern 3: Validation before execution
async function safeGitOp(operation) {
  // Validate operation is allowed
  const allowed = await tools.validate({
    operation,
    type: "git"
  });

  if (!allowed.safe) {
    throw new Error(`Unsafe operation: ${allowed.reason}`);
  }

  return await tools.git_ops(operation);
}
```

## Best Practices

### Tool Usage
1. Use most specific tool for task
2. Validate inputs before calling
3. Handle errors gracefully
4. Respect rate limits
5. Cache results when appropriate

### Performance
1. Use vector search for semantic queries
2. Enable HNSW indexing for large datasets
3. Batch similar operations
4. Use hooks for automation
5. Monitor tool latency

### Security
1. Validate all inputs
2. Use least privilege
3. Audit sensitive operations
4. Sanitize outputs
5. Implement rate limiting

### Reliability
1. Implement retry logic
2. Use timeouts
3. Graceful degradation
4. Circuit breakers for external calls
5. Monitor error rates

## Next Steps

After understanding tools:

1. **Try Examples**: [Examples](../examples/README.md)
2. **Learn Agents**: [Agents](../agents/README.md)
3. **Advanced Features**: [Advanced Features](../advanced-features/README.md)
4. **Production**: [Operations](../operations/README.md)

## See Also

- [Core Features - Tools](../core-features/TOOLS.md) - Tool fundamentals
- [Core Features - Permissions](../core-features/PERMISSIONS.md) - Permission model
- [Complete Reference](./COMPLETE_REFERENCE.md) - All 70+ tools
- [Examples](../examples/README.md) - Tool usage examples

---

**Last Updated**: 2025-10-28
**Version**: 2.7.15
**Total Tools**: 70+
**Status**: Stable
