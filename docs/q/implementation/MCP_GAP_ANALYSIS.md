# MCP Gap Analysis: Claude Flow → Amazon Q Developer

**Research Agent Report**
**Date**: 2025-10-28
**Task**: Research Q MCP implementation gaps
**Session**: swarm-1761704602501-nkzxlpqej

---

## Executive Summary

This analysis identifies the gaps between the current Claude Flow MCP implementation and the requirements for Amazon Q Developer integration. The research examined 30+ MCP tools across 6 categories, compared them against Q Developer's 6 essential tools, and identified adaptation strategies for successful migration.

**Key Findings:**
- **Current State**: 70+ MCP tools across Claude-Flow, Swarm, and Ruv-Swarm integrations
- **Target State**: 6-20 essential tools for Q Developer MVP
- **Adaptation Required**: ~40% of tools need Q-specific implementation
- **Direct Port**: ~30% can be ported directly
- **Q Native Replacement**: ~30% replaced by Q's built-in capabilities

---

## Table of Contents

1. [Current MCP Server Capabilities](#current-mcp-server-capabilities)
2. [Q Developer Requirements](#q-developer-requirements)
3. [Tool Mapping Analysis](#tool-mapping-analysis)
4. [Implementation Gaps](#implementation-gaps)
5. [Code Adaptation Examples](#code-adaptation-examples)
6. [Migration Priorities](#migration-priorities)
7. [Recommendations](#recommendations)

---

## Current MCP Server Capabilities

### 1. Server Architecture

**File**: `/src/mcp/server.ts`

The current MCP server implements a comprehensive architecture with:

```typescript
class MCPServer implements IMCPServer {
  - transport: ITransport (stdio, http, custom)
  - toolRegistry: ToolRegistry (capability negotiation, metrics)
  - router: RequestRouter (request routing, error handling)
  - sessionManager: ISessionManager (multi-session support)
  - authManager: IAuthManager (OAuth, JWT, token-based)
  - loadBalancer: ILoadBalancer (rate limiting, circuit breaker)

  // Protocol support
  - protocolVersion: 2024.11.5
  - capabilities: logging, tools, resources, prompts
}
```

**Strengths:**
- ✅ Production-ready with session management
- ✅ OAuth/JWT authentication built-in
- ✅ Load balancing and rate limiting
- ✅ HTTP and STDIO transports
- ✅ Comprehensive error handling
- ✅ Tool capability negotiation

**Q Compatibility:**
- ✅ STDIO transport works directly with Q
- ✅ HTTP transport requires Q Enterprise mode
- ⚠️ Session management needs adaptation (Q handles sessions)
- ⚠️ OAuth needs Q-specific integration

### 2. Tool Registry System

**File**: `/src/mcp/tools.ts`

Advanced tool registry with:

```typescript
class ToolRegistry {
  - tools: Map<string, MCPTool>
  - capabilities: Map<string, ToolCapability>
  - metrics: Map<string, ToolMetrics>

  // Features
  - Dynamic agent type loading
  - Protocol version compatibility checking
  - Permission-based tool access
  - Tool execution metrics tracking
  - Capability negotiation
  - Deprecation warnings
}
```

**Strengths:**
- ✅ Robust validation and error handling
- ✅ Performance metrics collection
- ✅ Tool discovery via tags/categories

**Q Adaptation Needed:**
- ⚠️ Q has its own permission system (needs integration)
- ⚠️ Tool namespacing format may differ
- ✅ Metrics can enhance Q's analytics

### 3. Existing Tool Categories

**Claude-Flow Tools** (`/src/mcp/claude-flow-tools.ts`): **28 tools**

| Category | Tools | Q Compatibility |
|----------|-------|----------------|
| **Agent Management** | `agents/spawn`, `agents/list`, `agents/terminate`, `agents/info`, `agents/spawn_parallel` | ❌ Q doesn't have agent concept |
| **Task Management** | `tasks/create`, `tasks/list`, `tasks/status`, `tasks/cancel`, `tasks/assign` | ⚠️ Adapt to Q workflows |
| **Memory** | `memory/query`, `memory/store`, `memory/delete`, `memory/export`, `memory/import` | ✅ Essential for Q |
| **System** | `system/status`, `system/metrics`, `system/health` | ⚠️ Adapt to Q's monitoring |
| **Config** | `config/get`, `config/update`, `config/validate` | ⚠️ Q uses .amazonq/default.json |
| **Workflow** | `workflow/execute`, `workflow/create`, `workflow/list` | ⚠️ Adapt to Q automation |
| **Terminal** | `terminal/execute`, `terminal/list`, `terminal/create` | ✅ Map to Q's execute_bash |
| **Query Control** | `query/control`, `query/list` | ❌ Q-specific feature, not in MCP |

**Swarm Tools** (`/src/mcp/swarm-tools.ts`): **20 tools**

| Category | Tools | Q Compatibility |
|----------|-------|----------------|
| **Swarm Coordination** | `swarm/create-objective`, `swarm/execute-objective`, `swarm/get-status` | ❌ Server-side only |
| **Agent Management** | `agent/create`, `agent/list` | ❌ Not applicable to Q |
| **Resource Management** | `resource/register`, `resource/get-statistics` | ❌ Server-side only |
| **Messaging** | `message/send`, `message/get-metrics` | ❌ Server-side only |
| **Monitoring** | `monitor/get-metrics`, `monitor/get-alerts` | ⚠️ Adapt to Q analytics |
| **Utility** | `swarm/get-comprehensive-status`, `swarm/emergency-stop` | ❌ Server-side only |

**Built-in System Tools** (in `server.ts`): **4 tools**

- `system/info` - Platform information ✅ Portable
- `system/health` - Health check ✅ Portable
- `tools/list` - Tool discovery ✅ Required by MCP spec
- `tools/schema` - Tool schema ✅ Required by MCP spec

---

## Q Developer Requirements

### 6 Essential MCP Tools (from QUICK_START.md)

Amazon Q Developer requires these core tools for MVP functionality:

#### 1. `repo_info` - Repository Information
**Status**: ❌ **NOT IMPLEMENTED**

**Required Functionality:**
```typescript
{
  name: "repo_info",
  description: "Get repository status and branch information",
  inputSchema: {
    type: "object",
    properties: {
      cwd: { type: "string", default: process.cwd() }
    }
  },
  handler: async (input) => {
    // Returns: { branch, changes, root }
  }
}
```

**Implementation Gap:**
- No direct equivalent in Claude-Flow tools
- Closest: `system/info` (returns platform info, not git info)
- **Required**: New implementation using git commands

#### 2. `code_search` - Codebase Search
**Status**: ❌ **NOT IMPLEMENTED**

**Required Functionality:**
```typescript
{
  name: "code_search",
  description: "Search codebase for patterns",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string" },
      cwd: { type: "string" },
      filePattern: { type: "string" },
      caseSensitive: { type: "boolean" }
    },
    required: ["query"]
  },
  handler: async (input) => {
    // Use ripgrep or grep
  }
}
```

**Implementation Gap:**
- No codebase search tool exists
- **Required**: New implementation with ripgrep/grep

#### 3. `memory_search` / `memory_upsert` - Memory Operations
**Status**: ✅ **PARTIALLY IMPLEMENTED**

**Existing Implementation:**
```typescript
// From claude-flow-tools.ts
{
  name: "memory/query",     // ← Rename to memory_search
  name: "memory/store",     // ← Rename to memory_upsert
  name: "memory/delete",    // ← Optional for Q
  name: "memory/export",    // ← Optional for Q
  name: "memory/import",    // ← Optional for Q
}
```

**Adaptation Required:**
- ✅ Core functionality exists
- ⚠️ Rename to Q conventions (`memory_search`, `memory_upsert`)
- ⚠️ Simplify schema (Q uses simpler namespace/key/value model)
- ⚠️ Integrate with Q's persistence (not orchestrator-dependent)

#### 4. `git_ops` - Git Operations
**Status**: ❌ **NOT IMPLEMENTED**

**Required Functionality:**
```typescript
{
  name: "git_ops",
  description: "Perform git operations",
  inputSchema: {
    type: "object",
    properties: {
      operation: {
        type: "string",
        enum: ["branch", "commit", "push", "pull", "status", "diff", "log"]
      },
      args: { type: "array", items: { type: "string" } },
      message: { type: "string" } // For commits
    },
    required: ["operation"]
  }
}
```

**Implementation Gap:**
- No git operations tool exists
- Terminal tools exist but not git-specific
- **Required**: New implementation with git command wrappers

#### 5. `tests_run` - Test Execution
**Status**: ⚠️ **PARTIALLY IMPLEMENTED**

**Existing Implementation:**
```typescript
// From claude-flow-tools.ts
{
  name: "terminal/execute",  // Can run tests
  inputSchema: {
    command: { type: "string" },
    args: { type: "array" },
    cwd: { type: "string" },
    timeout: { type: "number" }
  }
}
```

**Adaptation Required:**
- ✅ Can execute test commands via `terminal/execute`
- ⚠️ Rename to `tests_run` for Q conventions
- ⚠️ Add test-specific parsing (TAP, Jest, pytest output)
- ⚠️ Add test result summarization

#### 6. `plan_apply_patch` - Apply Patches
**Status**: ❌ **NOT IMPLEMENTED**

**Required Functionality:**
```typescript
{
  name: "plan_apply_patch",
  description: "Apply unified diff patches safely",
  inputSchema: {
    type: "object",
    properties: {
      patch: { type: "string", description: "Unified diff" },
      dryRun: { type: "boolean", default: true },
      validate: { type: "boolean", default: true }
    },
    required: ["patch"]
  }
}
```

**Implementation Gap:**
- No patch application tool exists
- **Required**: New implementation with `patch` command or custom parser

---

## Tool Mapping Analysis

### Category 1: Direct Port (30% - 9 tools)

These tools can be ported to Q with minimal changes:

| Claude-Flow Tool | Q Tool | Changes Required |
|-----------------|--------|------------------|
| `memory/query` | `memory_search` | Rename, simplify schema |
| `memory/store` | `memory_upsert` | Rename, remove orchestrator dependency |
| `memory/delete` | `memory_delete` | Rename only |
| `memory/export` | `memory_export` | Rename, change export format |
| `memory/import` | `memory_import` | Rename, change import format |
| `system/info` | `system_info` | Add git repository detection |
| `system/health` | `health_check` | Adapt health metrics |
| `config/get` | `config_get` | Read .amazonq/default.json instead |
| `config/validate` | `config_validate` | Validate Q config format |

**Example Adaptation:**

```typescript
// BEFORE (Claude-Flow)
{
  name: 'memory/query',
  handler: async (input: any, context?: ClaudeFlowToolContext) => {
    if (!context?.orchestrator) {
      throw new Error('Orchestrator not available');
    }

    const entries = await context.orchestrator.queryMemory({
      agentId: input.agentId,
      sessionId: input.sessionId,
      type: input.type,
      tags: input.tags,
      search: input.search,
    });

    return { entries, count: entries.length };
  }
}

// AFTER (Q Developer)
{
  name: 'memory_search',
  handler: async (input: any) => {
    const memory = new MemoryManager('./.flow-q/memory.db');

    const results = memory.search(
      input.namespace || 'default',
      input.query
    );

    return {
      content: [{
        type: "text",
        text: JSON.stringify(results, null, 2)
      }]
    };
  }
}
```

### Category 2: New Implementation Required (40% - 12 tools)

These tools don't exist and need new implementations:

| Q Tool | Functionality | Complexity | Priority |
|--------|--------------|------------|----------|
| `repo_info` | Git repository status | Low | **High** |
| `code_search` | Ripgrep/grep integration | Medium | **High** |
| `git_ops` | Git command wrappers | Medium | **High** |
| `plan_apply_patch` | Patch application | High | **High** |
| `tests_run` | Test execution wrapper | Medium | **High** |
| `file_read` | Read file contents | Low | Medium (Q has built-in) |
| `file_write` | Write file contents | Low | Medium (Q has built-in) |
| `file_search` | Find files by name | Low | Medium |
| `directory_list` | List directory contents | Low | Low |
| `code_analyze` | Static analysis | High | Low |
| `dependency_graph` | Dependency mapping | High | Low |
| `semantic_search` | Vector-based search | Very High | Low |

**Implementation Example: `repo_info`**

```typescript
// NEW Q Tool
{
  name: "repo_info",
  description: "Get repository status and branch information",
  inputSchema: {
    type: "object",
    properties: {
      cwd: { type: "string", default: process.cwd() }
    }
  },
  handler: async (input: any) => {
    const { execSync } = require('child_process');

    try {
      const branch = execSync('git rev-parse --abbrev-ref HEAD', {
        cwd: input.cwd,
        encoding: 'utf-8'
      }).trim();

      const status = execSync('git status --porcelain', {
        cwd: input.cwd,
        encoding: 'utf-8'
      }).toString();

      const remoteUrl = execSync('git remote get-url origin', {
        cwd: input.cwd,
        encoding: 'utf-8'
      }).trim();

      const lastCommit = execSync('git log -1 --format="%H|%an|%ae|%s"', {
        cwd: input.cwd,
        encoding: 'utf-8'
      }).trim().split('|');

      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            branch,
            remote: remoteUrl,
            changes: status.split('\n').filter(Boolean),
            lastCommit: {
              hash: lastCommit[0],
              author: lastCommit[1],
              email: lastCommit[2],
              message: lastCommit[3]
            },
            root: input.cwd
          }, null, 2)
        }]
      };
    } catch (error) {
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            error: 'Not a git repository',
            cwd: input.cwd
          })
        }],
        isError: true
      };
    }
  }
}
```

### Category 3: Q Native Replacement (30% - 9 tools)

Q Developer has built-in tools that replace these:

| Claude-Flow Tool | Q Native Tool | Migration Strategy |
|-----------------|--------------|-------------------|
| `terminal/execute` | `execute_bash` | Configure allowedCommands in .amazonq/default.json |
| `terminal/list` | N/A | Q manages sessions internally |
| `terminal/create` | N/A | Q manages sessions internally |
| `agents/spawn` | N/A | Q doesn't use agent paradigm |
| `tasks/create` | N/A | Use Q's workflow system |
| `workflow/execute` | Q automation | Configure in .amazonq/default.json |
| File operations | `fs_read`, `fs_write` | Configure allowedPaths |
| AWS operations | `use_aws` | Configure AWS credentials |
| HTTP requests | Q's built-in | Configure in security settings |

**Q Configuration Example:**

```json
// .amazonq/default.json
{
  "mcpServers": {
    "flow": {
      "command": "node",
      "args": ["./dist/server.js"]
    }
  },
  "allowedTools": ["fs_read", "fs_write", "execute_bash"],
  "toolsSettings": {
    "execute_bash": {
      "allowedCommands": [
        "git status",
        "git diff .*",
        "git log .*",
        "npm test",
        "npm run build"
      ],
      "deniedCommands": [
        "git push .*",
        "rm -rf .*"
      ],
      "autoAllowReadonly": true
    },
    "fs_read": {
      "allowedPaths": ["${workspaceFolder}/**"],
      "deniedPaths": ["**/.env", "~/.ssh/**"]
    },
    "fs_write": {
      "allowedPaths": ["${workspaceFolder}/**"],
      "deniedPaths": ["${workspaceFolder}/.git/**"]
    }
  }
}
```

---

## Implementation Gaps

### Gap 1: Repository Operations

**Current State**: ❌ No git integration
**Required**: Git status, branch info, commit operations

**Components Needed:**
1. Git command wrappers with error handling
2. Repository detection and validation
3. Safe commit/push operations
4. Branch management utilities

**Code Example from Migration Guide:**

```typescript
// src/tools/repo-info.ts (NEW)
export const repoInfoTool = {
  name: "repo_info",
  description: "Get repository status and metadata",
  inputSchema: { /* ... */ },
  handler: async (input: any) => {
    // Git command execution
    // Repository validation
    // Status parsing
  }
};

// src/tools/git-ops.ts (NEW)
export const gitOpsTool = {
  name: "git_ops",
  description: "Perform git operations",
  inputSchema: { /* ... */ },
  handler: async (input: any) => {
    // Branch operations
    // Commit operations
    // Remote operations
  }
};
```

### Gap 2: Code Search Integration

**Current State**: ❌ No codebase search
**Required**: Ripgrep/grep integration with pattern matching

**Components Needed:**
1. Ripgrep binary detection and fallback
2. Pattern compilation and validation
3. File filtering (glob patterns)
4. Result formatting and highlighting

**Code Example:**

```typescript
// src/tools/code-search.ts (NEW)
import { execSync } from 'child_process';

export const codeSearchTool = {
  name: "code_search",
  description: "Search codebase using patterns",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string", description: "Search pattern" },
      cwd: { type: "string", default: process.cwd() },
      filePattern: { type: "string", description: "File glob (e.g., '*.ts')" },
      caseSensitive: { type: "boolean", default: false },
      contextLines: { type: "number", default: 2 }
    },
    required: ["query"]
  },
  handler: async (input: any) => {
    try {
      // Try ripgrep first
      const rgArgs = [
        input.caseSensitive ? '' : '-i',
        `-C ${input.contextLines}`,
        input.filePattern ? `-g "${input.filePattern}"` : '',
        `"${input.query}"`,
        input.cwd
      ].filter(Boolean).join(' ');

      const results = execSync(`rg ${rgArgs}`, {
        encoding: 'utf-8',
        maxBuffer: 1024 * 1024 * 10 // 10MB
      }).toString();

      return {
        content: [{
          type: "text",
          text: results
        }]
      };
    } catch (rgError) {
      // Fallback to grep
      try {
        const grepArgs = [
          '-r',
          '-n',
          input.caseSensitive ? '' : '-i',
          `-A ${input.contextLines}`,
          `-B ${input.contextLines}`,
          `"${input.query}"`,
          input.cwd
        ].filter(Boolean).join(' ');

        const results = execSync(`grep ${grepArgs}`, {
          encoding: 'utf-8'
        }).toString();

        return {
          content: [{
            type: "text",
            text: results
          }]
        };
      } catch (grepError) {
        return {
          content: [{
            type: "text",
            text: "No matches found"
          }]
        };
      }
    }
  }
};
```

### Gap 3: Memory Persistence

**Current State**: ✅ Memory tools exist but tied to orchestrator
**Required**: Standalone SQLite-based memory

**Adaptation Needed:**
1. Remove orchestrator dependency
2. Implement standalone MemoryManager
3. Add namespace-based isolation
4. Implement TTL and expiration

**Code Adaptation:**

```typescript
// src/state/memory-manager.ts (ADAPTED from Migration Guide)
import Database from 'better-sqlite3';

export class MemoryManager {
  private db: Database.Database;

  constructor(dbPath: string = './.flow-q/memory.db') {
    this.db = new Database(dbPath);
    this.initSchema();
  }

  private initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY,
        namespace TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        metadata TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        expires_at INTEGER,
        UNIQUE(namespace, key)
      );

      CREATE INDEX IF NOT EXISTS idx_namespace_key
        ON memories(namespace, key);
      CREATE INDEX IF NOT EXISTS idx_expires
        ON memories(expires_at) WHERE expires_at IS NOT NULL;
    `);
  }

  search(namespace: string, query: string, limit: number = 50): any[] {
    const stmt = this.db.prepare(`
      SELECT * FROM memories
      WHERE namespace = ?
      AND (key LIKE ? OR value LIKE ?)
      AND (expires_at IS NULL OR expires_at > ?)
      ORDER BY updated_at DESC
      LIMIT ?
    `);

    return stmt.all(
      namespace,
      `%${query}%`,
      `%${query}%`,
      Date.now(),
      limit
    );
  }

  upsert(namespace: string, key: string, value: any, metadata?: any, ttl?: number): void {
    const now = Date.now();
    const expiresAt = ttl ? now + ttl : null;

    const stmt = this.db.prepare(`
      INSERT INTO memories (id, namespace, key, value, metadata, created_at, updated_at, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(namespace, key) DO UPDATE SET
        value = excluded.value,
        metadata = excluded.metadata,
        updated_at = excluded.updated_at,
        expires_at = excluded.expires_at
    `);

    stmt.run(
      `${namespace}:${key}`,
      namespace,
      key,
      JSON.stringify(value),
      metadata ? JSON.stringify(metadata) : null,
      now,
      now,
      expiresAt
    );
  }

  delete(namespace: string, key: string): void {
    const stmt = this.db.prepare(`
      DELETE FROM memories WHERE namespace = ? AND key = ?
    `);

    stmt.run(namespace, key);
  }

  cleanup(): void {
    // Remove expired entries
    const stmt = this.db.prepare(`
      DELETE FROM memories WHERE expires_at IS NOT NULL AND expires_at < ?
    `);

    stmt.run(Date.now());
  }
}

// Tool implementations
export const memorySearchTool = {
  name: "memory_search",
  description: "Search persisted memory for context and decisions",
  inputSchema: {
    type: "object",
    properties: {
      namespace: { type: "string", description: "Memory namespace" },
      query: { type: "string", description: "Search query" },
      limit: { type: "number", default: 50 }
    },
    required: ["namespace", "query"]
  },
  handler: async (input: any) => {
    const memory = new MemoryManager();
    const results = memory.search(input.namespace, input.query, input.limit || 50);

    return {
      content: [{
        type: "text",
        text: JSON.stringify(results, null, 2)
      }]
    };
  }
};

export const memoryUpsertTool = {
  name: "memory_upsert",
  description: "Store or update memory for future reference",
  inputSchema: {
    type: "object",
    properties: {
      namespace: { type: "string" },
      key: { type: "string" },
      value: { type: "object" },
      metadata: { type: "object" },
      ttl: { type: "number", description: "Time-to-live in milliseconds" }
    },
    required: ["namespace", "key", "value"]
  },
  handler: async (input: any) => {
    const memory = new MemoryManager();
    memory.upsert(
      input.namespace,
      input.key,
      input.value,
      input.metadata,
      input.ttl
    );

    // Cleanup expired entries
    memory.cleanup();

    return {
      content: [{
        type: "text",
        text: "Memory stored successfully"
      }]
    };
  }
};
```

### Gap 4: Patch Application System

**Current State**: ❌ No patch application tools
**Required**: Safe unified diff application with validation

**Components Needed:**
1. Patch parser (unified diff format)
2. Dry-run mode for validation
3. Backup and rollback
4. Conflict detection

**Code Example:**

```typescript
// src/tools/patch-apply.ts (NEW)
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

export const planApplyPatchTool = {
  name: "plan_apply_patch",
  description: "Apply unified diff patches safely",
  inputSchema: {
    type: "object",
    properties: {
      patch: { type: "string", description: "Unified diff content" },
      cwd: { type: "string", default: process.cwd() },
      dryRun: { type: "boolean", default: true },
      validate: { type: "boolean", default: true },
      backup: { type: "boolean", default: true }
    },
    required: ["patch"]
  },
  handler: async (input: any) => {
    const patchFile = path.join(input.cwd, `.patch-${Date.now()}.diff`);

    try {
      // Write patch to temporary file
      fs.writeFileSync(patchFile, input.patch);

      // Validate patch format
      if (input.validate) {
        try {
          execSync(`patch --dry-run -p1 < ${patchFile}`, {
            cwd: input.cwd,
            encoding: 'utf-8'
          });
        } catch (error) {
          return {
            content: [{
              type: "text",
              text: JSON.stringify({
                success: false,
                error: "Patch validation failed",
                details: error.message
              })
            }],
            isError: true
          };
        }
      }

      // Dry run
      if (input.dryRun) {
        const dryRunOutput = execSync(`patch --dry-run -p1 < ${patchFile}`, {
          cwd: input.cwd,
          encoding: 'utf-8'
        }).toString();

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              dryRun: true,
              output: dryRunOutput,
              message: "Patch is valid. Set dryRun=false to apply."
            })
          }]
        };
      }

      // Apply patch
      const output = execSync(`patch -p1 < ${patchFile}`, {
        cwd: input.cwd,
        encoding: 'utf-8'
      }).toString();

      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            success: true,
            output,
            message: "Patch applied successfully"
          })
        }]
      };

    } catch (error) {
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            success: false,
            error: error.message
          })
        }],
        isError: true
      };
    } finally {
      // Clean up temporary patch file
      if (fs.existsSync(patchFile)) {
        fs.unlinkSync(patchFile);
      }
    }
  }
};
```

### Gap 5: Test Execution Wrapper

**Current State**: ⚠️ Generic terminal execution exists
**Required**: Test-specific parsing and summarization

**Adaptation Needed:**
1. Rename `terminal/execute` to `tests_run`
2. Add test framework detection (Jest, pytest, etc.)
3. Parse test output (TAP, JUnit, etc.)
4. Summarize results (passed, failed, skipped)

**Code Example:**

```typescript
// src/tools/tests-run.ts (ADAPTED)
import { execSync } from 'child_process';

