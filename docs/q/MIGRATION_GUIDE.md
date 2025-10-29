# Claude Flow to Amazon Q Developer - Complete Migration Guide

**Version:** 1.0.0
**Last Updated:** October 28, 2025
**Target Timeline:** 6-8 weeks
**Estimated Effort:** 2-3 engineer-weeks (MVP) + 3-4 weeks (production hardening)

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Pre-Migration Checklist](#pre-migration-checklist)
3. [Phase-by-Phase Migration Plan](#phase-by-phase-migration-plan)
4. [Feature Migration Mapping](#feature-migration-mapping)
5. [Rollback Procedures](#rollback-procedures)
6. [Validation Checkpoints](#validation-checkpoints)
7. [Post-Migration Optimization](#post-migration-optimization)
8. [Troubleshooting Guide](#troubleshooting-guide)

---

## Executive Summary

### What You're Migrating

Claude Flow is an enterprise-grade AI orchestration system with:
- **27+ Neural Models** (ReasoningBank, AgentDB)
- **54 Specialized Agents** (coder, reviewer, tester, researcher, etc.)
- **70+ MCP Tools** for coordination and orchestration
- **Advanced Hooks System** for automation and learning
- **SPARC Methodology** for systematic development
- **Multi-agent Swarm Coordination** (hierarchical, mesh, adaptive)

### Why Amazon Q Developer

Amazon Q Developer provides:
- **Built-in MCP Support** (HTTP and STDIO transports)
- **Fine-grained Permission Controls** (filesystem, shell, AWS)
- **Enterprise Security** (OAuth 2.0, JWT, mTLS)
- **Air-gapped Deployment** (no internet required)
- **Native IDE Integration** (VS Code, IntelliJ, CLI)

### Migration Strategy

Transform Claude Flow from a Claude-specific orchestration system into a **vendor-neutral MCP server** that exposes core capabilities to Amazon Q Developer while preserving enterprise features.

**Key Principle:** Q handles execution (file ops, shell, AWS), MCP server provides intelligence (planning, memory, coordination).

---

## Pre-Migration Checklist

### 1. Environment Verification

**✓ Amazon Q Requirements**
```bash
# Check Amazon Q Developer is installed
q --version  # or qchat --version

# Verify MCP is enabled in your organization
# Contact your AWS administrator if MCP is disabled

# Confirm current version (must be ≥ v1.85.0 for security fixes)
# See: https://aws.amazon.com/security/security-bulletins/AWS-2025-015/
```

**✓ Network & Transport Decision**
- [ ] **HTTP + OAuth** - Recommended for teams, central policy control
  - Requires: VPC setup, IdP (Cognito/Okta), TLS certificates
  - Benefits: Centralized auth, audit logs, easy updates
  - Use when: >10 developers, enterprise security requirements

- [ ] **STDIO (Local)** - Recommended for air-gapped environments
  - Requires: Node.js ≥20, package distribution mechanism
  - Benefits: No network, works offline, zero infrastructure
  - Use when: Security-restricted environments, single developer

**✓ Claude Flow Feature Inventory**

Run this inventory script to document what you're using:

```bash
# Create feature inventory
cat > /tmp/inventory.sh << 'EOF'
#!/bin/bash
echo "=== Claude Flow Feature Inventory ==="
echo ""

# Check package.json for dependencies
echo "1. Core Dependencies:"
grep -E "(agentic-flow|ruv-swarm|flow-nexus|agentdb)" package.json | head -5

# Check for ReasoningBank usage
echo ""
echo "2. ReasoningBank Usage:"
find . -name "*.ts" -o -name "*.js" | xargs grep -l "ReasoningBank\|reasoningbank" 2>/dev/null | wc -l | awk '{print $1 " files use ReasoningBank"}'

# Check for AgentDB usage
echo ""
echo "3. AgentDB Usage:"
find . -name "*.ts" -o -name "*.js" | xargs grep -l "AgentDB\|agentdb" 2>/dev/null | wc -l | awk '{print $1 " files use AgentDB"}'

# Check for MCP tools
echo ""
echo "4. MCP Tools:"
ls src/mcp/implementations/*.{js,ts} 2>/dev/null | wc -l | awk '{print $1 " MCP tool implementations"}'

# Check for hooks
echo ""
echo "5. Hooks System:"
find . -name "*hook*" -type f | wc -l | awk '{print $1 " hook files"}'

# Check for agents
echo ""
echo "6. Agent Definitions:"
grep -r "agent.*type\|agentType" src/ 2>/dev/null | grep -v node_modules | wc -l | awk '{print $1 " agent references"}'

echo ""
echo "7. Neural Features:"
find . -name "*neural*" -type f | wc -l | awk '{print $1 " neural-related files"}'

echo ""
echo "=== Inventory Complete ==="
EOF

chmod +x /tmp/inventory.sh
/tmp/inventory.sh
```

**✓ Gap Analysis - Features Not Directly Portable**

| Claude Flow Feature | Q Developer Support | Migration Strategy |
|-------------------|-------------------|------------------|
| **54 Agent Types** | No direct equivalent | Map to Q tool permissions + MCP tools |
| **ReasoningBank Memory** | No native memory | Expose as MCP tools (`memory_search`, `memory_upsert`) |
| **AgentDB Vector DB** | No native vector search | Implement as MCP resource or tool |
| **Hooks System** | No native hooks | Convert to MCP prompts + Q automation |
| **Neural Training** | Not applicable | Server-side only (HTTP mode) |
| **Swarm Coordination** | Not applicable | Keep server-side orchestration |
| **SPARC Methodology** | No direct support | Expose as MCP prompts/templates |

---

## Phase-by-Phase Migration Plan

### 📋 Overview Timeline

```
Week 1: Core MCP Server & Basic Tools
Week 2: Essential Features & Local Testing
Week 3: Advanced Features & Integration
Week 4: Memory & State Management
Week 5: Testing & Validation
Week 6: Production Deployment & Optimization
```

---

### Phase 1: Core MCP Server (Week 1)

**Objective:** Create a minimal MCP server with 6-8 essential tools

**Tasks:**

1. **Initialize Project Structure**
```bash
mkdir flow-q-mcp && cd flow-q-mcp
npm init -y
npm install @modelcontextprotocol/sdk zod
npm install -D typescript @types/node ts-node
npx tsc --init

# Create directory structure
mkdir -p src/{tools,resources,prompts,utils,types}
mkdir -p tests/{unit,integration}
mkdir -p docs
```

2. **Implement Core Tools**

Create `src/server.ts`:
```typescript
import { Server } from "@modelcontextprotocol/sdk/server";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio";
import { z } from "zod";

// Initialize MCP server
const server = new Server(
  {
    name: "flow-q-mcp",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
      prompts: {},
    },
  }
);

// Tool 1: Repository Information
server.setRequestHandler("tools/call", async (request) => {
  if (request.params.name === "repo_info") {
    const schema = z.object({
      cwd: z.string().default(process.cwd())
    });

    const input = schema.parse(request.params.arguments);

    // Implementation: git status, branch info
    const { execSync } = require('child_process');
    const branch = execSync('git rev-parse --abbrev-ref HEAD', {
      cwd: input.cwd
    }).toString().trim();

    const status = execSync('git status --porcelain', {
      cwd: input.cwd
    }).toString();

    return {
      content: [{
        type: "text",
        text: JSON.stringify({
          branch,
          changes: status.split('\n').filter(Boolean),
          root: input.cwd
        })
      }]
    };
  }

  throw new Error(`Unknown tool: ${request.params.name}`);
});

// Start server
const transport = new StdioServerTransport();
server.connect(transport);
```

3. **Implement Essential Tools**

Create these 6 core tools in `src/tools/`:

- **`repo_info`** - Git repository status and metadata
- **`code_search`** - Search codebase (ripgrep integration)
- **`plan_apply_patch`** - Apply unified diffs safely
- **`tests_run`** - Execute test suites
- **`git_ops`** - Git operations (branch, commit, push)
- **`memory_search`** / **`memory_upsert`** - Lightweight memory (SQLite)

**Tool Template Pattern:**
```typescript
// src/tools/code-search.ts
export const codeSearchTool = {
  name: "code_search",
  description: "Search repository code using patterns",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string", description: "Search query" },
      cwd: { type: "string", description: "Working directory" },
      filePattern: { type: "string", description: "File glob pattern (e.g., '*.ts')" },
      caseSensitive: { type: "boolean", default: false }
    },
    required: ["query"]
  },
  async handler(input: any) {
    // Use ripgrep or native search
    const results = /* implementation */;
    return {
      content: [{
        type: "text",
        text: JSON.stringify(results)
      }]
    };
  }
};
```

4. **Test with MCP Inspector**
```bash
# Build project
npm run build

# Test with inspector
npx @modelcontextprotocol/inspector ./dist/server.js

# Verify all 6-8 tools are listed and functional
```

**Phase 1 Deliverables:**
- ✅ MCP server with 6-8 working tools
- ✅ Tool schemas validated with inspector
- ✅ Basic error handling
- ✅ TypeScript types defined

**Phase 1 Validation:**
```bash
# Validation script
npm run test:unit
npm run typecheck
npx @modelcontextprotocol/inspector ./dist/server.js
```

---

### Phase 2: Basic Integration & Local Testing (Week 2)

**Objective:** Connect MCP server to Amazon Q Developer and test basic workflows

**Tasks:**

1. **Package for Distribution**

Create `package.json` bin entry:
```json
{
  "name": "flow-q-mcp",
  "version": "0.1.0",
  "bin": {
    "flow-q-mcp": "./dist/server.js"
  },
  "scripts": {
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "jest",
    "prepublish": "npm run build"
  }
}
```

2. **Configure Amazon Q (STDIO Mode)**

Create `.amazonq/default.json` in your workspace:
```json
{
  "mcpServers": {
    "flow": {
      "command": "npx",
      "args": ["flow-q-mcp"],
      "timeout": 60000,
      "enabled": true
    }
  },
  "allowedTools": ["fs_read", "fs_write", "execute_bash"],
  "toolsSettings": {
    "fs_read": {
      "allowedPaths": ["${workspaceFolder}/**"],
      "deniedPaths": ["~/.ssh/**", "/etc/**", "**/.env"]
    },
    "fs_write": {
      "allowedPaths": ["${workspaceFolder}/**"],
      "deniedPaths": ["${workspaceFolder}/.git/**"]
    },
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
        "rm -rf .*",
        "curl .*",
        "wget .*"
      ],
      "autoAllowReadonly": true
    }
  }
}
```

3. **Test Basic Workflows**

Test these scenarios in Q:

**Workflow 1: Repository Analysis**
```
Q> Use the flow MCP server to analyze this repository.
   Call repo_info to get the current branch and changes.
```

**Workflow 2: Code Search**
```
Q> Search for all TypeScript files containing "MCP"
   using the code_search tool from the flow server.
```

**Workflow 3: Test Execution**
```
Q> Run the test suite using the tests_run tool.
   Report any failures and suggest fixes.
```

4. **Iterate on Tool Permissions**

Update `.amazonq/default.json` based on test results:
- Add missing command patterns
- Tighten overly permissive rules
- Document permission decisions

**Phase 2 Deliverables:**
- ✅ Q Developer connected to MCP server
- ✅ All 6-8 tools accessible in Q
- ✅ Basic workflows tested and documented
- ✅ Permission config optimized

**Phase 2 Validation:**
```bash
# Test connection
q chat
/mcp  # Should show "flow" server connected

# Test tools
/tools  # Should list repo_info, code_search, etc.

# Test workflow
# In Q chat: "Use flow tools to analyze this repository"
```

---

### Phase 3: Advanced Features & Integration (Week 3-4)

**Objective:** Port essential Claude Flow features to MCP

**Tasks:**

1. **ReasoningBank Memory Integration**

Create `src/tools/memory.ts`:
```typescript
import Database from 'better-sqlite3';
import { join } from 'path';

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
        expires_at INTEGER
      );

      CREATE INDEX IF NOT EXISTS idx_namespace_key
        ON memories(namespace, key);
    `);
  }

  search(namespace: string, query: string): any[] {
    const stmt = this.db.prepare(`
      SELECT * FROM memories
      WHERE namespace = ?
      AND (key LIKE ? OR value LIKE ?)
      AND (expires_at IS NULL OR expires_at > ?)
      ORDER BY updated_at DESC
      LIMIT 50
    `);

    return stmt.all(
      namespace,
      `%${query}%`,
      `%${query}%`,
      Date.now()
    );
  }

  upsert(namespace: string, key: string, value: any, metadata?: any): void {
    const now = Date.now();
    const stmt = this.db.prepare(`
      INSERT INTO memories (id, namespace, key, value, metadata, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        value = excluded.value,
        metadata = excluded.metadata,
        updated_at = excluded.updated_at
    `);

    stmt.run(
      `${namespace}:${key}`,
      namespace,
      key,
      JSON.stringify(value),
      metadata ? JSON.stringify(metadata) : null,
      now,
      now
    );
  }
}

// Register as MCP tools
export const memorySearchTool = {
  name: "memory_search",
  description: "Search persisted memory for context and decisions",
  inputSchema: {
    type: "object",
    properties: {
      namespace: { type: "string", description: "Memory namespace (e.g., 'tasks', 'decisions')" },
      query: { type: "string", description: "Search query" }
    },
    required: ["namespace", "query"]
  },
  handler: async (input: any) => {
    const memory = new MemoryManager();
    const results = memory.search(input.namespace, input.query);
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
      metadata: { type: "object" }
    },
    required: ["namespace", "key", "value"]
  },
  handler: async (input: any) => {
    const memory = new MemoryManager();
    memory.upsert(input.namespace, input.key, input.value, input.metadata);
    return {
      content: [{
        type: "text",
        text: "Memory stored successfully"
      }]
    };
  }
};
```

2. **AgentDB Vector Search (Optional)**

If you need vector search capabilities:

```typescript
// src/tools/vector-search.ts
import { AgentDB } from 'agentdb';

export class VectorSearchManager {
  private db: AgentDB;

  constructor() {
    this.db = new AgentDB({
      dbPath: './.flow-q/vectors.db',
      dimensions: 768,  // BGE embedding dimensions
      metric: 'cosine'
    });
  }

  async search(query: string, limit: number = 10) {
    // Generate embedding for query
    const embedding = await this.generateEmbedding(query);

    // Search vectors
    return this.db.search(embedding, limit);
  }

  private async generateEmbedding(text: string): Promise<number[]> {
    // Use local embedding model or API
    // Example: OpenAI ada-002, BGE-base, etc.
    return [/* embedding vector */];
  }
}

export const vectorSearchTool = {
  name: "vector_search",
  description: "Semantic search across codebase using vector embeddings",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string", description: "Semantic search query" },
      limit: { type: "number", default: 10 }
    },
    required: ["query"]
  },
  handler: async (input: any) => {
    const vectorSearch = new VectorSearchManager();
    const results = await vectorSearch.search(input.query, input.limit);
    return {
      content: [{
        type: "text",
        text: JSON.stringify(results, null, 2)
      }]
    };
  }
};
```

3. **SPARC Methodology as MCP Prompts**

Create reusable prompts for SPARC workflows:

```typescript
// src/prompts/sparc.ts
export const sparcPrompts = [
  {
    name: "sparc_specification",
    description: "SPARC Phase 1: Requirements specification and analysis",
    arguments: [
      {
        name: "feature",
        description: "Feature or component to specify",
        required: true
      }
    ],
    template: `
# SPARC Specification Phase

## Objective
Analyze and specify requirements for: {{feature}}

## Tasks
1. **Requirements Analysis**
   - Gather functional requirements
   - Identify non-functional requirements (performance, security, etc.)
   - Define acceptance criteria

2. **Constraint Identification**
   - Technical constraints
   - Business constraints
   - Timeline constraints

3. **Success Metrics**
   - How do we measure success?
   - What are the KPIs?

## Memory Context
Use memory_search to check for:
- Related previous specifications
- Design decisions
- Technical debt

## Output
Produce a specification document covering all requirements and constraints.
    `
  },
  {
    name: "sparc_architecture",
    description: "SPARC Phase 3: System architecture and design",
    arguments: [
      {
        name: "component",
        description: "Component to architect",
        required: true
      }
    ],
    template: `
# SPARC Architecture Phase

## Objective
Design system architecture for: {{component}}

## Tasks
1. **Component Design**
   - Define interfaces and contracts
   - Identify dependencies
   - Design data flow

2. **Technology Selection**
   - Choose appropriate technologies
   - Justify choices based on requirements

3. **Integration Planning**
   - How does this integrate with existing systems?
   - What are the integration points?

## Memory Context
Use memory_search to retrieve:
- Specification from Phase 1
- Existing architecture patterns
- Technology decisions

## Output
Produce architecture diagrams and design documentation.
    `
  }
];
```

Register prompts in server:
```typescript
server.setRequestHandler("prompts/list", async () => {
  return {
    prompts: sparcPrompts.map(p => ({
      name: p.name,
      description: p.description,
      arguments: p.arguments
    }))
  };
});

server.setRequestHandler("prompts/get", async (request) => {
  const prompt = sparcPrompts.find(p => p.name === request.params.name);
  if (!prompt) {
    throw new Error(`Unknown prompt: ${request.params.name}`);
  }

  let content = prompt.template;
  if (request.params.arguments) {
    for (const [key, value] of Object.entries(request.params.arguments)) {
      content = content.replace(`{{${key}}}`, String(value));
    }
  }

  return {
    messages: [{
      role: "user",
      content: {
        type: "text",
        text: content
      }
    }]
  };
});
```

4. **Agent-Like Capabilities via Tool Composition**

Create higher-level tools that compose basic tools:

```typescript
// src/tools/workflows.ts
export const implementFeatureTool = {
  name: "implement_feature",
  description: "Complete workflow: analyze repo, plan changes, apply patches, run tests",
  inputSchema: {
    type: "object",
    properties: {
      feature: { type: "string", description: "Feature description" },
      dryRun: { type: "boolean", default: true }
    },
    required: ["feature"]
  },
  handler: async (input: any) => {
    const steps = [];

    // Step 1: Analyze repository
    steps.push("Analyzing repository...");
    const repoInfo = await callTool("repo_info", {});

    // Step 2: Search for related code
    steps.push("Searching for related code...");
    const searchResults = await callTool("code_search", {
      query: input.feature,
      filePattern: "*.ts"
    });

    // Step 3: Check memory for context
    steps.push("Checking memory for context...");
    const context = await callTool("memory_search", {
      namespace: "features",
      query: input.feature
    });

    // Step 4: Plan implementation
    steps.push("Planning implementation...");
    const plan = generateImplementationPlan(input.feature, repoInfo, searchResults, context);

    // Step 5: Apply changes (if not dry run)
    if (!input.dryRun) {
      steps.push("Applying changes...");
      await callTool("plan_apply_patch", {
        patch: plan.diff,
        dryRun: false
      });

      // Step 6: Run tests
      steps.push("Running tests...");
      await callTool("tests_run", {});
    }

    return {
      content: [{
        type: "text",
        text: JSON.stringify({ steps, plan }, null, 2)
      }]
    };
  }
};
```

**Phase 3 Deliverables:**
- ✅ Memory tools integrated (search/upsert)
- ✅ Optional vector search implemented
- ✅ SPARC prompts available in Q
- ✅ Workflow composition tools created
- ✅ 15-20 total tools available

**Phase 3 Validation:**
```bash
# Test memory persistence
q chat
> "Store a design decision using memory_upsert"
> "Search for design decisions using memory_search"

# Test prompts
/prompts  # Should show sparc_specification, sparc_architecture

# Test workflows
> "Use implement_feature to add logging to the auth module"
```

---

### Phase 4: State Management & Coordination (Week 4)

**Objective:** Implement cross-session state and coordination patterns

**Tasks:**

1. **Session State Management**

```typescript
// src/state/session-manager.ts
export class SessionManager {
  private sessions = new Map<string, SessionState>();

  createSession(context: { workspaceRoot: string; user?: string }): string {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    this.sessions.set(sessionId, {
      id: sessionId,
      startTime: new Date(),
      context,
      memory: new Map(),
      taskQueue: [],
      metrics: {
        toolCalls: 0,
        errors: 0,
        completedTasks: 0
      }
    });

    return sessionId;
  }

  getSession(sessionId: string): SessionState | undefined {
    return this.sessions.get(sessionId);
  }

  updateSession(sessionId: string, updates: Partial<SessionState>): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      Object.assign(session, updates);
    }
  }

  endSession(sessionId: string): SessionSummary {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    const summary: SessionSummary = {
      sessionId,
      duration: Date.now() - session.startTime.getTime(),
      toolCalls: session.metrics.toolCalls,
      errors: session.metrics.errors,
      completedTasks: session.metrics.completedTasks
    };

    this.sessions.delete(sessionId);
    return summary;
  }
}
```

2. **Resources for Context**

MCP resources provide read-only context to Q:

```typescript
server.setRequestHandler("resources/list", async () => {
  return {
    resources: [
      {
        uri: "flow://session/current",
        name: "Current Session",
        description: "Current session state and context",
        mimeType: "application/json"
      },
      {
        uri: "flow://memory/recent",
        name: "Recent Memories",
        description: "Recently accessed memories",
        mimeType: "application/json"
      },
      {
        uri: "flow://tasks/active",
        name: "Active Tasks",
        description: "Currently active tasks",
        mimeType: "application/json"
      }
    ]
  };
});

