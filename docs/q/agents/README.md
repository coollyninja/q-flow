# Specialized Agents

Complete guide to all 54 specialized agents in Claude Flow for Amazon Q Developer.

## Overview

Claude Flow provides 54 specialized agents organized into 8 categories. Each agent is optimized for specific tasks with predefined workflows, knowledge, and coordination patterns.

## Agent Categories

### Development Agents (5)
Core software development capabilities
- [Development Overview](./DEVELOPMENT.md)
- [Coder](./CODER.md) - General coding agent
- [Reviewer](./REVIEWER.md) - Code review
- [Tester](./TESTER.md) - Testing automation
- [Planner](./PLANNER.md) - Project planning
- [Researcher](./RESEARCHER.md) - Research and analysis

### GitHub Agents (9)
Repository management and automation
- [GitHub Overview](./GITHUB.md)
- [GitHub Modes](./GITHUB_MODES.md) - Multi-mode operations
- [PR Manager](./PR_MANAGER.md) - Pull request management
- [Code Review Swarm](./CODE_REVIEW_SWARM.md) - Swarm reviews
- [Issue Tracker](./ISSUE_TRACKER.md) - Issue management
- [Release Manager](./RELEASE_MANAGER.md) - Release orchestration
- [Workflow Automation](./WORKFLOW_AUTOMATION.md) - CI/CD automation
- [Project Board Sync](./PROJECT_BOARD_SYNC.md) - Board management
- [Repo Architect](./REPO_ARCHITECT.md) - Repository architecture
- [Multi-Repo Swarm](./MULTI_REPO_SWARM.md) - Multi-repo coordination

### SPARC Methodology Agents (6)
Structured development methodology
- [SPARC Overview](./SPARC.md)
- [SPARC Coordinator](./SPARC_COORD.md) - Methodology coordination
- [SPARC Coder](./SPARC_CODER.md) - SPARC-driven coding
- [Specification](./SPECIFICATION.md) - Requirements phase
- [Pseudocode](./PSEUDOCODE.md) - Algorithm design
- [Architecture](./ARCHITECTURE.md) - System design
- [Refinement](./REFINEMENT.md) - Implementation refinement

### Coordination Agents (12)
Multi-agent orchestration and consensus
- [Coordination Overview](./COORDINATION.md)
- [Hierarchical Coordinator](./HIERARCHICAL_COORDINATOR.md) - Leader-worker
- [Mesh Coordinator](./MESH_COORDINATOR.md) - Peer-to-peer
- [Adaptive Coordinator](./ADAPTIVE_COORDINATOR.md) - Dynamic topology
- [Collective Intelligence](./COLLECTIVE_INTELLIGENCE.md) - Hive mind
- [Swarm Memory Manager](./SWARM_MEMORY_MANAGER.md) - Shared memory
- [Byzantine Coordinator](./BYZANTINE_COORDINATOR.md) - Byzantine FT
- [Raft Manager](./RAFT_MANAGER.md) - Raft consensus
- [Gossip Coordinator](./GOSSIP_COORDINATOR.md) - Gossip protocol
- [Consensus Builder](./CONSENSUS_BUILDER.md) - Consensus algorithms
- [CRDT Synchronizer](./CRDT_SYNCHRONIZER.md) - CRDT sync
- [Quorum Manager](./QUORUM_MANAGER.md) - Quorum management
- [Security Manager](./SECURITY_MANAGER.md) - Security coordination

### Specialized Development Agents (8)
Domain-specific development expertise
- [Backend Developer](./BACKEND_DEV.md) - Backend systems
- [Mobile Developer](./MOBILE_DEV.md) - Mobile applications
- [ML Developer](./ML_DEVELOPER.md) - Machine learning
- [CI/CD Engineer](./CICD_ENGINEER.md) - CI/CD pipelines
- [API Docs](./API_DOCS.md) - API documentation
- [System Architect](./SYSTEM_ARCHITECT.md) - System architecture
- [Code Analyzer](./CODE_ANALYZER.md) - Code analysis
- [Base Template Generator](./BASE_TEMPLATE_GENERATOR.md) - Templates