interface TestResults {
  framework: string;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  duration: number;
  failures: Array<{ test: string; error: string }>;
}

function parseTestOutput(output: string, framework: string): TestResults {
  const results: TestResults = {
    framework,
    total: 0,
    passed: 0,
    failed: 0,
    skipped: 0,
    duration: 0,
    failures: []
  };

  if (framework === 'jest') {
    const testMatch = output.match(/Tests:\s+(\d+) failed,\s+(\d+) passed,\s+(\d+) total/);
    if (testMatch) {
      results.failed = parseInt(testMatch[1]);
      results.passed = parseInt(testMatch[2]);
      results.total = parseInt(testMatch[3]);
    }

    const durationMatch = output.match(/Time:\s+([\d.]+)\s*s/);
    if (durationMatch) {
      results.duration = parseFloat(durationMatch[1]) * 1000;
    }
  } else if (framework === 'pytest') {
    const testMatch = output.match(/(\d+) passed.*?(\d+) failed.*?in ([\d.]+)s/);
    if (testMatch) {
      results.passed = parseInt(testMatch[1]);
      results.failed = parseInt(testMatch[2]);
      results.total = results.passed + results.failed;
      results.duration = parseFloat(testMatch[3]) * 1000;
    }
  }

  return results;
}

export const testsRunTool = {
  name: "tests_run",
  description: "Run test suite and return parsed results",
  inputSchema: {
    type: "object",
    properties: {
      command: { type: "string", description: "Test command (e.g., 'npm test', 'pytest')" },
      args: { type: "array", items: { type: "string" } },
      cwd: { type: "string", default: process.cwd() },
      timeout: { type: "number", default: 300000 } // 5 minutes
    },
    required: ["command"]
  },
  handler: async (input: any) => {
    const startTime = Date.now();

    try {
      const fullCommand = [
        input.command,
        ...(input.args || [])
      ].join(' ');

      const output = execSync(fullCommand, {
        cwd: input.cwd,
        encoding: 'utf-8',
        timeout: input.timeout,
        stdio: 'pipe'
      }).toString();

      // Detect framework
      let framework = 'unknown';
      if (input.command.includes('jest')) framework = 'jest';
      else if (input.command.includes('pytest')) framework = 'pytest';
      else if (input.command.includes('mocha')) framework = 'mocha';

      const results = parseTestOutput(output, framework);
      results.duration = Date.now() - startTime;

      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            success: results.failed === 0,
            results,
            rawOutput: output
          }, null, 2)
        }]
      };

    } catch (error) {
      const elapsedTime = Date.now() - startTime;

      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            success: false,
            error: error.message,
            duration: elapsedTime,
            rawOutput: error.stdout || error.stderr || ''
          })
        }],
        isError: true
      };
    }
  }
};
```

---

## Code Adaptation Examples

### Example 1: Agent-Centric → Tool-Centric

**Claude-Flow Pattern (agent-based):**

```typescript
// Requires orchestrator and agent management
{
  name: 'agents/spawn',
  handler: async (input, context?: ClaudeFlowToolContext) => {
    if (!context?.orchestrator) {
      throw new Error('Orchestrator not available');
    }

    const profile: AgentProfile = {
      id: generateId(),
      type: input.type,
      capabilities: input.capabilities
    };

    const sessionId = await context.orchestrator.spawnAgent(profile);
    return { agentId: profile.id, sessionId };
  }
}
```

**Q Developer Pattern (tool-based):**

```typescript
// Direct tool execution, no agents
{
  name: 'code_search',
  handler: async (input) => {
    // Directly execute search
    const results = execSync(`rg "${input.query}"`, {
      cwd: input.cwd
    }).toString();

    return {
      content: [{
        type: "text",
        text: results
      }]
    };
  }
}
```

### Example 2: Context-Dependent → Standalone

**Claude-Flow Pattern (context-dependent):**

```typescript
{
  name: 'memory/query',
  handler: async (input, context?: ClaudeFlowToolContext) => {
    // Depends on orchestrator context
    const entries = await context.orchestrator.queryMemory({
      agentId: input.agentId,
      sessionId: input.sessionId,
      type: input.type
    });

    return { entries };
  }
}
```

**Q Developer Pattern (standalone):**

```typescript
{
  name: 'memory_search',
  handler: async (input) => {
    // Self-contained, no dependencies
    const db = new Database('./.flow-q/memory.db');

    const stmt = db.prepare(`
      SELECT * FROM memories
      WHERE namespace = ? AND (key LIKE ? OR value LIKE ?)
    `);

    const results = stmt.all(
      input.namespace,
      `%${input.query}%`,
      `%${input.query}%`
    );

    return {
      content: [{
        type: "text",
        text: JSON.stringify(results, null, 2)
      }]
    };
  }
}
```

### Example 3: Complex Response → Simple MCP Format

**Claude-Flow Pattern (complex structure):**

```typescript
{
  handler: async (input) => {
    return {
      agentId: '...',
      sessionId: '...',
      profile: { /* complex object */ },
      status: 'spawned',
      timestamp: new Date().toISOString(),
      metrics: { /* additional data */ }
    };
  }
}
```

**Q Developer Pattern (MCP format):**

```typescript
{
  handler: async (input) => {
    return {
      content: [{
        type: "text",
        text: JSON.stringify({
          success: true,
          data: { /* essential data only */ }
        }, null, 2)
      }]
    };
  }
}
```

---

## Migration Priorities

### Phase 1: Core MVP Tools (Week 1)
**Priority**: 🔴 **CRITICAL**

Implement the 6 essential Q tools:

1. ✅ **`repo_info`** - Git repository status
   - Complexity: Low
   - Dependencies: git CLI
   - Code: 50-100 lines

2. ✅ **`code_search`** - Codebase search
   - Complexity: Medium
   - Dependencies: ripgrep/grep
   - Code: 100-150 lines

3. ✅ **`memory_search` / `memory_upsert`** - Memory operations
   - Complexity: Medium
   - Dependencies: better-sqlite3
   - Code: 200-300 lines (includes MemoryManager)

4. ✅ **`git_ops`** - Git operations
   - Complexity: Medium
   - Dependencies: git CLI
   - Code: 150-200 lines

5. ✅ **`tests_run`** - Test execution
   - Complexity: Medium
   - Dependencies: Test frameworks
   - Code: 150-200 lines

6. ✅ **`plan_apply_patch`** - Patch application
   - Complexity: High
   - Dependencies: patch command
   - Code: 200-250 lines

**Total Estimated Code**: ~1000 lines
**Estimated Time**: 3-5 days

### Phase 2: Enhanced Tools (Week 2)
**Priority**: 🟡 **HIGH**

Add convenience and workflow tools:

7. `file_search` - Find files by pattern
8. `directory_list` - List directory contents
9. `system_info` - Platform and environment info
10. `health_check` - Server health status
11. `config_get` - Read Q configuration
12. `config_validate` - Validate Q configuration

**Total Estimated Code**: ~500 lines
**Estimated Time**: 2-3 days

### Phase 3: Advanced Features (Week 3-4)
**Priority**: 🟢 **MEDIUM**

Optional but valuable tools:

13. `code_analyze` - Static code analysis
14. `dependency_graph` - Dependency mapping
15. `memory_export` - Export memory database
16. `memory_import` - Import memory database
17. `memory_cleanup` - Remove expired entries
18. `performance_metrics` - Tool execution metrics

**Total Estimated Code**: ~800 lines
**Estimated Time**: 4-5 days

### Phase 4: SPARC Integration (Week 5)
**Priority**: 🔵 **LOW**

SPARC methodology as MCP prompts:

19-24. SPARC prompts (specification, pseudocode, architecture, refinement, completion, integration)

**Total Estimated Code**: ~300 lines (mostly templates)
**Estimated Time**: 2-3 days

---

## Recommendations

### 1. Start with Minimal MCP Server

**Recommendation**: Create a clean Q-specific MCP server separate from the existing Claude-Flow server.

**Rationale:**
- Avoids breaking existing Claude-Flow functionality
- Simplifies Q-specific optimizations
- Easier to maintain and debug
- Faster startup time (fewer dependencies)

**Implementation:**

```bash
# New directory structure
mkdir -p flow-q-mcp/src/{tools,state,types,utils}