server.setRequestHandler("resources/read", async (request) => {
  const uri = request.params.uri;

  if (uri === "flow://session/current") {
    const session = sessionManager.getCurrentSession();
    return {
      contents: [{
        uri,
        mimeType: "application/json",
        text: JSON.stringify(session, null, 2)
      }]
    };
  }

  if (uri === "flow://memory/recent") {
    const recentMemories = memoryManager.getRecent(10);
    return {
      contents: [{
        uri,
        mimeType: "application/json",
        text: JSON.stringify(recentMemories, null, 2)
      }]
    };
  }

  throw new Error(`Unknown resource: ${uri}`);
});
```

**Phase 4 Deliverables:**
- ✅ Session management implemented
- ✅ Resources exposed for context
- ✅ State persistence across restarts
- ✅ Cross-session coordination

---

### Phase 5: Testing & Validation (Week 5)

**Objective:** Comprehensive testing across all scenarios

**Tasks:**

1. **Unit Tests**

```typescript
// tests/unit/tools/repo-info.test.ts
import { describe, it, expect } from '@jest/globals';
import { repoInfoTool } from '../../../src/tools/repo-info';

describe('repo_info tool', () => {
  it('should return repository information', async () => {
    const result = await repoInfoTool.handler({ cwd: process.cwd() });

    expect(result.content[0].text).toBeDefined();
    const data = JSON.parse(result.content[0].text);
    expect(data.branch).toBeDefined();
    expect(data.changes).toBeInstanceOf(Array);
  });

  it('should handle git errors gracefully', async () => {
    const result = await repoInfoTool.handler({ cwd: '/tmp/not-a-repo' });

    expect(result.content[0].text).toContain('error');
  });
});
```

2. **Integration Tests**

```typescript
// tests/integration/workflow.test.ts
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { MCPClient } from '@modelcontextprotocol/sdk/client';

