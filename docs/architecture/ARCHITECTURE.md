# Q Flow — Architecture Documentation

*Version 1.0 | Last Updated: 2025-10-30*

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Component Architecture](#2-component-architecture)
3. [Agent Orchestration Architecture](#3-agent-orchestration-architecture)
4. [Memory and Artifact Storage Design](#4-memory-and-artifact-storage-design)
5. [MCP Tool Registry and Runtime Architecture](#5-mcp-tool-registry-and-runtime-architecture)
6. [Security and Governance Architecture](#6-security-and-governance-architecture)
7. [Deployment Topology Options](#7-deployment-topology-options)
8. [Data Flow Patterns](#8-data-flow-patterns)
9. [Integration Points](#9-integration-points)
10. [Scalability and Performance](#10-scalability-and-performance)

---

## 1) System Overview

### 1.1 Architectural Vision

Q Flow is a multi-agent orchestration platform that coordinates specialized AI agents to perform end-to-end software development workflows. The system leverages Amazon Q Developer as its AI engine and integrates tools via the Model Context Protocol (MCP), enabling safe, governed, and scalable software development automation.

### 1.2 High-Level System Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        UI[Flow Studio Web UI]
        CLI[Q Flow CLI]
        IDE[IDE Extension]
        CHAT[Chat Integrations<br/>Teams/Slack]
    end

    subgraph "API Gateway Layer"
        API[API Gateway<br/>REST + WebSocket]
    end

    subgraph "Core Services"
        ORCH[Orchestrator Service]
        AGENT_POOL[Agent Runner Pool]
        Q_ADAPTER[Q Adapter<br/>Amazon Q Developer]

        ORCH --> AGENT_POOL
        AGENT_POOL --> Q_ADAPTER
    end

    subgraph "Tool & Integration Layer"
        TOOL_REG[Tool Registry]
        MCP_RT[MCP Runtime]
        CONNECTORS[Connectors<br/>Git/CI/Chat]

        Q_ADAPTER --> MCP_RT
        MCP_RT --> TOOL_REG
    end

    subgraph "Data & Storage Layer"
        MEMORY[Memory Service<br/>Vector + Relational]
        ARTIFACTS[Artifact Store<br/>S3/FileSystem]
        POLICY[Policy & Audit Service]
        CACHE[Cache Layer<br/>Redis]
    end

    subgraph "External Systems"
        GIT[Git Providers<br/>GitHub/GitLab]
        CI_SYS[CI/CD Systems]
        CLOUD[Cloud Services<br/>AWS APIs]
    end

    UI --> API
    CLI --> API
    IDE --> API
    CHAT --> API

    API --> ORCH

    ORCH --> MEMORY
    ORCH --> ARTIFACTS
    ORCH --> POLICY
    ORCH --> CACHE

    AGENT_POOL --> MEMORY
    AGENT_POOL --> ARTIFACTS

    CONNECTORS --> GIT
    CONNECTORS --> CI_SYS
    Q_ADAPTER --> CLOUD

    POLICY --> TOOL_REG
```

### 1.3 Core Design Principles

1. **Agent Specialization**: Dedicated agents for planning, coding, testing, reviewing, documentation, and transformation
2. **Parallel Execution**: Concurrent agent workflows with intelligent dependency management
3. **Persistent Memory**: Hybrid vector and relational storage for context retention across sessions
4. **Governed Tooling**: Policy-driven access control for all tool invocations via MCP
5. **Artifact Immutability**: Versioned, content-addressable storage for all outputs
6. **Observability**: Complete audit trails and real-time execution visibility
7. **Extensibility**: Plugin architecture for custom nodes, tools, and policies

---

## 2) Component Architecture

### 2.1 Core Components

#### 2.1.1 Flow Studio (Web UI)

**Technology Stack**: React/TypeScript SPA

**Responsibilities**:
- Visual graph editing with drag-and-drop node placement
- Real-time execution monitoring and log streaming
- Memory browser and artifact viewer
- Run history and replay capabilities
- Chat interface for natural language flow creation

**Key Panels**:
- **Graph Canvas**: Node graph editor with zoom/pan, connection routing
- **Chat Console**: Natural language interface for flow creation and modification
- **Console Output**: Streaming logs from agent executions
- **Artifacts Browser**: Versioned file diffs, reports, and outputs
- **Memory Explorer**: Semantic search over project context
- **Run Dashboard**: Execution history, metrics, and status

**Communication**: WebSocket for real-time updates, REST API for CRUD operations

#### 2.1.2 Orchestrator Service

**Technology**: Node.js/TypeScript or Go (for performance)

**Responsibilities**:
- Flow execution planning and scheduling
- Task decomposition from node graphs
- Agent lifecycle management
- Result aggregation and artifact collection
- State persistence and recovery
- Retry logic and error handling

**Key Operations**:
```typescript
interface Orchestrator {
  // Flow execution
  executeFlow(flowId: string, inputs: FlowInputs): Promise<RunResult>

  // Task scheduling
  scheduleNodes(nodes: Node[], edges: Edge[]): ExecutionPlan

  // Agent coordination
  assignAgentToTask(task: Task): Promise<AgentAssignment>

  // Result handling
  aggregateResults(taskResults: TaskResult[]): AggregatedResult

  // State management
  persistRunState(runId: string, state: RunState): Promise<void>
  resumeRun(runId: string): Promise<RunResult>
}
```

**State Machine**:
```mermaid
stateDiagram-v2
    [*] --> Queued
    Queued --> Planning: Start Execution
    Planning --> Scheduled: Tasks Decomposed
    Scheduled --> Running: Agents Assigned
    Running --> Running: Node Executing
    Running --> Aggregating: All Nodes Complete
    Running --> Failed: Node Failed
    Running --> Paused: User Pause
    Paused --> Running: Resume
    Aggregating --> Completed: Success
    Failed --> [*]
    Completed --> [*]
```

#### 2.1.3 Agent Runner Pool

**Technology**: Containerized worker processes (Docker/Kubernetes)

**Responsibilities**:
- Spawn and manage isolated agent processes
- Resource allocation and quota enforcement
- Health monitoring and auto-recovery
- Log collection and streaming
- Execution sandboxing

**Agent Process Model**:
```mermaid
graph LR
    POOL[Agent Pool Manager]

    subgraph "Agent Instance 1"
        A1[Agent Process]
        Q1[Q Adapter Session]
        W1[Workspace Volume]
    end

    subgraph "Agent Instance 2"
        A2[Agent Process]
        Q2[Q Adapter Session]
        W2[Workspace Volume]
    end

    subgraph "Agent Instance N"
        AN[Agent Process]
        QN[Q Adapter Session]
        WN[Workspace Volume]
    end

    POOL --> A1
    POOL --> A2
    POOL --> AN

    A1 --> Q1
    A2 --> Q2
    AN --> QN

    Q1 --> W1
    Q2 --> W2
    QN --> WN
```

**Pool Configuration**:
```json
{
  "pool": {
    "minWorkers": 5,
    "maxWorkers": 50,
    "scaleUpThreshold": 0.8,
    "scaleDownThreshold": 0.3,
    "workerTimeout": 1800000,
    "healthCheckInterval": 30000
  },
  "isolation": {
    "networkMode": "restricted",
    "volumeMounts": ["workspace", "tools"],
    "cpuLimit": "2",
    "memoryLimit": "4Gi"
  }
}
```

#### 2.1.4 Q Adapter (Amazon Q Developer Integration)

**Responsibilities**:
- Headless Q CLI session management
- Custom agent configuration generation
- MCP server registration and management
- Tool permission enforcement
- Context injection and result extraction

**Interface Definition**:
```typescript
interface QAdapter {
  // Session management
  createSession(agentPreset: AgentPreset): Promise<QSession>
  destroySession(sessionId: string): Promise<void>

  // Custom agent configuration
  generateAgentConfig(nodeType: NodeType, policies: Policy[]): AgentConfig

  // MCP integration
  registerMCPServer(server: MCPServerConfig): Promise<void>
  listMCPTools(): Promise<Tool[]>

  // Execution
  executePrompt(
    sessionId: string,
    prompt: string,
    context: Context
  ): Promise<ExecutionResult>

  // Streaming
  streamOutput(sessionId: string): AsyncIterator<OutputChunk>
}
```

**CLI Command Templates**:
```bash
# Single-turn execution
q chat --no-interactive \
  --agent /tmp/agent-config.json \
  --trust-tools=fs_read,@git/repo_status \
  "Generate unit tests for checkout.ts"

# MCP server registration
q mcp add \
  --name git \
  --command git-mcp-server \
  --scope workspace

# Multi-turn session (via PTY)
q chat --agent /tmp/agent-config.json < prompts.txt
```

#### 2.1.5 Tool Registry

**Responsibilities**:
- Catalog of available tools (built-in and MCP)
- Tool metadata and capability descriptions
- Version management for tool definitions
- Trust level configuration per tool
- Usage analytics and rate limiting

**Tool Definition Schema**:
```json
{
  "toolId": "fs_write",
  "type": "builtin",
  "category": "filesystem",
  "description": "Write content to files within allowed paths",
  "trustLevel": "requires-approval",
  "permissions": {
    "allowedPaths": ["./src/**", "./tests/**"],
    "deniedPaths": [".env", "credentials/**"],
    "maxFileSize": "10MB"
  },
  "rateLimit": {
    "maxCallsPerMinute": 100,
    "maxBytesPerMinute": "50MB"
  },
  "versions": [
    {"version": "1.0", "deprecated": false}
  ]
}
```

#### 2.1.6 MCP Runtime

**Responsibilities**:
- MCP server lifecycle management
- Tool invocation routing
- Request/response serialization
- Error handling and retries
- Performance monitoring

**Architecture**:
```mermaid
graph TB
    AGENT[Agent Process]
    RT[MCP Runtime]

    subgraph "MCP Servers"
        GIT[Git MCP Server]
        HTTP[HTTP MCP Server]
        DB[Database MCP Server]
        CUSTOM[Custom MCP Server]
    end

    AGENT --> |Tool Call Request| RT
    RT --> |Route by Tool Name| GIT
    RT --> |Route by Tool Name| HTTP
    RT --> |Route by Tool Name| DB
    RT --> |Route by Tool Name| CUSTOM

    GIT --> |Response| RT
    HTTP --> |Response| RT
    DB --> |Response| RT
    CUSTOM --> |Response| RT

    RT --> |Tool Call Result| AGENT
```

#### 2.1.7 Memory Service

**Responsibilities**:
- Semantic search over project context
- Exact match queries for structured data
- Namespace isolation for multi-project support
- Vector embedding generation and indexing
- Context relevance scoring

**Storage Architecture**: See [Section 4](#4-memory-and-artifact-storage-design)

#### 2.1.8 Artifact Store

**Responsibilities**:
- Versioned storage of all outputs
- Content-addressable layout for deduplication
- Diff/patch generation and application
- Checksum verification for immutability
- Efficient retrieval and streaming

**Storage Architecture**: See [Section 4](#4-memory-and-artifact-storage-design)

#### 2.1.9 Policy & Audit Service

**Responsibilities**:
- Policy enforcement for tool access
- Approval workflow orchestration
- Audit log generation and storage
- Compliance reporting
- Threat detection and alerting

**Security Architecture**: See [Section 6](#6-security-and-governance-architecture)

#### 2.1.10 Connectors

**Responsibilities**:
- Git provider integration (GitHub, GitLab, Bitbucket)
- CI/CD system webhooks and status updates
- Chat platform message handling (Slack, Teams)
- Ticketing system integration (Jira, Linear)
- Cloud service SDKs (AWS, Azure, GCP)

**Connector Interface**:
```typescript
interface Connector {
  // Lifecycle
  initialize(config: ConnectorConfig): Promise<void>
  shutdown(): Promise<void>

  // Git operations
  createBranch(repo: string, branch: string): Promise<void>
  openPullRequest(pr: PullRequestSpec): Promise<PRResult>
  commentOnPR(prId: string, comment: string): Promise<void>

  // CI operations
  triggerBuild(pipeline: string, params: object): Promise<BuildResult>
  getBuildStatus(buildId: string): Promise<BuildStatus>

  // Chat operations
  sendMessage(channel: string, message: string): Promise<void>
  handleCommand(command: ChatCommand): Promise<void>
}
```

---

## 3) Agent Orchestration Architecture

### 3.1 Agent Types and Specializations

Q Flow employs specialized agents optimized for specific development tasks:

```mermaid
graph LR
    subgraph "Agent Specializations"
        PLANNER[Planner Agent<br/>Task Decomposition]
        CODER[Coder Agent<br/>Implementation]
        TESTER[Tester Agent<br/>Test Generation]
        REVIEWER[Reviewer Agent<br/>Code Review]
        WRITER[Writer Agent<br/>Documentation]
        TRANSFORMER[Transformer Agent<br/>Migrations/Upgrades]
        DEVOPS[DevOps Agent<br/>Deploy/Ops]
    end

    PLANNER --> |Plan| CODER
    CODER --> |Code| TESTER
    TESTER --> |Test Results| REVIEWER
    REVIEWER --> |Findings| CODER
    CODER --> |Code| WRITER
    CODER --> |Refactor| TRANSFORMER
    REVIEWER --> |Approved| DEVOPS
```

### 3.2 Agent Configuration Schema

Each agent type has a custom configuration defining its capabilities and constraints:

```json
{
  "agentId": "planner-v1",
  "name": "Planner Agent",
  "description": "Breaks down high-level goals into actionable tasks",
  "model": "q-developer-default",
  "systemPrompt": "You are a software planning agent...",
  "tools": [
    "fs_read",
    "@git/repo_status",
    "@git/log",
    "memory_search"
  ],
  "allowedTools": [
    "fs_read",
    "@git/repo_status",
    "@git/log",
    "memory_search"
  ],
  "toolsSettings": {
    "fs_read": {
      "allowedPaths": ["**/*.md", "**/*.json", "src/**"],
      "deniedPaths": [".env", "secrets/**"]
    }
  },
  "resources": [
    {
      "type": "file",
      "pattern": "README.md"
    },
    {
      "type": "memory",
      "namespace": "project-context"
    }
  ],
  "hooks": {
    "agentSpawn": "inject_project_context",
    "userPromptSubmit": "enhance_with_memory"
  },
  "constraints": {
    "maxTokens": 4096,
    "temperature": 0.7,
    "timeout": 300000
  }
}
```

### 3.3 Agent Interaction Patterns

#### 3.3.1 Sequential Execution

Linear workflow where agents execute in dependency order:

```mermaid
sequenceDiagram
    participant O as Orchestrator
    participant P as Planner
    participant C as Coder
    participant T as Tester
    participant R as Reviewer

    O->>P: Execute Plan Node
    activate P
    P->>P: Analyze Requirements
    P->>P: Decompose Tasks
    P-->>O: Return Plan
    deactivate P

    O->>C: Execute Code Node (with Plan)
    activate C
    C->>C: Implement Features
    C->>C: Generate Diffs
    C-->>O: Return Code Changes
    deactivate C

    O->>T: Execute Test Node (with Code)
    activate T
    T->>T: Generate Tests
    T->>T: Run Test Suite
    T-->>O: Return Test Results
    deactivate T

    O->>R: Execute Review Node (with Code + Tests)
    activate R
    R->>R: Analyze Code Quality
    R->>R: Check Security
    R-->>O: Return Review Findings
    deactivate R
```

#### 3.3.2 Parallel Execution

Independent agents executing concurrently:

```mermaid
graph TB
    START[Flow Start] --> PLAN[Plan Node]
    PLAN --> BRANCH{Branch}

    BRANCH --> |Feature A| CODE_A[Code Node A]
    BRANCH --> |Feature B| CODE_B[Code Node B]
    BRANCH --> |Docs| DOC[Document Node]

    CODE_A --> TEST_A[Test Node A]
    CODE_B --> TEST_B[Test Node B]

    TEST_A --> JOIN{Join}
    TEST_B --> JOIN
    DOC --> JOIN

    JOIN --> REVIEW[Review All]
    REVIEW --> END[Flow Complete]
```

**Orchestrator Logic**:
```typescript
async function executeParallelNodes(
  nodes: Node[],
  context: ExecutionContext
): Promise<NodeResult[]> {
  const independentGroups = analyzeNodeDependencies(nodes)
  const results: NodeResult[] = []

  for (const group of independentGroups) {
    // Execute all nodes in group concurrently
    const groupResults = await Promise.allSettled(
      group.map(node => executeNode(node, context))
    )
    results.push(...groupResults)

    // Check for failures before continuing
    if (groupResults.some(r => r.status === 'rejected')) {
      throw new ExecutionError('Parallel group failed', groupResults)
    }

    // Update shared context with outputs
    updateExecutionContext(context, groupResults)
  }

  return results
}
```

#### 3.3.3 Iterative Refinement

Agent feedback loops for quality improvement:

```mermaid
sequenceDiagram
    participant O as Orchestrator
    participant C as Coder
    participant T as Tester
    participant R as Reviewer

    loop Until Tests Pass & Review Approves
        O->>C: Implement/Fix
        C-->>O: Code Changes

        O->>T: Run Tests
        T-->>O: Test Results

        alt Tests Failed
            O->>C: Fix Test Failures
        else Tests Passed
            O->>R: Review Code
            R-->>O: Review Findings

            alt Review Issues Found
                O->>C: Address Review Comments
            else Review Approved
                O-->>O: Exit Loop
            end
        end
    end
```

#### 3.3.4 Decision-Based Routing

Dynamic flow routing based on agent outputs:

```mermaid
graph TB
    START[Start] --> REVIEW[Review Node]

    REVIEW --> DECISION{Decision Node:<br/>Review Score}

    DECISION --> |Score >= 8| APPROVE[Approved Branch]
    DECISION --> |5 <= Score < 8| REFACTOR[Refactor Branch]
    DECISION --> |Score < 5| REJECT[Reject Branch]

    APPROVE --> DEPLOY[Deploy Node]
    REFACTOR --> CODER[Coder Node]
    CODER --> REVIEW
    REJECT --> NOTIFY[Notify User]

    DEPLOY --> END[End]
    NOTIFY --> END
```

### 3.4 Agent Memory and Context

#### 3.4.1 Context Injection

Agents receive relevant context at spawn time:

```typescript
interface AgentContext {
  // Project context
  projectId: string
  repository: RepositoryInfo
  branch: string

  // Execution context
  runId: string
  nodeId: string
  parentNodes: NodeResult[]

  // Memory context
  relevantMemories: Memory[]
  artifacts: Artifact[]

  // User context
  userId: string
  userPreferences: Preferences

  // Constraints
  policies: Policy[]
  quotas: ResourceQuota
}
```

#### 3.4.2 Memory Augmentation Hook

Dynamic memory retrieval during execution:

```typescript
// Hook: userPromptSubmit
async function enhanceWithMemory(
  prompt: string,
  context: AgentContext
): Promise<string> {
  // Semantic search for relevant context
  const memories = await memoryService.search({
    query: prompt,
    namespace: context.projectId,
    limit: 10,
    threshold: 0.7
  })

  // Build augmented prompt
  const memoryContext = memories
    .map(m => `[CONTEXT] ${m.text}`)
    .join('\n')

  return `${memoryContext}\n\n${prompt}`
}
```

### 3.5 Agent Communication Protocol

Agents communicate with the orchestrator via structured messages:

```typescript
interface AgentMessage {
  type: 'log' | 'progress' | 'artifact' | 'tool_call' | 'error' | 'complete'
  timestamp: number
  data: any
}

// Examples
const logMessage: AgentMessage = {
  type: 'log',
  timestamp: Date.now(),
  data: { level: 'info', message: 'Starting code generation...' }
}

const artifactMessage: AgentMessage = {
  type: 'artifact',
  timestamp: Date.now(),
  data: {
    artifactType: 'diff',
    path: 'src/checkout.ts',
    content: '...',
    metadata: { linesAdded: 45, linesRemoved: 12 }
  }
}

const completeMessage: AgentMessage = {
  type: 'complete',
  timestamp: Date.now(),
  data: {
    status: 'success',
    summary: 'Generated 3 test cases with 95% coverage',
    artifacts: ['test-report.xml', 'coverage.json']
  }
}
```

---

## 4) Memory and Artifact Storage Design

### 4.1 Memory Service Architecture

The Memory Service provides hybrid storage combining vector embeddings for semantic search with relational data for structured queries.

#### 4.1.1 Storage Components

```mermaid
graph TB
    subgraph "Memory Service"
        API[Memory API]
        EMB[Embedding Generator]

        subgraph "Vector Store"
            HNSW[HNSW Index<br/>FAISS/Qdrant]
            VEC_META[Vector Metadata]
        end

        subgraph "Relational Store"
            PG[PostgreSQL]
            TABLES[Tables:<br/>memories, tags,<br/>namespaces, relations]
        end
    end

    CLIENT[Agent/Orchestrator] --> API
    API --> EMB
    EMB --> HNSW
    API --> PG
    HNSW --> VEC_META
    VEC_META --> PG
```

#### 4.1.2 Memory Data Model

**PostgreSQL Schema**:
```sql
-- Memories table
CREATE TABLE memories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    namespace VARCHAR(255) NOT NULL,
    text TEXT NOT NULL,
    vector_id VARCHAR(255) UNIQUE NOT NULL,
    embedding_model VARCHAR(100) NOT NULL,
    metadata JSONB DEFAULT '{}',
    source_type VARCHAR(50), -- 'node', 'user', 'system'
    source_id VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    INDEX idx_namespace (namespace),
    INDEX idx_source (source_type, source_id),
    INDEX idx_metadata (metadata) USING GIN
);

-- Tags table
CREATE TABLE memory_tags (
    memory_id UUID REFERENCES memories(id) ON DELETE CASCADE,
    tag VARCHAR(100) NOT NULL,
    PRIMARY KEY (memory_id, tag),
    INDEX idx_tag (tag)
);

-- Namespaces table (project isolation)
CREATE TABLE namespaces (
    id VARCHAR(255) PRIMARY KEY,
    project_id VARCHAR(255) NOT NULL,
    description TEXT,
    config JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    INDEX idx_project (project_id)
);

-- Memory relations (for graph traversal)
CREATE TABLE memory_relations (
    from_memory_id UUID REFERENCES memories(id) ON DELETE CASCADE,
    to_memory_id UUID REFERENCES memories(id) ON DELETE CASCADE,
    relation_type VARCHAR(50) NOT NULL, -- 'implements', 'references', 'supersedes'
    metadata JSONB DEFAULT '{}',
    PRIMARY KEY (from_memory_id, to_memory_id, relation_type)
);
```

**Vector Store Layout**:
```python
# FAISS/Qdrant structure
{
  "collections": {
    "namespace_1": {
      "vectors": [...],  # High-dimensional embeddings
      "metadata": {
        "vector_id_1": {
          "memory_id": "uuid",
          "created_at": "timestamp",
          "source": "node_id"
        }
      }
    }
  }
}
```

#### 4.1.3 Memory Operations

**Write Operation**:
```typescript
async function writeMemory(
  memory: MemoryInput
): Promise<Memory> {
  // 1. Generate embedding
  const embedding = await embeddingService.generate(memory.text)

  // 2. Insert into vector store
  const vectorId = await vectorStore.insert({
    namespace: memory.namespace,
    vector: embedding,
    metadata: { memoryId: memory.id }
  })

  // 3. Insert into relational store
  const result = await db.query(`
    INSERT INTO memories (namespace, text, vector_id, metadata, source_type, source_id)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `, [
    memory.namespace,
    memory.text,
    vectorId,
    memory.metadata,
    memory.sourceType,
    memory.sourceId
  ])

  // 4. Add tags
  if (memory.tags?.length) {
    await insertTags(result.id, memory.tags)
  }

  return result
}
```

**Semantic Search**:
```typescript
async function searchMemories(
  query: MemoryQuery
): Promise<Memory[]> {
  // 1. Generate query embedding
  const queryEmbedding = await embeddingService.generate(query.text)

  // 2. Vector similarity search
  const vectorResults = await vectorStore.search({
    namespace: query.namespace,
    vector: queryEmbedding,
    limit: query.limit * 2, // Over-fetch for filtering
    threshold: query.threshold
  })

  // 3. Hydrate with relational data
  const memoryIds = vectorResults.map(r => r.metadata.memoryId)
  const memories = await db.query(`
    SELECT m.*, array_agg(t.tag) as tags
    FROM memories m
    LEFT JOIN memory_tags t ON m.id = t.memory_id
    WHERE m.id = ANY($1)
    GROUP BY m.id
  `, [memoryIds])

  // 4. Apply filters and ranking
  const filtered = memories
    .filter(m => matchesFilters(m, query.filters))
    .sort((a, b) => rankByRelevance(a, b, query))
    .slice(0, query.limit)

  return filtered
}
```

**Exact Match Query**:
```typescript
async function queryMemories(
  filters: MemoryFilters
): Promise<Memory[]> {
  let sql = `
    SELECT m.*, array_agg(t.tag) as tags
    FROM memories m
    LEFT JOIN memory_tags t ON m.id = t.memory_id
    WHERE 1=1
  `
  const params: any[] = []

  if (filters.namespace) {
    params.push(filters.namespace)
    sql += ` AND m.namespace = $${params.length}`
  }

  if (filters.sourceType) {
    params.push(filters.sourceType)
    sql += ` AND m.source_type = $${params.length}`
  }

  if (filters.tags?.length) {
    params.push(filters.tags)
    sql += ` AND EXISTS (
      SELECT 1 FROM memory_tags mt
      WHERE mt.memory_id = m.id AND mt.tag = ANY($${params.length})
    )`
  }

  if (filters.metadata) {
    params.push(JSON.stringify(filters.metadata))
    sql += ` AND m.metadata @> $${params.length}::jsonb`
  }

  sql += ` GROUP BY m.id ORDER BY m.created_at DESC LIMIT $${params.length + 1}`
  params.push(filters.limit || 100)

  return db.query(sql, params)
}
```

### 4.2 Artifact Store Architecture

#### 4.2.1 Storage Strategy

**Content-Addressable Storage** using SHA-256 hashing for deduplication:

```
/artifacts
  /{hash[0:2]}           # First 2 chars of hash
    /{hash[2:4]}         # Next 2 chars
      /{hash}            # Full hash filename
        /content         # Actual file content
        /metadata.json   # Artifact metadata
```

Example:
```
/artifacts
  /a4
    /7e
      /a47e8fc2...d91f
        /content
        /metadata.json
```

#### 4.2.2 Artifact Data Model

**PostgreSQL Schema**:
```sql
-- Artifacts table
CREATE TABLE artifacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL REFERENCES runs(id),
    node_id VARCHAR(255) NOT NULL,
    artifact_type VARCHAR(50) NOT NULL, -- 'diff', 'file', 'report', 'log'
    name VARCHAR(255) NOT NULL,
    content_hash VARCHAR(64) UNIQUE NOT NULL, -- SHA-256
    size_bytes BIGINT NOT NULL,
    mime_type VARCHAR(100),
    metadata JSONB DEFAULT '{}',
    storage_backend VARCHAR(50) DEFAULT 'filesystem', -- 'filesystem', 's3'
    storage_path TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    INDEX idx_run (run_id),
    INDEX idx_type (artifact_type),
    INDEX idx_hash (content_hash)
);

-- Artifact versions (for tracking changes over time)
CREATE TABLE artifact_versions (
    artifact_id UUID REFERENCES artifacts(id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    content_hash VARCHAR(64) NOT NULL,
    size_bytes BIGINT NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (artifact_id, version)
);

-- Artifact relations (e.g., diff -> original file)
CREATE TABLE artifact_relations (
    from_artifact_id UUID REFERENCES artifacts(id) ON DELETE CASCADE,
    to_artifact_id UUID REFERENCES artifacts(id) ON DELETE CASCADE,
    relation_type VARCHAR(50) NOT NULL, -- 'based_on', 'supersedes', 'generated_from'
    PRIMARY KEY (from_artifact_id, to_artifact_id)
);
```

**Metadata Structure**:
```json
{
  "fileName": "checkout.ts",
  "filePath": "src/modules/checkout.ts",
  "diff": {
    "linesAdded": 45,
    "linesRemoved": 12,
    "hunks": 3
  },
  "language": "typescript",
  "encoding": "utf-8",
  "checksums": {
    "md5": "d41d8cd98f00b204e9800998ecf8427e",
    "sha256": "a47e8fc2...d91f"
  },
  "compression": "gzip",
  "encryption": "none"
}
```

#### 4.2.3 Artifact Operations

**Write Artifact**:
```typescript
async function writeArtifact(
  artifact: ArtifactInput
): Promise<Artifact> {
  // 1. Compute content hash
  const contentHash = computeSHA256(artifact.content)

  // 2. Check if content already exists (deduplication)
  const existing = await db.query(
    'SELECT * FROM artifacts WHERE content_hash = $1',
    [contentHash]
  )

  if (existing.length > 0) {
    // Content exists, just create new reference
    return createArtifactReference(artifact, existing[0])
  }

  // 3. Determine storage path
  const storagePath = buildStoragePath(contentHash)

  // 4. Write content to storage backend
  await storageBackend.write(storagePath, artifact.content)

  // 5. Insert metadata into database
  const result = await db.query(`
    INSERT INTO artifacts (
      run_id, node_id, artifact_type, name,
      content_hash, size_bytes, mime_type,
      metadata, storage_backend, storage_path
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *
  `, [
    artifact.runId,
    artifact.nodeId,
    artifact.type,
    artifact.name,
    contentHash,
    artifact.content.length,
    artifact.mimeType,
    artifact.metadata,
    'filesystem',
    storagePath
  ])

  return result
}
```

**Read Artifact**:
```typescript
async function readArtifact(
  artifactId: string
): Promise<ArtifactContent> {
  // 1. Get metadata from database
  const metadata = await db.query(
    'SELECT * FROM artifacts WHERE id = $1',
    [artifactId]
  )

  if (metadata.length === 0) {
    throw new NotFoundError(`Artifact ${artifactId} not found`)
  }

  // 2. Read content from storage backend
  const content = await storageBackend.read(metadata[0].storage_path)

  return {
    ...metadata[0],
    content
  }
}
```

**Diff Generation**:
```typescript
async function generateDiff(
  originalArtifactId: string,
  modifiedContent: string
): Promise<Artifact> {
  // 1. Read original content
  const original = await readArtifact(originalArtifactId)

  // 2. Generate unified diff
  const diff = generateUnifiedDiff(
    original.content,
    modifiedContent,
    { context: 3 }
  )

  // 3. Analyze diff
  const diffStats = analyzeDiff(diff)

  // 4. Write diff as artifact
  const diffArtifact = await writeArtifact({
    runId: original.runId,
    nodeId: original.nodeId,
    type: 'diff',
    name: `${original.name}.patch`,
    content: diff,
    mimeType: 'text/x-diff',
    metadata: {
      originalFile: original.name,
      ...diffStats
    }
  })

  // 5. Create relation
  await db.query(`
    INSERT INTO artifact_relations (from_artifact_id, to_artifact_id, relation_type)
    VALUES ($1, $2, 'based_on')
  `, [diffArtifact.id, originalArtifactId])

  return diffArtifact
}
```

### 4.3 Storage Backend Implementations

#### 4.3.1 Filesystem Backend

```typescript
class FilesystemStorageBackend implements StorageBackend {
  constructor(private basePath: string) {}

  async write(path: string, content: Buffer): Promise<void> {
    const fullPath = join(this.basePath, path)
    await fs.mkdir(dirname(fullPath), { recursive: true })
    await fs.writeFile(fullPath, content)
    await fs.writeFile(
      `${fullPath}/metadata.json`,
      JSON.stringify({ size: content.length, timestamp: Date.now() })
    )
  }

  async read(path: string): Promise<Buffer> {
    const fullPath = join(this.basePath, path, 'content')
    return fs.readFile(fullPath)
  }

  async delete(path: string): Promise<void> {
    const fullPath = join(this.basePath, path)
    await fs.rm(fullPath, { recursive: true })
  }
}
```

#### 4.3.2 S3 Backend

```typescript
class S3StorageBackend implements StorageBackend {
  constructor(
    private s3Client: S3Client,
    private bucket: string
  ) {}

  async write(path: string, content: Buffer): Promise<void> {
    await this.s3Client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: path,
      Body: content,
      ServerSideEncryption: 'AES256',
      Metadata: {
        timestamp: Date.now().toString()
      }
    }))
  }

  async read(path: string): Promise<Buffer> {
    const response = await this.s3Client.send(new GetObjectCommand({
      Bucket: this.bucket,
      Key: path
    }))
    return streamToBuffer(response.Body)
  }

  async delete(path: string): Promise<void> {
    await this.s3Client.send(new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: path
    }))
  }
}
```

### 4.4 Data Retention and Lifecycle

**Retention Policies**:
```typescript
interface RetentionPolicy {
  // Artifact retention
  artifacts: {
    default: '90d',
    byType: {
      'log': '30d',
      'report': '180d',
      'diff': '365d',
      'file': 'permanent'
    }
  },

  // Memory retention
  memories: {
    default: 'permanent',
    bySource: {
      'system': '180d',
      'node': 'permanent',
      'user': 'permanent'
    }
  },

  // Run history
  runs: {
    completed: '365d',
    failed: '90d',
    cancelled: '30d'
  }
}
```

**Cleanup Implementation**:
```typescript
async function cleanupExpiredArtifacts(): Promise<void> {
  const policy = await getRetentionPolicy()

  for (const [type, retention] of Object.entries(policy.artifacts.byType)) {
    const cutoffDate = calculateCutoffDate(retention)

    const expiredArtifacts = await db.query(`
      SELECT id, storage_path FROM artifacts
      WHERE artifact_type = $1
      AND created_at < $2
    `, [type, cutoffDate])

    for (const artifact of expiredArtifacts) {
      // Delete from storage
      await storageBackend.delete(artifact.storage_path)

      // Delete from database
      await db.query('DELETE FROM artifacts WHERE id = $1', [artifact.id])
    }
  }
}
```

---

## 5) MCP Tool Registry and Runtime Architecture

### 5.1 MCP Architecture Overview

The Model Context Protocol (MCP) provides a standardized way to integrate external tools and services with AI agents.

```mermaid
graph TB
    subgraph "Q Flow MCP Layer"
        REG[Tool Registry]
        RT[MCP Runtime Manager]
        POLICY[Policy Enforcer]
    end

    subgraph "MCP Servers"
        direction LR
        BUILTIN[Built-in Servers]
        CUSTOM[Custom Servers]
        EXTERNAL[External Servers]
    end

    subgraph "Tools"
        FS[Filesystem Tools]
        GIT[Git Tools]
        HTTP[HTTP Tools]
        DB[Database Tools]
        CLOUD[Cloud API Tools]
        TEST[Test Runner Tools]
    end

    AGENT[Agent Process] --> RT
    RT --> REG
    RT --> POLICY

    RT --> BUILTIN
    RT --> CUSTOM
    RT --> EXTERNAL

    BUILTIN --> FS
    BUILTIN --> GIT
    CUSTOM --> DB
    CUSTOM --> TEST
    EXTERNAL --> HTTP
    EXTERNAL --> CLOUD
```

### 5.2 Tool Registry Design

#### 5.2.1 Registry Data Model

**PostgreSQL Schema**:
```sql
-- MCP Servers
CREATE TABLE mcp_servers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    server_type VARCHAR(50) NOT NULL, -- 'builtin', 'custom', 'external'
    command TEXT NOT NULL, -- Server startup command
    args JSONB DEFAULT '[]',
    env_vars JSONB DEFAULT '{}',
    scope VARCHAR(50) DEFAULT 'workspace', -- 'global', 'workspace', 'flow'
    status VARCHAR(50) DEFAULT 'registered', -- 'registered', 'active', 'inactive', 'error'
    version VARCHAR(50),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    INDEX idx_name (name),
    INDEX idx_type (server_type),
    INDEX idx_status (status)
);

-- Tools provided by servers
CREATE TABLE mcp_tools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    server_id UUID REFERENCES mcp_servers(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) UNIQUE NOT NULL, -- e.g., '@git/repo_status'
    description TEXT,
    category VARCHAR(100),
    input_schema JSONB NOT NULL,
    output_schema JSONB,
    trust_level VARCHAR(50) DEFAULT 'requires-approval', -- 'trusted', 'requires-approval', 'blocked'
    permissions JSONB DEFAULT '{}',
    rate_limits JSONB DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    INDEX idx_server (server_id),
    INDEX idx_name (name),
    INDEX idx_full_name (full_name),
    INDEX idx_trust (trust_level)
);

-- Tool usage tracking
CREATE TABLE tool_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tool_id UUID REFERENCES mcp_tools(id),
    run_id UUID REFERENCES runs(id),
    node_id VARCHAR(255),
    agent_id VARCHAR(255),
    invocation_time TIMESTAMPTZ DEFAULT NOW(),
    duration_ms INTEGER,
    status VARCHAR(50), -- 'success', 'error', 'denied', 'timeout'
    input_size_bytes INTEGER,
    output_size_bytes INTEGER,
    error_message TEXT,
    metadata JSONB DEFAULT '{}',
    INDEX idx_tool (tool_id),
    INDEX idx_run (run_id),
    INDEX idx_time (invocation_time)
);

