# Amazon Q Developer Setup Guide for Q Flow Development

**Document Version:** 1.0
**Last Updated:** 2025-10-30
**Target Audience:** Developers new to Amazon Q Developer and Q Flow
**Estimated Setup Time:** 45-60 minutes

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Amazon Q Developer Installation](#amazon-q-developer-installation)
3. [Authentication Setup](#authentication-setup)
4. [VS Code Workspace Configuration](#vs-code-workspace-configuration)
5. [MCP Server Installation](#mcp-server-installation)
6. [Custom Agent Creation](#custom-agent-creation)
7. [Q Flow Component Implementation](#q-flow-component-implementation)
8. [Testing and Validation](#testing-and-validation)
9. [Common Q CLI Commands](#common-q-cli-commands)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

Complete this checklist before starting the installation:

- [ ] **Operating System:** macOS 10.15+, Windows 10+, or Linux (Ubuntu 20.04+)
- [ ] **Node.js:** Version 18.x or higher
  ```bash
  node --version  # Should show v18.0.0 or higher
  ```
- [ ] **npm:** Version 9.x or higher
  ```bash
  npm --version   # Should show 9.0.0 or higher
  ```
- [ ] **Git:** Version 2.30 or higher
  ```bash
  git --version   # Should show 2.30.0 or higher
  ```
- [ ] **VS Code:** Version 1.85 or higher
  ```bash
  code --version  # Should show 1.85.0 or higher
  ```
- [ ] **Python:** Version 3.8+ (for MCP servers)
  ```bash
  python3 --version  # Should show 3.8.0 or higher
  ```

### AWS Account Requirements

Choose ONE of the following authentication methods:

#### Option A: AWS Builder ID (Free Tier)
- [ ] Personal use, no AWS account required
- [ ] Basic features available
- [ ] Sign up at: https://profile.aws.amazon.com/

#### Option B: IAM Identity Center (Professional/Team)
- [ ] Active AWS account with administrative access
- [ ] IAM Identity Center configured
- [ ] Amazon Q Developer Pro subscription
- [ ] Organization billing set up

### Network Requirements

- [ ] Internet connectivity for package downloads
- [ ] Access to AWS service endpoints (*.amazonaws.com)
- [ ] Corporate proxy configured (if applicable)
- [ ] Firewall allows HTTPS (443) outbound

### Development Environment

- [ ] At least 4GB available RAM
- [ ] 2GB free disk space
- [ ] Terminal/shell access
- [ ] Code editor permissions (for extension installation)

---

## Amazon Q Developer Installation

### Step 1: Install Amazon Q Developer Extension in VS Code

1. **Open VS Code**
   ```bash
   code
   ```

2. **Access Extensions Marketplace**
   - Click the Extensions icon in the Activity Bar (left sidebar)
   - Or press: `Cmd+Shift+X` (macOS) / `Ctrl+Shift+X` (Windows/Linux)

3. **Search for Amazon Q**
   - Type "Amazon Q" in the search box
   - Look for the official extension published by "Amazon Web Services"
   - Extension name: **"Amazon Q"**

4. **Install the Extension**
   - Click the **Install** button
   - Wait for installation to complete (typically 30-60 seconds)
   - You should see a new Amazon Q icon in the Activity Bar

5. **Verify Installation**
   - Check that the Amazon Q panel appears in the sidebar
   - Extension version should be 1.0.0 or higher

**Expected Output:**
```
Amazon Q extension installed successfully
Version: 1.x.x
Status: Ready for authentication
```

### Step 2: Install Amazon Q CLI

The Q CLI is essential for headless agent operations and MCP server management.

#### macOS/Linux Installation

```bash
# Download and install Q CLI
curl -o- https://q.aws.dev/install.sh | bash

# Add to PATH (add to ~/.bashrc or ~/.zshrc for persistence)
export PATH="$HOME/.q/bin:$PATH"

# Verify installation
q --version
```

**Expected Output:**
```
Amazon Q CLI version 1.x.x
```

#### Windows Installation

```powershell
# Download installer
Invoke-WebRequest -Uri https://q.aws.dev/install.ps1 -OutFile install.ps1

# Run installer
.\install.ps1

# Verify installation
q --version
```

#### Alternative: Install via npm (Cross-platform)

```bash
npm install -g @aws/amazon-q-cli

# Verify installation
q --version
```

### Step 3: Initial CLI Configuration

```bash
# Check available commands
q --help

# View current configuration
q config list

# Set default region (optional)
q config set region us-east-1
```

---

## Authentication Setup

Choose your authentication method based on your use case.

### Option A: AWS Builder ID (Recommended for Individual Developers)

#### Step 1: Sign Up for Builder ID

1. Visit: https://profile.aws.amazon.com/
2. Click **"Create your AWS Builder ID"**
3. Provide:
   - Email address
   - Name
   - Password (min 8 characters, uppercase, lowercase, number)
4. Verify email address via verification code
5. Complete profile setup

#### Step 2: Authenticate VS Code Extension

1. **Open Amazon Q Panel**
   - Click the Amazon Q icon in VS Code Activity Bar
   - Or use command palette: `Cmd/Ctrl+Shift+P` → "Amazon Q: Focus on Amazon Q View"

2. **Start Authentication**
   - Click **"Sign in with AWS Builder ID"**
   - A browser window will open

3. **Complete Browser Authentication**
   - Sign in with your Builder ID credentials
   - Authorize VS Code to access Amazon Q
   - You'll see: "Authorization successful. You can close this window."

4. **Return to VS Code**
   - VS Code should now show "Connected" status
   - Your Builder ID email appears in the status bar

**Expected Status:**
```
Amazon Q: Connected (Builder ID)
Email: your-email@example.com
Status: Ready
```

#### Step 3: Authenticate CLI

```bash
# Initiate CLI authentication
q login

# This will:
# 1. Open a browser window
# 2. Prompt you to sign in with Builder ID
# 3. Generate an authentication token
# 4. Save credentials locally

# Verify authentication
q whoami
```

**Expected Output:**
```
Authenticated as: your-email@example.com
Identity: AWS Builder ID
Status: Active
```

### Option B: IAM Identity Center (For Teams/Organizations)

#### Prerequisites for IAM Identity Center

- AWS Organization set up
- IAM Identity Center enabled
- Amazon Q Developer Pro subscription active
- SSO start URL (format: `https://d-xxxxxxxxxx.awsapps.com/start`)

#### Step 1: Configure IAM Identity Center

1. **Get Your SSO Details**
   ```bash
   # You'll need:
   # - SSO start URL
   # - SSO Region (e.g., us-east-1)
   # - Permission set name
   ```

2. **Configure CLI with IAM Identity Center**
   ```bash
   # Configure SSO profile
   q configure sso

   # Follow prompts:
   # SSO start URL: https://d-xxxxxxxxxx.awsapps.com/start
   # SSO Region: us-east-1
   # SSO registration scopes: sso:account:access
   ```

3. **Complete Browser Authentication**
   - Browser opens automatically
   - Sign in with your organization credentials
   - Approve the authorization request
   - Select your AWS account and permission set

4. **Verify IAM Identity Center Configuration**
   ```bash
   q whoami
   ```

**Expected Output:**
```
Authenticated via: IAM Identity Center
SSO URL: https://d-xxxxxxxxxx.awsapps.com/start
Account: 123456789012
Permission Set: AmazonQDeveloperAccess
Status: Active
```

#### Step 2: Configure VS Code Extension

1. Open VS Code Settings (`Cmd/Ctrl+,`)
2. Search for "Amazon Q"
3. Set:
   - **SSO Start URL:** `https://d-xxxxxxxxxx.awsapps.com/start`
   - **SSO Region:** Your region (e.g., `us-east-1`)
4. Click **"Sign in with IAM Identity Center"** in the Amazon Q panel
5. Complete browser authentication flow

### Verify Authentication

```bash
# Check authentication status
q auth status

# View active session
q auth session

# List available permissions
q auth permissions
```

---

## VS Code Workspace Configuration

### Step 1: Create Q Flow Workspace

1. **Create Project Directory**
   ```bash
   mkdir -p ~/projects/q-flow
   cd ~/projects/q-flow
   ```

2. **Initialize Git Repository**
   ```bash
   git init
   git config user.name "Your Name"
   git config user.email "your-email@example.com"
   ```

3. **Create Initial Project Structure**
   ```bash
   mkdir -p src/{agents,flows,tools,config}
   mkdir -p docs/{procedures,architecture,api}
   mkdir -p tests/{unit,integration}
   mkdir -p .vscode
   ```

### Step 2: Configure VS Code Settings

Create `.vscode/settings.json`:

```json
{
  "amazonQ.telemetry": true,
  "amazonQ.shareCodeContext": true,
  "amazonQ.experimentalFeatures": {
    "customAgents": true,
    "mcpIntegration": true
  },
  "amazonQ.codeGeneration": {
    "autoComplete": true,
    "inlineCompletion": true
  },
  "amazonQ.codeReview": {
    "autoReview": false,
    "securityScan": true
  },
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll": true,
    "source.organizeImports": true
  },
  "files.associations": {
    "*.q-agent.json": "json",
    "*.q-flow.yaml": "yaml"
  }
}
```

### Step 3: Configure Launch Tasks

Create `.vscode/tasks.json`:

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Q Flow: Validate Agent Config",
      "type": "shell",
      "command": "q agent validate ${file}",
      "problemMatcher": [],
      "presentation": {
        "reveal": "always",
        "panel": "new"
      }
    },
    {
      "label": "Q Flow: Run MCP Server",
      "type": "shell",
      "command": "q mcp status",
      "problemMatcher": []
    },
    {
      "label": "Q Flow: Chat (Non-Interactive)",
      "type": "shell",
      "command": "q chat --no-interactive '${input:prompt}'",
      "problemMatcher": []
    }
  ],
  "inputs": [
    {
      "id": "prompt",
      "type": "promptString",
      "description": "Enter your prompt for Amazon Q"
    }
  ]
}
```

### Step 4: Create Workspace File

Save as `q-flow.code-workspace`:

```json
{
  "folders": [
    {
      "path": ".",
      "name": "Q Flow Root"
    },
    {
      "path": "src",
      "name": "Source"
    },
    {
      "path": "docs",
      "name": "Documentation"
    }
  ],
  "settings": {
    "amazonQ.enabled": true,
    "amazonQ.projectContext": {
      "name": "Q Flow",
      "description": "Multi-agent orchestration platform using Amazon Q Developer",
      "primaryLanguages": ["typescript", "javascript", "python"],
      "frameworks": ["react", "node.js"]
    }
  },
  "extensions": {
    "recommendations": [
      "amazonwebservices.amazon-q-vscode",
      "dbaeumer.vscode-eslint",
      "esbenp.prettier-vscode",
      "ms-python.python"
    ]
  }
}
```

### Step 5: Open Workspace

```bash
code q-flow.code-workspace
```

---

## MCP Server Installation

MCP (Model Context Protocol) servers provide Amazon Q with access to external tools and data sources.

### Understanding MCP

MCP servers expose tools that agents can use:
- **File system operations** (read, write, search)
- **Shell command execution** (git, npm, pytest)
- **External APIs** (GitHub, databases, cloud services)
- **Custom business logic**

### Step 1: Install MCP SDK

```bash
# Install MCP SDK globally
npm install -g @modelcontextprotocol/sdk

# Verify installation
mcp --version
```

### Step 2: Install Built-in MCP Servers

#### Git MCP Server

```bash
# Install git operations server
npm install -g @mcp/git-server

# Register with Q CLI
q mcp add \
  --name git \
  --command git-mcp-server \
  --scope workspace

# Verify registration
q mcp list
```

**Expected Output:**
```
Registered MCP Servers:
┌──────┬──────────────────┬──────────┬────────┐
│ Name │ Command          │ Scope    │ Status │
├──────┼──────────────────┼──────────┼────────┤
│ git  │ git-mcp-server   │ workspace│ active │
└──────┴──────────────────┴──────────┴────────┘
```

#### File System MCP Server

```bash
# Install filesystem server
npm install -g @mcp/filesystem-server

# Register with restricted path access
q mcp add \
  --name filesystem \
  --command filesystem-mcp-server \
  --scope workspace \
  --config '{"allowedPaths": ["/Users/b/src/coollyninja/q-flow"]}'

# Verify
q mcp status filesystem
```

#### HTTP/Fetch MCP Server

```bash
# Install HTTP client server
npm install -g @mcp/fetch-server

# Register for external API calls
q mcp add \
  --name http \
  --command fetch-mcp-server \
  --scope global

# Configure allowed domains (optional)
q mcp configure http \
  --set allowedDomains='["api.github.com", "*.amazonaws.com"]'
```

### Step 3: Create Custom MCP Server for Q Flow

Create `src/tools/qflow-mcp-server.js`:

```javascript
#!/usr/bin/env node
const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');

// Q Flow custom MCP server
const server = new Server(
  {
    name: 'qflow-tools',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define Q Flow specific tools
server.setRequestHandler('tools/list', async () => {
  return {
    tools: [
      {
        name: 'validate_flow',
        description: 'Validate a Q Flow graph definition',
        inputSchema: {
          type: 'object',
          properties: {
            flowPath: {
              type: 'string',
              description: 'Path to the flow YAML/JSON file',
            },
          },
          required: ['flowPath'],
        },
      },
      {
        name: 'run_flow',
        description: 'Execute a Q Flow graph',
        inputSchema: {
          type: 'object',
          properties: {
            flowId: {
              type: 'string',
              description: 'Flow identifier',
            },
            inputs: {
              type: 'object',
              description: 'Input parameters for the flow',
            },
          },
          required: ['flowId'],
        },
      },
      {
        name: 'get_agent_status',
        description: 'Get status of Q Flow agents',
        inputSchema: {
          type: 'object',
          properties: {
            agentId: {
              type: 'string',
              description: 'Agent identifier (optional)',
            },
          },
        },
      },
    ],
  };
});

// Implement tool execution
server.setRequestHandler('tools/call', async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case 'validate_flow':
      return await validateFlow(args.flowPath);
    case 'run_flow':
      return await runFlow(args.flowId, args.inputs);
    case 'get_agent_status':
      return await getAgentStatus(args.agentId);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

// Tool implementations
async function validateFlow(flowPath) {
  const fs = require('fs');
  const yaml = require('yaml');

  try {
    const content = fs.readFileSync(flowPath, 'utf8');
    const flow = yaml.parse(content);

    // Basic validation
    if (!flow.nodes || !Array.isArray(flow.nodes)) {
      return { valid: false, error: 'Flow must contain nodes array' };
    }

    return {
      valid: true,
      nodeCount: flow.nodes.length,
      flowId: flow.id
    };
  } catch (error) {
    return { valid: false, error: error.message };
  }
}

async function runFlow(flowId, inputs) {
  // Stub implementation
  return {
    runId: `run_${Date.now()}`,
    status: 'started',
    flowId,
    inputs,
  };
}

async function getAgentStatus(agentId) {
  // Stub implementation
  return {
    agentId: agentId || 'all',
    status: 'idle',
    activeJobs: 0,
  };
}

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Q Flow MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
```

Make it executable and install dependencies:

```bash
chmod +x src/tools/qflow-mcp-server.js

cd src/tools
npm init -y
npm install @modelcontextprotocol/sdk yaml
cd ../..
```

Register the custom server:

```bash
q mcp add \
  --name qflow \
  --command "node src/tools/qflow-mcp-server.js" \
  --scope workspace

# Verify all MCP servers
q mcp list
```

### Step 4: Test MCP Server Integration

```bash
# Test MCP server connectivity
q mcp test git

# Check available tools from a server
q mcp tools git

# Test a specific tool
q mcp call git git_status --args '{"path": "."}'
```

**Expected Output:**
```json
{
  "tool": "git_status",
  "result": {
    "branch": "main",
    "status": "clean",
    "tracked": 15,
    "untracked": 0
  }
}
```

---

## Custom Agent Creation

Custom agents are specialized Amazon Q configurations with predefined tools, permissions, and behaviors.

### Understanding Custom Agents

Each custom agent:
- Has a specific role (Planner, Coder, Tester, Reviewer)
- Access to specific MCP tools
- Constrained permissions (read-only vs read-write)
- Custom prompts and context

### Step 1: Create Agent Configuration Directory

```bash
mkdir -p src/agents/presets
```

### Step 2: Create Planner Agent

Create `src/agents/presets/planner.q-agent.json`:

```json
{
  "name": "QFlow Planner",
  "version": "1.0.0",
  "description": "Planning and task decomposition agent for Q Flow",
  "model": {
    "provider": "amazon-q",
    "capabilities": ["chat", "code-analysis"]
  },
  "systemPrompt": "You are a software planning expert. Break down high-level requirements into detailed, actionable tasks with clear acceptance criteria. Consider dependencies, risks, and implementation order.",
  "tools": {
    "allowedTools": [
      "fs_read",
      "@git/git_status",
      "@git/git_log",
      "@qflow/validate_flow"
    ],
    "deniedTools": [
      "fs_write",
      "execute_bash"
    ]
  },
  "toolsSettings": {
    "fs_read": {
      "allowedPaths": [
        "${workspaceRoot}/src/**",
        "${workspaceRoot}/docs/**",
        "${workspaceRoot}/*.md"
      ],
      "deniedPaths": [
        "${workspaceRoot}/.env",
        "${workspaceRoot}/**/*.key"
      ]
    }
  },
  "resources": [
    {
      "type": "file",
      "path": "docs/DESIGN_SPEC.md",
      "description": "Q Flow design specification"
    }
  ],
  "hooks": {
    "agentSpawn": {
      "script": "src/agents/hooks/gather-project-context.js"
    },
    "userPromptSubmit": {
      "script": "src/agents/hooks/validate-task-format.js"
    }
  },
  "memory": {
    "enabled": true,
    "namespace": "planning",
    "persistence": "session"
  }
}
```

### Step 3: Create Coder Agent

Create `src/agents/presets/coder.q-agent.json`:

```json
{
  "name": "QFlow Coder",
  "version": "1.0.0",
  "description": "Implementation agent for writing and modifying code",
  "systemPrompt": "You are an expert software engineer. Implement features following best practices, write clean code, and ensure proper error handling. Always consider edge cases and maintainability.",
  "tools": {
    "allowedTools": [
      "fs_read",
      "fs_write",
      "execute_bash",
      "@git/git_status",
      "@git/git_diff",
      "@qflow/validate_flow"
    ],
    "deniedTools": [
      "@git/git_push"
    ]
  },
  "toolsSettings": {
    "fs_write": {
      "allowedPaths": [
        "${workspaceRoot}/src/**/*.{js,ts,jsx,tsx,py}",
        "${workspaceRoot}/tests/**/*"
      ],
      "deniedPaths": [
        "${workspaceRoot}/src/config/production.json",
        "${workspaceRoot}/.env*"
      ]
    },
    "execute_bash": {
      "allowedCommands": [
        "npm test",
        "npm run lint",
        "git diff",
        "git status"
      ],
      "deniedCommands": [
        "rm -rf",
        "git push",
        "npm publish"
      ],
      "timeout": 300000
    }
  },
  "resources": [
    {
      "type": "directory",
      "path": "src",
      "description": "Source code directory"
    }
  ],
  "memory": {
    "enabled": true,
    "namespace": "implementation",
    "persistence": "session"
  }
}
```

### Step 4: Create Tester Agent

Create `src/agents/presets/tester.q-agent.json`:

```json
{
  "name": "QFlow Tester",
  "version": "1.0.0",
  "description": "Test generation and execution agent",
  "systemPrompt": "You are a quality assurance expert. Write comprehensive unit tests with good coverage, edge cases, and clear assertions. Use appropriate testing frameworks and follow testing best practices.",
  "tools": {
    "allowedTools": [
      "fs_read",
      "fs_write",
      "execute_bash",
      "@git/git_status"
    ]
  },
  "toolsSettings": {
    "fs_write": {
      "allowedPaths": [
        "${workspaceRoot}/tests/**/*",
        "${workspaceRoot}/src/**/*.test.{js,ts}",
        "${workspaceRoot}/src/**/*.spec.{js,ts}"
      ]
    },
    "execute_bash": {
      "allowedCommands": [
        "npm test",
        "npm run test:coverage",
        "pytest",
        "jest"
      ],
      "timeout": 600000
    }
  },
  "capabilities": {
    "codeGeneration": true,
    "testGeneration": true
  }
}
```

### Step 5: Create Reviewer Agent

Create `src/agents/presets/reviewer.q-agent.json`:

```json
{
  "name": "QFlow Reviewer",
  "version": "1.0.0",
  "description": "Code review and quality assurance agent",
  "systemPrompt": "You are a senior code reviewer. Analyze code for bugs, security issues, performance problems, and maintainability concerns. Provide constructive feedback with specific suggestions for improvement.",
  "tools": {
    "allowedTools": [
      "fs_read",
      "@git/git_diff",
      "@git/git_log",
      "execute_bash"
    ],
    "deniedTools": [
      "fs_write"
    ]
  },
  "toolsSettings": {
    "execute_bash": {
      "allowedCommands": [
        "npm run lint",
        "eslint",
        "git diff"
      ],
      "timeout": 180000
    }
  },
  "capabilities": {
    "codeReview": true,
    "securityScan": true,
    "styleCheck": true
  }
}
```

### Step 6: Validate Agent Configurations

```bash
# Validate each agent config
q agent validate src/agents/presets/planner.q-agent.json
q agent validate src/agents/presets/coder.q-agent.json
q agent validate src/agents/presets/tester.q-agent.json
q agent validate src/agents/presets/reviewer.q-agent.json
```

**Expected Output (for each):**
```
✓ Agent configuration is valid
✓ All tools are recognized
✓ Tool settings are correct
✓ System prompt is present
✓ Resources are accessible
```

### Step 7: Register Agents with Q CLI

```bash
# Register agents
q agent register src/agents/presets/planner.q-agent.json
q agent register src/agents/presets/coder.q-agent.json
q agent register src/agents/presets/tester.q-agent.json
q agent register src/agents/presets/reviewer.q-agent.json

# List registered agents
q agent list
```

**Expected Output:**
```
Registered Custom Agents:
┌─────────────────┬─────────┬────────────────────────────────┐
│ Name            │ Version │ Tools                          │
├─────────────────┼─────────┼────────────────────────────────┤
│ QFlow Planner   │ 1.0.0   │ fs_read, @git/*, @qflow/*      │
│ QFlow Coder     │ 1.0.0   │ fs_read, fs_write, execute_bash│
│ QFlow Tester    │ 1.0.0   │ fs_read, fs_write, execute_bash│
│ QFlow Reviewer  │ 1.0.0   │ fs_read, @git/*, execute_bash  │
└─────────────────┴─────────┴────────────────────────────────┘
```

---

## Q Flow Component Implementation

Now let's implement a first Q Flow component using Amazon Q.

### Step 1: Create First Flow Definition

Create `src/flows/hello-world.q-flow.yaml`:

```yaml
id: flow_hello_world
name: Hello World Flow
description: Simple flow demonstrating Q Flow capabilities
version: 1.0.0

inputs:
  message:
    type: string
    default: "Hello from Q Flow!"
  targetFile:
    type: string
    default: "output/hello.txt"

nodes:
  - id: plan_node
    type: Plan
    agentPreset: planner
    params:
      goal: "Create a plan for writing a hello world message to a file"
    outputs:
      - planDocument

  - id: code_node
    type: CodeEdit
    agentPreset: coder
    depends_on: [plan_node]
    params:
      task: "Create a simple Node.js script that writes the message to a file"
      targetPath: "src/examples/hello.js"
    outputs:
      - scriptFile
      - diff

  - id: test_node
    type: Test
    agentPreset: tester
    depends_on: [code_node]
    params:
      testTarget: "src/examples/hello.js"
      framework: "jest"
    outputs:
      - testFile
      - testResults

  - id: review_node
    type: Review
    agentPreset: reviewer
    depends_on: [code_node, test_node]
    params:
      reviewScope: "code_node.diff"
    outputs:
      - reviewReport

edges:
  - from: plan_node
    to: code_node
    data: planDocument

  - from: code_node
    to: test_node
    data: scriptFile

  - from: code_node
    to: review_node
    data: diff

  - from: test_node
    to: review_node
    data: testResults

policies:
  toolTrust:
    - fs_read
    - fs_write
    - execute_bash
    - "@git/*"

  pathRestrictions:
    writeAllow:
      - "./src/examples/**"
      - "./tests/**"
      - "./output/**"
    writeDeny:
      - "./.env*"
      - "./src/config/production.*"

metadata:
  author: "Q Flow Developer"
  createdAt: "2025-10-30T12:00:00Z"
  tags: ["example", "hello-world", "tutorial"]
```

### Step 2: Validate the Flow

```bash
# Create output directory
mkdir -p output

# Validate flow definition
q mcp call qflow validate_flow --args '{"flowPath": "src/flows/hello-world.q-flow.yaml"}'
```

### Step 3: Create Flow Executor Script

Create `src/flows/executor.js`:

```javascript
const { spawn } = require('child_process');
const fs = require('fs');
const yaml = require('yaml');

class QFlowExecutor {
  constructor(flowPath) {
    this.flowPath = flowPath;
    this.flow = null;
    this.runId = `run_${Date.now()}`;
    this.artifacts = {};
  }

  async loadFlow() {
    const content = fs.readFileSync(this.flowPath, 'utf8');
    this.flow = yaml.parse(content);
    console.log(`Loaded flow: ${this.flow.name} (${this.flow.id})`);
  }

  async executeNode(node) {
    console.log(`\n=== Executing Node: ${node.id} (${node.type}) ===`);

    const agentConfig = `src/agents/presets/${node.agentPreset}.q-agent.json`;
    const prompt = this.buildPrompt(node);

    return new Promise((resolve, reject) => {
      const qProcess = spawn('q', [
        'chat',
        '--no-interactive',
        '--agent', agentConfig,
        '--trust-tools', this.flow.policies.toolTrust.join(','),
        prompt
      ]);

      let output = '';
      let errors = '';

      qProcess.stdout.on('data', (data) => {
        const text = data.toString();
        output += text;
        process.stdout.write(text);
      });

      qProcess.stderr.on('data', (data) => {
        errors += data.toString();
      });

      qProcess.on('close', (code) => {
        if (code === 0) {
          this.artifacts[node.id] = {
            output,
            status: 'completed',
            timestamp: new Date().toISOString()
          };
          resolve(output);
        } else {
          reject(new Error(`Node failed with code ${code}: ${errors}`));
        }
      });
    });
  }

  buildPrompt(node) {
    let prompt = `Node Type: ${node.type}\n`;
    prompt += `Task: ${node.params.goal || node.params.task || 'Execute node'}\n`;

    if (node.params) {
      prompt += `\nParameters:\n`;
      Object.entries(node.params).forEach(([key, value]) => {
        prompt += `- ${key}: ${value}\n`;
      });
    }

    return prompt;
  }

  async run() {
    await this.loadFlow();

    console.log(`\n🚀 Starting Flow Execution: ${this.flow.name}`);
    console.log(`Run ID: ${this.runId}\n`);

    // Simple sequential execution (TODO: implement dependency graph)
    for (const node of this.flow.nodes) {
      try {
        await this.executeNode(node);
      } catch (error) {
        console.error(`\n❌ Node ${node.id} failed:`, error.message);
        throw error;
      }
    }

    console.log(`\n✅ Flow completed successfully`);
    this.saveArtifacts();
  }

  saveArtifacts() {
    const artifactPath = `output/${this.runId}-artifacts.json`;
    fs.writeFileSync(
      artifactPath,
      JSON.stringify({
        runId: this.runId,
        flowId: this.flow.id,
        artifacts: this.artifacts,
        completedAt: new Date().toISOString()
      }, null, 2)
    );
    console.log(`\n📦 Artifacts saved to: ${artifactPath}`);
  }
}

// CLI usage
if (require.main === module) {
  const flowPath = process.argv[2];

  if (!flowPath) {
    console.error('Usage: node executor.js <flow-yaml-path>');
    process.exit(1);
  }

  const executor = new QFlowExecutor(flowPath);
  executor.run().catch((error) => {
    console.error('Flow execution failed:', error);
    process.exit(1);
  });
}

module.exports = QFlowExecutor;
```

Install dependencies:

```bash
cd src/flows
npm init -y
npm install yaml
cd ../..
```

### Step 4: Execute Your First Flow

```bash
# Run the hello world flow
node src/flows/executor.js src/flows/hello-world.q-flow.yaml
```

**Expected Output:**
```
Loaded flow: Hello World Flow (flow_hello_world)

🚀 Starting Flow Execution: Hello World Flow
Run ID: run_1730304000000

=== Executing Node: plan_node (Plan) ===
[Amazon Q] Analyzing requirements...
[Amazon Q] Creating implementation plan...
[Plan Created]
1. Create output directory structure
2. Implement Node.js script with fs module
3. Add error handling for file operations
4. Write unit tests for the script

=== Executing Node: code_node (CodeEdit) ===
[Amazon Q] Implementing hello.js...
[File Created] src/examples/hello.js
[Code Generated]

=== Executing Node: test_node (Test) ===
[Amazon Q] Generating tests...
[File Created] tests/hello.test.js
[Tests Executed] ✓ 3 passed

=== Executing Node: review_node (Review) ===
[Amazon Q] Reviewing code changes...
[Review] No critical issues found
[Suggestions] 2 minor improvements

✅ Flow completed successfully

📦 Artifacts saved to: output/run_1730304000000-artifacts.json
```

---

## Testing and Validation

### Step 1: Unit Testing Q Flow Components

Create `tests/unit/agent-config.test.js`:

```javascript
const fs = require('fs');
const path = require('path');

describe('Custom Agent Configurations', () => {
  const agentDir = path.join(__dirname, '../../src/agents/presets');

  test('All agent configs are valid JSON', () => {
    const files = fs.readdirSync(agentDir).filter(f => f.endsWith('.json'));

    files.forEach(file => {
      const content = fs.readFileSync(path.join(agentDir, file), 'utf8');
      expect(() => JSON.parse(content)).not.toThrow();
    });
  });

  test('Planner agent has read-only permissions', () => {
    const config = JSON.parse(
      fs.readFileSync(path.join(agentDir, 'planner.q-agent.json'), 'utf8')
    );

    expect(config.tools.deniedTools).toContain('fs_write');
    expect(config.tools.allowedTools).toContain('fs_read');
  });

  test('All agents have system prompts', () => {
    const files = fs.readdirSync(agentDir).filter(f => f.endsWith('.json'));

    files.forEach(file => {
      const config = JSON.parse(
        fs.readFileSync(path.join(agentDir, file), 'utf8')
      );
      expect(config.systemPrompt).toBeDefined();
      expect(config.systemPrompt.length).toBeGreaterThan(10);
    });
  });
});
```

Run tests:

```bash
npm test
```

### Step 2: Integration Testing

Create `tests/integration/mcp-server.test.js`:

```javascript
const { spawn } = require('child_process');

describe('MCP Server Integration', () => {
  test('Git MCP server is registered', async () => {
    const result = await runCommand('q', ['mcp', 'list']);
    expect(result.stdout).toContain('git');
  });

  test('Can call git_status tool', async () => {
    const result = await runCommand('q', [
      'mcp', 'call', 'git', 'git_status',
      '--args', '{"path": "."}'
    ]);
    expect(result.exitCode).toBe(0);
    const output = JSON.parse(result.stdout);
    expect(output).toHaveProperty('branch');
  });
});

function runCommand(command, args) {
  return new Promise((resolve) => {
    const proc = spawn(command, args);
    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data) => stdout += data.toString());
    proc.stderr.on('data', (data) => stderr += data.toString());

    proc.on('close', (exitCode) => {
      resolve({ stdout, stderr, exitCode });
    });
  });
}
```

### Step 3: End-to-End Testing

Create `tests/e2e/flow-execution.test.js`:

```javascript
const QFlowExecutor = require('../../src/flows/executor');
const fs = require('fs');

describe('Flow Execution E2E', () => {
  test('Hello World flow executes successfully', async () => {
    const executor = new QFlowExecutor('src/flows/hello-world.q-flow.yaml');

    await expect(executor.run()).resolves.not.toThrow();

    // Verify artifacts were created
    const artifactFiles = fs.readdirSync('output')
      .filter(f => f.startsWith('run_') && f.endsWith('-artifacts.json'));

    expect(artifactFiles.length).toBeGreaterThan(0);
  }, 120000); // 2 minute timeout for full flow
});
```

### Step 4: Validation Checklist

Run this comprehensive validation:

```bash
# Create validation script
cat > validate-setup.sh << 'EOF'
#!/bin/bash

echo "=== Q Flow Setup Validation ==="
echo ""

# Check Q CLI
echo "1. Checking Q CLI installation..."
if command -v q &> /dev/null; then
  echo "   ✓ Q CLI installed: $(q --version)"
else
  echo "   ✗ Q CLI not found"
  exit 1
fi

# Check authentication
echo "2. Checking authentication..."
if q auth status &> /dev/null; then
  echo "   ✓ Authenticated: $(q whoami)"
else
  echo "   ✗ Not authenticated"
  exit 1
fi

# Check MCP servers
echo "3. Checking MCP servers..."
MCP_COUNT=$(q mcp list | grep -c "active" || echo "0")
echo "   ✓ Active MCP servers: $MCP_COUNT"

# Check custom agents
echo "4. Checking custom agents..."
AGENT_COUNT=$(q agent list | grep -c "QFlow" || echo "0")
echo "   ✓ Registered agents: $AGENT_COUNT"

# Check VS Code extension
echo "5. Checking VS Code extension..."
if code --list-extensions | grep -q "amazonwebservices.amazon-q-vscode"; then
  echo "   ✓ Amazon Q extension installed"
else
  echo "   ✗ Amazon Q extension not found"
fi

# Check project structure
echo "6. Checking project structure..."
REQUIRED_DIRS=("src/agents" "src/flows" "src/tools" "docs" "tests")
for dir in "${REQUIRED_DIRS[@]}"; do
  if [ -d "$dir" ]; then
    echo "   ✓ $dir exists"
  else
    echo "   ✗ $dir missing"
  fi
done

echo ""
echo "=== Validation Complete ==="
EOF

chmod +x validate-setup.sh
./validate-setup.sh
```

**Expected Output:**
```
=== Q Flow Setup Validation ===

1. Checking Q CLI installation...
   ✓ Q CLI installed: 1.x.x
2. Checking authentication...
   ✓ Authenticated: your-email@example.com
3. Checking MCP servers...
   ✓ Active MCP servers: 4
4. Checking custom agents...
   ✓ Registered agents: 4
5. Checking VS Code extension...
   ✓ Amazon Q extension installed
6. Checking project structure...
   ✓ src/agents exists
   ✓ src/flows exists
   ✓ src/tools exists
   ✓ docs exists
   ✓ tests exists

=== Validation Complete ===
```

---

## Common Q CLI Commands

### Authentication & Configuration

```bash
# Check authentication status
q auth status

# View current identity
q whoami

# Login/re-authenticate
q login

# Logout
q logout

# View configuration
q config list

# Set configuration value
q config set <key> <value>
```

### Chat & Code Generation

```bash
# Interactive chat
q chat

# Non-interactive single prompt
q chat --no-interactive "Explain this code"

# Use specific agent
q chat --agent src/agents/presets/coder.q-agent.json

# Trust specific tools
q chat --trust-tools fs_read,fs_write,@git/*

# Trust all tools (use with caution)
q chat --trust-all-tools

# Chat with file context
q chat --context src/examples/hello.js "Add error handling"
```

### Agent Management

```bash
# List registered agents
q agent list

# Validate agent config
q agent validate <config.json>

# Register new agent
q agent register <config.json>

# Unregister agent
q agent unregister <agent-name>

# Show agent details
q agent info <agent-name>
```

### MCP Server Management

```bash
# List MCP servers
q mcp list

# Add MCP server
q mcp add --name <name> --command <cmd> --scope <workspace|global>

# Remove MCP server
q mcp remove <name>

# Check server status
q mcp status <name>

# List available tools from server
q mcp tools <server-name>

# Call a tool
q mcp call <server> <tool> --args '{"key": "value"}'

# Test server connectivity
q mcp test <server-name>

# Configure server settings
q mcp configure <server> --set <key>=<value>
```

### Code Review & Documentation

```bash
# Generate code review
q review <file-or-directory>

# Review with specific focus
q review --focus security src/

# Generate documentation
q doc <file-or-directory>

# Generate README
q doc --type readme src/

# Generate API docs
q doc --type api src/
```

### Testing

```bash
# Generate unit tests
q test generate <file>

# Run tests
q test run <test-file>

# Generate tests with coverage
q test generate --coverage <file>
```

### Transformations

```bash
# Upgrade framework version
q transform upgrade --from <version> --to <version>

# Migrate to new API
q transform migrate --from <api> --to <api>
```

### Debugging & Logs

```bash
# View recent activity logs
q logs

# View logs for specific session
q logs --session <session-id>

# Enable verbose logging
q config set log-level debug

# View MCP communication logs
q logs --type mcp
```

---

## Troubleshooting

### Issue 1: Q CLI Not Found After Installation

**Symptoms:**
```bash
$ q --version
bash: q: command not found
```

**Solutions:**

1. **Add to PATH (macOS/Linux):**
   ```bash
   echo 'export PATH="$HOME/.q/bin:$PATH"' >> ~/.bashrc
   source ~/.bashrc

   # Or for Zsh:
   echo 'export PATH="$HOME/.q/bin:$PATH"' >> ~/.zshrc
   source ~/.zshrc
   ```

2. **Verify Installation Location:**
   ```bash
   ls -la ~/.q/bin/q
   # Should show the Q CLI binary
   ```

3. **Reinstall:**
   ```bash
   curl -o- https://q.aws.dev/install.sh | bash
   ```

### Issue 2: Authentication Failures

**Symptoms:**
```
Error: Authentication failed
Error: Invalid credentials
```

**Solutions:**

1. **Re-authenticate:**
   ```bash
   q logout
   q login
   ```

2. **Check Builder ID Account:**
   - Visit https://profile.aws.amazon.com/
   - Verify email is confirmed
   - Check account is active

3. **Clear Cached Credentials:**
   ```bash
   rm -rf ~/.q/credentials
   q login
   ```

4. **For IAM Identity Center:**
   ```bash
   # Reconfigure SSO
   q configure sso

   # Verify SSO configuration
   q config get sso-start-url
   q config get sso-region
   ```

### Issue 3: MCP Server Registration Fails

**Symptoms:**
```
Error: Failed to register MCP server
Error: Server command not found
```

**Solutions:**

1. **Verify Server Installation:**
   ```bash
   # Check if server command exists
   which git-mcp-server

   # Or for Node.js based servers
   npm list -g @mcp/git-server
   ```

2. **Use Full Path:**
   ```bash
   # Find full path
   which git-mcp-server

   # Register with full path
   q mcp add --name git --command /usr/local/bin/git-mcp-server
   ```

3. **Check Server Logs:**
   ```bash
   q mcp test <server-name> --verbose
   ```

### Issue 4: Custom Agent Validation Errors

**Symptoms:**
```
Error: Invalid agent configuration
Error: Unknown tool referenced
```

**Solutions:**

1. **Validate JSON Syntax:**
   ```bash
   # Use a JSON validator
   cat src/agents/presets/planner.q-agent.json | python3 -m json.tool
   ```

2. **Check Tool Names:**
   ```bash
   # List available tools
   q mcp tools <server-name>

   # Ensure tool names match exactly
   ```

3. **Verify File Paths:**
   ```bash
   # Check that referenced resources exist
   ls -la docs/DESIGN_SPEC.md
   ```

4. **Use Validation Command:**
   ```bash
   q agent validate src/agents/presets/planner.q-agent.json --verbose
   ```

### Issue 5: VS Code Extension Not Connecting

**Symptoms:**
- Extension shows "Disconnected"
- Chat panel not responding
- No code completions

**Solutions:**

1. **Reload VS Code:**
   - Press `Cmd/Ctrl+Shift+P`
   - Type "Developer: Reload Window"
   - Press Enter

2. **Check Extension Status:**
   - Open Extensions panel
   - Find Amazon Q extension
   - Check for error messages

3. **Re-authenticate in VS Code:**
   - Click Amazon Q icon in sidebar
   - Click "Sign Out"
   - Click "Sign in with AWS Builder ID" (or IAM Identity Center)

4. **Check VS Code Settings:**
   ```json
   {
     "amazonQ.enabled": true,
     "amazonQ.telemetry": true
   }
   ```

5. **View Extension Logs:**
   - Press `Cmd/Ctrl+Shift+P`
   - Type "Amazon Q: Show Logs"
   - Check for error messages

### Issue 6: Flow Execution Hangs

**Symptoms:**
```
Node execution started but never completes
Process appears frozen
```

**Solutions:**

1. **Check for Blocking Prompts:**
   ```bash
   # Ensure --no-interactive is used
   q chat --no-interactive --agent <agent> "<prompt>"
   ```

2. **Set Timeout:**
   ```javascript
   // In agent config
   "toolsSettings": {
     "execute_bash": {
       "timeout": 300000  // 5 minutes in milliseconds
     }
   }
   ```

3. **Check Tool Permissions:**
   ```bash
   # Ensure tools are trusted
   q chat --trust-tools fs_read,fs_write,execute_bash
   ```

4. **Enable Debug Logging:**
   ```bash
   q config set log-level debug
   # Re-run flow and check logs
   q logs
   ```

### Issue 7: MCP Tool Calls Failing

**Symptoms:**
```
Error: Tool execution failed
Error: Permission denied
```

**Solutions:**

1. **Check Tool Trust:**
   ```bash
   # Explicitly trust the tool
   q chat --trust-tools @git/git_status
   ```

2. **Verify Tool Arguments:**
   ```bash
   # Test tool manually
   q mcp call git git_status --args '{"path": "."}' --verbose
   ```

3. **Check Path Restrictions:**
   ```json
   {
     "toolsSettings": {
       "fs_read": {
         "allowedPaths": [
           "/full/path/to/workspace/**"
         ]
       }
     }
   }
   ```

4. **Restart MCP Server:**
   ```bash
   q mcp remove git
   q mcp add --name git --command git-mcp-server --scope workspace
   q mcp test git
   ```

### Issue 8: Out of Memory Errors

**Symptoms:**
```
Error: JavaScript heap out of memory
Process killed
```

**Solutions:**

1. **Increase Node.js Memory:**
   ```bash
   export NODE_OPTIONS="--max-old-space-size=4096"
   ```

2. **Limit Context Size:**
   ```json
   {
     "resources": [
       {
         "type": "file",
         "path": "specific-file.js"  // Instead of entire directory
       }
     ]
   }
   ```

3. **Process Files in Batches:**
   ```javascript
   // In flow executor
   const batchSize = 10;
   for (let i = 0; i < files.length; i += batchSize) {
     const batch = files.slice(i, i + batchSize);
     await processBatch(batch);
   }
   ```

### Common Error Messages

| Error Message | Likely Cause | Solution |
|--------------|--------------|----------|
| `Authentication token expired` | Session timeout | Run `q login` again |
| `Tool not found: fs_write` | Tool not in allowedTools | Add to agent config |
| `Path not allowed: /etc/passwd` | Path restriction | Check toolsSettings paths |
| `Command denied: rm -rf` | Dangerous command blocked | Use safe alternatives |
| `MCP server not responding` | Server crashed | Restart with `q mcp remove` then `add` |
| `Agent config not found` | Wrong path | Use absolute path or verify file exists |
| `Invalid JSON in agent config` | Syntax error | Validate with JSON linter |
| `Timeout waiting for response` | Long-running operation | Increase timeout setting |

---

## Next Steps

After completing this setup, you're ready to:

1. **Explore Advanced Flows**
   - Create multi-agent workflows
   - Implement conditional branching
   - Add error handling and retries

2. **Build Production Flows**
   - Set up CI/CD integration
   - Implement approval workflows
   - Add monitoring and observability

3. **Customize Agents**
   - Create domain-specific agents
   - Add custom MCP tools
   - Implement agent hooks

4. **Scale Q Flow**
   - Set up agent pool management
   - Implement parallel execution
   - Add distributed orchestration

### Recommended Reading

- [Amazon Q Developer Documentation](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/what-is.html)
- [Q CLI Command Reference](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-reference.html)
- [Custom Agent Configuration](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-custom-agents-configuration.html)
- [Model Context Protocol Specification](https://modelcontextprotocol.io/)
- Q Flow Design Specification (docs/DESIGN_SPEC.md)

### Getting Help

- **AWS Support:** For Amazon Q Developer issues
- **Community:** AWS Developer Forums
- **Documentation:** AWS Q Developer user guide
- **GitHub Issues:** For Q Flow specific problems

---

## Appendix A: Quick Reference

### Essential Commands

```bash
# Authentication
q login
q whoami
q auth status

# Agent management
q agent list
q agent register <config.json>
q agent validate <config.json>

# MCP servers
q mcp list
q mcp add --name <name> --command <cmd>
q mcp test <server>

# Chat
q chat
q chat --no-interactive "<prompt>"
q chat --agent <config> --trust-tools <tools>

# Code operations
q review <path>
q doc <path>
q test generate <file>
```

### File Locations

```
~/.q/                          # Q CLI home directory
~/.q/bin/                      # Q CLI binary
~/.q/credentials/              # Authentication tokens
~/.q/config                    # CLI configuration
~/projects/q-flow/             # Project root
  ├── src/
  │   ├── agents/presets/      # Custom agent configs
  │   ├── flows/               # Flow definitions
  │   └── tools/               # Custom MCP servers
  ├── docs/                    # Documentation
  ├── tests/                   # Test files
  └── output/                  # Flow execution artifacts
```

### Environment Variables

```bash
export Q_AUTH_TYPE=builder-id              # or iam-identity-center
export Q_DEFAULT_REGION=us-east-1
export Q_LOG_LEVEL=debug                    # info, debug, trace
export Q_MCP_TIMEOUT=30000                  # MCP call timeout (ms)
export NODE_OPTIONS="--max-old-space-size=4096"
```

---

## Appendix B: Sample Agent Hook Scripts

### gather-project-context.js

```javascript
// src/agents/hooks/gather-project-context.js
const fs = require('fs');
const path = require('path');

module.exports = async function gatherContext(event) {
  const workspaceRoot = event.workspaceRoot;
  const context = {
    projectStructure: getDirectoryTree(workspaceRoot, 2),
    recentFiles: getRecentFiles(workspaceRoot, 10),
    dependencies: getPackageInfo(workspaceRoot),
  };

  return {
    contextData: JSON.stringify(context, null, 2),
    timestamp: new Date().toISOString(),
  };
};

function getDirectoryTree(dir, depth) {
  // Implementation
}

function getRecentFiles(dir, limit) {
  // Implementation
}

function getPackageInfo(dir) {
  const packagePath = path.join(dir, 'package.json');
  if (fs.existsSync(packagePath)) {
    return JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  }
  return null;
}
```

### validate-task-format.js

```javascript
// src/agents/hooks/validate-task-format.js
module.exports = async function validateTask(event) {
  const { prompt } = event;

  // Ensure task has clear requirements
  const hasRequirements = /requirement|must|should|need/i.test(prompt);
  const hasAcceptanceCriteria = /when|then|verify|test/i.test(prompt);

  if (!hasRequirements) {
    return {
      valid: false,
      suggestion: 'Please include clear requirements in your task description',
    };
  }

  return { valid: true };
};
```

---

**Document End**

For questions, issues, or contributions, please refer to the main Q Flow documentation or contact the development team.
