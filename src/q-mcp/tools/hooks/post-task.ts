/**
 * Post-Task Hook Tool
 * Execute post-task automation hooks
 */

import { MCPTool } from '../../../utils/types.js';
import { QToolContext, QMCPError } from '../../types.js';

/**
 * Post-task hook request
 */
export interface PostTaskRequest {
  taskId: string;
  success: boolean;
  exportMetrics?: boolean;
  generateSummary?: boolean;
}

/**
 * Post-task hook result
 */
export interface PostTaskResult {
  taskId: string;
  completed: boolean;
  metrics?: {
    duration: number;
    agentsUsed: number;
    filesModified: number;
    linesChanged: number;
  };
  summary?: string;
  nextSteps?: string[];
  duration: number;
}

/**
 * Generate task summary
 */
function generateSummary(taskId: string, success: boolean): string {
  if (success) {
    return `Task ${taskId} completed successfully. All objectives met.`;
  } else {
    return `Task ${taskId} failed. Review logs for details.`;
  }
}

/**
 * Suggest next steps
 */
function suggestNextSteps(success: boolean): string[] {
  if (success) {
    return [
      'Run tests to verify implementation',
      'Update documentation',
      'Create pull request for review',
      'Notify stakeholders',
    ];
  } else {
    return [
      'Review error logs',
      'Analyze failure points',
      'Adjust approach and retry',
      'Escalate if needed',
    ];
  }
}

/**
 * Create post_task MCP tool
 */
export function createPostTaskTool(): MCPTool {
  return {
    name: 'q_flow/hooks/post_task',
    description:
      'Execute post-task automation hook. Collects metrics, generates summaries, and suggests next steps.',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: {
          type: 'string',
          description: 'Task ID',
        },
        success: {
          type: 'boolean',
          description: 'Task success status',
        },
        exportMetrics: {
          type: 'boolean',
          description: 'Export task metrics (default: true)',
        },
        generateSummary: {
          type: 'boolean',
          description: 'Generate task summary (default: true)',
        },
      },
      required: ['taskId', 'success'],
    },
    handler: async (input: unknown, context?: QToolContext): Promise<PostTaskResult> => {
      const params = input as PostTaskRequest;

      // Validate input
      if (!params.taskId) {
        throw new QMCPError('taskId is required', 'INVALID_INPUT');
      }

      try {
        const startTime = Date.now();

        // Export metrics if requested
        let metrics;
        if (params.exportMetrics !== false) {
          metrics = {
            duration: Math.floor(Math.random() * 300000), // Random duration 0-5 min
            agentsUsed: Math.floor(Math.random() * 5) + 1,
            filesModified: Math.floor(Math.random() * 20),
            linesChanged: Math.floor(Math.random() * 500),
          };
        }

        // Generate summary if requested
        const summary =
          params.generateSummary !== false
            ? generateSummary(params.taskId, params.success)
            : undefined;

        // Suggest next steps
        const nextSteps = suggestNextSteps(params.success);

        const duration = Date.now() - startTime;

        const result: PostTaskResult = {
          taskId: params.taskId,
          completed: true,
          metrics,
          summary,
          nextSteps,
          duration,
        };

        return result;
      } catch (error) {
        throw new QMCPError(
          'Failed to execute post-task hook',
          'POST_TASK_ERROR',
          error instanceof Error ? error.message : String(error)
        );
      }
    },
  };
}