describe('End-to-end workflow tests', () => {
  let client: MCPClient;

  beforeAll(async () => {
    // Start MCP server and connect client
    client = await startTestServer();
  });

  afterAll(async () => {
    await client.close();
  });

  it('should complete feature implementation workflow', async () => {
    // Step 1: Analyze repo
    const repoInfo = await client.callTool('repo_info', {});
    expect(repoInfo).toBeDefined();

    // Step 2: Search code
    const searchResults = await client.callTool('code_search', {
      query: 'authentication'
    });
    expect(searchResults).toBeDefined();

    // Step 3: Store context in memory
    await client.callTool('memory_upsert', {
      namespace: 'features',
      key: 'auth-analysis',
      value: { repoInfo, searchResults }
    });

    // Step 4: Retrieve context
    const context = await client.callTool('memory_search', {
      namespace: 'features',
      query: 'auth'
    });
    expect(context).toHaveLength(1);
  });
});
```

3. **MCP Inspector Testing**

```bash
# Automated inspector tests
cat > tests/inspector-test.sh << 'EOF'
#!/bin/bash

echo "=== MCP Inspector Validation ==="

# Start inspector in test mode
npx @modelcontextprotocol/inspector ./dist/server.js --test << TEST_INPUT
{
  "method": "tools/list"
}
---
{
  "method": "tools/call",
  "params": {
    "name": "repo_info",
    "arguments": {}
  }
}
---
{
  "method": "prompts/list"
}
TEST_INPUT

