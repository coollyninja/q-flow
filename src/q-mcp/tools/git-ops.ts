/**
 * Git Operations Tool
 * Execute Git commands and operations
 */

import { MCPTool } from '../../utils/types.js';
import { QToolContext, GitOpsRequest, QMCPError } from '../types.js';
import { execSync } from 'node:child_process';

/**
 * Execute Git command safely
 */
function execGit(command: string, cwd: string): string {
  try {
    return execSync(`git ${command}`, {
      cwd,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
  } catch (error: any) {
    throw new QMCPError(
      `Git command failed: ${command}`,
      'GIT_ERROR',
      error.stderr || error.message,
    );
  }
}

/**
 * Handle git status operation
 */
function gitStatus(cwd: string, includeUntracked: boolean = true): unknown {
  const args = ['status', '--porcelain'];
  if (!includeUntracked) {
    args.push('--untracked-files=no');
  }

  const output = execGit(args.join(' '), cwd);
  const lines = output.split('\n').filter((line) => line.trim());

  const status = {
    modified: [] as string[],
    added: [] as string[],
    deleted: [] as string[],
    renamed: [] as string[],
    untracked: [] as string[],
  };

  for (const line of lines) {
    const statusCode = line.substring(0, 2);
    const file = line.substring(3);

    if (statusCode === '??') {
      status.untracked.push(file);
    } else if (statusCode.includes('M')) {
      status.modified.push(file);
    } else if (statusCode.includes('A')) {
      status.added.push(file);
    } else if (statusCode.includes('D')) {
      status.deleted.push(file);
    } else if (statusCode.includes('R')) {
      status.renamed.push(file);
    }
  }

  return status;
}

/**
 * Handle git diff operation
 */
function gitDiff(cwd: string, files?: string[]): string {
  const args = ['diff'];
  if (files && files.length > 0) {
    args.push('--', ...files);
  }
  return execGit(args.join(' '), cwd);
}

/**
 * Handle git log operation
 */
function gitLog(cwd: string, limit: number = 10): unknown[] {
  const output = execGit(`log -${limit} --pretty=format:%H|%an|%ae|%ai|%s`, cwd);
  const lines = output.split('\n').filter((line) => line.trim());

  return lines.map((line) => {
    const [hash, author, email, date, message] = line.split('|');
    return { hash, author, email, date, message };
  });
}

/**
 * Handle git branch operation
 */
function gitBranch(cwd: string, branchName?: string): unknown {
  if (branchName) {
    // Create new branch
    execGit(`branch ${branchName}`, cwd);
    return { created: branchName, message: `Branch '${branchName}' created` };
  } else {
    // List branches
    const output = execGit('branch -a', cwd);
    const branches = output
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line);

    const currentBranch = branches.find((b) => b.startsWith('* '))?.substring(2);
    const allBranches = branches.map((b) => b.replace(/^\* /, ''));

    return {
      current: currentBranch,
      all: allBranches,
    };
  }
}

/**
 * Handle git checkout operation
 */
function gitCheckout(cwd: string, branch: string): unknown {
  execGit(`checkout ${branch}`, cwd);
  return {
    branch,
    message: `Switched to branch '${branch}'`,
  };
}

/**
 * Handle git commit operation
 */
function gitCommit(cwd: string, message: string): unknown {
  // Stage all changes first
  execGit('add -A', cwd);

  // Commit with message
  const output = execGit(`commit -m "${message.replace(/"/g, '\\"')}"`, cwd);

  // Parse commit hash from output
  const hashMatch = output.match(/\[.+\s([a-f0-9]+)\]/);
  const hash = hashMatch ? hashMatch[1] : 'unknown';

  return {
    hash,
    message,
    output,
  };
}

/**
 * Handle git push operation
 */
function gitPush(cwd: string, branch?: string): unknown {
  const args = ['push'];
  if (branch) {
    args.push('origin', branch);
  }

  const output = execGit(args.join(' '), cwd);
  return {
    success: true,
    output,
  };
}

/**
 * Handle git pull operation
 */
function gitPull(cwd: string, branch?: string): unknown {
  const args = ['pull'];
  if (branch) {
    args.push('origin', branch);
  }

  const output = execGit(args.join(' '), cwd);
  return {
    success: true,
    output,
  };
}

/**
 * Create git_ops MCP tool
 */
export function createGitOpsTool(): MCPTool {
  return {
    name: 'q/git_ops',
    description:
      'Execute Git operations including status, diff, log, branch, checkout, commit, push, and pull',
    inputSchema: {
      type: 'object',
      properties: {
        operation: {
          type: 'string',
          enum: ['status', 'diff', 'log', 'branch', 'checkout', 'commit', 'push', 'pull'],
          description: 'Git operation to perform',
        },
        params: {
          type: 'object',
          properties: {
            branch: {
              type: 'string',
              description: 'Branch name for checkout/branch operations',
            },
            message: {
              type: 'string',
              description: 'Commit message for commit operation',
            },
            limit: {
              type: 'number',
              description: 'Number of commits for log operation',
            },
            files: {
              type: 'array',
              items: { type: 'string' },
              description: 'File paths for diff operation',
            },
            includeUntracked: {
              type: 'boolean',
              description: 'Include untracked files in status',
            },
          },
        },
      },
      required: ['operation'],
    },
    handler: async (input: unknown, context?: QToolContext): Promise<unknown> => {
      const request = input as GitOpsRequest;

      if (!request.operation) {
        throw new QMCPError('Git operation is required', 'INVALID_INPUT');
      }

      const workingDir = context?.workingDirectory || process.cwd();

      switch (request.operation) {
        case 'status':
          return gitStatus(workingDir, request.params?.includeUntracked);

        case 'diff':
          return gitDiff(workingDir, request.params?.files);

        case 'log':
          return gitLog(workingDir, request.params?.limit || 10);

        case 'branch':
          return gitBranch(workingDir, request.params?.branch);

        case 'checkout':
          if (!request.params?.branch) {
            throw new QMCPError('Branch name is required for checkout', 'INVALID_INPUT');
          }
          return gitCheckout(workingDir, request.params.branch);

        case 'commit':
          if (!request.params?.message) {
            throw new QMCPError('Commit message is required', 'INVALID_INPUT');
          }
          return gitCommit(workingDir, request.params.message);

        case 'push':
          return gitPush(workingDir, request.params?.branch);

        case 'pull':
          return gitPull(workingDir, request.params?.branch);

        default:
          throw new QMCPError(`Unknown Git operation: ${request.operation}`, 'INVALID_OPERATION');
      }
    },
  };
}
