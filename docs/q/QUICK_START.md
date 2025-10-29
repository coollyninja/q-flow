# Claude Flow → Amazon Q Developer: Quick Start

**🚀 Get started in 30 minutes**

---

## Prerequisites

```bash
# 1. Verify Amazon Q is installed
q --version  # or qchat --version
# Required: ≥ v1.85.0

# 2. Check Node.js
node --version
# Required: ≥ 20.0.0

# 3. Clone Flow Q MCP (or create from scratch)
git clone https://github.com/your-org/flow-q-mcp
cd flow-q-mcp
```

---

## 30-Minute Setup

### Step 1: Build MCP Server (10 min)

```bash
# Install dependencies
npm install @modelcontextprotocol/sdk zod
npm install -D typescript @types/node

# Create minimal server
cat > src/server.ts << 'EOF'
import { Server } from "@modelcontextprotocol/sdk/server";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio";
import { z } from "zod";
import { execSync } from 'child_process';

const server = new Server(
  { name: "flow-q-mcp", version: "0.1.0" },
  { capabilities: { tools: {} } }
);

// Essential tool: repo_info
server.setRequestHandler("tools/list", async () => {
  return {
    tools: [{
      name: "repo_info",
      description: "Get repository status and branch information",
      inputSchema: {
        type: "object",
        properties: {
          cwd: { type: "string", default: process.cwd() }
        }
      }
    }]
  };
});

server.setRequestHandler("tools/call", async (request) => {
  if (request.params.name === "repo_info") {
    const input = z.object({ cwd: z.string().default(process.cwd()) })
      .parse(request.params.arguments);

    try {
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
          }, null, 2)
        }]
      };
    } catch (error) {
      return {
        content: [{
          type: "text",
          text: JSON.stringify({ error: error.message })
        }],
        isError: true
      };
    }
  }

  throw new Error(`Unknown tool: ${request.params.name}`);
});

const transport = new StdioServerTransport();
server.connect(transport);
EOF

# Build
npx tsc --init
npm run build
```

### Step 2: Configure Amazon Q (5 min)

```bash
# Create Q configuration
mkdir -p .amazonq
cat > .amazonq/default.json << 'EOF'
{
  "mcpServers": {
    "flow": {
      "command": "node",
      "args": ["./dist/server.js"],
      "timeout": 60000,
      "enabled": true
    }
  },
  "allowedTools": ["fs_read", "fs_write", "execute_bash"],
  "toolsSettings": {
    "fs_read": {
      "allowedPaths": ["${workspaceFolder}/**"]
    },
    "fs_write": {
      "allowedPaths": ["${workspaceFolder}/**"]
    },
    "execute_bash": {
      "allowedCommands": ["git status", "git diff .*", "npm test"],
      "autoAllowReadonly": true
    }
  }
}
EOF
```

### Step 3: Test Connection (5 min)

```bash
# Start Q Developer
q chat

# In Q chat:
/mcp
# Should show: "Connected to MCP servers: flow"

/tools
# Should show: repo_info

# Test the tool
> "Use the repo_info tool to analyze this repository"
# Should return branch and status information

# Success! ✅
```

### Step 4: Add More Tools (10 min)

```typescript
// src/tools/code-search.ts
import { execSync } from 'child_process';

export const codeSearchTool = {
  name: "code_search",
  description: "Search codebase for patterns",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string" },
      cwd: { type: "string", default: process.cwd() }
    },
    required: ["query"]
  },
  handler: async (input: any) => {
    try {
      // Use ripgrep if available, otherwise grep
      const results = execSync(`rg -n "${input.query}" || grep -rn "${input.query}" .`, {
        cwd: input.cwd,
        maxBuffer: 1024 * 1024
      }).toString();

      return {
        content: [{
          type: "text",
          text: results
        }]
      };
    } catch (error) {
      return {
        content: [{
          type: "text",
          text: "No matches found"
        }]
      };
    }
  }
};

// Register in server.ts
server.setRequestHandler("tools/list", async () => {
  return {
    tools: [
      repoInfoTool,
      codeSearchTool  // Add this
    ]
  };
});
```

---

## Essential Tools Checklist

Add these 6 core tools for MVP:

- [x] `repo_info` - Repository status
- [ ] `code_search` - Search codebase
- [ ] `memory_search` - Search memory
- [ ] `memory_upsert` - Store memory
- [ ] `git_ops` - Git operations
- [ ] `tests_run` - Run tests

---

## Quick Commands

```bash
# Development
npm run build          # Build TypeScript
npm run test          # Run tests
npx @modelcontextprotocol/inspector ./dist/server.js  # Test server

# Q Developer
q chat                # Start chat
/mcp                  # Check MCP connection
/tools                # List available tools

# Troubleshooting
tail -f ~/.flow-q/logs/mcp-server.log  # View logs
q restart             # Restart Q daemon
```

---

## Common Issues

**"Server not loaded"**
```bash
# Check server runs standalone
node dist/server.js
# Should not error

# Check Q config
jq . .amazonq/default.json
# Should be valid JSON

# Restart Q
q restart
```

**"Permission denied"**
```json
// Add to .amazonq/default.json
{
  "toolsSettings": {
    "fs_read": {
      "allowedPaths": ["${workspaceFolder}/**", "/path/to/add"]
    }
  }
}
```

**"Tool not found"**
```bash
# Verify tool is registered
npx @modelcontextprotocol/inspector ./dist/server.js
# Should list all tools

# Rebuild
npm run build
```

---

## Next Steps

1. ✅ **You're running!** Basic MCP server connected to Q
2. 📖 **Read the full guide:** `/docs/q/MIGRATION_GUIDE.md`
3. 🔧 **Add memory tools:** Persistent state across sessions
4. 🎯 **Add SPARC prompts:** Methodology templates
5. 🚀 **Deploy to production:** HTTP mode with OAuth

---

## Resources

- **Full Migration Guide:** `/docs/q/MIGRATION_GUIDE.md`
- **AWS Q Docs:** https://docs.aws.amazon.com/amazonq/
- **MCP Protocol:** https://modelcontextprotocol.io/
- **Claude Flow:** https://github.com/ruvnet/claude-flow

---

**Questions?** See [Troubleshooting Guide](./MIGRATION_GUIDE.md#troubleshooting-guide) or contact support.
