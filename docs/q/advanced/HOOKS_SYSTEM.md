# Hooks System

## Overview

The Claude Flow hooks system provides automated coordination, formatting, and learning integration for development workflows. It enables pre-task preparation, post-task cleanup, session management, memory coordination, and performance tracking without manual intervention.

**Key Features:**
- Pre-task and post-task automation
- Session lifecycle management
- Auto-formatting and code cleanup
- Memory coordination across agents
- Performance tracking and metrics
- Neural pattern training
- Q Developer integration

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    Hooks System Architecture                  │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────────────────────────────────────────────┐  │
│  │                  Hook Lifecycle                         │  │
│  │                                                          │  │
│  │  PRE-TASK → EXECUTION → POST-OPERATION → POST-TASK     │  │
│  │     │           │             │              │          │  │
│  │     ▼           ▼             ▼              ▼          │  │
│  │  ┌────────┐ ┌────────┐ ┌──────────┐ ┌──────────┐      │  │
│  │  │Validate│ │Monitor │ │ Format   │ │ Cleanup  │      │  │
│  │  │Prepare │ │ Track  │ │ Store    │ │ Train    │      │  │
│  │  │Optimize│ │ Log    │ │ Notify   │ │ Report   │      │  │
│  │  └────────┘ └────────┘ └──────────┘ └──────────┘      │  │
│  └────────────────────────────────────────────────────────┘  │
│                           │                                   │
│  ┌────────────────────────┴───────────────────────────────┐  │
│  │              Session Management                         │  │
│  │  ┌──────────────────────────────────────────────────┐  │  │
│  │  │  session-start → session-restore → session-end   │  │  │
│  │  │       │               │                  │        │  │  │
│  │  │    Initialize      Resume State      Persist     │  │  │
│  │  │    Context         Load Memory        Metrics     │  │  │
│  │  └──────────────────────────────────────────────────┘  │  │
│  └────────────────────────────────────────────────────────┘  │
│                           │                                   │
│  ┌────────────────────────┴───────────────────────────────┐  │
│  │           Integration Layer                             │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐             │  │
│  │  │  Memory  │  │  Neural  │  │    Q     │             │  │
│  │  │  Store   │  │ Training │  │Developer │             │  │
│  │  └──────────┘  └──────────┘  └──────────┘             │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Pre-Task Hooks

Preparation and validation before task execution.