### Performance and Operations Agents (5)
System performance and operations
- [Operations Overview](./OPERATIONS.md)
- [Performance Analyzer](./PERF_ANALYZER.md) - Performance analysis
- [Performance Benchmarker](./PERFORMANCE_BENCHMARKER.md) - Benchmarking
- [Task Orchestrator](./TASK_ORCHESTRATOR.md) - Task management
- [Memory Coordinator](./MEMORY_COORDINATOR.md) - Memory management
- [Smart Agent](./SMART_AGENT.md) - Adaptive intelligence

### Testing and Validation Agents (3)
Quality assurance and validation
- [TDD London Swarm](./TDD_LONDON_SWARM.md) - TDD methodology
- [Production Validator](./PRODUCTION_VALIDATOR.md) - Production validation
- [Quality Assurance](./QUALITY_ASSURANCE.md) - QA processes

### Utility Agents (6)
Support and infrastructure
- [Migration Planner](./MIGRATION_PLANNER.md) - Migration planning
- [Swarm Init](./SWARM_INIT.md) - Swarm initialization
- [Agent Registry](./AGENT_REGISTRY.md) - Agent discovery
- [Health Monitor](./HEALTH_MONITOR.md) - Health monitoring
- [Metrics Collector](./METRICS_COLLECTOR.md) - Metrics collection
- [Log Aggregator](./LOG_AGGREGATOR.md) - Log aggregation

## Agent Selection Guide

### By Task Type

| Task | Recommended Agent | Alternative |
|------|------------------|-------------|
| Write code | Coder | SPARC Coder |
| Review code | Reviewer | Code Review Swarm |
| Write tests | Tester | TDD London Swarm |
| Plan project | Planner | SPARC Coordinator |
| Research | Researcher | - |
| Backend API | Backend Developer | Coder |
| Mobile app | Mobile Developer | Coder |
| ML model | ML Developer | Coder |
| CI/CD | CI/CD Engineer | - |
| Documentation | API Docs | Coder |
| Architecture | System Architect | Architecture Agent |
| Performance | Performance Analyzer | Performance Benchmarker |
| GitHub PR | PR Manager | GitHub Modes |
| GitHub Issues | Issue Tracker | GitHub Modes |
| Release | Release Manager | GitHub Modes |

### By Team Size

**Solo Developer**:
- Coder, Reviewer, Tester (3 agents)
- Use individual agents sequentially

**Small Team (2-5)**:
- Development swarm: Coder, Reviewer, Tester, Planner (4 agents)
- Use hierarchical coordinator

**Medium Team (5-20)**:
- Full development swarm: All development agents (5 agents)
- GitHub swarm: PR Manager, Issue Tracker, Workflow Automation (3 agents)
- Use mesh coordinator

**Large Team/Enterprise**:
- Multi-swarm setup with coordinators
- Specialized agents for each domain
- Use adaptive coordinator

### By Methodology

**Agile/Scrum**:
- Planner, Coder, Tester, Reviewer
- Sprint-focused workflows

**TDD**:
- TDD London Swarm, Tester, Coder
- Test-first development

**SPARC**:
- SPARC Coordinator, Specification, Pseudocode, Architecture, Refinement, SPARC Coder
- Methodology-driven development

**DevOps**:
- CI/CD Engineer, Release Manager, Workflow Automation, Performance Analyzer
- Automation-focused

## Agent Capabilities

### Common Capabilities (All Agents)

All agents support:
- MCP tool access
- Memory (ReasoningBank) access
- Hook integration
- Error handling
- Status reporting
- Metrics collection

### Coordination Capabilities

Coordination agents add:
- Topology management
- Task distribution
- Consensus building
- Fault tolerance
- Health monitoring
- Agent spawning

### Learning Capabilities

Some agents include neural learning:
- Pattern recognition
- Strategy optimization
- Experience replay
- Continuous improvement