-- Tool permissions (what tools can access)
CREATE TABLE tool_permissions (
    tool_id UUID REFERENCES mcp_tools(id) ON DELETE CASCADE,
    permission_type VARCHAR(100) NOT NULL, -- 'path_access', 'command_exec', 'network', 'env_var'
    permission_value JSONB NOT NULL, -- e.g., {"allowedPaths": ["src/**"]}
    PRIMARY KEY (tool_id, permission_type)
);
```

#### 5.2.2 Tool Definition Format

```typescript
interface ToolDefinition {
  // Identification
  id: string
  serverId: string
  name: string
  fullName: string // @server-name/tool-name

  // Metadata
  description: string
  category: string
  version: string

  // Schema
  inputSchema: JSONSchema
  outputSchema: JSONSchema

  // Security
  trustLevel: 'trusted' | 'requires-approval' | 'blocked'
  permissions: ToolPermissions

  // Rate limiting
  rateLimits: {
    maxCallsPerMinute?: number
    maxCallsPerHour?: number
    maxInputSizeBytes?: number
    maxOutputSizeBytes?: number
  }

  // Additional metadata
  metadata: {
    tags?: string[]
    documentation?: string
    examples?: ToolExample[]
    deprecation?: {
      deprecated: boolean
      replacedBy?: string
      removalDate?: string
    }
  }
}

