/**
 * Code Search Tool
 * Search codebase using ripgrep for fast pattern matching
 */

import { MCPTool } from '../../utils/types.js';
import { QToolContext, CodeSearchResult, QMCPError } from '../types.js';
import { execSync } from 'node:child_process';
import { relative } from 'node:path';

/**
 * Execute ripgrep search
 */
function executeRipgrep(
  pattern: string,
  cwd: string,
  options: {
    filePattern?: string;
    caseSensitive?: boolean;
    contextLines?: number;
    maxResults?: number;
  } = {},
): CodeSearchResult[] {
  const args: string[] = ['--json', '--heading', '--line-number', '--column'];

  // Case sensitivity
  if (!options.caseSensitive) {
    args.push('--ignore-case');
  }

  // Context lines
  if (options.contextLines && options.contextLines > 0) {
    args.push('--context', options.contextLines.toString());
  }

  // Max results
  if (options.maxResults && options.maxResults > 0) {
    args.push('--max-count', options.maxResults.toString());
  }

  // File pattern
  if (options.filePattern) {
    args.push('--glob', options.filePattern);
  }

  // Exclude common directories
  args.push('--glob', '!node_modules/**');
  args.push('--glob', '!.git/**');
  args.push('--glob', '!dist/**');
  args.push('--glob', '!build/**');
  args.push('--glob', '!coverage/**');

  // Add pattern
  args.push(pattern);

  try {
    const command = `rg ${args.join(' ')}`;
    const output = execSync(command, {
      cwd,
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    return parseRipgrepOutput(output, cwd);
  } catch (error: any) {
    // Exit code 1 means no matches found
    if (error.status === 1) {
      return [];
    }

    // Exit code 2 means error occurred
    if (error.status === 2) {
      throw new QMCPError('Ripgrep search failed', 'SEARCH_ERROR', error.message);
    }

    // Check if ripgrep is not installed
    if (error.message.includes('command not found') || error.message.includes('ENOENT')) {
      throw new QMCPError(
        'ripgrep (rg) is not installed. Please install it: https://github.com/BurntSushi/ripgrep',
        'RIPGREP_NOT_FOUND',
      );
    }

    throw new QMCPError('Search execution failed', 'SEARCH_ERROR', error.message);
  }
}

/**
 * Parse ripgrep JSON output
 */
function parseRipgrepOutput(output: string, cwd: string): CodeSearchResult[] {
  const results: CodeSearchResult[] = [];
  const lines = output.split('\n').filter((line) => line.trim());

  for (const line of lines) {
    try {
      const entry = JSON.parse(line);

      if (entry.type === 'match') {
        const result: CodeSearchResult = {
          file: relative(cwd, entry.data.path.text),
          line: entry.data.line_number,
          column: entry.data.submatches?.[0]?.start || 0,
          content: entry.data.lines.text.trim(),
        };

        results.push(result);
      }
    } catch {
      // Skip invalid JSON lines
    }
  }

  return results;
}

/**
 * Fallback search using grep (when ripgrep is not available)
 */
function executeGrepFallback(
  pattern: string,
  cwd: string,
  options: {
    filePattern?: string;
    caseSensitive?: boolean;
    maxResults?: number;
  } = {},
): CodeSearchResult[] {
  const args: string[] = ['-rn'];

  // Case sensitivity
  if (!options.caseSensitive) {
    args.push('-i');
  }

  // Max results
  if (options.maxResults && options.maxResults > 0) {
    args.push('-m', options.maxResults.toString());
  }

  // Exclude directories
  args.push(
    '--exclude-dir=node_modules',
    '--exclude-dir=.git',
    '--exclude-dir=dist',
    '--exclude-dir=build',
    '--exclude-dir=coverage',
  );

  // Add pattern
  args.push(pattern);

  // Add path
  args.push('.');

  try {
    const command = `grep ${args.join(' ')}`;
    const output = execSync(command, {
      cwd,
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    return parseGrepOutput(output, cwd);
  } catch (error: any) {
    if (error.status === 1) {
      return []; // No matches
    }
    throw new QMCPError('Grep search failed', 'SEARCH_ERROR', error.message);
  }
}

/**
 * Parse grep output
 */
function parseGrepOutput(output: string, cwd: string): CodeSearchResult[] {
  const results: CodeSearchResult[] = [];
  const lines = output.split('\n').filter((line) => line.trim());

  for (const line of lines) {
    const match = line.match(/^([^:]+):(\d+):(.+)$/);
    if (match) {
      const [, file, lineNum, content] = match;
      results.push({
        file: relative(cwd, file),
        line: parseInt(lineNum),
        content: content.trim(),
      });
    }
  }

  return results;
}

/**
 * Create code_search MCP tool
 */
export function createCodeSearchTool(): MCPTool {
  return {
    name: 'q/code_search',
    description:
      'Search codebase using pattern matching with ripgrep. Supports regex patterns, file filtering, and context lines.',
    inputSchema: {
      type: 'object',
      properties: {
        pattern: {
          type: 'string',
          description: 'Search pattern (supports regex)',
        },
        filePattern: {
          type: 'string',
          description: 'File pattern to filter search (e.g., "*.ts", "src/**/*.js")',
        },
        caseSensitive: {
          type: 'boolean',
          description: 'Enable case-sensitive search (default: false)',
        },
        contextLines: {
          type: 'number',
          description: 'Number of context lines to include before/after matches',
        },
        maxResults: {
          type: 'number',
          description: 'Maximum number of results to return (default: 100)',
        },
        useGrep: {
          type: 'boolean',
          description: 'Force use of grep instead of ripgrep (default: false)',
        },
      },
      required: ['pattern'],
    },
    handler: async (input: unknown, context?: QToolContext): Promise<CodeSearchResult[]> => {
      const params = input as {
        pattern: string;
        filePattern?: string;
        caseSensitive?: boolean;
        contextLines?: number;
        maxResults?: number;
        useGrep?: boolean;
      };

      if (!params.pattern) {
        throw new QMCPError('Search pattern is required', 'INVALID_INPUT');
      }

      const workingDir = context?.workingDirectory || process.cwd();
      const maxResults = params.maxResults || 100;

      // Use ripgrep by default, fallback to grep if not available or forced
      let results: CodeSearchResult[];

      if (params.useGrep) {
        results = executeGrepFallback(params.pattern, workingDir, {
          filePattern: params.filePattern,
          caseSensitive: params.caseSensitive,
          maxResults,
        });
      } else {
        try {
          results = executeRipgrep(params.pattern, workingDir, {
            filePattern: params.filePattern,
            caseSensitive: params.caseSensitive,
            contextLines: params.contextLines,
            maxResults,
          });
        } catch (error) {
          // Fallback to grep if ripgrep fails
          if (error instanceof QMCPError && error.code === 'RIPGREP_NOT_FOUND') {
            results = executeGrepFallback(params.pattern, workingDir, {
              filePattern: params.filePattern,
              caseSensitive: params.caseSensitive,
              maxResults,
            });
          } else {
            throw error;
          }
        }
      }

      return results.slice(0, maxResults);
    },
  };
}
