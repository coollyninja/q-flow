# Amazon Q Developer Quick Start Guide

**For experienced developers who want to get started quickly.**

For detailed explanations, see [AMAZON_Q_SETUP.md](./AMAZON_Q_SETUP.md).

## Prerequisites Check (5 minutes)

```bash
# Verify all prerequisites
node --version      # Should be >= 18.0.0
npm --version       # Should be >= 9.0.0
git --version       # Should be >= 2.30.0
code --version      # Should be >= 1.85.0
python3 --version   # Should be >= 3.8.0
```

## Install Amazon Q (10 minutes)

### 1. Install VS Code Extension
```bash
# Open VS Code and install Amazon Q extension
code --install-extension amazonwebservices.amazon-q-vscode
```

### 2. Install Q CLI
```bash
# macOS/Linux
curl -o- https://q.aws.dev/install.sh | bash
export PATH="$HOME/.q/bin:$PATH"

# Verify
q --version
```

### 3. Authenticate
```bash
# Login with AWS Builder ID (free) or IAM Identity Center
q login

# Verify
q whoami
```

## Setup Q Flow Project (10 minutes)

### 1. Create Project Structure
```bash
mkdir -p ~/projects/q-flow && cd ~/projects/q-flow

# Create directories
mkdir -p src/{agents/presets,flows,tools} docs tests/{unit,integration} .vscode output
```

### 2. Configure VS Code

Create `.vscode/settings.json`:
```json
{
  "amazonQ.telemetry": true,
  "amazonQ.shareCodeContext": true,
  "amazonQ.experimentalFeatures": {
    "customAgents": true,
    "mcpIntegration": true
  }
}
```

Create `.vscode/tasks.json`:
```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Q: Validate Agent",
      "type": "shell",
      "command": "q agent validate ${file}"
    }
  ]
}
```

### 3. Install MCP Servers
```bash
# Install MCP SDK and servers
npm install -g @modelcontextprotocol/sdk @mcp/git-server @mcp/filesystem-server

# Register servers
q mcp add --name git --command git-mcp-server --scope workspace
q mcp add --name filesystem --command filesystem-mcp-server --scope workspace

# Verify
q mcp list
```

## Create Custom Agents (15 minutes)

### Quick Agent Templates

**Planner Agent** (`src/agents/presets/planner.q-agent.json`):
```json
{
  "name": "QFlow Planner",
  "version": "1.0.0",
  "description": "Planning and task decomposition agent",
  "systemPrompt": "You are a software planning expert. Break down requirements into actionable tasks.",
  "tools": {
    "allowedTools": ["fs_read", "@git/git_status"],
    "deniedTools": ["fs_write", "execute_bash"]
  },
  "toolsSettings": {
    "fs_read": {
      "allowedPaths": ["${workspaceRoot}/src/**", "${workspaceRoot}/docs/**"]
    }
  }
}
```

**Coder Agent** (`src/agents/presets/coder.q-agent.json`):
```json
{
  "name": "QFlow Coder",
  "version": "1.0.0",
  "description": "Implementation agent",
  "systemPrompt": "You are an expert software engineer. Write clean, maintainable code.",
  "tools": {
    "allowedTools": ["fs_read", "fs_write", "execute_bash", "@git/git_diff"]
  },
  "toolsSettings": {
    "fs_write": {
      "allowedPaths": ["${workspaceRoot}/src/**/*.{js,ts,py}"]
    },
    "execute_bash": {
      "allowedCommands": ["npm test", "git diff", "git status"],
      "timeout": 300000
    }
  }
}
```

**Tester Agent** (`src/agents/presets/tester.q-agent.json`):
```json
{
  "name": "QFlow Tester",
  "version": "1.0.0",
  "description": "Test generation agent",
  "systemPrompt": "You are a QA expert. Write comprehensive tests with good coverage.",
  "tools": {
    "allowedTools": ["fs_read", "fs_write", "execute_bash"]
  },
  "toolsSettings": {
    "fs_write": {
      "allowedPaths": ["${workspaceRoot}/tests/**/*"]
    },
    "execute_bash": {
      "allowedCommands": ["npm test", "jest", "pytest"],
      "timeout": 600000
    }
  }
}
```

**Reviewer Agent** (`src/agents/presets/reviewer.q-agent.json`):
```json
{
  "name": "QFlow Reviewer",
  "version": "1.0.0",
  "description": "Code review agent",
  "systemPrompt": "You are a senior code reviewer. Analyze code for bugs and maintainability.",
  "tools": {
    "allowedTools": ["fs_read", "@git/git_diff"],
    "deniedTools": ["fs_write"]
  },
  "capabilities": {
    "codeReview": true,
    "securityScan": true
  }
}
```

### Register Agents
```bash
q agent register src/agents/presets/planner.q-agent.json
q agent register src/agents/presets/coder.q-agent.json
q agent register src/agents/presets/tester.q-agent.json
q agent register src/agents/presets/reviewer.q-agent.json

# Verify
q agent list
```

