# Q MCP Server Quick Start Guide

Get started with Amazon Q Developer integration for Claude Flow in minutes.

## Installation

```bash
npm install -g claude-flow@alpha
```

## Quick Start

### 1. Start Q MCP Server (STDIO Mode)

```bash
# In your project directory
npx claude-flow q-mcp

# Or with specific working directory
npx claude-flow q-mcp --cwd /path/to/project
```

### 2. Configure Amazon Q Developer

Add to your MCP configuration file (`~/.mcp/config.json` or workspace settings):

```json
{
  "mcpServers": {
    "q-flow": {
      "command": "npx",
      "args": ["claude-flow@alpha", "q-mcp"],
      "cwd": "${workspaceFolder}"
    }
  }
}
```

### 3. Use Q Tools

Once configured, Amazon Q can use these tools:

```
q/repo_info         - Get repository information
q/code_search       - Search codebase
q/memory_search     - Search memory
q/memory_upsert     - Store memory
q/git_ops           - Git operations
q/tests_run         - Run tests
q/plan_apply_patch  - Apply patches
```

## Example Usage

### Repository Information

```javascript
// Ask Amazon Q:
"What's the current status of this repository?"

// Q will use q/repo_info:
{
  "tool": "q/repo_info",
  "input": { "includeStats": true }
}
```

### Code Search

```javascript
// Ask Amazon Q:
"Find all functions that handle authentication"

// Q will use q/code_search:
{
  "tool": "q/code_search",
  "input": {
    "pattern": "function.*auth",
    "filePattern": "*.ts"
  }
}
```

### Memory Management

```javascript
// Store important decisions:
{
  "tool": "q/memory_upsert",
  "input": {
    "type": "decision",
    "content": "Using JWT for authentication with 15-minute expiry"
  }
}

// Search later:
{
  "tool": "q/memory_search",
  "input": {
    "query": "authentication",
    "type": "decision"
  }
}
```

### Git Operations

```javascript
// Check repository status:
{
  "tool": "q/git_ops",
  "input": {
    "operation": "status"
  }
}

// Create a commit:
{
  "tool": "q/git_ops",
  "input": {
    "operation": "commit",
    "params": {
      "message": "feat: add authentication system"
    }
  }
}
```

### Run Tests

```javascript
{
  "tool": "q/tests_run",
  "input": {
    "testPath": "src/auth/*.test.ts",
    "timeout": 60000
  }
}
```

## HTTP Mode (Server)

For server-based integration:

```bash
# Start HTTP server
npx claude-flow q-mcp --transport http --port 3000

# With TLS
npx claude-flow q-mcp --transport http --port 3000 --tls
```

Configure MCP client:

```json
{
  "mcpServers": {
    "q-flow": {
      "url": "http://localhost:3000",
      "transport": "http"
    }
  }
}
```

## Programmatic Usage

```typescript
import { createQMCPServer } from 'claude-flow/q-mcp';

async function main() {
  // Create server
  const server = await createQMCPServer({
    transport: 'stdio',
    workingDirectory: process.cwd(),
  });

  // Server is now running and ready to handle MCP requests
  console.log('Q MCP Server started');

  // Handle shutdown
  process.on('SIGINT', async () => {
    await server.stop();
    process.exit(0);
  });
}

main();
```

## Environment Configuration

Create `.env` file in your project:

```bash
# Transport
Q_MCP_TRANSPORT=stdio

# Memory
Q_MCP_MEMORY_BACKEND=sqlite
Q_MCP_MEMORY_DB_PATH=.q-flow/memory.db

# Git
Q_MCP_GIT_AUTO_FETCH=false
Q_MCP_GIT_DEFAULT_BRANCH=main

# Tests
Q_MCP_TEST_COMMAND=npm test
Q_MCP_TEST_TIMEOUT=300000
```

## Workflow Examples

### Feature Development Workflow

```javascript
// 1. Check current status
q/repo_info { includeStats: true }

// 2. Search for related code
q/code_search {
  pattern: "authentication",
  filePattern: "src/**/*.ts"
}

// 3. Store development plan
q/memory_upsert {
  type: "plan",
  content: "Implement OAuth2 authentication..."
}

// 4. Make changes and create branch
q/git_ops {
  operation: "branch",
  params: { branch: "feat/oauth2" }
}

// 5. Run tests
q/tests_run {
  command: "npm test"
}

// 6. Commit changes
q/git_ops {
  operation: "commit",
  params: { message: "feat: add OAuth2 support" }
}
```

### Bug Fix Workflow

```javascript
// 1. Search for the issue
q/code_search {
  pattern: "bug|fixme|todo",
  filePattern: "*.ts"
}

// 2. Check memory for related context
q/memory_search {
  query: "authentication bug",
  limit: 10
}

// 3. View git history
q/git_ops {
  operation: "log",
  params: { limit: 20 }
}

// 4. Apply patch
q/plan_apply_patch {
  patch: "--- a/auth.ts\n+++ b/auth.ts\n...",
  dryRun: false
}

// 5. Run tests
q/tests_run {}

// 6. Document the fix
q/memory_upsert {
  type: "bugfix",
  content: "Fixed authentication token expiry issue"
}
```

## Troubleshooting

### Server Won't Start

```bash
# Check Node.js version (requires >= 18)
node --version

# Check installation
npx claude-flow --version

# Verbose logging
DEBUG=* npx claude-flow q-mcp
```

### Ripgrep Not Found

```bash
# Install ripgrep for faster code search
# macOS
brew install ripgrep

# Ubuntu/Debian
apt-get install ripgrep

# Windows
choco install ripgrep

# Or use grep fallback (automatic)
```

### Git Operations Fail

```bash
# Ensure Git is installed
git --version

# Check repository status
cd /path/to/project
git status
```

### Memory Database Issues

```bash
# Reset memory database
rm -rf .q-flow/memory.db

# Verify permissions
ls -la .q-flow/
```

## Performance Tips

1. **Use ripgrep**: Install ripgrep for 100x faster code search
2. **Limit results**: Set `maxResults` to avoid overwhelming responses
3. **Cache memory**: Memory operations are cached automatically
4. **Batch operations**: Use memory wisely to batch related queries

## Next Steps

- Read the [full documentation](./README.md)
- Explore [tool schemas](./tools/)
- Check [integration examples](../../examples/)
- Join our [Discord community](https://discord.gg/claude-flow)

## Support

- **Issues**: https://github.com/ruvnet/claude-flow/issues
- **Discussions**: https://github.com/ruvnet/claude-flow/discussions
- **Email**: support@claude-flow.dev

---

**Happy coding with Q MCP! 🚀**