echo "=== Tests Complete ==="
EOF

chmod +x tests/inspector-test.sh
./tests/inspector-test.sh
```

4. **Load Testing**

```typescript
// tests/performance/load-test.ts
import { describe, it } from '@jest/globals';

describe('Load tests', () => {
  it('should handle 100 concurrent tool calls', async () => {
    const promises = [];

    for (let i = 0; i < 100; i++) {
      promises.push(
        client.callTool('code_search', {
          query: `test-${i}`
        })
      );
    }

    const results = await Promise.all(promises);
    expect(results).toHaveLength(100);
    expect(results.every(r => r !== null)).toBe(true);
  });

  it('should maintain memory consistency under load', async () => {
    const writes = [];
    const reads = [];

    // Concurrent writes
    for (let i = 0; i < 50; i++) {
      writes.push(
        client.callTool('memory_upsert', {
          namespace: 'load-test',
          key: `item-${i}`,
          value: { data: i }
        })
      );
    }

    await Promise.all(writes);

    // Concurrent reads
    for (let i = 0; i < 50; i++) {
      reads.push(
        client.callTool('memory_search', {
          namespace: 'load-test',
          query: `item-${i}`
        })
      );
    }

    const results = await Promise.all(reads);
    expect(results.every(r => r.length > 0)).toBe(true);
  });
});
```

**Phase 5 Deliverables:**
- ✅ 90%+ unit test coverage
- ✅ Integration tests passing
- ✅ Load tests validating performance
- ✅ Inspector validation automated

**Phase 5 Validation Checklist:**
```bash
# Run all tests
npm run test:unit
npm run test:integration
npm run test:load
npm run test:inspector

# Coverage report
npm run test:coverage

# Should show:
# - Lines: >90%
# - Branches: >80%
# - Functions: >90%
```

---

### Phase 6: Production Deployment (Week 6)

**Objective:** Deploy to production with monitoring and security

#### Option A: Remote HTTP Deployment

**1. Build Production Server**

```typescript
// src/server-http.ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Server } from "@modelcontextprotocol/sdk/server";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse";

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || [],
  credentials: true
}));
app.use(express.json());

// OAuth middleware
app.use('/mcp', requireAuth);

// MCP endpoint
app.post('/mcp', async (req, res) => {
  const transport = new SSEServerTransport('/mcp', res);
  await server.connect(transport);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', version: '0.1.0' });
});

app.listen(process.env.PORT || 3000);
```

**2. OAuth Configuration**

```typescript
// src/auth/oauth.ts
import jwt from 'jsonwebtoken';

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);

    // Check scopes
    if (!decoded.scopes?.includes('flow.read')) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}
```

**3. Deploy to AWS ECS**

```yaml
# docker-compose.yml
version: '3.8'
services:
  flow-q-mcp:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - JWT_SECRET=${JWT_SECRET}
      - ALLOWED_ORIGINS=${ALLOWED_ORIGINS}
      - DATABASE_PATH=/data/flow-q.db
    volumes:
      - ./data:/data
    restart: unless-stopped
```

```dockerfile
# Dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY dist ./dist

EXPOSE 3000

CMD ["node", "dist/server-http.js"]
```

**4. Configure Q for HTTP**

```json
// .amazonq/default.json
{
  "mcpServers": {
    "flow": {
      "type": "http",
      "url": "https://flow-mcp.internal.company.com/mcp",
      "timeout": 60000,
      "enabled": true
    }
  }
}
```

#### Option B: Local STDIO Deployment

**1. Package as Executable**

```bash
# Build single executable
npm install -g pkg
pkg dist/server.js --targets node20-linux-x64,node20-macos-x64,node20-win-x64 --output bin/flow-q-mcp
```

**2. Distribute to Developers**

```bash
# Create installer script
cat > install.sh << 'EOF'
#!/bin/bash

# Download binary
curl -L https://releases.company.com/flow-q-mcp/v0.1.0/flow-q-mcp-$(uname -s)-$(uname -m) -o /usr/local/bin/flow-q-mcp

# Make executable
chmod +x /usr/local/bin/flow-q-mcp

# Configure Q
mkdir -p ~/.amazonq
cat > ~/.amazonq/default.json << 'CONFIG'
{
  "mcpServers": {
    "flow": {
      "command": "/usr/local/bin/flow-q-mcp",
      "args": [],
      "timeout": 60000
    }
  }
}
CONFIG