```typescript
interface PreTaskHookConfig {
  taskId: string;
  description: string;
  agentType?: string;
  dependencies?: string[];
  validation?: boolean;
}

interface PreTaskResult {
  approved: boolean;
  recommendations: string[];
  optimizedTopology?: string;
  assignedAgent?: string;
}

class PreTaskHook {
  private memoryManager: MemoryManager;
  private validationRules: Map<string, ValidationRule>;

  async execute(config: PreTaskHookConfig): Promise<PreTaskResult> {
    const result: PreTaskResult = {
      approved: true,
      recommendations: []
    };

    // 1. Validate task requirements
    if (config.validation) {
      const validation = await this.validateTask(config);
      if (!validation.valid) {
        result.approved = false;
        result.recommendations.push(...validation.errors);
        return result;
      }
    }

    // 2. Check dependencies
    if (config.dependencies?.length) {
      const depsReady = await this.checkDependencies(config.dependencies);
      if (!depsReady.ready) {
        result.approved = false;
        result.recommendations.push(
          `Dependencies not ready: ${depsReady.missing.join(', ')}`
        );
        return result;
      }
    }

    // 3. Optimize topology based on task complexity
    const topology = await this.selectTopology(config);
    result.optimizedTopology = topology;
    result.recommendations.push(`Recommended topology: ${topology}`);

    // 4. Auto-assign agent by file type or task
    if (!config.agentType) {
      const agent = await this.assignAgent(config);
      result.assignedAgent = agent;
      result.recommendations.push(`Auto-assigned agent: ${agent}`);
    }

    // 5. Prepare resources
    await this.prepareResources(config);

    // 6. Cache relevant context
    await this.cacheContext(config);

    return result;
  }

  private async validateTask(config: PreTaskHookConfig): Promise<{
    valid: boolean;
    errors: string[];
  }> {
    const errors: string[] = [];

    // Check task description
    if (!config.description || config.description.length < 10) {
      errors.push('Task description too short (minimum 10 characters)');
    }

    // Check for dangerous operations
    const dangerous = ['rm -rf', 'DROP DATABASE', '--force', 'sudo'];
    for (const cmd of dangerous) {
      if (config.description.includes(cmd)) {
        errors.push(`Potentially dangerous operation detected: ${cmd}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  private async checkDependencies(deps: string[]): Promise<{
    ready: boolean;
    missing: string[];
  }> {
    const missing: string[] = [];

    for (const dep of deps) {
      const exists = await this.memoryManager.exists(`dependency:${dep}`);
      if (!exists) {
        missing.push(dep);
      }
    }

    return {
      ready: missing.length === 0,
      missing
    };
  }

  private async selectTopology(config: PreTaskHookConfig): Promise<string> {
    const complexity = this.estimateComplexity(config.description);

    if (complexity < 3) return 'single';
    if (complexity < 5) return 'pipeline';
    if (complexity < 8) return 'mesh';
    return 'hierarchical';
  }

  private estimateComplexity(description: string): number {
    const indicators = {
      'integrate': 2,
      'migrate': 3,
      'refactor': 2,
      'implement': 1,
      'deploy': 2,
      'test': 1,
      'multiple': 1,
      'all': 1
    };

    let score = 0;
    const lower = description.toLowerCase();

    for (const [keyword, weight] of Object.entries(indicators)) {
      if (lower.includes(keyword)) {
        score += weight;
      }
    }

    return score;
  }

  private async assignAgent(config: PreTaskHookConfig): Promise<string> {
    const description = config.description.toLowerCase();

    // File type detection
    if (description.includes('.ts') || description.includes('typescript')) {
      return 'coder';
    }
    if (description.includes('test') || description.includes('.test.')) {
      return 'tester';
    }
    if (description.includes('api') || description.includes('endpoint')) {
      return 'backend-dev';
    }
    if (description.includes('review') || description.includes('audit')) {
      return 'reviewer';
    }

    // Task type detection
    if (description.includes('research') || description.includes('analyze')) {
      return 'researcher';
    }
    if (description.includes('plan') || description.includes('design')) {
      return 'planner';
    }

    return 'coder'; // Default
  }

  private async prepareResources(config: PreTaskHookConfig): Promise<void> {
    // Create necessary directories
    // Install dependencies
    // Load configuration
    // Initialize tools
  }

  private async cacheContext(config: PreTaskHookConfig): Promise<void> {
    // Cache frequently accessed data
    // Pre-load related files
    // Store task context in memory
    await this.memoryManager.store({
      key: `task:${config.taskId}:context`,
      value: {
        description: config.description,
        timestamp: Date.now()
      }
    });
  }
}
```

### 2. Post-Operation Hooks

Formatting, storage, and notification after each operation.

```typescript
interface PostOperationConfig {
  operation: 'edit' | 'create' | 'delete';
  file: string;
  memoryKey?: string;
  format?: boolean;
  notify?: boolean;
}

class PostOperationHook {
  private formatters: Map<string, Formatter>;
  private memoryManager: MemoryManager;
  private notificationService: NotificationService;

  async execute(config: PostOperationConfig): Promise<void> {
    // 1. Auto-format file
    if (config.format !== false) {
      await this.formatFile(config.file);
    }

    // 2. Store in memory if key provided
    if (config.memoryKey) {
      await this.storeInMemory(config.file, config.memoryKey);
    }

    // 3. Update metadata
    await this.updateMetadata(config);

    // 4. Notify relevant agents
    if (config.notify) {
      await this.notifyAgents(config);
    }

    // 5. Train neural patterns
    await this.trainPatterns(config);
  }

  private async formatFile(filePath: string): Promise<void> {
    const ext = filePath.split('.').pop();
    const formatter = this.formatters.get(ext || '');

    if (formatter) {
      await formatter.format(filePath);
    }
  }

  private async storeInMemory(
    filePath: string,
    memoryKey: string
  ): Promise<void> {
    const fs = require('fs').promises;
    const content = await fs.readFile(filePath, 'utf-8');

    await this.memoryManager.store({
      key: memoryKey,
      value: {
        content,
        filePath,
        timestamp: Date.now()
      },
      tags: ['file', 'auto-stored']
    });
  }