interface ToolPermissions {
  // Filesystem permissions
  filesystem?: {
    allowedPaths?: string[] // Glob patterns
    deniedPaths?: string[]
    readOnly?: boolean
    maxFileSize?: number
  }

  // Command execution permissions
  execution?: {
    allowedCommands?: string[]
    deniedCommands?: string[]
    allowShellExpansion?: boolean
    workingDirectory?: string
    timeout?: number
  }

  // Network permissions
  network?: {
    allowedHosts?: string[]
    deniedHosts?: string[]
    allowedPorts?: number[]
    requireHTTPS?: boolean
  }

  // Environment variables
  environment?: {
    allowedVars?: string[]
    deniedVars?: string[]
  }

  // AWS/Cloud permissions
  cloud?: {
    allowedServices?: string[]
    allowedActions?: string[]
    resourcePatterns?: string[]
  }
}
```

### 5.3 Built-in MCP Servers

#### 5.3.1 Filesystem Server

```typescript
// Server registration
{
  "name": "filesystem",
  "description": "File system operations",
  "serverType": "builtin",
  "command": "qflow-mcp-fs",
  "scope": "workspace",
  "tools": [
    {
      "name": "fs_read",
      "fullName": "@fs/read",
      "description": "Read file contents",
      "inputSchema": {
        "type": "object",
        "properties": {
          "path": { "type": "string" },
          "encoding": { "type": "string", "default": "utf-8" }
        },
        "required": ["path"]
      },
      "permissions": {
        "filesystem": {
          "allowedPaths": ["**/*"],
          "deniedPaths": [".env", "**/*.key", "**/*.pem"],
          "readOnly": true
        }
      }
    },
    {
      "name": "fs_write",
      "fullName": "@fs/write",
      "description": "Write file contents",
      "inputSchema": {
        "type": "object",
        "properties": {
          "path": { "type": "string" },
          "content": { "type": "string" },
          "encoding": { "type": "string", "default": "utf-8" }
        },
        "required": ["path", "content"]
      },
      "trustLevel": "requires-approval",
      "permissions": {
        "filesystem": {
          "allowedPaths": ["src/**", "tests/**", "docs/**"],
          "deniedPaths": [".env", "node_modules/**"],
          "maxFileSize": 10485760 // 10MB
        }
      }
    }
  ]
}
```

#### 5.3.2 Git Server

```typescript
{
  "name": "git",
  "description": "Git version control operations",
  "serverType": "builtin",
  "command": "qflow-mcp-git",
  "scope": "workspace",
  "tools": [
    {
      "name": "repo_status",
      "fullName": "@git/repo_status",
      "description": "Get repository status",
      "inputSchema": {
        "type": "object",
        "properties": {
          "path": { "type": "string" }
        }
      },
      "trustLevel": "trusted"
    },
    {
      "name": "commit",
      "fullName": "@git/commit",
      "description": "Create git commit",
      "inputSchema": {
        "type": "object",
        "properties": {
          "message": { "type": "string" },
          "files": { "type": "array", "items": { "type": "string" } }
        },
        "required": ["message"]
      },
      "trustLevel": "requires-approval",
      "permissions": {
        "execution": {
          "allowedCommands": ["git add", "git commit"],
          "timeout": 30000
        }
      }
    },
    {
      "name": "create_branch",
      "fullName": "@git/create_branch",
      "description": "Create new branch",
      "inputSchema": {
        "type": "object",
        "properties": {
          "name": { "type": "string" },
          "baseBranch": { "type": "string" }
        },
        "required": ["name"]
      },
      "trustLevel": "requires-approval"
    }
  ]
}
```

#### 5.3.3 HTTP Server

```typescript
{
  "name": "http",
  "description": "HTTP request capabilities",
  "serverType": "builtin",
  "command": "qflow-mcp-http",
  "scope": "global",
  "tools": [
    {
      "name": "fetch",
      "fullName": "@http/fetch",
      "description": "Make HTTP request",
      "inputSchema": {
        "type": "object",
        "properties": {
          "url": { "type": "string", "format": "uri" },
          "method": { "type": "string", "enum": ["GET", "POST", "PUT", "DELETE"] },
          "headers": { "type": "object" },
          "body": { "type": "string" }
        },
        "required": ["url"]
      },
      "trustLevel": "requires-approval",
      "permissions": {
        "network": {
          "deniedHosts": ["169.254.169.254"], // Block metadata endpoints
          "requireHTTPS": true
        }
      },
      "rateLimits": {
        "maxCallsPerMinute": 60,
        "maxInputSizeBytes": 1048576 // 1MB
      }
    }
  ]
}
```

### 5.4 MCP Runtime Manager

#### 5.4.1 Server Lifecycle Management

```typescript
class MCPRuntimeManager {
  private servers: Map<string, MCPServerProcess> = new Map()
  private toolRegistry: ToolRegistry