## Create First Flow (10 minutes)

**Hello World Flow** (`src/flows/hello-world.q-flow.yaml`):
```yaml
id: flow_hello_world
name: Hello World Flow
version: 1.0.0

nodes:
  - id: plan
    type: Plan
    agentPreset: planner
    params:
      goal: "Create plan for hello world script"

  - id: code
    type: CodeEdit
    agentPreset: coder
    depends_on: [plan]
    params:
      task: "Create Node.js hello world script"
      targetPath: "src/examples/hello.js"

policies:
  toolTrust: [fs_read, fs_write, "@git/*"]
  pathRestrictions:
    writeAllow: ["./src/examples/**"]
```

**Simple Executor** (`src/flows/executor.js`):
```javascript
const { spawn } = require('child_process');
const fs = require('fs');
const yaml = require('yaml');

async function executeFlow(flowPath) {
  const content = fs.readFileSync(flowPath, 'utf8');
  const flow = yaml.parse(content);

  console.log(`Executing: ${flow.name}`);

  for (const node of flow.nodes) {
    console.log(`\nNode: ${node.id}`);

    const result = await new Promise((resolve, reject) => {
      const proc = spawn('q', [
        'chat',
        '--no-interactive',
        '--agent', `src/agents/presets/${node.agentPreset}.q-agent.json`,
        '--trust-tools', flow.policies.toolTrust.join(','),
        node.params.goal || node.params.task
      ]);

      let output = '';
      proc.stdout.on('data', d => { output += d; process.stdout.write(d); });
      proc.on('close', code => code === 0 ? resolve(output) : reject(new Error('Failed')));
    });
  }

  console.log('\n✓ Flow completed');
}

// Install dependencies first
if (!require('fs').existsSync('node_modules')) {
  console.log('Installing dependencies...');
  require('child_process').execSync('npm init -y && npm install yaml', { stdio: 'inherit' });
}

executeFlow(process.argv[2]);
```

## Test Your Setup (5 minutes)

```bash
# Run the flow
node src/flows/executor.js src/flows/hello-world.q-flow.yaml

# Validate setup
curl -o validate-setup.sh https://raw.githubusercontent.com/your-repo/q-flow/main/scripts/validate-setup.sh
chmod +x validate-setup.sh
./validate-setup.sh
```

## Quick Test Commands

```bash
# Test MCP servers
q mcp test git
q mcp call git git_status --args '{"path": "."}'

# Test agent
q chat --agent src/agents/presets/planner.q-agent.json "Plan a simple TODO app"

# Test code generation
q chat --no-interactive "Create a function that adds two numbers"

# Test review
q review src/

# Test documentation
q doc src/flows/
```

## Common Commands Cheat Sheet

```bash
# Authentication
q login                              # Authenticate
q whoami                             # Check current user
q auth status                        # Check auth status

# Agents
q agent list                         # List agents
q agent register <config.json>       # Register agent
q agent validate <config.json>       # Validate config

# MCP
q mcp list                           # List servers
q mcp add --name <n> --command <c>   # Add server
q mcp test <name>                    # Test server

# Chat
q chat                               # Interactive chat
q chat --no-interactive "<prompt>"   # Single command
q chat --agent <config>              # Use specific agent

# Code Operations
q review <path>                      # Code review
q doc <path>                         # Generate docs
q test generate <file>               # Generate tests
```

## Troubleshooting Quick Fixes

| Issue | Quick Fix |
|-------|-----------|
| Q CLI not found | `export PATH="$HOME/.q/bin:$PATH"` |
| Auth failed | `q logout && q login` |
| MCP server error | `q mcp remove <name> && q mcp add ...` |
| Agent validation fails | Validate JSON: `cat config.json \| python3 -m json.tool` |
| VS Code disconnected | Reload window: `Cmd/Ctrl+Shift+P` → "Developer: Reload Window" |

## Next Steps

1. **Read Full Guide**: [AMAZON_Q_SETUP.md](./AMAZON_Q_SETUP.md) for detailed explanations
2. **View Diagrams**: [setup-flow-diagram.md](./setup-flow-diagram.md) for visual guides
3. **Build Flows**: Create more complex multi-agent workflows
4. **Customize Agents**: Add domain-specific capabilities
5. **Integrate CI/CD**: Automate flow execution in pipelines

## Getting Help

- **Validation Issues**: Run `./scripts/validate-setup.sh` for diagnostics
- **MCP Problems**: Check logs with `q logs --type mcp`
- **Agent Errors**: Use `q agent validate <config> --verbose`
- **Flow Failures**: Enable debug logging: `q config set log-level debug`

For detailed troubleshooting, see the main setup guide's troubleshooting section.

---

**Total Time: ~45 minutes**

Ready to build? Start with the hello-world flow and explore from there!