echo "✅ Flow Q MCP installed successfully"
echo "Run: q chat"
EOF
```

**Phase 6 Deliverables:**
- ✅ Production server deployed (HTTP or STDIO)
- ✅ OAuth configured (HTTP mode)
- ✅ Distribution mechanism ready (STDIO mode)
- ✅ Monitoring and logging enabled
- ✅ Documentation complete

---

## Feature Migration Mapping

### Core Features

| Claude Flow Feature | Migration Status | Q Developer Implementation | Notes |
|-------------------|-----------------|--------------------------|-------|
| **ReasoningBank** | ✅ Portable | MCP tools: `memory_search`, `memory_upsert` | SQLite backend, server-side |
| **AgentDB Vector DB** | ⚠️ Partial | Optional MCP tool: `vector_search` | Requires embedding API |
| **54 Agent Types** | ❌ Not Portable | Map to Q tool permissions | Agent logic server-side |
| **Hooks System** | ⚠️ Adapted | MCP prompts + Q automation | Limited compared to Claude Flow |
| **SPARC Methodology** | ✅ Portable | MCP prompts | Exposed as templates |
| **Swarm Coordination** | ❌ Not Portable | Server-side only | Q doesn't orchestrate |
| **Neural Training** | ❌ Not Portable | Server-side only (HTTP) | Training happens server-side |
| **MCP Tools (70+)** | ✅ Portable | Subset of 15-20 essential | Prioritize core tools |

### Tool-by-Tool Mapping

#### Category 1: Directly Portable ✅

| Claude Flow Tool | Q MCP Tool | Effort | Priority |
|----------------|-----------|--------|----------|
| `repo_info` | `repo_info` | Low | High |
| `code_search` | `code_search` | Low | High |
| `memory_search` | `memory_search` | Medium | High |
| `memory_upsert` | `memory_upsert` | Medium | High |
| `git_ops` | `git_ops` | Medium | High |

#### Category 2: Requires Adaptation ⚠️

| Claude Flow Tool | Q Implementation | Effort | Priority |
|----------------|-----------------|--------|----------|
| `agent_spawn` | Decompose into tools + Q workflows | High | Medium |
| `swarm_init` | Server-side coordination only | Medium | Low |
| `task_orchestrate` | Use MCP prompts for orchestration | Medium | Medium |
| `neural_train` | Server-side background job | High | Low |

#### Category 3: Use Q Built-in Tools Instead 🔄

| Claude Flow Tool | Q Built-in Alternative | Configuration |
|----------------|---------------------|---------------|
| `file_read` | `fs_read` | `.amazonq/default.json` |
| `file_write` | `fs_write` | `.amazonq/default.json` |
| `execute_bash` | `execute_bash` | Allow-list in settings |
| `aws_*` | `use_aws` | AWS credentials + permissions |

### AgentDB Integration Strategy

**Option 1: Full Integration (Recommended for Advanced Users)**
```typescript
// Install AgentDB
npm install agentdb

// Implement vector search tool
import { AgentDB } from 'agentdb';

const db = new AgentDB({
  dbPath: './.flow-q/vectors.db',
  dimensions: 768,
  metric: 'cosine',
  quantization: 'binary'  // 32x memory reduction
});

// Index codebase
await db.indexCodebase({
  root: process.cwd(),
  patterns: ['**/*.ts', '**/*.js'],
  exclude: ['node_modules/**']
});

// Search
const results = await db.search(queryEmbedding, { limit: 10 });
```

**Option 2: External Service**
```typescript
// Use external vector DB (Pinecone, Weaviate, etc.)
const results = await fetch('https://vector-api.company.com/search', {
  method: 'POST',
  body: JSON.stringify({ query, limit: 10 })
});
```

**Option 3: Skip Vector Search**
- Use Q's built-in code search
- Rely on `code_search` tool with ripgrep
- Semantic search not required for basic workflows

### ReasoningBank Migration

**Simplified Schema:**
```sql
-- Core tables only
CREATE TABLE memories (
  id TEXT PRIMARY KEY,
  namespace TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  metadata TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER
);

CREATE TABLE decisions (
  id TEXT PRIMARY KEY,
  context TEXT NOT NULL,
  decision TEXT NOT NULL,
  rationale TEXT,
  alternatives TEXT,  -- JSON array
  created_at INTEGER NOT NULL
);

CREATE TABLE trajectories (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  step INTEGER NOT NULL,
  action TEXT NOT NULL,
  result TEXT NOT NULL,
  verdict TEXT,  -- 'good', 'bad', 'neutral'
  created_at INTEGER NOT NULL
);
```

**Migration Script:**
```bash
# Export from Claude Flow
npx claude-flow memory export --output ./data/memory-export.json

# Import to Q MCP
node scripts/import-memory.js ./data/memory-export.json
```

### Hooks System Adaptation

| Claude Flow Hook | Q Implementation | How to Achieve |
|-----------------|-----------------|----------------|
| `pre-task` | MCP prompt | Create prompt that runs before tasks |
| `post-edit` | Q automation | Configure file watchers in Q |
| `post-task` | MCP prompt | Create prompt for task completion |
| `session-restore` | MCP resource | Expose session state as resource |
| `git-pre-commit` | Git hooks | Standard git pre-commit script |

**Example: Convert Hook to MCP Prompt**
```typescript
// Claude Flow hook
{
  name: 'pre-task-validation',
  trigger: 'before-task',
  handler: async (context) => {
    // Validate task before execution
    return { valid: true };
  }
}

// Q MCP prompt equivalent
{
  name: 'validate_task',
  description: 'Validate task before execution',
  template: `
Before proceeding with this task, validate:
1. All prerequisites are met
2. Resources are available
3. No conflicts exist

Use memory_search to check for:
- Previous similar tasks
- Known blockers
- Required dependencies

Output: validation result (pass/fail) and recommendations
  `
}
```

---

## Rollback Procedures

### Rollback Scenarios

#### Scenario 1: MCP Server Failure

**Detection:**
```bash
# Q shows "Server not responding" errors
q chat
/tools  # No tools listed
```

**Rollback Steps:**
1. **Disable MCP Server**
```json
// .amazonq/default.json
{
  "mcpServers": {
    "flow": {
      "enabled": false  // Disable server
    }
  }
}
```

2. **Restart Q Developer**
```bash
# VS Code: Reload window
# CLI: restart q daemon
q restart
```

3. **Verify Q Works Without MCP**
```bash
q chat
> "What is the current date?"  # Should work
```

4. **Investigate Server Logs**
```bash
# STDIO mode
cat ~/.flow-q/logs/mcp-server.log

# HTTP mode
docker logs flow-q-mcp
```

#### Scenario 2: Permission Issues

**Detection:**
- Q shows "Permission denied" errors
- File operations fail unexpectedly

**Rollback Steps:**
1. **Reset to Default Permissions**
```json
// .amazonq/default.json
{
  "toolsSettings": {
    "fs_read": {
      "allowedPaths": ["${workspaceFolder}/**"]
    },
    "fs_write": {
      "allowedPaths": []  // Disable writes temporarily
    },
    "execute_bash": {
      "allowedCommands": ["git status"],  // Minimal commands
      "autoAllowReadonly": true
    }
  }
}
```

2. **Test with Restricted Permissions**
3. **Gradually Re-enable Features**

#### Scenario 3: Memory Corruption

**Detection:**
- `memory_search` returns garbage data
- Database errors in logs

**Rollback Steps:**
1. **Stop MCP Server**
2. **Backup Current Database**
```bash
cp ./.flow-q/memory.db ./.flow-q/memory.db.backup-$(date +%s)
```

3. **Restore from Previous Backup**
```bash
cp ./.flow-q/backups/memory.db.latest ./.flow-q/memory.db
```

4. **Or Reset to Empty Database**
```bash
rm ./.flow-q/memory.db
# Server will recreate on next start
```

5. **Restart Server**

### Rollback Triggers

Set automated rollback triggers:

```typescript
// src/monitoring/health-check.ts
export class HealthMonitor {
  private errorCount = 0;
  private readonly ERROR_THRESHOLD = 5;

  async checkHealth(): Promise<HealthStatus> {
    const checks = [
      this.checkDatabase(),
      this.checkMemory(),
      this.checkToolPerformance()
    ];

    const results = await Promise.all(checks);
    const failedChecks = results.filter(r => !r.healthy);

    if (failedChecks.length > 0) {
      this.errorCount++;

      if (this.errorCount >= this.ERROR_THRESHOLD) {
        await this.triggerRollback('health-check-failure');
      }
    } else {
      this.errorCount = 0;  // Reset on success
    }

    return {
      healthy: failedChecks.length === 0,
      checks: results
    };
  }