  async registerServer(config: MCPServerConfig): Promise<void> {
    // 1. Validate configuration
    validateServerConfig(config)

    // 2. Insert into registry
    await this.toolRegistry.registerServer(config)

    // 3. Start server process
    const process = await this.startServerProcess(config)
    this.servers.set(config.name, process)

    // 4. Discover and register tools
    const tools = await this.discoverTools(process)
    await this.toolRegistry.registerTools(config.name, tools)
  }

  private async startServerProcess(
    config: MCPServerConfig
  ): Promise<MCPServerProcess> {
    const process = spawn(config.command, config.args, {
      env: { ...process.env, ...config.envVars },
      stdio: ['pipe', 'pipe', 'pipe']
    })

    // Setup communication channels
    const rpc = new JSONRPCChannel(process.stdin, process.stdout)

    // Initialize server
    await rpc.request('initialize', {
      protocolVersion: '1.0',
      capabilities: ['tools', 'streaming']
    })

    return {
      name: config.name,
      process,
      rpc,
      status: 'active'
    }
  }

  private async discoverTools(
    server: MCPServerProcess
  ): Promise<ToolDefinition[]> {
    const response = await server.rpc.request('tools/list', {})
    return response.tools.map(tool => ({
      ...tool,
      fullName: `@${server.name}/${tool.name}`
    }))
  }

  async invokeTool(
    toolName: string,
    input: any,
    context: InvocationContext
  ): Promise<ToolResult> {
    // 1. Lookup tool and server
    const tool = await this.toolRegistry.getTool(toolName)
    const server = this.servers.get(tool.serverId)

    if (!server || server.status !== 'active') {
      throw new Error(`Server for tool ${toolName} not available`)
    }

    // 2. Check permissions and quotas
    await this.checkPermissions(tool, input, context)
    await this.checkRateLimits(tool, context)

    // 3. Log invocation
    const invocationId = await this.logInvocation(tool, input, context)

    try {
      // 4. Invoke tool via RPC
      const result = await server.rpc.request('tools/call', {
        name: tool.name,
        arguments: input
      })

      // 5. Log result
      await this.logResult(invocationId, result)

      return result
    } catch (error) {
      // 6. Log error
      await this.logError(invocationId, error)
      throw error
    }
  }

  async shutdownServer(serverName: string): Promise<void> {
    const server = this.servers.get(serverName)
    if (!server) return

    // Graceful shutdown
    await server.rpc.request('shutdown', {})
    server.process.kill('SIGTERM')

    // Wait for exit
    await new Promise(resolve => {
      server.process.on('exit', resolve)
      setTimeout(() => server.process.kill('SIGKILL'), 5000)
    })

    this.servers.delete(serverName)
  }
}
```

#### 5.4.2 Tool Invocation Flow

```mermaid
sequenceDiagram
    participant A as Agent
    participant RT as MCP Runtime
    participant PE as Policy Enforcer
    participant TR as Tool Registry
    participant S as MCP Server
    participant T as Tool

    A->>RT: Invoke Tool Request
    RT->>TR: Lookup Tool Definition
    TR-->>RT: Tool Metadata

    RT->>PE: Check Permissions
    PE->>PE: Validate against policies

    alt Permission Denied
        PE-->>RT: Access Denied
        RT-->>A: Error: Permission Denied
    else Permission Granted
        PE-->>RT: Access Granted

        RT->>PE: Check Rate Limits
        PE->>PE: Validate quotas

        alt Rate Limit Exceeded
            PE-->>RT: Rate Limited
            RT-->>A: Error: Rate Limited
        else Within Limits
            PE-->>RT: OK

            RT->>RT: Log Invocation
            RT->>S: RPC: tools/call
            S->>T: Execute Tool
            T-->>S: Result
            S-->>RT: Tool Result
            RT->>RT: Log Result
            RT-->>A: Return Result
        end
    end
```

### 5.5 Custom MCP Server Development

#### 5.5.1 Server Template

```typescript
// custom-server.ts
import { MCPServer, Tool } from '@qflow/mcp-sdk'

