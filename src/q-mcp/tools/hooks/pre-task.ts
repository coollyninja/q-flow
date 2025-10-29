/**
 * Pre-Task Hook Tool
 * Execute pre-task automation hooks
 */

import { MCPTool } from '../../../utils/types.js';
import { QToolContext, QMCPError } from '../../types.js';
import { execSync } from 'node:child_process';

/**
 * Pre-task hook request
 */
export interface PreTaskRequest {
  taskId: string;
  description: string;
  validation?: boolean;
  autoAssign?: boolean;
}

/**
 * Pre-task hook result
 */
export interface PreTaskResult {
  taskId: string;
  prepared: boolean;
  validations: Array<{
    check: string;
    passed: boolean;
    message?: string;
  }>;
  assignments?: Array<{
    agentType: string;
    reason: string;
  }>;
  optimizations?: string[];
  duration: number;
}

/**
 * Validate task prerequisites
 */
function validateTask(description: string): Array<{ check: string; passed: boolean; message?: string }> {
  const validations = [];

  // Check for clear description
  validations.push({
    check: 'Description clarity',
    passed: description.length > 10,
    message: description.length <= 10 ? 'Description too short' : undefined,
  });

  // Check for technical terms
  const technicalTerms = ['implement', 'test', 'deploy', 'analyze', 'design', 'optimize'];
  const hasTechnicalTerm = technicalTerms.some((term) =>
    description.toLowerCase().includes(term)
  );

  validations.push({
    check: 'Technical clarity',
    passed: hasTechnicalTerm,
    message: !hasTechnicalTerm ? 'Consider using technical terms' : undefined,
  });

  return validations;
}

/**
 * Auto-assign agents based on task
 */
function autoAssignAgents(description: string): Array<{ agentType: string; reason: string }> {
  const assignments = [];
  const desc = description.toLowerCase();

  const agentMapping = [
    { keywords: ['test', 'testing', 'spec'], type: 'tester', reason: 'Testing-related task' },
    { keywords: ['api', 'backend', 'server'], type: 'backend-dev', reason: 'Backend development' },
    { keywords: ['ui', 'frontend', 'component'], type: 'frontend-dev', reason: 'Frontend development' },
    { keywords: ['review', 'audit'], type: 'reviewer', reason: 'Code review needed' },
    { keywords: ['deploy', 'ci', 'cd'], type: 'devops', reason: 'DevOps task' },
    { keywords: ['security', 'auth'], type: 'security', reason: 'Security concerns' },
  ];

  for (const mapping of agentMapping) {
    if (mapping.keywords.some((kw) => desc.includes(kw))) {
      assignments.push({ agentType: mapping.type, reason: mapping.reason });
    }
  }

  // Default to coder if no specific match
  if (assignments.length === 0) {
    assignments.push({ agentType: 'coder', reason: 'General development task' });
  }

  return assignments;
}

/**
 * Create pre_task MCP tool
 */
export function createPreTaskTool(): MCPTool {
  return {
    name: 'q_flow/hooks/pre_task',
    description:
      'Execute pre-task automation hook. Validates task, auto-assigns agents, and prepares resources.',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: {
          type: 'string',
          description: 'Task ID',
        },
        description: {
          type: 'string',
          description: 'Task description',
        },
        validation: {
          type: 'boolean',
          description: 'Run validation checks (default: true)',
        },
        autoAssign: {
          type: 'boolean',
          description: 'Auto-assign agents (default: true)',
        },
      },
      required: ['taskId', 'description'],
    },
    handler: async (input: unknown, context?: QToolContext): Promise<PreTaskResult> => {
      const params = input as PreTaskRequest;

      // Validate input
      if (!params.taskId || !params.description) {
        throw new QMCPError('taskId and description are required', 'INVALID_INPUT');
      }

      try {
        const startTime = Date.now();

        // Run validations
        const validations =
          params.validation !== false ? validateTask(params.description) : [];

        // Auto-assign agents
        const assignments =
          params.autoAssign !== false ? autoAssignAgents(params.description) : undefined;

        // Suggest optimizations
        const optimizations = [
          'Cache frequently accessed data',
          'Use parallel execution where possible',
          'Enable fault tolerance for critical tasks',
        ];

        const duration = Date.now() - startTime;

        const result: PreTaskResult = {
          taskId: params.taskId,
          prepared: validations.every((v) => v.passed),
          validations,
          assignments,
          optimizations,
          duration,
        };

        return result;
      } catch (error) {
        throw new QMCPError(
          'Failed to execute pre-task hook',
          'PRE_TASK_ERROR',
          error instanceof Error ? error.message : String(error)
        );
      }
    },
  };
}