  private async updateMetadata(config: PostOperationConfig): Promise<void> {
    const metadata = {
      operation: config.operation,
      file: config.file,
      timestamp: Date.now()
    };

    await this.memoryManager.store({
      key: `metadata:${config.file}`,
      value: metadata,
      tags: ['metadata']
    });
  }

  private async notifyAgents(config: PostOperationConfig): Promise<void> {
    await this.notificationService.broadcast({
      type: 'file-changed',
      file: config.file,
      operation: config.operation,
      timestamp: Date.now()
    });
  }

  private async trainPatterns(config: PostOperationConfig): Promise<void> {
    // Record operation pattern for neural training
    // This helps improve future operation recommendations
  }
}
```

### 3. Post-Task Hooks

Cleanup, reporting, and learning after task completion.

```typescript
interface PostTaskConfig {
  taskId: string;
  success: boolean;
  duration: number;
  metrics?: Record<string, number>;
  exportMetrics?: boolean;
}

class PostTaskHook {
  private metricsCollector: MetricsCollector;
  private memoryManager: MemoryManager;
  private neuralTrainer: NeuralTrainer;

  async execute(config: PostTaskConfig): Promise<void> {
    // 1. Collect and store metrics
    await this.collectMetrics(config);

    // 2. Clean up temporary resources
    await this.cleanup(config.taskId);

    // 3. Train neural patterns
    if (config.success) {
      await this.trainSuccessPatterns(config);
    } else {
      await this.trainFailurePatterns(config);
    }

    // 4. Export metrics if requested
    if (config.exportMetrics) {
      await this.exportMetrics(config);
    }

    // 5. Update task history
    await this.updateHistory(config);
  }

  private async collectMetrics(config: PostTaskConfig): Promise<void> {
    const metrics = {
      taskId: config.taskId,
      success: config.success,
      duration: config.duration,
      timestamp: Date.now(),
      ...config.metrics
    };

    await this.metricsCollector.record(metrics);

    await this.memoryManager.store({
      key: `metrics:${config.taskId}`,
      value: metrics,
      tags: ['metrics', config.success ? 'success' : 'failure']
    });
  }

  private async cleanup(taskId: string): Promise<void> {
    // Remove temporary files
    // Clear caches
    // Release resources
    await this.memoryManager.delete(`task:${taskId}:context`);
  }

  private async trainSuccessPatterns(config: PostTaskConfig): Promise<void> {
    // Extract successful patterns
    const context = await this.memoryManager.retrieve(`task:${config.taskId}:context`);

    await this.neuralTrainer.train({
      type: 'success-pattern',
      taskId: config.taskId,
      context,
      metrics: config.metrics
    });
  }

  private async trainFailurePatterns(config: PostTaskConfig): Promise<void> {
    // Learn from failures
    const context = await this.memoryManager.retrieve(`task:${config.taskId}:context`);

    await this.neuralTrainer.train({
      type: 'failure-pattern',
      taskId: config.taskId,
      context,
      metrics: config.metrics
    });
  }

  private async exportMetrics(config: PostTaskConfig): Promise<void> {
    const allMetrics = await this.metricsCollector.getAllMetrics();
    const fs = require('fs').promises;

    await fs.writeFile(
      `./metrics/task-${config.taskId}.json`,
      JSON.stringify(allMetrics, null, 2)
    );
  }

  private async updateHistory(config: PostTaskConfig): Promise<void> {
    await this.memoryManager.store({
      key: `history:${config.taskId}`,
      value: {
        success: config.success,
        duration: config.duration,
        completedAt: Date.now()
      },
      tags: ['history', 'completed']
    });
  }
}
```

### 4. Session Management

Lifecycle management for agent sessions.

```typescript
interface SessionConfig {
  sessionId: string;
  agentIds?: string[];
  topology?: string;
}

class SessionManager {
  private memoryManager: MemoryManager;
  private metricsCollector: MetricsCollector;