class CustomMCPServer extends MCPServer {
  constructor() {
    super({
      name: 'custom-tools',
      version: '1.0.0',
      description: 'Custom domain-specific tools'
    })

    this.registerTools([
      this.createDatabaseQueryTool(),
      this.createReportGeneratorTool()
    ])
  }

  private createDatabaseQueryTool(): Tool {
    return {
      name: 'db_query',
      description: 'Execute database query',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string' },
          params: { type: 'array' }
        },
        required: ['query']
      },
      handler: async (input) => {
        // Validate query
        if (!this.isSafeQuery(input.query)) {
          throw new Error('Unsafe query detected')
        }

        // Execute query
        const result = await this.dbClient.query(
          input.query,
          input.params
        )

        return {
          rows: result.rows,
          rowCount: result.rowCount
        }
      }
    }
  }

  private createReportGeneratorTool(): Tool {
    return {
      name: 'generate_report',
      description: 'Generate custom report',
      inputSchema: {
        type: 'object',
        properties: {
          reportType: { type: 'string', enum: ['summary', 'detailed'] },
          dateRange: {
            type: 'object',
            properties: {
              start: { type: 'string', format: 'date' },
              end: { type: 'string', format: 'date' }
            }
          }
        },
        required: ['reportType']
      },
      handler: async (input) => {
        const data = await this.fetchReportData(input)
        const report = await this.formatReport(data, input.reportType)

        return {
          format: 'markdown',
          content: report
        }
      }
    }
  }
}

// Start server
const server = new CustomMCPServer()
server.start()
```

#### 5.5.2 Server Registration

```bash
# Register custom server with Q Flow
qflow mcp register \
  --name custom-tools \
  --command "node /path/to/custom-server.js" \
  --scope workspace \
  --env DB_CONNECTION_STRING=postgresql://... \
  --trust-level requires-approval
```

### 5.6 Tool Permission Enforcement

```typescript
class PolicyEnforcer {
  async checkToolPermissions(
    tool: ToolDefinition,
    input: any,
    context: InvocationContext
  ): Promise<PermissionCheckResult> {
    const violations: string[] = []

    // Check filesystem permissions
    if (tool.permissions.filesystem) {
      const fsViolations = await this.checkFilesystemPermissions(
        tool.permissions.filesystem,
        input
      )
      violations.push(...fsViolations)
    }

    // Check execution permissions
    if (tool.permissions.execution) {
      const execViolations = await this.checkExecutionPermissions(
        tool.permissions.execution,
        input
      )
      violations.push(...execViolations)
    }

    // Check network permissions
    if (tool.permissions.network) {
      const netViolations = await this.checkNetworkPermissions(
        tool.permissions.network,
        input
      )
      violations.push(...netViolations)
    }

    if (violations.length > 0) {
      return {
        allowed: false,
        violations
      }
    }

    return { allowed: true }
  }

  private async checkFilesystemPermissions(
    perms: FilesystemPermissions,
    input: any
  ): Promise<string[]> {
    const violations: string[] = []
    const path = input.path

    if (!path) return violations

    // Check allowed paths
    if (perms.allowedPaths) {
      const matched = perms.allowedPaths.some(pattern =>
        minimatch(path, pattern)
      )
      if (!matched) {
        violations.push(`Path ${path} not in allowed paths`)
      }
    }

    // Check denied paths
    if (perms.deniedPaths) {
      const matched = perms.deniedPaths.some(pattern =>
        minimatch(path, pattern)
      )
      if (matched) {
        violations.push(`Path ${path} is denied`)
      }
    }

    // Check file size
    if (perms.maxFileSize && input.content) {
      const size = Buffer.byteLength(input.content)
      if (size > perms.maxFileSize) {
        violations.push(
          `File size ${size} exceeds max ${perms.maxFileSize}`
        )
      }
    }

    return violations
  }
}
```

---

## 6) Security and Governance Architecture

### 6.1 Security Principles

1. **Default Deny**: All tool access requires explicit permission grants
2. **Least Privilege**: Agents receive minimal permissions necessary for their task
3. **Defense in Depth**: Multiple layers of security controls
4. **Audit Everything**: Complete immutable audit trail of all actions
5. **Trust Verification**: Explicit trust decisions for potentially dangerous operations
6. **Isolation**: Agent processes run in sandboxed environments

### 6.2 Security Architecture Diagram

```mermaid
graph TB
    subgraph "Entry Points"
        UI[Web UI]
        CLI[CLI]
        API[API]
    end

    subgraph "Authentication & Authorization"
        AUTH[Auth Service]
        IAM[IAM Identity Center<br/>Builder ID]
        RBAC[RBAC Engine]
    end

    subgraph "Policy Layer"
        POLICY[Policy Service]
        TOOLS[Tool Trust Lists]
        PATHS[Path Allow Lists]
        CMDS[Command Filters]
        SERVICES[Service Scopes]
    end

    subgraph "Execution Layer"
        ORCH[Orchestrator]
        AGENTS[Agent Pool]
        SANDBOX[Sandbox Runtime]
    end

    subgraph "Audit & Monitoring"
        AUDIT[Audit Logger]
        THREAT[Threat Detection]
        ALERTS[Alert Manager]
    end

    UI --> AUTH
    CLI --> AUTH
    API --> AUTH

    AUTH --> IAM
    AUTH --> RBAC

    RBAC --> POLICY

    POLICY --> TOOLS
    POLICY --> PATHS
    POLICY --> CMDS
    POLICY --> SERVICES

    ORCH --> POLICY
    AGENTS --> POLICY

    POLICY --> SANDBOX
    SANDBOX --> AUDIT

    AUDIT --> THREAT
    THREAT --> ALERTS
```

### 6.3 Authentication and Authorization

#### 6.3.1 Identity Options

**AWS Builder ID (Free Tier)**:
- Individual developer accounts
- OAuth-based authentication
- Suitable for personal projects and small teams

**IAM Identity Center (Pro Tier)**:
- Enterprise SSO integration
- Organization-wide access management
- Fine-grained permissions
- Audit and compliance features

**Service Accounts**:
- Headless runner authentication
- IAM roles for server-side execution
- Scoped to specific projects or flows

#### 6.3.2 RBAC Model

```typescript
// Roles
enum Role {
  ADMIN = 'admin',             // Full system access
  PROJECT_OWNER = 'project_owner',  // Project management
  DEVELOPER = 'developer',     // Create and run flows
  REVIEWER = 'reviewer',       // View and review outputs
  AUDITOR = 'auditor',         // Read-only audit access
  SERVICE = 'service'          // Automated service accounts
}

// Permissions
enum Permission {
  // Flow management
  FLOW_CREATE = 'flow:create',
  FLOW_READ = 'flow:read',
  FLOW_UPDATE = 'flow:update',
  FLOW_DELETE = 'flow:delete',
  FLOW_EXECUTE = 'flow:execute',

  // Agent management
  AGENT_SPAWN = 'agent:spawn',
  AGENT_MONITOR = 'agent:monitor',
  AGENT_KILL = 'agent:kill',

  // Tool management
  TOOL_REGISTER = 'tool:register',
  TOOL_APPROVE = 'tool:approve',
  TOOL_REVOKE = 'tool:revoke',

  // Data access
  MEMORY_READ = 'memory:read',
  MEMORY_WRITE = 'memory:write',
  ARTIFACT_READ = 'artifact:read',
  ARTIFACT_DELETE = 'artifact:delete',

  // Admin
  POLICY_MANAGE = 'policy:manage',
  USER_MANAGE = 'user:manage',
  AUDIT_READ = 'audit:read'
}

// Role-Permission mapping
const rolePermissions: Record<Role, Permission[]> = {
  [Role.ADMIN]: [/* All permissions */],
  [Role.PROJECT_OWNER]: [
    Permission.FLOW_CREATE,
    Permission.FLOW_READ,
    Permission.FLOW_UPDATE,
    Permission.FLOW_DELETE,
    Permission.FLOW_EXECUTE,
    Permission.AGENT_SPAWN,
    Permission.AGENT_MONITOR,
    Permission.TOOL_REGISTER,
    Permission.MEMORY_READ,
    Permission.MEMORY_WRITE,
    Permission.ARTIFACT_READ,
    Permission.AUDIT_READ
  ],
  [Role.DEVELOPER]: [
    Permission.FLOW_READ,
    Permission.FLOW_EXECUTE,
    Permission.AGENT_MONITOR,
    Permission.MEMORY_READ,
    Permission.MEMORY_WRITE,
    Permission.ARTIFACT_READ
  ],
  [Role.REVIEWER]: [
    Permission.FLOW_READ,
    Permission.AGENT_MONITOR,
    Permission.MEMORY_READ,
    Permission.ARTIFACT_READ
  ],
  [Role.AUDITOR]: [
    Permission.AUDIT_READ,
    Permission.FLOW_READ
  ],
  [Role.SERVICE]: [
    Permission.FLOW_EXECUTE,
    Permission.AGENT_SPAWN,
    Permission.MEMORY_READ,
    Permission.ARTIFACT_READ
  ]
}
```

### 6.4 Policy Engine

#### 6.4.1 Policy Document Structure

```typescript
interface PolicyDocument {
  version: string
  id: string
  name: string
  description: string

  // Scope
  scope: {
    projects?: string[]
    flows?: string[]
    users?: string[]
    roles?: Role[]
  }

  // Tool trust configuration
  toolTrust: {
    trustedTools: string[]  // Auto-approved tools
    deniedTools: string[]   // Blocked tools
    requireApprovalTools: string[]  // Manual approval required
  }

  // Filesystem policies
  filesystem: {
    readAllowedPaths: string[]
    readDeniedPaths: string[]
    writeAllowedPaths: string[]
    writeDeniedPaths: string[]
    maxFileSize: number
  }

  // Execution policies
  execution: {
    allowedCommands: string[]
    deniedCommands: string[]
    allowShellExpansion: boolean
    timeout: number
    maxConcurrentProcesses: number
  }

  // Network policies
  network: {
    allowedHosts: string[]
    deniedHosts: string[]
    allowedPorts: number[]
    requireHTTPS: boolean
    allowLocalhost: boolean
  }

  // Cloud service policies (AWS-specific)
  aws: {
    allowedServices: string[]
    allowedActions: string[]
    resourcePatterns: string[]
    regions: string[]
  }

  // Approval workflows
  approvals: {
    transformNodeRequiresApproval: boolean
    deployNodeRequiresApproval: boolean
    destructiveOpsRequireApproval: boolean
    approvers: string[]  // User IDs or roles
    timeout: number
  }

  // Resource quotas
  quotas: {
    maxRunsPerDay: number
    maxConcurrentRuns: number
    maxAgentsPerRun: number
    maxExecutionTimeSeconds: number
    maxStorageMB: number
  }

  // Audit requirements
  audit: {
    logLevel: 'minimal' | 'standard' | 'detailed'
    retentionDays: number
    exportDestination?: string
  }
}
```

#### 6.4.2 Policy Evaluation

```typescript
class PolicyEngine {
  async evaluateToolAccess(
    tool: ToolDefinition,
    input: any,
    context: ExecutionContext
  ): Promise<PolicyDecision> {
    // 1. Load applicable policies
    const policies = await this.loadPolicies(context)

    // 2. Check tool trust level
    const trustDecision = this.evaluateToolTrust(tool, policies)
    if (trustDecision.denied) {
      return {
        allowed: false,
        reason: 'Tool is explicitly denied',
        violations: trustDecision.violations
      }
    }

    // 3. Check permissions
    const permDecision = await this.evaluatePermissions(
      tool,
      input,
      policies
    )
    if (!permDecision.allowed) {
      return permDecision
    }

    // 4. Check quotas
    const quotaDecision = await this.evaluateQuotas(
      tool,
      context,
      policies
    )
    if (!quotaDecision.allowed) {
      return quotaDecision
    }

    // 5. Check if approval required
    const requiresApproval = this.requiresApproval(tool, policies)

    return {
      allowed: true,
      requiresApproval,
      approvers: requiresApproval ? policies[0].approvals.approvers : []
    }
  }

