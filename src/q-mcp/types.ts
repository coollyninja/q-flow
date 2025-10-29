/**
 * TypeScript type definitions for Q MCP Server
 * Amazon Q Developer integration types
 */

/**
 * Q MCP Server configuration
 */
export interface QMCPConfig {
  /** Transport mode: stdio for CLI, http for server */
  transport: 'stdio' | 'http';
  /** Server host for HTTP mode */
  host?: string;
  /** Server port for HTTP mode */
  port?: number;
  /** Enable TLS for HTTP mode */
  tlsEnabled?: boolean;
  /** Working directory for operations */
  workingDirectory: string;
  /** Memory backend configuration */
  memory?: {
    backend: 'sqlite' | 'memory';
    dbPath?: string;
  };
  /** Git configuration */
  git?: {
    autoFetch?: boolean;
    defaultBranch?: string;
  };
  /** Test configuration */
  tests?: {
    defaultCommand?: string;
    timeout?: number;
  };
}

/**
 * Repository information response
 */
export interface RepoInfo {
  /** Repository root path */
  rootPath: string;
  /** Current branch name */
  currentBranch: string;
  /** Remote origin URL */
  remoteUrl?: string;
  /** Git status summary */
  status: {
    modified: string[];
    added: string[];
    deleted: string[];
    untracked: string[];
  };
  /** Recent commits */
  recentCommits: Array<{
    hash: string;
    author: string;
    date: string;
    message: string;
  }>;
  /** Repository statistics */
  stats?: {
    totalFiles: number;
    totalLines: number;
    languages: Record<string, number>;
  };
}

/**
 * Code search result
 */
export interface CodeSearchResult {
  /** File path relative to repository root */
  file: string;
  /** Line number (1-indexed) */
  line: number;
  /** Column number (1-indexed) */
  column?: number;
  /** Matching line content */
  content: string;
  /** Context lines before match */
  contextBefore?: string[];
  /** Context lines after match */
  contextAfter?: string[];
}

/**
 * Memory entry
 */
export interface MemoryEntry {
  /** Unique identifier */
  id: string;
  /** Entry type/category */
  type: string;
  /** Memory content */
  content: string;
  /** Associated metadata */
  metadata?: Record<string, unknown>;
  /** Creation timestamp */
  createdAt: Date;
  /** Last update timestamp */
  updatedAt: Date;
  /** Embedding vector for semantic search */
  embedding?: number[];
}

/**
 * Memory search query
 */
export interface MemorySearchQuery {
  /** Search query text */
  query: string;
  /** Filter by type */
  type?: string;
  /** Maximum results to return */
  limit?: number;
  /** Similarity threshold (0-1) */
  threshold?: number;
}

/**
 * Memory upsert request
 */
export interface MemoryUpsertRequest {
  /** Entry ID (for updates) */
  id?: string;
  /** Entry type/category */
  type: string;
  /** Memory content */
  content: string;
  /** Associated metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Git operation request
 */
export interface GitOpsRequest {
  /** Operation type */
  operation: 'status' | 'diff' | 'log' | 'branch' | 'checkout' | 'commit' | 'push' | 'pull';
  /** Operation-specific parameters */
  params?: {
    /** Branch name for checkout/branch operations */
    branch?: string;
    /** Commit message for commit operation */
    message?: string;
    /** Number of commits for log operation */
    limit?: number;
    /** File paths for diff operation */
    files?: string[];
    /** Include untracked files in status */
    includeUntracked?: boolean;
  };
}

/**
 * Test execution request
 */
export interface TestRunRequest {
  /** Test command to execute */
  command?: string;
  /** Test file or pattern to run */
  testPath?: string;
  /** Test suite name */
  suite?: string;
  /** Timeout in milliseconds */
  timeout?: number;
  /** Environment variables */
  env?: Record<string, string>;
}

/**
 * Test execution result
 */
export interface TestRunResult {
  /** Test run success status */
  success: boolean;
  /** Total tests executed */
  total: number;
  /** Passed tests count */
  passed: number;
  /** Failed tests count */
  failed: number;
  /** Skipped tests count */
  skipped: number;
  /** Execution duration in milliseconds */
  duration: number;
  /** Test output */
  output: string;
  /** Failed test details */
  failures?: Array<{
    test: string;
    message: string;
    stack?: string;
  }>;
}

/**
 * Patch application request
 */
export interface PatchApplyRequest {
  /** Patch content in unified diff format */
  patch: string;
  /** Target file path */
  targetFile?: string;
  /** Dry run without applying changes */
  dryRun?: boolean;
  /** Strip leading path components */
  stripLevel?: number;
}

/**
 * Patch application result
 */
export interface PatchApplyResult {
  /** Application success status */
  success: boolean;
  /** Files modified by the patch */
  filesModified: string[];
  /** Application output/errors */
  output: string;
  /** Conflicts encountered */
  conflicts?: Array<{
    file: string;
    line: number;
    message: string;
  }>;
}

/**
 * Q MCP tool error
 */
export class QMCPError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'QMCPError';
  }
}

/**
 * Tool execution context
 */
export interface QToolContext {
  /** Working directory */
  workingDirectory: string;
  /** MCP session ID */
  sessionId?: string;
  /** User permissions */
  permissions?: string[];
  /** Additional context */
  metadata?: Record<string, unknown>;
}
