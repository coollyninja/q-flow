/**
 * GitHub Repository Analysis Tool
 * Analyze GitHub repositories
 */

import { MCPTool } from '../../../utils/types.js';
import { QToolContext, QMCPError } from '../../types.js';
import { execSync } from 'node:child_process';

/**
 * Repository analysis request
 */
export interface RepoAnalyzeRequest {
  owner: string;
  repo: string;
  depth?: 'basic' | 'detailed' | 'comprehensive';
}

/**
 * Repository analysis result
 */
export interface RepoAnalyzeResult {
  owner: string;
  repo: string;
  description?: string;
  language?: string;
  stars: number;
  forks: number;
  openIssues: number;
  defaultBranch: string;
  createdAt: string;
  updatedAt: string;
  size: number;
  license?: string;
  topics?: string[];
  contributors?: number;
  commits?: number;
  branches?: number;
  releases?: number;
}

/**
 * Execute gh command
 */
function execGh(command: string): string {
  try {
    return execSync(`gh ${command}`, {
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
  } catch (error) {
    throw new QMCPError(
      'GitHub CLI command failed',
      'GH_ERROR',
      error instanceof Error ? error.message : String(error)
    );
  }
}

/**
 * Create repo_analyze MCP tool
 */
export function createRepoAnalyzeTool(): MCPTool {
  return {
    name: 'q_flow/github/repo_analyze',
    description:
      'Analyze GitHub repository. Provides comprehensive repository metrics and metadata.',
    inputSchema: {
      type: 'object',
      properties: {
        owner: {
          type: 'string',
          description: 'Repository owner',
        },
        repo: {
          type: 'string',
          description: 'Repository name',
        },
        depth: {
          type: 'string',
          enum: ['basic', 'detailed', 'comprehensive'],
          description: 'Analysis depth (default: basic)',
        },
      },
      required: ['owner', 'repo'],
    },
    handler: async (input: unknown, context?: QToolContext): Promise<RepoAnalyzeResult> => {
      const params = input as RepoAnalyzeRequest;

      // Validate input
      if (!params.owner || !params.repo) {
        throw new QMCPError('Owner and repo are required', 'INVALID_INPUT');
      }

      try {
        const repoFullName = `${params.owner}/${params.repo}`;

        // Get basic repo info
        const repoInfo = execGh(`repo view ${repoFullName} --json name,description,primaryLanguage,stargazerCount,forkCount,openIssuesCount,defaultBranchRef,createdAt,updatedAt,diskUsage,licenseInfo,repositoryTopics`);
        const data = JSON.parse(repoInfo);

        const result: RepoAnalyzeResult = {
          owner: params.owner,
          repo: params.repo,
          description: data.description || undefined,
          language: data.primaryLanguage?.name || undefined,
          stars: data.stargazerCount || 0,
          forks: data.forkCount || 0,
          openIssues: data.openIssuesCount || 0,
          defaultBranch: data.defaultBranchRef?.name || 'main',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          size: data.diskUsage || 0,
          license: data.licenseInfo?.name || undefined,
          topics: data.repositoryTopics?.nodes?.map((t: any) => t.topic.name) || undefined,
        };

        // Add detailed metrics if requested
        if (params.depth === 'detailed' || params.depth === 'comprehensive') {
          try {
            // Get contributor count
            const contributors = execGh(`api repos/${repoFullName}/contributors --jq 'length'`);
            result.contributors = parseInt(contributors) || 0;

            // Get commit count
            const commits = execGh(`api repos/${repoFullName}/commits --jq 'length'`);
            result.commits = parseInt(commits) || 0;

            // Get branch count
            const branches = execGh(`api repos/${repoFullName}/branches --jq 'length'`);
            result.branches = parseInt(branches) || 0;
          } catch {
            // Detailed metrics optional
          }
        }

        // Add comprehensive metrics
        if (params.depth === 'comprehensive') {
          try {
            // Get release count
            const releases = execGh(`api repos/${repoFullName}/releases --jq 'length'`);
            result.releases = parseInt(releases) || 0;
          } catch {
            // Comprehensive metrics optional
          }
        }

        return result;
      } catch (error) {
        throw new QMCPError(
          'Failed to analyze repository',
          'REPO_ANALYZE_ERROR',
          error instanceof Error ? error.message : String(error)
        );
      }
    },
  };
}