  private async triggerRollback(reason: string): Promise<void> {
    console.error(`🚨 Automatic rollback triggered: ${reason}`);

    // Disable server
    await this.disableServer();

    // Notify administrators
    await this.sendAlert({
      severity: 'critical',
      message: `MCP server automatically disabled due to: ${reason}`
    });

    // Log detailed diagnostics
    await this.logDiagnostics();
  }
}
```

### Backup Strategy

**Automated Backups:**
```bash
#!/bin/bash
# .flow-q/scripts/backup.sh

BACKUP_DIR=".flow-q/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

mkdir -p "$BACKUP_DIR"

# Backup database
sqlite3 .flow-q/memory.db ".backup '$BACKUP_DIR/memory_$TIMESTAMP.db'"

# Backup config
cp .amazonq/default.json "$BACKUP_DIR/config_$TIMESTAMP.json"

# Keep only last 10 backups
ls -t "$BACKUP_DIR"/memory_*.db | tail -n +11 | xargs rm -f
ls -t "$BACKUP_DIR"/config_*.json | tail -n +11 | xargs rm -f

echo "✅ Backup complete: $TIMESTAMP"
```

**Schedule Backups:**
```bash
# Add to cron (every 6 hours)
0 */6 * * * /path/to/.flow-q/scripts/backup.sh
```

---

## Validation Checkpoints

### Phase 1 Validation: Core MCP Server

**Checklist:**
- [ ] MCP server starts without errors
- [ ] All 6-8 tools are listed in inspector
- [ ] Each tool accepts valid input and returns expected output
- [ ] Error handling works (invalid input, missing params)
- [ ] TypeScript types compile without errors
- [ ] Unit tests pass (>80% coverage)

**Validation Commands:**
```bash
# Build check
npm run build
npm run typecheck

# Inspector check
npx @modelcontextprotocol/inspector ./dist/server.js

# Unit tests
npm run test:unit
```

**Sign-off Criteria:**
- ✅ All tools functional in inspector
- ✅ Zero TypeScript errors
- ✅ Test coverage >80%

### Phase 2 Validation: Q Integration

**Checklist:**
- [ ] Q Developer connects to MCP server
- [ ] `/tools` command lists all MCP tools
- [ ] Can successfully call each tool from Q chat
- [ ] Permission controls work as expected
- [ ] File operations respect allow/deny lists
- [ ] Bash commands respect allow/deny lists

**Validation Commands:**
```bash
# Q CLI test
q chat
/mcp
/tools
> "Use repo_info tool to analyze this repository"

# VS Code test
# Open Q Developer panel
# Type: /tools
# Should show flow MCP tools
```

**Sign-off Criteria:**
- ✅ All tools accessible from Q
- ✅ Permissions enforced correctly
- ✅ No unexpected errors in Q chat

### Phase 3 Validation: Advanced Features

**Checklist:**
- [ ] Memory search/upsert works across sessions
- [ ] Prompts are listed and executable
- [ ] Workflow tools compose correctly
- [ ] Vector search returns relevant results (if implemented)
- [ ] SPARC prompts produce expected outputs

**Validation Commands:**
```bash
# Memory persistence test
q chat
> "Store this decision: Use PostgreSQL for the database"
# Restart Q
q chat
> "What database decision did we make?"
# Should retrieve PostgreSQL decision

# Prompt test
/prompts
> "Use sparc_specification prompt for user authentication feature"
```

**Sign-off Criteria:**
- ✅ Memory persists across restarts
- ✅ Prompts execute successfully
- ✅ Workflows complete end-to-end

### Phase 4 Validation: State & Coordination

**Checklist:**
- [ ] Sessions track state correctly
- [ ] Resources are accessible
- [ ] Cross-session coordination works
- [ ] State persists through server restarts

**Validation Commands:**
```bash
# Session state test
q chat
> "What is my current session state?"
# Should return session info from flow://session/current resource

# Cross-session test
q chat
# Do work in session 1
# Close and reopen
# Verify state restored
```

**Sign-off Criteria:**
- ✅ Session state tracked accurately
- ✅ Resources accessible
- ✅ State survives restarts

### Phase 5 Validation: Testing

**Checklist:**
- [ ] All unit tests pass
- [ ] Integration tests pass
- [ ] Load tests meet performance targets
- [ ] Inspector validation passes
- [ ] No memory leaks detected

**Performance Targets:**
- Tool call latency: <500ms (p95)
- Memory usage: <200MB
- Concurrent requests: 100+
- Database operations: <100ms

**Validation Commands:**
```bash
# Full test suite
npm run test
npm run test:integration
npm run test:load
npm run test:inspector

# Coverage report
npm run test:coverage

# Memory leak check
npm run test:memory
```

**Sign-off Criteria:**
- ✅ Test coverage >90%
- ✅ All tests passing
- ✅ Performance targets met
- ✅ No memory leaks

### Phase 6 Validation: Production

**Checklist:**
- [ ] Production deployment successful
- [ ] Health checks passing
- [ ] Monitoring configured
- [ ] Logs being collected
- [ ] Backups configured
- [ ] Documentation complete
- [ ] Rollback procedures tested

**Production Health Checks:**
```bash
# HTTP mode
curl https://flow-mcp.company.com/health
# Should return: {"status":"healthy","version":"0.1.0"}

# STDIO mode
flow-q-mcp --health
# Should return: {"status":"healthy"}

# Q connectivity
q chat
/mcp
# Should show "flow" server connected
```

**Sign-off Criteria:**
- ✅ Production deployment verified
- ✅ Health checks green
- ✅ Monitoring active
- ✅ Rollback tested

---

## Post-Migration Optimization

### Performance Tuning

**1. Database Optimization**
```sql
-- Add indexes for common queries
CREATE INDEX idx_memories_namespace_updated
  ON memories(namespace, updated_at DESC);

CREATE INDEX idx_decisions_created
  ON decisions(created_at DESC);

-- Analyze tables
ANALYZE memories;
ANALYZE decisions;
```

**2. Connection Pooling (HTTP Mode)**
```typescript
// src/database/pool.ts
import Database from 'better-sqlite3';
import { Pool } from 'generic-pool';

export const dbPool = Pool({
  create: () => new Database('./.flow-q/memory.db'),
  destroy: (db) => db.close(),
  max: 10,
  min: 2
});

// Use pool in tools
const db = await dbPool.acquire();
try {
  // Execute query
} finally {
  await dbPool.release(db);
}
```

**3. Caching Strategy**
```typescript
// src/cache/manager.ts
import LRU from 'lru-cache';

const cache = new LRU<string, any>({
  max: 1000,  // 1000 entries
  ttl: 1000 * 60 * 5,  // 5 minutes
  updateAgeOnGet: true
});

export async function cachedMemorySearch(namespace: string, query: string) {
  const cacheKey = `${namespace}:${query}`;

  let results = cache.get(cacheKey);
  if (!results) {
    results = await memoryManager.search(namespace, query);
    cache.set(cacheKey, results);
  }

  return results;
}
```

**4. Batch Operations**
```typescript
// Batch memory upserts
export async function batchMemoryUpsert(items: MemoryItem[]): Promise<void> {
  const db = new Database('./.flow-q/memory.db');

  const stmt = db.prepare(`
    INSERT INTO memories (id, namespace, key, value, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      value = excluded.value,
      updated_at = excluded.updated_at
  `);

  const transaction = db.transaction((items: MemoryItem[]) => {
    for (const item of items) {
      stmt.run(
        `${item.namespace}:${item.key}`,
        item.namespace,
        item.key,
        JSON.stringify(item.value),
        Date.now(),
        Date.now()
      );
    }
  });

  transaction(items);
}
```

### Monitoring Setup

**1. Metrics Collection**
```typescript
// src/monitoring/metrics.ts
import { Counter, Histogram, Registry } from 'prom-client';