  async start(config: SessionConfig): Promise<void> {
    // 1. Initialize session
    await this.memoryManager.store({
      key: `session:${config.sessionId}`,
      value: {
        startTime: Date.now(),
        agentIds: config.agentIds || [],
        topology: config.topology || 'single',
        status: 'active'
      },
      tags: ['session', 'active']
    });

    // 2. Prepare environment
    await this.prepareEnvironment(config);

    // 3. Initialize metrics tracking
    this.metricsCollector.startSession(config.sessionId);
  }

  async restore(sessionId: string): Promise<{
    context: any;
    metrics: any;
    agents: string[];
  }> {
    // 1. Load session state
    const session = await this.memoryManager.retrieve(`session:${sessionId}`);

    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    // 2. Restore context
    const context = await this.loadContext(sessionId);

    // 3. Restore metrics
    const metrics = await this.metricsCollector.getSessionMetrics(sessionId);

    // 4. Restore agent states
    const agents = session.value.agentIds;

    return { context, metrics, agents };
  }

  async end(config: {
    sessionId: string;
    exportMetrics?: boolean;
    summary?: boolean;
  }): Promise<void> {
    // 1. Collect final metrics
    const metrics = await this.metricsCollector.getSessionMetrics(
      config.sessionId
    );

    // 2. Generate summary if requested
    if (config.summary) {
      await this.generateSummary(config.sessionId, metrics);
    }

    // 3. Export metrics if requested
    if (config.exportMetrics) {
      await this.exportSessionMetrics(config.sessionId, metrics);
    }

    // 4. Update session status
    await this.memoryManager.update(`session:${config.sessionId}`, {
      status: 'completed',
      endTime: Date.now()
    });

    // 5. Clean up temporary data
    await this.cleanup(config.sessionId);
  }

  private async prepareEnvironment(config: SessionConfig): Promise<void> {
    // Create session directories
    // Load configuration
    // Initialize tools
  }

  private async loadContext(sessionId: string): Promise<any> {
    const keys = await this.memoryManager.findKeys(`session:${sessionId}:*`);
    const context: any = {};

    for (const key of keys) {
      const data = await this.memoryManager.retrieve(key);
      context[key] = data;
    }

    return context;
  }

  private async generateSummary(
    sessionId: string,
    metrics: any
  ): Promise<void> {
    const summary = {
      sessionId,
      duration: metrics.duration,
      tasksCompleted: metrics.tasksCompleted,
      successRate: metrics.successRate,
      totalTokens: metrics.totalTokens,
      agentCount: metrics.agentCount
    };

    await this.memoryManager.store({
      key: `summary:${sessionId}`,
      value: summary,
      tags: ['summary', 'session']
    });
  }

  private async exportSessionMetrics(
    sessionId: string,
    metrics: any
  ): Promise<void> {
    const fs = require('fs').promises;
    await fs.writeFile(
      `./metrics/session-${sessionId}.json`,
      JSON.stringify(metrics, null, 2)
    );
  }

  private async cleanup(sessionId: string): Promise<void> {
    // Remove temporary files
    // Clear session cache
    // Release resources
  }
}
```

### 5. Q Developer Integration

```typescript
import { MemoryManager as QMemory } from '@aws/q-memory';

class QHooksBridge {
  private preTaskHook: PreTaskHook;
  private postOpHook: PostOperationHook;
  private postTaskHook: PostTaskHook;
  private sessionManager: SessionManager;
  private qMemory: QMemory;

  constructor() {
    this.qMemory = new QMemory();
    // Initialize hooks...
  }

  async executeWithHooks(
    operation: () => Promise<any>,
    config: {
      taskId: string;
      description: string;
      sessionId?: string;
    }
  ): Promise<any> {
    // 1. Pre-task
    const preResult = await this.preTaskHook.execute({
      taskId: config.taskId,
      description: config.description,
      validation: true
    });

    if (!preResult.approved) {
      throw new Error(`Task not approved: ${preResult.recommendations.join(', ')}`);
    }

    // 2. Store in Q memory
    await this.qMemory.store({
      key: `hooks/task/${config.taskId}/pre`,
      value: preResult,
      tags: ['hooks', 'pre-task']
    });

    // 3. Execute operation
    const startTime = Date.now();
    let result: any;
    let success = true;

    try {
      result = await operation();
    } catch (error) {
      success = false;
      throw error;
    } finally {
      // 4. Post-task
      const duration = Date.now() - startTime;

      await this.postTaskHook.execute({
        taskId: config.taskId,
        success,
        duration,
        exportMetrics: true
      });

      // 5. Store result in Q memory
      await this.qMemory.store({
        key: `hooks/task/${config.taskId}/post`,
        value: { success, duration, result },
        tags: ['hooks', 'post-task', success ? 'success' : 'failure']
      });
    }

    return result;
  }