  private evaluateToolTrust(
    tool: ToolDefinition,
    policies: PolicyDocument[]
  ): TrustDecision {
    for (const policy of policies) {
      // Check if tool is denied
      if (policy.toolTrust.deniedTools.includes(tool.fullName)) {
        return {
          denied: true,
          violations: [`Tool ${tool.fullName} is denied by policy ${policy.id}`]
        }
      }

      // Check if tool is trusted
      if (policy.toolTrust.trustedTools.includes(tool.fullName)) {
        return { denied: false, trusted: true }
      }
    }

    // Default: not trusted, not denied
    return { denied: false, trusted: false }
  }

  private async evaluatePermissions(
    tool: ToolDefinition,
    input: any,
    policies: PolicyDocument[]
  ): Promise<PolicyDecision> {
    const violations: string[] = []

    for (const policy of policies) {
      // Check filesystem permissions
      if (input.path) {
        const fsViolation = this.checkFilesystemPolicy(
          input.path,
          tool.name.startsWith('write'),
          policy
        )
        if (fsViolation) violations.push(fsViolation)
      }

      // Check execution permissions
      if (input.command) {
        const execViolation = this.checkExecutionPolicy(
          input.command,
          policy
        )
        if (execViolation) violations.push(execViolation)
      }

      // Check network permissions
      if (input.url || input.host) {
        const netViolation = this.checkNetworkPolicy(
          input.url || input.host,
          policy
        )
        if (netViolation) violations.push(netViolation)
      }
    }

    if (violations.length > 0) {
      return {
        allowed: false,
        reason: 'Policy violations detected',
        violations
      }
    }

    return { allowed: true }
  }
}
```

### 6.5 Approval Workflows

#### 6.5.1 Approval Flow

```mermaid
sequenceDiagram
    participant A as Agent
    participant PE as Policy Engine
    participant AW as Approval Workflow
    participant U as Approver
    participant AL as Audit Log

    A->>PE: Request Tool Access
    PE->>PE: Evaluate Policies

    alt Requires Approval
        PE->>AW: Create Approval Request
        AW->>U: Notify Approver(s)

        par Wait for Approval
            U->>AW: Review Request
            U->>AW: Approve/Deny
        and Timeout Check
            AW->>AW: Monitor Timeout
        end

        alt Approved
            AW->>PE: Approval Granted
            PE->>A: Access Granted
            PE->>AL: Log Approval
        else Denied
            AW->>PE: Approval Denied
            PE->>A: Access Denied
            PE->>AL: Log Denial
        else Timeout
            AW->>PE: Approval Timeout
            PE->>A: Access Denied (Timeout)
            PE->>AL: Log Timeout
        end
    else Auto-Approved
        PE->>A: Access Granted
        PE->>AL: Log Auto-Approval
    end
```

#### 6.5.2 Approval Request Structure

```typescript
interface ApprovalRequest {
  id: string
  requestedAt: Date
  requestedBy: string  // User or agent ID

  // What is being requested
  action: {
    type: 'tool_invocation' | 'node_execution' | 'deployment'
    tool?: string
    node?: string
    description: string
  }

  // Context
  context: {
    runId: string
    flowId: string
    projectId: string
    input: any
  }

  // Approval configuration
  approvalConfig: {
    approvers: string[]  // User IDs or roles
    minApprovals: number
    timeout: number
  }

  // Status
  status: 'pending' | 'approved' | 'denied' | 'timeout'
  responses: ApprovalResponse[]

  // Audit
  expiresAt: Date
  resolvedAt?: Date
  resolvedBy?: string
}

interface ApprovalResponse {
  approverId: string
  decision: 'approve' | 'deny'
  comment?: string
  timestamp: Date
}
```

### 6.6 Sandbox Runtime

#### 6.6.1 Container Isolation

Agent processes run in isolated Docker containers:

```yaml
# Agent container configuration
apiVersion: v1
kind: Pod
metadata:
  name: agent-${AGENT_ID}
  labels:
    app: qflow-agent
    run-id: ${RUN_ID}
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 1000
    fsGroup: 1000

  containers:
  - name: agent
    image: qflow/agent-runner:latest

    # Resource limits
    resources:
      limits:
        cpu: "2"
        memory: "4Gi"
        ephemeral-storage: "10Gi"
      requests:
        cpu: "500m"
        memory: "1Gi"

    # Security context
    securityContext:
      allowPrivilegeEscalation: false
      readOnlyRootFilesystem: true
      capabilities:
        drop:
        - ALL

    # Network policy
    networkPolicy:
      enabled: true
      policyTypes:
      - Egress
      egress:
      - to:
        - podSelector:
            matchLabels:
              app: qflow-orchestrator
        ports:
        - protocol: TCP
          port: 8080
      - to:
        - podSelector:
            matchLabels:
              app: mcp-server

    # Volume mounts
    volumeMounts:
    - name: workspace
      mountPath: /workspace
    - name: tmp
      mountPath: /tmp

  volumes:
  - name: workspace
    emptyDir:
      sizeLimit: 5Gi
  - name: tmp
    emptyDir:
      sizeLimit: 1Gi
```

#### 6.6.2 seccomp and AppArmor Profiles

```json
// seccomp profile
{
  "defaultAction": "SCMP_ACT_ERRNO",
  "architectures": ["SCMP_ARCH_X86_64"],
  "syscalls": [
    {
      "names": [
        "read", "write", "open", "close", "stat", "fstat",
        "lseek", "mmap", "mprotect", "munmap", "brk",
        "rt_sigaction", "rt_sigprocmask", "rt_sigreturn",
        "ioctl", "access", "socket", "connect", "sendto",
        "recvfrom", "bind", "listen", "accept", "getpid",
        "clone", "fork", "vfork", "execve", "wait4", "kill"
      ],
      "action": "SCMP_ACT_ALLOW"
    }
  ]
}
```

### 6.7 Audit Logging

#### 6.7.1 Audit Event Types

```typescript
enum AuditEventType {
  // Authentication
  AUTH_LOGIN = 'auth.login',
  AUTH_LOGOUT = 'auth.logout',
  AUTH_FAILED = 'auth.failed',

  // Flow operations
  FLOW_CREATED = 'flow.created',
  FLOW_UPDATED = 'flow.updated',
  FLOW_DELETED = 'flow.deleted',
  FLOW_EXECUTED = 'flow.executed',

  // Agent operations
  AGENT_SPAWNED = 'agent.spawned',
  AGENT_COMPLETED = 'agent.completed',
  AGENT_FAILED = 'agent.failed',
  AGENT_KILLED = 'agent.killed',

  // Tool operations
  TOOL_INVOKED = 'tool.invoked',
  TOOL_APPROVED = 'tool.approved',
  TOOL_DENIED = 'tool.denied',
  TOOL_FAILED = 'tool.failed',

  // Data operations
  MEMORY_WRITTEN = 'memory.written',
  MEMORY_SEARCHED = 'memory.searched',
  ARTIFACT_CREATED = 'artifact.created',
  ARTIFACT_ACCESSED = 'artifact.accessed',
  ARTIFACT_DELETED = 'artifact.deleted',

  // Policy operations
  POLICY_CREATED = 'policy.created',
  POLICY_UPDATED = 'policy.updated',
  POLICY_VIOLATED = 'policy.violated',

  // Security events
  SECURITY_THREAT_DETECTED = 'security.threat_detected',
  SECURITY_ANOMALY_DETECTED = 'security.anomaly_detected'
}

interface AuditEvent {
  // Event identification
  id: string
  type: AuditEventType
  timestamp: Date

  // Actor
  actor: {
    userId: string
    role: Role
    ip: string
    userAgent?: string
  }

  // Subject (what was acted upon)
  subject: {
    type: string  // 'flow', 'agent', 'tool', etc.
    id: string
    name?: string
  }

  // Action details
  action: {
    description: string
    input?: any
    output?: any
    result: 'success' | 'failure' | 'denied'
    errorMessage?: string
  }

  // Context
  context: {
    projectId?: string
    runId?: string
    nodeId?: string
    sessionId?: string
  }

  // Security metadata
  security: {
    riskLevel: 'low' | 'medium' | 'high' | 'critical'
    policiesEvaluated: string[]
    policyViolations?: string[]
  }

  // Immutability proof
  signature?: string  // HMAC or digital signature
  previousEventHash?: string  // Chain of custody
}
```

#### 6.7.2 Audit Log Storage

```sql
-- Audit events table
CREATE TABLE audit_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(100) NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Actor
    actor_user_id VARCHAR(255) NOT NULL,
    actor_role VARCHAR(50),
    actor_ip INET,
    actor_user_agent TEXT,

    -- Subject
    subject_type VARCHAR(100) NOT NULL,
    subject_id VARCHAR(255) NOT NULL,
    subject_name VARCHAR(255),

    -- Action
    action_description TEXT NOT NULL,
    action_input JSONB,
    action_output JSONB,
    action_result VARCHAR(50) NOT NULL,
    action_error_message TEXT,

    -- Context
    context JSONB DEFAULT '{}',

    -- Security
    risk_level VARCHAR(20) NOT NULL,
    policies_evaluated TEXT[],
    policy_violations TEXT[],

    -- Immutability
    event_signature VARCHAR(255),
    previous_event_hash VARCHAR(64),

    INDEX idx_type (event_type),
    INDEX idx_timestamp (timestamp),
    INDEX idx_actor (actor_user_id),
    INDEX idx_subject (subject_type, subject_id),
    INDEX idx_result (action_result),
    INDEX idx_risk (risk_level)
);
```

### 6.8 Threat Detection

#### 6.8.1 Anomaly Detection Rules

```typescript
interface ThreatDetectionRule {
  id: string
  name: string
  description: string
  severity: 'low' | 'medium' | 'high' | 'critical'

  // Detection criteria
  pattern: {
    eventTypes?: AuditEventType[]
    conditions: ThreatCondition[]
    timeWindow?: number  // milliseconds
    threshold?: number
  }

  // Response
  response: {
    action: 'alert' | 'block' | 'kill'
    notifyUsers: string[]
    escalationDelay?: number
  }
}

// Example rules
const threatDetectionRules: ThreatDetectionRule[] = [
  {
    id: 'excessive-tool-failures',
    name: 'Excessive Tool Invocation Failures',
    description: 'Detect potential probing or misconfiguration',
    severity: 'medium',
    pattern: {
      eventTypes: [AuditEventType.TOOL_FAILED],
      conditions: [
        { field: 'action.result', operator: 'equals', value: 'failure' }
      ],
      timeWindow: 300000,  // 5 minutes
      threshold: 10
    },
    response: {
      action: 'alert',
      notifyUsers: ['security-team']
    }
  },
  {
    id: 'sensitive-path-access',
    name: 'Access to Sensitive Paths',
    description: 'Detect attempts to access credentials or secrets',
    severity: 'critical',
    pattern: {
      eventTypes: [AuditEventType.TOOL_INVOKED],
      conditions: [
        { field: 'subject.name', operator: 'matches', value: '.*(@fs/read|@fs/write).*' },
        { field: 'action.input.path', operator: 'matches', value: '.*(\.env|credentials|secrets|\.key|\.pem).*' }
      ]
    },
    response: {
      action: 'block',
      notifyUsers: ['security-team', 'project-owner']
    }
  },
  {
    id: 'unusual-command-execution',
    name: 'Unusual Command Execution Pattern',
    description: 'Detect potentially malicious shell commands',
    severity: 'high',
    pattern: {
      eventTypes: [AuditEventType.TOOL_INVOKED],
      conditions: [
        { field: 'subject.name', operator: 'equals', value: '@shell/execute' },
        { field: 'action.input.command', operator: 'matches', value: '.*(curl|wget|nc|netcat|/dev/tcp|base64|eval).*' }
      ]
    },
    response: {
      action: 'block',
      notifyUsers: ['security-team']
    }
  }
]
```

---

## 7) Deployment Topology Options

### 7.1 Single-Node Development

For local development and small-scale testing.

```mermaid
graph TB
    subgraph "Single Machine"
        UI[Web UI<br/>:3000]
        API[API Server<br/>:8080]
        ORCH[Orchestrator]
        AGENTS[Agent Pool<br/>Docker Compose]

        subgraph "Data"
            PG[(PostgreSQL)]
            REDIS[(Redis)]
            FS[Filesystem]
        end
    end

    UI --> API
    API --> ORCH
    ORCH --> AGENTS
    ORCH --> PG
    ORCH --> REDIS
    AGENTS --> FS
