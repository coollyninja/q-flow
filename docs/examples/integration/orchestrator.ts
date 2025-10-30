/**
 * Q Flow Orchestrator - Core Flow Execution Engine
 *
 * This orchestrator manages flow execution, agent coordination,
 * and integration with Amazon Q Developer via Q CLI.
 */

import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import * as path from 'path';
import * as fs from 'fs/promises';

// Types
interface FlowDefinition {
  id: string;
  name: string;
  version: string;
  nodes: FlowNode[];
  policies: FlowPolicies;
  inputs: Record<string, any>;
}

interface FlowNode {
  id: string;
  type: string;
  name: string;
  agent?: string;
  inputs?: Record<string, any>;
  params?: Record<string, any>;
  outputs?: string[];
  onSuccess?: string;
  onFailure?: string;
  timeout?: number;
}

interface FlowPolicies {
  toolTrust?: string[];
  pathRestrictions?: {
    allowWrite?: string[];
    denyWrite?: string[];
  };
  approvalRequired?: string[];
}

interface NodeExecutionResult {
  nodeId: string;
  status: 'success' | 'failure' | 'timeout';
  outputs: Record<string, any>;
  logs: string[];
  duration: number;
  error?: string;
}

interface FlowExecutionContext {
  flowId: string;
  runId: string;
  inputs: Record<string, any>;
  memory: Map<string, any>;
  artifacts: Map<string, any>;
}

/**
 * Q CLI Adapter - Manages Amazon Q Developer integration
 */
class QCLIAdapter {
  private workspaceRoot: string;
  private agentConfigsPath: string;

  constructor(workspaceRoot: string) {
    this.workspaceRoot = workspaceRoot;
    this.agentConfigsPath = path.join(workspaceRoot, '.qflow', 'agents');
  }

  /**
   * Execute Q CLI command with custom agent
   */
  async executeAgent(
    agentName: string,
    prompt: string,
    options: {
      trustTools?: string[];
      trustAllTools?: boolean;
      noInteractive?: boolean;
      timeout?: number;
    } = {}
  ): Promise<{ output: string; exitCode: number }> {
    const agentConfigPath = path.join(this.agentConfigsPath, `${agentName}.json`);

    // Build command arguments
    const args = ['chat'];

    if (options.noInteractive !== false) {
      args.push('--no-interactive');
    }

    args.push('--agent', agentConfigPath);

    if (options.trustAllTools) {
      args.push('--trust-all-tools');
    } else if (options.trustTools && options.trustTools.length > 0) {
      args.push('--trust-tools', options.trustTools.join(','));
    }

    args.push(prompt);

    // Execute Q CLI
    return this.executeCommand('q', args, options.timeout);
  }

  /**
   * Register MCP server
   */
  async registerMCPServer(
    name: string,
    command: string,
    scope: 'workspace' | 'global'
  ): Promise<void> {
    await this.executeCommand('q', [
      'mcp',
      'add',
      '--name',
      name,
      '--command',
      command,
      '--scope',
      scope,
    ]);
  }

  /**
   * Execute shell command
   */
  private executeCommand(
    command: string,
    args: string[],
    timeout: number = 120000
  ): Promise<{ output: string; exitCode: number }> {
    return new Promise((resolve, reject) => {
      let output = '';
      let errorOutput = '';

      const process = spawn(command, args, {
        cwd: this.workspaceRoot,
        shell: true,
      });

      process.stdout.on('data', (data) => {
        output += data.toString();
      });

      process.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      const timeoutId = setTimeout(() => {
        process.kill();
        reject(new Error(`Command timeout after ${timeout}ms`));
      }, timeout);

      process.on('close', (exitCode) => {
        clearTimeout(timeoutId);
        resolve({
          output: output || errorOutput,
          exitCode: exitCode || 0,
        });
      });

      process.on('error', (error) => {
        clearTimeout(timeoutId);
        reject(error);
      });
    });
  }
}