  async getTaskHistory(limit: number = 10): Promise<any[]> {
    const results = await this.qMemory.query({
      tags: ['hooks', 'post-task'],
      limit
    });

    return results.map(r => r.value);
  }
}
```

## Command-Line Usage

```bash
# Pre-task hooks
npx claude-flow hooks pre-task --description "Implement authentication" --validate

# Post-operation hooks
npx claude-flow hooks post-edit --file "src/auth.ts" --memory-key "swarm/auth/implementation"

# Post-task hooks
npx claude-flow hooks post-task --task-id "task-123" --export-metrics

# Session management
npx claude-flow hooks session-start --session-id "swarm-001"
npx claude-flow hooks session-restore --session-id "swarm-001"
npx claude-flow hooks session-end --session-id "swarm-001" --export-metrics --summary

# Notifications
npx claude-flow hooks notify --message "Task completed successfully"
```

## Integration Examples

### Full Workflow Integration

```typescript
class HooksIntegration {
  private hooks: QHooksBridge;

  async executeTask(task: Task): Promise<any> {
    // Start session
    const sessionId = `session-${Date.now()}`;
    await this.hooks.sessionManager.start({ sessionId });

    try {
      // Execute with full hook lifecycle
      const result = await this.hooks.executeWithHooks(
        async () => {
          // Your task implementation
          return await this.implementTask(task);
        },
        {
          taskId: task.id,
          description: task.description,
          sessionId
        }
      );

      return result;
    } finally {
      // End session
      await this.hooks.sessionManager.end({
        sessionId,
        exportMetrics: true,
        summary: true
      });
    }
  }
}
```

## Performance Considerations

1. **Hook Overhead**: Each hook adds 5-20ms overhead
2. **Memory Usage**: Session data can accumulate; regular cleanup needed
3. **Metric Storage**: Use rotation and archival for long-running systems
4. **Neural Training**: Async training to avoid blocking operations

## Testing Strategy

```typescript
describe('Hooks System', () => {
  describe('PreTaskHook', () => {
    it('should validate dangerous operations', async () => {
      const hook = new PreTaskHook(memoryManager);
      const result = await hook.execute({
        taskId: 'test',
        description: 'rm -rf /',
        validation: true
      });

      expect(result.approved).toBe(false);
      expect(result.recommendations).toContain(
        expect.stringContaining('dangerous')
      );
    });
  });

  describe('SessionManager', () => {
    it('should restore session state', async () => {
      const manager = new SessionManager(memoryManager, metricsCollector);

      await manager.start({ sessionId: 'test-session' });
      const restored = await manager.restore('test-session');

      expect(restored.context).toBeDefined();
    });
  });
});
```

## Security Considerations

1. **Input Validation**: All hook inputs must be validated
2. **Resource Limits**: Prevent unbounded resource usage
3. **Access Control**: Restrict hook execution permissions
4. **Audit Logging**: Log all hook executions
5. **Data Sanitization**: Clean sensitive data before storage

## Integration Checklist

- [ ] Install hooks system
- [ ] Configure pre-task validation rules
- [ ] Set up auto-formatting for file types
- [ ] Configure memory coordination
- [ ] Enable session management
- [ ] Set up metrics collection
- [ ] Configure neural training
- [ ] Integrate with Q Developer memory
- [ ] Implement custom formatters
- [ ] Set up notification system
- [ ] Configure cleanup schedules
- [ ] Write integration tests
- [ ] Document custom hooks

## References

- [Claude Flow Hooks Documentation](https://github.com/ruvnet/claude-flow#hooks)
- [Git Hooks Best Practices](https://git-scm.com/docs/githooks)
- [Q Developer Memory API](https://docs.aws.amazon.com/q/latest/memory-api/)