```

**Docker Compose Configuration**:
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15
    volumes:
      - pg-data:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: qflow
      POSTGRES_USER: qflow
      POSTGRES_PASSWORD: ${DB_PASSWORD}

  redis:
    image: redis:7-alpine
    volumes:
      - redis-data:/data

  orchestrator:
    image: qflow/orchestrator:latest
    ports:
      - "8080:8080"
    depends_on:
      - postgres
      - redis
    environment:
      DATABASE_URL: postgresql://qflow:${DB_PASSWORD}@postgres:5432/qflow
      REDIS_URL: redis://redis:6379
      AGENT_POOL_SIZE: 5

  agent-pool:
    image: qflow/agent-runner:latest
    deploy:
      replicas: 5
    volumes:
      - ./workspace:/workspace
      - /var/run/docker.sock:/var/run/docker.sock
    environment:
      ORCHESTRATOR_URL: http://orchestrator:8080

  web-ui:
    image: qflow/web-ui:latest
    ports:
      - "3000:3000"
    environment:
      API_URL: http://localhost:8080

volumes:
  pg-data:
  redis-data:
```

### 7.2 Small Team (Multi-Node)

For teams of 5-20 developers with moderate workload.

```mermaid
graph TB
    subgraph "Load Balancer"
        LB[ALB/NGINX]
    end

    subgraph "Application Tier"
        UI1[Web UI 1]
        UI2[Web UI 2]
        API1[API 1]
        API2[API 2]
        ORCH1[Orchestrator 1]
        ORCH2[Orchestrator 2]
    end

    subgraph "Worker Tier"
        AGENT1[Agent Pool 1]
        AGENT2[Agent Pool 2]
        AGENT3[Agent Pool 3]
    end

    subgraph "Data Tier"
        PG[(PostgreSQL<br/>Primary)]
        PG_REPLICA[(PostgreSQL<br/>Replica)]
        REDIS[(Redis<br/>Cluster)]
        S3[(S3/MinIO)]
        VECTOR[(Vector Store<br/>Qdrant)]
    end

    LB --> UI1
    LB --> UI2
    LB --> API1
    LB --> API2

    API1 --> ORCH1
    API2 --> ORCH2

    ORCH1 --> AGENT1
    ORCH1 --> AGENT2
    ORCH2 --> AGENT2
    ORCH2 --> AGENT3

    ORCH1 --> PG
    ORCH2 --> PG
    ORCH1 --> REDIS
    ORCH2 --> REDIS

    AGENT1 --> S3
    AGENT2 --> S3
    AGENT3 --> S3

    ORCH1 --> VECTOR
    ORCH2 --> VECTOR

    PG -.->|Replication| PG_REPLICA
```

**Kubernetes Deployment**:
```yaml
# Orchestrator deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: qflow-orchestrator
spec:
  replicas: 2
  selector:
    matchLabels:
      app: qflow-orchestrator
  template:
    metadata:
      labels:
        app: qflow-orchestrator
    spec:
      containers:
      - name: orchestrator
        image: qflow/orchestrator:latest
        ports:
        - containerPort: 8080
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: qflow-secrets
              key: database-url
        resources:
          requests:
            cpu: 1
            memory: 2Gi
          limits:
            cpu: 2
            memory: 4Gi
---
# Agent pool deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: qflow-agent-pool
spec:
  replicas: 10
  selector:
    matchLabels:
      app: qflow-agent
  template:
    metadata:
      labels:
        app: qflow-agent
    spec:
      containers:
      - name: agent
        image: qflow/agent-runner:latest
        resources:
          requests:
            cpu: 500m
            memory: 1Gi
          limits:
            cpu: 2
            memory: 4Gi
---
# Agent pool autoscaler
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: qflow-agent-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: qflow-agent-pool
  minReplicas: 5
  maxReplicas: 50
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

### 7.3 Enterprise (Kubernetes)

For large organizations with high workload and strict requirements.

```mermaid
graph TB
    subgraph "Ingress Layer"
        ING[Ingress Controller<br/>TLS Termination]
        WAF[Web Application Firewall]
    end

    subgraph "Application Namespace"
        SVC_UI[UI Service]
        SVC_API[API Service]

        UI_PODS[Web UI Pods<br/>3 replicas]
        API_PODS[API Pods<br/>3 replicas]
        ORCH_PODS[Orchestrator Pods<br/>5 replicas]
    end

    subgraph "Worker Namespace"
        AGENT_DEPLOY[Agent Deployment<br/>HPA: 10-100 replicas]
    end

    subgraph "Data Layer"
        RDS[(RDS PostgreSQL<br/>Multi-AZ)]
        ELASTICACHE[(ElastiCache Redis<br/>Cluster Mode)]
        S3[(S3 Buckets<br/>Versioning + Encryption)]
        QDRANT[(Qdrant Cloud)]
    end

    subgraph "Observability"
        PROM[Prometheus]
        GRAFANA[Grafana]
        LOKI[Loki]
        JAEGER[Jaeger]
    end

    subgraph "Security"
        VAULT[Vault]
        AUDIT[Audit Collector]
    end

    WAF --> ING
    ING --> SVC_UI
    ING --> SVC_API

    SVC_UI --> UI_PODS
    SVC_API --> API_PODS
    API_PODS --> ORCH_PODS
    ORCH_PODS --> AGENT_DEPLOY

    ORCH_PODS --> RDS
    ORCH_PODS --> ELASTICACHE
    ORCH_PODS --> QDRANT
    AGENT_DEPLOY --> S3

    ORCH_PODS --> VAULT
    AGENT_DEPLOY --> VAULT

    ORCH_PODS -.-> PROM
    AGENT_DEPLOY -.-> PROM
    ORCH_PODS -.-> LOKI
    ORCH_PODS -.-> JAEGER

    ORCH_PODS --> AUDIT
```

**Key Features**:
- **Multi-AZ Deployment**: High availability across availability zones
- **Auto-scaling**: Dynamic scaling based on workload
- **Secrets Management**: HashiCorp Vault for sensitive data
- **Observability**: Prometheus, Grafana, Loki, Jaeger
- **Security**: Network policies, pod security policies, encryption at rest and in transit
- **Disaster Recovery**: Automated backups, point-in-time recovery

### 7.4 Hybrid (Cloud + On-Premises)

For organizations with hybrid infrastructure requirements.

```mermaid
graph TB
    subgraph "Cloud (AWS/Azure/GCP)"
        CLOUD_LB[Cloud Load Balancer]
        CLOUD_UI[Web UI]
        CLOUD_API[API Gateway]
        CLOUD_ORCH[Orchestrator Cluster]
        CLOUD_S3[(Cloud Storage)]
    end

    subgraph "On-Premises Data Center"
        ONPREM_AGENTS[Agent Pool<br/>With Enterprise Tools]
        ONPREM_DB[(PostgreSQL)]
        ONPREM_REDIS[(Redis)]
        ONPREM_VECTOR[(Vector Store)]
        ONPREM_TOOLS[Enterprise MCP Servers<br/>Internal APIs, Databases]
    end

    subgraph "VPN/Direct Connect"
        VPN[Secure Tunnel]
    end

    CLOUD_LB --> CLOUD_UI
    CLOUD_LB --> CLOUD_API
    CLOUD_API --> CLOUD_ORCH

    CLOUD_ORCH <--> VPN
    VPN <--> ONPREM_AGENTS

    CLOUD_ORCH --> ONPREM_DB
    CLOUD_ORCH --> ONPREM_REDIS
    CLOUD_ORCH --> ONPREM_VECTOR

    ONPREM_AGENTS --> ONPREM_TOOLS
    ONPREM_AGENTS --> CLOUD_S3
```

**Use Cases**:
- Compliance requirements (data residency)
- Access to on-premises systems (databases, internal APIs)
- Cost optimization (utilize existing infrastructure)

---

## 8) Data Flow Patterns

### 8.1 End-to-End Flow Execution

Complete data flow from user request to completion:

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Web UI
    participant API as API Gateway
    participant O as Orchestrator
    participant M as Memory Service
    participant AP as Agent Pool
    participant Q as Q Adapter
    participant T as MCP Tools
    participant AS as Artifact Store
    participant A as Audit Logger

    U->>UI: Create & Start Flow
    UI->>API: POST /flows/{id}/execute
    API->>O: Execute Flow Request

    O->>M: Load Project Context
    M-->>O: Relevant Memories

    O->>O: Decompose Flow into Tasks
    O->>AP: Request Agent (Planner)
    AP-->>O: Agent Assigned

    O->>Q: Initialize Q Session
    Q->>Q: Load Agent Config
    Q->>M: Inject Memory Context
    Q-->>O: Session Ready

    loop For Each Node
        O->>Q: Execute Node Prompt
        Q->>T: Invoke Tools (as needed)
        T-->>Q: Tool Results
        Q->>AS: Write Artifacts
        Q->>M: Update Memory
        Q-->>O: Node Complete
        O->>A: Log Node Execution
    end

    O->>AS: Finalize Artifacts
    O->>M: Write Summary to Memory
    O->>A: Log Flow Completion

    O-->>API: Execution Complete
    API-->>UI: Flow Result
    UI-->>U: Display Results
```

### 8.2 Parallel Agent Execution

Multiple agents working concurrently:

```mermaid
graph LR
    ORCH[Orchestrator] --> TASK_QUEUE[Task Queue]

    TASK_QUEUE --> AGENT1[Agent 1: Feature A]
    TASK_QUEUE --> AGENT2[Agent 2: Feature B]
    TASK_QUEUE --> AGENT3[Agent 3: Documentation]

    AGENT1 --> MEM[Shared Memory]
    AGENT2 --> MEM
    AGENT3 --> MEM

    AGENT1 --> ART[Artifact Store]
    AGENT2 --> ART
    AGENT3 --> ART

    MEM --> SYNC[Synchronization Point]
    ART --> SYNC

    SYNC --> REVIEW[Review Agent]
```

### 8.3 Memory Query Pattern

How agents query and update memory:

```mermaid
sequenceDiagram
    participant A as Agent
    participant ME as Memory Enhancer Hook
    participant VS as Vector Store
    participant DB as PostgreSQL

    A->>ME: User Prompt
    ME->>ME: Extract Key Concepts
    ME->>VS: Semantic Search
    VS-->>ME: Similar Vectors
    ME->>DB: Hydrate with Metadata
    DB-->>ME: Full Memory Records
    ME->>ME: Rank by Relevance
    ME-->>A: Augmented Prompt

    A->>A: Generate Response
    A->>ME: Write New Memory
    ME->>ME: Generate Embedding
    ME->>VS: Store Vector
    ME->>DB: Store Metadata
    ME-->>A: Memory Stored
```

### 8.4 Artifact Version Chain

Tracking changes through artifact relations:

```mermaid
graph LR
    ORIGINAL[Original File<br/>v1] --> DIFF1[Diff 1<br/>Feature A]
    DIFF1 --> VERSION2[File v2]
    VERSION2 --> DIFF2[Diff 2<br/>Refactor]
    DIFF2 --> VERSION3[File v3]
    VERSION3 --> DIFF3[Diff 3<br/>Bug Fix]
    DIFF3 --> VERSION4[File v4]

    DIFF1 -.->|based_on| ORIGINAL
    DIFF2 -.->|based_on| VERSION2
    DIFF3 -.->|based_on| VERSION3
```