Agents with learning:
- Smart Agent (full RL)
- Code Review Swarm (pattern learning)
- Performance Analyzer (optimization learning)
- Adaptive Coordinator (topology learning)

## Usage Patterns

### Pattern 1: Single Agent

```typescript
// Spawn individual agent
const agent = await spawn({
  type: "coder",
  task: "Implement user authentication"
});

// Wait for completion
const result = await agent.wait();
```

### Pattern 2: Sequential Agents

```typescript
// Research → Code → Test → Review
const research = await researcher.analyze(requirements);
const code = await coder.implement(research);
const tests = await tester.createTests(code);
const review = await reviewer.review({ code, tests });
```

### Pattern 3: Parallel Agents (Swarm)

```typescript
// Initialize swarm
await swarm_init({
  topology: "hierarchical",
  coordinator: "hierarchical-coordinator"
});

// Spawn parallel agents
const agents = await Promise.all([
  spawn({ type: "coder", task: "feature-1" }),
  spawn({ type: "coder", task: "feature-2" }),
  spawn({ type: "tester", task: "tests" }),
  spawn({ type: "reviewer", task: "review-all" })
]);

// Coordinate execution
const results = await task_orchestrate({
  agents,
  strategy: "parallel"
});
```

### Pattern 4: Adaptive Swarm

```typescript
// Start with adaptive coordinator
await swarm_init({
  topology: "adaptive",
  coordinator: "adaptive-coordinator"
});

// Topology adjusts automatically based on task complexity
const result = await task_orchestrate({
  task: "complex-feature",
  auto_scale: true,
  max_agents: 8
});
```

## Best Practices

### Agent Selection
1. Use specialized agents for domain tasks
2. Start with single agents, scale to swarms
3. Match agent to methodology (SPARC, TDD, etc.)
4. Consider team size and structure

### Agent Configuration
1. Provide clear task descriptions
2. Set appropriate timeouts
3. Configure memory access
4. Enable hooks for automation

### Coordination
1. Choose topology based on task
2. Limit swarm size (4-8 optimal)
3. Implement fault tolerance
4. Monitor agent health

### Performance
1. Reuse agents when possible
2. Enable caching
3. Use parallel execution
4. Profile agent resource usage

## Common Issues

### Issue: Agent Not Found
**Symptom**: Agent type not recognized
**Solution**: Check agent name spelling, verify agent available
**See**: [Troubleshooting](../operations/TROUBLESHOOTING.md#agent-not-found)

### Issue: Agent Timeout
**Symptom**: Agent execution exceeds timeout
**Solution**: Increase timeout, simplify task, check resources
**See**: [Agent Lifecycle](../core-features/AGENT_LIFECYCLE.md#timeouts)

### Issue: Coordination Failure
**Symptom**: Swarm agents not coordinating
**Solution**: Verify coordinator, check topology, review logs
**See**: [Swarm Orchestration](../advanced-features/SWARM_ORCHESTRATION.md#troubleshooting)

### Issue: Resource Exhaustion
**Symptom**: Too many agents, system slow
**Solution**: Limit concurrent agents, use batching, increase resources
**See**: [Performance](../advanced-features/OPTIMIZATION.md#resource-limits)

## Next Steps

After understanding agents:

1. **Try Examples**: [Examples](../examples/README.md)
2. **Learn Tools**: [MCP Tools](../mcp-tools/README.md)
3. **Advanced Features**: [Swarm Orchestration](../advanced-features/SWARM_ORCHESTRATION.md)
4. **Production**: [Operations](../operations/README.md)

## See Also

- [Core Features - Agents](../core-features/AGENTS.md) - Agent basics
- [Advanced - Swarm Orchestration](../advanced-features/SWARM_ORCHESTRATION.md) - Multi-agent
- [MCP Tools](../mcp-tools/README.md) - Tools agents use
- [Examples](../examples/README.md) - Agent workflows

---

**Last Updated**: 2025-10-28
**Version**: 2.7.15
**Total Agents**: 54
**Status**: Stable