/**
 * Flow Orchestrator - Main execution engine
 */
export class FlowOrchestrator extends EventEmitter {
  private qAdapter: QCLIAdapter;
  private workspaceRoot: string;
  private activeFlows: Map<string, FlowExecutionContext>;

  constructor(workspaceRoot: string) {
    super();
    this.workspaceRoot = workspaceRoot;
    this.qAdapter = new QCLIAdapter(workspaceRoot);
    this.activeFlows = new Map();
  }

  /**
   * Execute a flow
   */
  async executeFlow(
    flowDefinition: FlowDefinition,
    inputs: Record<string, any>
  ): Promise<string> {
    const runId = this.generateRunId();
    const context: FlowExecutionContext = {
      flowId: flowDefinition.id,
      runId,
      inputs: { ...flowDefinition.inputs, ...inputs },
      memory: new Map(),
      artifacts: new Map(),
    };

    this.activeFlows.set(runId, context);

    try {
      this.emit('flow:start', { flowId: flowDefinition.id, runId });

      // Execute nodes in topological order
      const executionOrder = this.topologicalSort(flowDefinition.nodes);

      for (const nodeId of executionOrder) {
        const node = flowDefinition.nodes.find((n) => n.id === nodeId);
        if (!node) continue;

        const result = await this.executeNode(node, context, flowDefinition.policies);

        if (result.status === 'failure') {
          this.emit('flow:failure', { flowId: flowDefinition.id, runId, nodeId });

          if (node.onFailure === 'halt') {
            throw new Error(`Flow halted at node ${nodeId}: ${result.error}`);
          }
        }

        // Store node outputs in memory
        if (result.outputs) {
          context.memory.set(nodeId, result.outputs);
        }

        this.emit('node:complete', {
          flowId: flowDefinition.id,
          runId,
          nodeId,
          result,
        });
      }

      this.emit('flow:complete', { flowId: flowDefinition.id, runId });

      return runId;
    } catch (error) {
      this.emit('flow:error', {
        flowId: flowDefinition.id,
        runId,
        error: error.message,
      });
      throw error;
    } finally {
      this.activeFlows.delete(runId);
    }
  }

  /**
   * Execute a single node
   */
  private async executeNode(
    node: FlowNode,
    context: FlowExecutionContext,
    policies: FlowPolicies
  ): Promise<NodeExecutionResult> {
    const startTime = Date.now();
    const logs: string[] = [];

    try {
      this.emit('node:start', { nodeId: node.id, name: node.name });

      // Resolve inputs with variable substitution
      const resolvedInputs = this.resolveVariables(node.inputs || {}, context);

      // Execute based on node type
      let outputs: Record<string, any> = {};

      switch (node.type) {
        case 'Plan':
        case 'CodeEdit':
        case 'Test':
        case 'Review':
        case 'Document':
          outputs = await this.executeAgentNode(node, resolvedInputs, policies);
          break;

        case 'Tool':
          outputs = await this.executeToolNode(node, resolvedInputs);
          break;

        case 'Decision':
          outputs = await this.executeDecisionNode(node, resolvedInputs, context);
          break;

        default:
          throw new Error(`Unknown node type: ${node.type}`);
      }

      return {
        nodeId: node.id,
        status: 'success',
        outputs,
        logs,
        duration: Date.now() - startTime,
      };
    } catch (error) {
      return {
        nodeId: node.id,
        status: 'failure',
        outputs: {},
        logs,
        duration: Date.now() - startTime,
        error: error.message,
      };
    }
  }