export const metrics = {
  toolCalls: new Counter({
    name: 'mcp_tool_calls_total',
    help: 'Total number of tool calls',
    labelNames: ['tool', 'status']
  }),

  toolLatency: new Histogram({
    name: 'mcp_tool_latency_seconds',
    help: 'Tool call latency',
    labelNames: ['tool'],
    buckets: [0.1, 0.5, 1, 2, 5]
  }),

  memorySize: new Counter({
    name: 'mcp_memory_bytes',
    help: 'Memory database size in bytes'
  })
};

// Expose metrics endpoint (HTTP mode)
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', registry.contentType);
  res.end(await registry.metrics());
});
```

**2. Logging Configuration**
```typescript
// src/logging/logger.ts
import winston from 'winston';

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({
      filename: '.flow-q/logs/error.log',
      level: 'error'
    }),
    new winston.transports.File({
      filename: '.flow-q/logs/combined.log'
    }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});
```

**3. Health Dashboard (HTTP Mode)**
```typescript
// src/monitoring/dashboard.ts
app.get('/dashboard', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head><title>Flow Q MCP Dashboard</title></head>
    <body>
      <h1>Flow Q MCP Server</h1>
      <div id="metrics">
        <h2>Metrics</h2>
        <pre id="metrics-data"></pre>
      </div>
      <script>
        async function refreshMetrics() {
          const response = await fetch('/api/metrics');
          const data = await response.json();
          document.getElementById('metrics-data').textContent = JSON.stringify(data, null, 2);
        }
        setInterval(refreshMetrics, 5000);
        refreshMetrics();
      </script>
    </body>
    </html>
  `);
});

app.get('/api/metrics', async (req, res) => {
  res.json({
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    toolCalls: await getToolCallStats(),
    dbSize: await getDatabaseSize(),
    activeConnections: getActiveConnections()
  });
});
```

### Security Hardening

**1. Rate Limiting**
```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,  // 100 requests per window
  message: 'Too many requests, please try again later'
});

app.use('/mcp', limiter);
```

**2. Input Validation**
```typescript
import { z } from 'zod';

const toolInputSchemas = {
  repo_info: z.object({
    cwd: z.string().refine(path => !path.includes('..'), {
      message: 'Path traversal not allowed'
    })
  }),

  code_search: z.object({
    query: z.string().max(500),
    filePattern: z.string().optional()
  })
};

// Validate before execution
function validateToolInput(toolName: string, input: any): any {
  const schema = toolInputSchemas[toolName];
  if (!schema) {
    throw new Error(`No validation schema for tool: ${toolName}`);
  }

  return schema.parse(input);
}
```

**3. Audit Logging**
```typescript
// Log all tool calls
function auditLog(event: AuditEvent): void {
  logger.info('audit', {
    timestamp: new Date().toISOString(),
    user: event.user,
    tool: event.tool,
    action: event.action,
    success: event.success,
    duration: event.duration
  });
}

// Call in tool handler
async function handleToolCall(toolName: string, input: any, user: string) {
  const start = Date.now();
  let success = true;

  try {
    const result = await executeTool(toolName, input);
    return result;
  } catch (error) {
    success = false;
    throw error;
  } finally {
    auditLog({
      user,
      tool: toolName,
      action: 'call',
      success,
      duration: Date.now() - start
    });
  }
}
```

---

## Troubleshooting Guide

### Common Issues

#### Issue 1: "Server not yet loaded" in Q

**Symptoms:**
- Q shows "flow" server but tools not available
- `/tools` command returns empty list

**Diagnosis:**
```bash
# Check if server is running
ps aux | grep flow-q-mcp

# Check logs
tail -f ~/.flow-q/logs/mcp-server.log

# Test server directly
npx @modelcontextprotocol/inspector ./dist/server.js
```

**Solutions:**

1. **OAuth not completed (HTTP mode)**
```bash
# Run OAuth flow
q chat
/mcp  # Opens browser for authentication
```

2. **Server crashed on startup (STDIO mode)**
```bash
# Check for errors
cat ~/.flow-q/logs/mcp-server.log

# Common fixes:
# - Update Node.js (requires ≥20)
# - Reinstall dependencies: npm ci
# - Check file permissions: chmod +x ./dist/server.js
```

3. **Configuration error**
```bash
# Validate JSON config
jq . .amazonq/default.json

# If invalid, reset to defaults
cp .amazonq/default.json.backup .amazonq/default.json
```

#### Issue 2: "Permission Denied" Errors

**Symptoms:**
- File operations fail
- Bash commands blocked

**Diagnosis:**
```bash
# Check current permissions
cat .amazonq/default.json | jq '.toolsSettings'

# Test specific operation
q chat
> "Read the file ./README.md"
# If fails, check fs_read allowedPaths
```

**Solutions:**

1. **Add missing paths**
```json
{
  "toolsSettings": {
    "fs_read": {
      "allowedPaths": [
        "${workspaceFolder}/**",
        "${workspaceFolder}/.flow-q/**"  // Add this
      ]
    }
  }
}
```

2. **Add missing commands**
```json
{
  "toolsSettings": {
    "execute_bash": {
      "allowedCommands": [
        "git status",
        "git diff .*",
        "npm test",
        "ls -la .*"  // Add this
      ]
    }
  }
}
```

3. **Use Q's autoAllowReadonly**
```json
{
  "toolsSettings": {
    "execute_bash": {
      "autoAllowReadonly": true  // Auto-allow read-only commands
    }
  }
}
```

#### Issue 3: Memory Not Persisting

**Symptoms:**
- Memory searches return empty results
- Data lost after restart

**Diagnosis:**
```bash
# Check if database exists
ls -la .flow-q/memory.db

# Check database integrity
sqlite3 .flow-q/memory.db "PRAGMA integrity_check;"

# Check recent writes
sqlite3 .flow-q/memory.db "SELECT COUNT(*) FROM memories;"
```

**Solutions:**

1. **Database file permissions**
```bash
# Fix permissions
chmod 644 .flow-q/memory.db
chmod 755 .flow-q

# If still failing, recreate
rm .flow-q/memory.db
# Server will recreate on next start
```

2. **Database locked**
```bash
# Find processes using database
lsof | grep memory.db

# Kill stuck processes
kill -9 <PID>
```

3. **Database corruption**
```bash
# Restore from backup
cp .flow-q/backups/memory_latest.db .flow-q/memory.db

# Or export/reimport
sqlite3 .flow-q/memory.db ".dump" > /tmp/memory.sql
rm .flow-q/memory.db
sqlite3 .flow-q/memory.db < /tmp/memory.sql
```

#### Issue 4: High Memory Usage

**Symptoms:**
- Server using >500MB RAM
- System becomes slow

**Diagnosis:**
```bash
# Check memory usage
ps aux | grep flow-q-mcp

# Detailed analysis
node --inspect dist/server.js
# Open chrome://inspect and take heap snapshot
```

**Solutions:**

1. **Enable database vacuuming**
```typescript
// Add to maintenance task
async function maintenance() {
  const db = new Database('.flow-q/memory.db');
  db.exec('VACUUM');
  db.close();
}

// Run weekly
setInterval(maintenance, 7 * 24 * 60 * 60 * 1000);
```

2. **Implement cache limits**
```typescript
// Limit cache size
const cache = new LRU({
  max: 500,  // Reduce from 1000
  maxSize: 50 * 1024 * 1024,  // 50MB max
  sizeCalculation: (value) => JSON.stringify(value).length
});
```

3. **Add memory cleanup**
```typescript
// Force GC periodically
if (global.gc) {
  setInterval(() => {
    global.gc();
  }, 5 * 60 * 1000);  // Every 5 minutes
}
```

#### Issue 5: Slow Tool Calls

**Symptoms:**
- Tool calls take >5 seconds
- Q shows "Tool is taking longer than expected"

**Diagnosis:**
```bash
# Enable performance logging
LOG_LEVEL=debug node dist/server.js

# Check tool latency
curl http://localhost:3000/metrics | grep tool_latency
```

**Solutions:**

1. **Add database indexes**
```sql
CREATE INDEX idx_memories_namespace_key ON memories(namespace, key);
CREATE INDEX idx_decisions_created ON decisions(created_at DESC);
```

2. **Enable caching**
```typescript
// Cache frequent queries
const queryCache = new LRU({ max: 100, ttl: 60000 });

async function cachedQuery(key: string, fn: () => Promise<any>) {
  let result = queryCache.get(key);
  if (!result) {
    result = await fn();
    queryCache.set(key, result);
  }
  return result;
}
```

3. **Use batch operations**
```typescript
// Instead of multiple single calls
for (const item of items) {
  await memory.upsert(item);  // Slow
}

// Use batch
await memory.batchUpsert(items);  // Fast
```

### Debug Mode

Enable comprehensive debugging:

```bash
# Environment variables
export DEBUG=mcp:*
export LOG_LEVEL=debug
export MCP_TRACE=1

# Start server with debugging
node --inspect=0.0.0.0:9229 dist/server.js

# Connect Chrome DevTools
chrome://inspect
```

### Support Resources

**Documentation:**
- AWS Q Developer: https://docs.aws.amazon.com/amazonq/
- MCP Protocol: https://modelcontextprotocol.io/
- Claude Flow: https://github.com/ruvnet/claude-flow

**Community:**
- Q Developer Discord: [link]
- MCP GitHub Discussions: https://github.com/modelcontextprotocol/discussions
- Claude Flow Issues: https://github.com/ruvnet/claude-flow/issues

**Enterprise Support:**
- AWS Support: https://aws.amazon.com/contact-us/
- Slack: #flow-q-migration (internal)

---

## Appendix

### A. Complete File Structure

```
flow-q-mcp/
├── src/
│   ├── server.ts                 # Main server entry
│   ├── server-http.ts            # HTTP transport server
│   ├── tools/
│   │   ├── repo-info.ts
│   │   ├── code-search.ts
│   │   ├── patch-apply.ts
│   │   ├── tests-run.ts
│   │   ├── git-ops.ts
│   │   ├── memory.ts
│   │   ├── workflows.ts
│   │   └── index.ts
│   ├── resources/
│   │   ├── session.ts
│   │   ├── memory.ts
│   │   └── index.ts
│   ├── prompts/
│   │   ├── sparc.ts
│   │   └── index.ts
│   ├── state/
│   │   ├── session-manager.ts
│   │   ├── memory-manager.ts
│   │   └── index.ts
│   ├── auth/
│   │   ├── oauth.ts
│   │   └── jwt.ts
│   ├── monitoring/
│   │   ├── metrics.ts
│   │   ├── health-check.ts
│   │   └── dashboard.ts
│   ├── cache/
│   │   └── manager.ts
│   ├── database/
│   │   ├── pool.ts
│   │   └── migrations.ts
│   ├── types/
│   │   └── index.ts
│   └── utils/
│       ├── validation.ts
│       ├── errors.ts
│       └── helpers.ts
├── tests/
│   ├── unit/
│   │   ├── tools/
│   │   ├── state/
│   │   └── utils/
│   ├── integration/
│   │   ├── workflow.test.ts
│   │   └── memory.test.ts
│   ├── performance/
│   │   └── load-test.ts
│   └── inspector-test.sh
├── docs/
│   ├── MIGRATION_GUIDE.md (this file)
│   ├── API.md
│   ├── DEPLOYMENT.md
│   └── TROUBLESHOOTING.md
├── scripts/
│   ├── backup.sh
│   ├── import-memory.js
│   └── setup-q.sh
├── .amazonq/
│   └── default.json
├── .flow-q/
│   ├── memory.db
│   ├── logs/
│   └── backups/
├── package.json
├── tsconfig.json
├── Dockerfile
├── docker-compose.yml
└── README.md
```

### B. Environment Variables

```bash
# .env.example

# Server Configuration
NODE_ENV=production
PORT=3000
LOG_LEVEL=info

# Database
DATABASE_PATH=./.flow-q/memory.db
DATABASE_BACKUP_DIR=./.flow-q/backups

# Security (HTTP Mode)
JWT_SECRET=your-secret-key-here
JWT_EXPIRY=24h
ALLOWED_ORIGINS=https://your-domain.com

# OAuth (HTTP Mode)
OAUTH_CLIENT_ID=your-client-id
OAUTH_CLIENT_SECRET=your-client-secret
OAUTH_ISSUER=https://your-idp.com
OAUTH_CALLBACK=https://your-domain.com/oauth/callback

# Performance
MAX_CONCURRENT_TOOLS=10
TOOL_TIMEOUT=30000
CACHE_SIZE=1000
CACHE_TTL=300000

# Monitoring
METRICS_ENABLED=true
HEALTH_CHECK_INTERVAL=60000

# Features
ENABLE_VECTOR_SEARCH=false
ENABLE_NEURAL_TRAINING=false
```

### C. Quick Reference

**Essential Commands:**

```bash
# Development
npm run build          # Build TypeScript
npm run dev           # Development mode
npm run test          # Run all tests
npm run lint          # Lint code

# Testing
npx @modelcontextprotocol/inspector ./dist/server.js  # Test server
q chat                # Test with Q Developer
/tools                # List available tools
/prompts              # List available prompts

# Production
npm start             # Start STDIO server
docker-compose up     # Start HTTP server
npm run backup        # Backup database

# Monitoring
curl /health          # Health check (HTTP)
curl /metrics         # Prometheus metrics (HTTP)
tail -f .flow-q/logs/combined.log  # View logs

# Troubleshooting
npm run test:health   # Run health checks
npm run validate      # Validate configuration
npm run repair        # Repair database
```

**Tool Usage Examples:**

```typescript
// In Q Developer chat

// Repository info
"Use repo_info tool to check current branch and changes"

// Code search
"Search for all authentication-related code using code_search"

// Memory operations
"Store this decision in memory: namespace='architecture', key='database', value='PostgreSQL'"
"Search memory for database decisions"

// Git operations
"Create a branch 'feature/auth' using git_ops"
"Commit changes with message 'Add authentication' using git_ops"

// SPARC workflow
"Use sparc_specification prompt to specify user authentication feature"
"Use sparc_architecture prompt to design the auth module"

// Composed workflow
"Use implement_feature tool to add logging to the auth module with dryRun=true"
```

---

## Conclusion

This migration guide provides a complete, step-by-step path from Claude Flow to Amazon Q Developer. By following these phases, you'll:

1. ✅ Preserve core Claude Flow capabilities
2. ✅ Gain Q Developer's enterprise security features
3. ✅ Maintain developer productivity
4. ✅ Enable air-gapped deployments
5. ✅ Reduce operational complexity

**Next Steps:**

1. Review Pre-Migration Checklist
2. Set up development environment
3. Begin Phase 1 (Core MCP Server)
4. Validate at each checkpoint
5. Deploy to production

**Timeline:** 6-8 weeks from start to production

**Questions?** Contact: [your-support-channel]

---

**Version History:**
- v1.0.0 (2025-10-28): Initial comprehensive guide
- Based on PORT_TO_Q.md v1.0 and Claude Flow v2.7.15

**License:** MIT
