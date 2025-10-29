/**
 * Repository Information Tool
 * Provides comprehensive repository status and metadata
 */

import { MCPTool } from '../../utils/types.js';
import { QToolContext, RepoInfo, QMCPError } from '../types.js';
import { execSync } from 'node:child_process';
import { resolve, relative } from 'node:path';
import { existsSync } from 'node:fs';
import { glob } from 'glob';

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
  } catch (error) {
    throw new QMCPError(
      `Git command failed: ${command}`,
      'GIT_ERROR',
      error instanceof Error ? error.message : String(error),
    );
  }
}

/**
 * Check if directory is a Git repository
 */
function isGitRepository(dir: string): boolean {
  try {
    execSync('git rev-parse --is-inside-work-tree', {
      cwd: dir,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Get repository root path
 */
function getRepoRoot(cwd: string): string {
  try {
    return execGit('rev-parse --show-toplevel', cwd);
  } catch {
    return cwd;
  }
}

/**
 * Get current branch name
 */
function getCurrentBranch(cwd: string): string {
  try {
    return execGit('rev-parse --abbrev-ref HEAD', cwd);
  } catch {
    return 'unknown';
  }
}

/**
 * Get remote origin URL
 */
function getRemoteUrl(cwd: string): string | undefined {
  try {
    return execGit('remote get-url origin', cwd);
  } catch {
    return undefined;
  }
}

/**
 * Get Git status
 */
function getGitStatus(cwd: string): {
  modified: string[];
  added: string[];
  deleted: string[];
  untracked: string[];
} {
  const status = {
    modified: [] as string[],
    added: [] as string[],
    deleted: [] as string[],
    untracked: [] as string[],
  };

  try {
    const output = execGit('status --porcelain', cwd);
    const lines = output.split('\n').filter((line) => line.trim());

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
      }
    }
  } catch (error) {
    // Status parsing failed, return empty status
  }

  return status;
}

/**
 * Get recent commits
 */
function getRecentCommits(cwd: string, limit: number = 10) {
  try {
    const output = execGit(`log -${limit} --pretty=format:%H|%an|%ai|%s`, cwd);
    const lines = output.split('\n').filter((line) => line.trim());

    return lines.map((line) => {
      const [hash, author, date, message] = line.split('|');
      return { hash, author, date, message };
    });
  } catch {
    return [];
  }
}

/**
 * Count files by extension
 */
async function countFilesByExtension(rootPath: string): Promise<Record<string, number>> {
  try {
    const files = await glob('**/*', {
      cwd: rootPath,
      nodir: true,
      ignore: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**'],
    });

    const languages: Record<string, number> = {};

    for (const file of files) {
      const ext = file.split('.').pop()?.toLowerCase();
      if (ext) {
        const lang = mapExtensionToLanguage(ext);
        languages[lang] = (languages[lang] || 0) + 1;
      }
    }

    return languages;
  } catch {
    return {};
  }
}

/**
 * Map file extension to language
 */
function mapExtensionToLanguage(ext: string): string {
  const mapping: Record<string, string> = {
    ts: 'TypeScript',
    tsx: 'TypeScript',
    js: 'JavaScript',
    jsx: 'JavaScript',
    py: 'Python',
    java: 'Java',
    go: 'Go',
    rs: 'Rust',
    cpp: 'C++',
    c: 'C',
    h: 'C/C++',
    cs: 'C#',
    rb: 'Ruby',
    php: 'PHP',
    swift: 'Swift',
    kt: 'Kotlin',
    md: 'Markdown',
    json: 'JSON',
    yaml: 'YAML',
    yml: 'YAML',
    html: 'HTML',
    css: 'CSS',
    scss: 'SCSS',
    sql: 'SQL',
  };

  return mapping[ext] || ext.toUpperCase();
}

/**
 * Count total lines in repository
 */
async function countTotalLines(rootPath: string): Promise<number> {
  try {
    const files = await glob('**/*.{ts,tsx,js,jsx,py,java,go,rs,cpp,c,cs,rb,php}', {
      cwd: rootPath,
      nodir: true,
      ignore: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**'],
    });

    let totalLines = 0;
    for (const file of files) {
      try {
        const content = execSync(`wc -l "${resolve(rootPath, file)}"`, {
          encoding: 'utf-8',
        });
        const lines = parseInt(content.trim().split(/\s+/)[0]);
        if (!isNaN(lines)) {
          totalLines += lines;
        }
      } catch {
        // Skip files that can't be read
      }
    }

    return totalLines;
  } catch {
    return 0;
  }
}

/**
 * Create repo_info MCP tool
 */
export function createRepoInfoTool(): MCPTool {
  return {
    name: 'q/repo_info',
    description:
      'Get comprehensive repository information including Git status, recent commits, and code statistics',
    inputSchema: {
      type: 'object',
      properties: {
        includeStats: {
          type: 'boolean',
          description: 'Include repository statistics (file counts, language distribution)',
        },
        commitLimit: {
          type: 'number',
          description: 'Number of recent commits to return (default: 10)',
        },
      },
    },
    handler: async (input: unknown, context?: QToolContext): Promise<RepoInfo> => {
      const params = (input || {}) as {
        includeStats?: boolean;
        commitLimit?: number;
      };

      const workingDir = context?.workingDirectory || process.cwd();

      // Verify it's a Git repository
      if (!isGitRepository(workingDir)) {
        throw new QMCPError('Not a Git repository', 'NOT_GIT_REPO', workingDir);
      }

      const rootPath = getRepoRoot(workingDir);
      const currentBranch = getCurrentBranch(rootPath);
      const remoteUrl = getRemoteUrl(rootPath);
      const status = getGitStatus(rootPath);
      const recentCommits = getRecentCommits(rootPath, params.commitLimit || 10);

      const repoInfo: RepoInfo = {
        rootPath,
        currentBranch,
        remoteUrl,
        status,
        recentCommits,
      };

      // Include statistics if requested
      if (params.includeStats) {
        const languages = await countFilesByExtension(rootPath);
        const totalLines = await countTotalLines(rootPath);
        const totalFiles = Object.values(languages).reduce((sum, count) => sum + count, 0);

        repoInfo.stats = {
          totalFiles,
          totalLines,
          languages,
        };
      }

      return repoInfo;
    },
  };
}