---

## 9) Integration Points

### 9.1 Git Provider Integration

```typescript
interface GitProviderConnector {
  // Repository operations
  cloneRepository(url: string, branch?: string): Promise<string>
  fetchBranch(branch: string): Promise<void>
  createBranch(name: string, baseBranch?: string): Promise<void>

  // Commit operations
  stageFiles(files: string[]): Promise<void>
  commit(message: string, author?: GitAuthor): Promise<string>
  push(remote: string, branch: string): Promise<void>

  // Pull request operations
  createPullRequest(spec: PullRequestSpec): Promise<PullRequest>
  updatePullRequest(prId: string, updates: Partial<PullRequestSpec>): Promise<void>
  commentOnPullRequest(prId: string, comment: string): Promise<void>
  mergePullRequest(prId: string, strategy?: MergeStrategy): Promise<void>

  // Review operations
  submitReview(prId: string, review: Review): Promise<void>
  addReviewComment(prId: string, comment: ReviewComment): Promise<void>

  // Status operations
  setCommitStatus(sha: string, status: CommitStatus): Promise<void>
}

// GitHub implementation example
class GitHubConnector implements GitProviderConnector {
  constructor(private token: string, private client: Octokit) {}

  async createPullRequest(spec: PullRequestSpec): Promise<PullRequest> {
    const { data } = await this.client.pulls.create({
      owner: spec.owner,
      repo: spec.repo,
      title: spec.title,
      body: spec.body,
      head: spec.sourceBranch,
      base: spec.targetBranch,
      draft: spec.draft
    })

    return {
      id: data.number.toString(),
      url: data.html_url,
      number: data.number,
      title: data.title,
      state: data.state
    }
  }

  async commentOnPullRequest(prId: string, comment: string): Promise<void> {
    await this.client.issues.createComment({
      owner: this.owner,
      repo: this.repo,
      issue_number: parseInt(prId),
      body: comment
    })
  }
}
```

### 9.2 CI/CD Integration

```typescript
interface CIConnector {
  // Pipeline operations
  triggerPipeline(pipeline: string, params: object): Promise<BuildResult>
  getPipelineStatus(buildId: string): Promise<PipelineStatus>
  cancelPipeline(buildId: string): Promise<void>

  // Artifact operations
  uploadArtifact(buildId: string, artifact: Artifact): Promise<void>
  downloadArtifact(buildId: string, artifactName: string): Promise<Buffer>

  // Status reporting
  reportStatus(buildId: string, status: BuildStatus): Promise<void>
}

// GitHub Actions implementation
class GitHubActionsConnector implements CIConnector {
  async triggerPipeline(workflow: string, params: object): Promise<BuildResult> {
    const { data } = await this.client.actions.createWorkflowDispatch({
      owner: this.owner,
      repo: this.repo,
      workflow_id: workflow,
      ref: params.ref || 'main',
      inputs: params.inputs
    })

    return {
      buildId: data.id.toString(),
      status: 'queued',
      startedAt: new Date()
    }
  }
}
```

### 9.3 Chat Platform Integration

```typescript
interface ChatConnector {
  // Message operations
  sendMessage(channel: string, message: ChatMessage): Promise<void>
  updateMessage(messageId: string, content: string): Promise<void>
  deleteMessage(messageId: string): Promise<void>

  // Interactive operations
  sendInteractiveMessage(channel: string, message: InteractiveMessage): Promise<void>
  handleInteraction(interaction: Interaction): Promise<void>

  // Command handling
  registerCommand(command: SlashCommand): Promise<void>
  handleCommand(command: CommandInvocation): Promise<void>
}

// Slack implementation
class SlackConnector implements ChatConnector {
  async sendMessage(channel: string, message: ChatMessage): Promise<void> {
    await this.client.chat.postMessage({
      channel,
      text: message.text,
      blocks: message.blocks,
      attachments: message.attachments
    })
  }

  async handleCommand(command: CommandInvocation): Promise<void> {
    // Parse command: /qflow run feature-dev --input "Add checkout"
    const [action, ...args] = command.text.split(' ')

    if (action === 'run') {
      const flowName = args[0]
      const flow = await this.flowService.getFlowByName(flowName)

      // Start flow execution
      const run = await this.orchestrator.executeFlow(flow.id, {
        triggeredBy: command.userId,
        channel: command.channelId
      })

      // Send response
      await this.sendMessage(command.channelId, {
        text: `Started flow: ${flowName}`,
        blocks: [
          {
            type: 'section',
            text: { type: 'mrkdwn', text: `*Flow Started*: ${flowName}` }
          },
          {
            type: 'context',
            elements: [
              { type: 'mrkdwn', text: `Run ID: ${run.id}` },
              { type: 'mrkdwn', text: `View: ${run.url}` }
            ]
          }
        ]
      })

      // Stream updates
      this.streamRunUpdates(run.id, command.channelId)
    }
  }
}
```

---

## 10) Scalability and Performance

### 10.1 Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| API Response Time (p95) | < 200ms | From request to response |
| Flow Start Latency | < 2s | From trigger to first agent spawn |
| Agent Spawn Time | < 5s | Container creation to ready state |
| Memory Query (p95) | < 50ms | Vector search + hydration |
| Artifact Write (p95) | < 100ms | Content write + metadata update |
| Concurrent Flows | 100+ | Per cluster |
| Concurrent Agents | 500+ | Per cluster |
| Tool Invocation Rate | 10,000/min | Per cluster |

### 10.2 Scaling Strategies

#### 10.2.1 Horizontal Scaling

**Stateless Services**:
- Orchestrator: Scale based on active flows
- API Gateway: Scale based on request rate
- Web UI: Scale based on user sessions

**Stateful Services**:
- Agent Pool: Scale based on queue depth
- MCP Servers: Scale per tool usage patterns

#### 10.2.2 Vertical Scaling

**Resource-Intensive Components**:
- Vector Store: Memory for index size
- Agent Containers: CPU/memory for workload complexity
- PostgreSQL: Memory for cache hit rate

#### 10.2.3 Autoscaling Configuration

```yaml
# Kubernetes HPA for agent pool
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: agent-pool-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: agent-pool
  minReplicas: 10
  maxReplicas: 100
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  - type: Pods
    pods:
      metric:
        name: task_queue_depth
      target:
        type: AverageValue
        averageValue: "5"
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 60
      policies:
      - type: Percent
        value: 50
        periodSeconds: 60
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
      - type: Pods
        value: 5
        periodSeconds: 60
```

### 10.3 Caching Strategy

```typescript
interface CacheStrategy {
  // Memory cache (frequently accessed)
  memoryCache: {
    flowDefinitions: TTL('5m')
    agentConfigs: TTL('10m')
    toolDefinitions: TTL('15m')
    policies: TTL('5m')
  }

  // Query result cache
  queryCache: {
    memorySearch: TTL('1m')
    artifactMetadata: TTL('5m')
    runHistory: TTL('30s')
  }

  // CDN cache (static assets)
  cdnCache: {
    webUI: TTL('1h')
    documentation: TTL('15m')
  }
}
```

### 10.4 Database Optimization

**Indexing Strategy**:
```sql
-- Frequently queried columns
CREATE INDEX idx_runs_status_created ON runs(status, created_at DESC);
CREATE INDEX idx_artifacts_run_type ON artifacts(run_id, artifact_type);
CREATE INDEX idx_memories_namespace_created ON memories(namespace, created_at DESC);
CREATE INDEX idx_audit_type_timestamp ON audit_events(event_type, timestamp DESC);

-- Composite indexes for common queries
CREATE INDEX idx_tool_usage_composite ON tool_usage(tool_id, invocation_time, status);

-- Partial indexes for common filters
CREATE INDEX idx_runs_active ON runs(created_at DESC) WHERE status IN ('running', 'pending');
CREATE INDEX idx_audit_failures ON audit_events(timestamp DESC) WHERE action_result = 'failure';
```

**Query Optimization**:
```sql
-- Use materialized views for complex aggregations
CREATE MATERIALIZED VIEW run_statistics AS
SELECT
  flow_id,
  COUNT(*) as total_runs,
  AVG(EXTRACT(EPOCH FROM (completed_at - started_at))) as avg_duration_seconds,
  COUNT(*) FILTER (WHERE status = 'completed') as successful_runs,
  COUNT(*) FILTER (WHERE status = 'failed') as failed_runs
FROM runs
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY flow_id;

CREATE UNIQUE INDEX ON run_statistics(flow_id);

-- Refresh strategy
REFRESH MATERIALIZED VIEW CONCURRENTLY run_statistics;
```

### 10.5 Monitoring and Observability

**Key Metrics**:
```typescript
interface Metrics {
  // System metrics
  cpu_usage: Gauge
  memory_usage: Gauge
  disk_usage: Gauge
  network_io: Counter

  // Application metrics
  active_flows: Gauge
  active_agents: Gauge
  flow_execution_duration: Histogram
  node_execution_duration: Histogram
  tool_invocation_duration: Histogram

  // Queue metrics
  task_queue_depth: Gauge
  task_queue_wait_time: Histogram
  agent_pool_utilization: Gauge

  // Database metrics
  db_connection_pool_size: Gauge
  db_query_duration: Histogram
  db_transaction_duration: Histogram

  // Cache metrics
  cache_hit_rate: Gauge
  cache_eviction_rate: Counter

  // Error metrics
  error_rate: Counter
  error_rate_by_type: Counter
  policy_violation_rate: Counter
}
```

**Tracing**:
```typescript
// OpenTelemetry integration
import { trace } from '@opentelemetry/api'

async function executeFlow(flowId: string) {
  const span = trace.getTracer('qflow').startSpan('flow.execute', {
    attributes: {
      'flow.id': flowId,
      'flow.name': flow.name
    }
  })

  try {
    // Task decomposition
    const taskSpan = trace.getTracer('qflow').startSpan('flow.decompose', {
      parent: span
    })
    const tasks = await decomposeTasks(flow)
    taskSpan.end()

    // Agent execution
    for (const task of tasks) {
      const agentSpan = trace.getTracer('qflow').startSpan('agent.execute', {
        parent: span,
        attributes: {
          'agent.type': task.agentType,
          'node.id': task.nodeId
        }
      })

      await executeAgent(task)
      agentSpan.end()
    }

    span.setStatus({ code: SpanStatusCode.OK })
  } catch (error) {
    span.setStatus({
      code: SpanStatusCode.ERROR,
      message: error.message
    })
    throw error
  } finally {
    span.end()
  }
}
```

---

## Conclusion

This architecture documentation provides a comprehensive blueprint for implementing Q Flow as a production-ready multi-agent orchestration platform. The design emphasizes:

1. **Modularity**: Clear separation of concerns with well-defined interfaces
2. **Scalability**: Horizontal and vertical scaling capabilities
3. **Security**: Defense-in-depth approach with comprehensive governance
4. **Observability**: Complete visibility into system behavior
5. **Extensibility**: Plugin architecture for custom tools and nodes
6. **Reliability**: Fault tolerance and recovery mechanisms

The architecture supports deployment at any scale, from single-node development environments to enterprise Kubernetes clusters, while maintaining consistent functionality and security posture across all deployment models.

**Next Steps**:
1. Review and validate architecture with stakeholders
2. Create detailed implementation specifications for Phase 1 components
3. Establish infrastructure and tooling requirements
4. Begin prototype development starting with core orchestration engine
5. Develop comprehensive test strategy for each architectural layer

---

**Document Metadata**:
- **Version**: 1.0
- **Status**: Draft for Review
- **Last Updated**: 2025-10-30
- **Author**: Q Flow Architecture Team
- **Related Documents**:
  - [Design Specification](/Users/b/src/coollyninja/q-flow/docs/DESIGN_SPEC.md)