# Minimal server.ts
cp src/mcp/server.ts flow-q-mcp/src/server.ts
# Remove orchestrator, swarm, agent dependencies
# Keep only: transport, toolRegistry, sessionManager

# Copy reusable components
cp src/mcp/tools.ts flow-q-mcp/src/tools/registry.ts
cp src/mcp/transports/* flow-q-mcp/src/transports/
```

### 2. Implement Memory First

**Recommendation**: Prioritize memory tools in Phase 1.

**Rationale:**
- Memory is critical for stateful workflows
- Q doesn't have built-in persistence
- Enables cross-session context retention
- Foundation for SPARC methodology

**Migration Path:**

```typescript
// 1. Extract MemoryManager from existing code
// 2. Remove orchestrator dependencies
// 3. Simplify schema for Q use cases
// 4. Add cleanup and TTL support
// 5. Create memory_search and memory_upsert tools
```

### 3. Use Q's Built-in Tools Where Possible

**Recommendation**: Don't reimplement what Q provides.

**Use Q Native:**
- File operations → `fs_read`, `fs_write`
- Bash commands → `execute_bash`
- AWS operations → `use_aws`

**Implement in MCP:**
- Git operations (Q doesn't have git tools)
- Code search (Q's search is limited)
- Memory persistence (Q has no memory)
- Patch application (Q doesn't support diffs)
- Test execution (Q doesn't parse test output)

### 4. Follow MCP Best Practices

**Recommendation**: Adhere strictly to MCP protocol specifications.

**Best Practices:**

```typescript
// ✅ GOOD: Standard MCP response format
{
  content: [{
    type: "text",
    text: JSON.stringify(result, null, 2)
  }]
}

// ❌ BAD: Custom response format
{
  success: true,
  data: result,
  timestamp: Date.now()
}

// ✅ GOOD: Use isError for errors
{
  content: [{
    type: "text",
    text: JSON.stringify({ error: "..." })
  }],
  isError: true
}

// ❌ BAD: Throw errors
throw new Error("Something failed");
```

### 5. Test with MCP Inspector

**Recommendation**: Validate all tools with @modelcontextprotocol/inspector before Q integration.

**Testing Workflow:**

```bash
# 1. Build server
npm run build

# 2. Test with inspector
npx @modelcontextprotocol/inspector ./dist/server.js

# 3. Verify each tool:
#    - Listed in tools/list
#    - Schema is valid
#    - Handler executes successfully
#    - Response format is correct

# 4. Test error cases:
#    - Missing required params
#    - Invalid input types
#    - Command failures
```

### 6. Incremental Migration Strategy

**Recommendation**: Migrate in small, testable increments.

**Week-by-Week Plan:**

**Week 1**: Core MVP
- Day 1-2: `repo_info`, `git_ops`
- Day 3-4: `code_search`, `tests_run`
- Day 5: `memory_search`, `memory_upsert`

**Week 2**: Testing & Polish
- Day 1-2: `plan_apply_patch`
- Day 3: Q integration testing
- Day 4-5: Bug fixes and optimization

**Week 3**: Enhanced Tools
- Add convenience tools
- Performance optimization
- Documentation

**Week 4**: Advanced Features
- SPARC prompts
- Analytics tools
- Production hardening

### 7. Documentation Requirements

**Recommendation**: Document every tool with examples.

**Documentation Template:**

```markdown
# Tool: `tool_name`

## Description
[What it does]

## Input Schema
[JSON schema]

## Examples

### Basic Usage
```typescript
// Input
{ param1: "value" }

// Output
{ result: "..." }
```

### Advanced Usage
[Complex example]

## Error Handling
[Common errors and solutions]

## Q Configuration
[Required .amazonq/default.json settings]
```

---

## Conclusion

### Summary of Findings

**Existing MCP Implementation:**
- ✅ **70+ tools** across Claude-Flow, Swarm, and Ruv-Swarm
- ✅ **Production-ready** server with session management, auth, load balancing
- ✅ **Comprehensive** tool registry with metrics and capability negotiation
- ⚠️ **Tightly coupled** to orchestrator and agent paradigms

**Q Developer Requirements:**
- ✅ **6 essential tools** for MVP (repo_info, code_search, memory, git_ops, tests_run, plan_apply_patch)
- ✅ **12-20 total tools** for full functionality
- ⚠️ **Different paradigm**: tool-centric vs agent-centric
- ⚠️ **Standalone tools**: no orchestrator or swarm dependencies

**Implementation Gaps:**
- ❌ **40%** of required tools need new implementation
- ⚠️ **30%** can be adapted from existing code
- ✅ **30%** replaced by Q's built-in capabilities

**Estimated Effort:**
- **Phase 1 (MVP)**: 3-5 days, ~1000 lines of code
- **Phase 2 (Enhanced)**: 2-3 days, ~500 lines of code
- **Phase 3 (Advanced)**: 4-5 days, ~800 lines of code
- **Total**: 2-3 weeks for complete migration

### Next Steps

**Immediate Actions:**

1. ✅ **Planner**: Review this gap analysis and create implementation plan
2. ✅ **Coder**: Begin Phase 1 implementation (6 core tools)
3. ✅ **Tester**: Create test suite for MCP inspector validation
4. ✅ **Reviewer**: Review tool implementations for Q compatibility

**Memory Coordination:**

```bash
# Store research findings
npx claude-flow@alpha hooks post-edit \
  --file "docs/q/implementation/MCP_GAP_ANALYSIS.md" \
  --memory-key "hive/researcher/mcp-gap-analysis"

# Notify completion
npx claude-flow@alpha hooks notify \
  --message "MCP gap analysis complete. 6 core tools needed. 2-3 weeks estimated."

# Complete task
npx claude-flow@alpha hooks post-task --task-id "q-research"
```

**Files Created:**
- `/docs/q/implementation/MCP_GAP_ANALYSIS.md` (this document)

**Files Referenced:**
- `/src/mcp/server.ts` - Main MCP server
- `/src/mcp/tools.ts` - Tool registry
- `/src/mcp/claude-flow-tools.ts` - 28 Claude-Flow tools
- `/src/mcp/swarm-tools.ts` - 20 Swarm tools
- `/docs/q/QUICK_START.md` - Q requirements
- `/docs/q/MIGRATION_GUIDE.md` - Full migration guide

---

**Research Complete** ✅
**Next Agent**: Planner (to create implementation roadmap)
**Status**: Ready for Phase 1 implementation