  /**
   * Execute agent-based node (Plan, CodeEdit, Test, Review, Document)
   */
  private async executeAgentNode(
    node: FlowNode,
    inputs: Record<string, any>,
    policies: FlowPolicies
  ): Promise<Record<string, any>> {
    const agentName = node.agent || node.type.toLowerCase();

    // Build prompt from inputs
    const prompt = this.buildPromptFromInputs(inputs);

    // Execute via Q CLI
    const result = await this.qAdapter.executeAgent(agentName, prompt, {
      trustTools: policies.toolTrust,
      noInteractive: true,
      timeout: node.timeout,
    });

    // Parse outputs from agent response
    return this.parseAgentOutput(result.output);
  }

  /**
   * Execute tool node
   */
  private async executeToolNode(
    node: FlowNode,
    inputs: Record<string, any>
  ): Promise<Record<string, any>> {
    // Tool execution logic
    // This would integrate with MCP servers
    return { result: 'Tool executed successfully' };
  }

  /**
   * Execute decision node
   */
  private async executeDecisionNode(
    node: FlowNode,
    inputs: Record<string, any>,
    context: FlowExecutionContext
  ): Promise<Record<string, any>> {
    // Evaluate condition
    const condition = node.params?.condition || '';
    const result = this.evaluateCondition(condition, context);

    return { decision: result };
  }

  /**
   * Resolve variables in inputs (e.g., ${nodes.plan.outputs.plan})
   */
  private resolveVariables(
    inputs: Record<string, any>,
    context: FlowExecutionContext
  ): Record<string, any> {
    const resolved: Record<string, any> = {};

    for (const [key, value] of Object.entries(inputs)) {
      if (typeof value === 'string' && value.startsWith('${')) {
        // Variable reference - resolve from context
        const path = value.slice(2, -1).split('.');
        let current: any = { ...context, nodes: context.memory };

        for (const segment of path) {
          current = current?.[segment];
        }

        resolved[key] = current;
      } else {
        resolved[key] = value;
      }
    }

    return resolved;
  }

  /**
   * Build prompt from inputs
   */
  private buildPromptFromInputs(inputs: Record<string, any>): string {
    return JSON.stringify(inputs, null, 2);
  }

  /**
   * Parse agent output
   */
  private parseAgentOutput(output: string): Record<string, any> {
    try {
      return JSON.parse(output);
    } catch {
      return { output };
    }
  }

  /**
   * Evaluate condition
   */
  private evaluateCondition(
    condition: string,
    context: FlowExecutionContext
  ): boolean {
    // Simple condition evaluation
    // In production, use a safe expression evaluator
    return true;
  }

  /**
   * Topological sort for node execution order
   */
  private topologicalSort(nodes: FlowNode[]): string[] {
    // Simple sequential order for now
    // In production, implement proper topological sort with dependency graph
    return nodes.map((n) => n.id);
  }

  /**
   * Generate unique run ID
   */
  private generateRunId(): string {
    return `run_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get flow execution status
   */
  getFlowStatus(runId: string): FlowExecutionContext | undefined {
    return this.activeFlows.get(runId);
  }
}

// Example usage
export async function example() {
  const orchestrator = new FlowOrchestrator('/path/to/workspace');

  // Listen to events
  orchestrator.on('flow:start', (data) => {
    console.log('Flow started:', data);
  });

  orchestrator.on('node:complete', (data) => {
    console.log('Node completed:', data);
  });

  orchestrator.on('flow:complete', (data) => {
    console.log('Flow completed:', data);
  });

  // Load flow definition
  const flowDefinition: FlowDefinition = {
    id: 'feature-dev',
    name: 'Feature Development',
    version: '1.0.0',
    nodes: [
      {
        id: 'plan',
        type: 'Plan',
        name: 'Create Plan',
        agent: 'planner',
        timeout: 300000,
      },
    ],
    policies: {
      toolTrust: ['fs_read', '@git/git_status'],
    },
    inputs: {},
  };

  // Execute flow
  const runId = await orchestrator.executeFlow(flowDefinition, {
    repository: '/path/to/repo',
    featureDescription: 'Add user authentication',
  });

  console.log('Flow run ID:', runId);
}
