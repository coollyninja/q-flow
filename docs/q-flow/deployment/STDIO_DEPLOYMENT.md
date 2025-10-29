# Q Flow MCP Server - STDIO Deployment Guide

## Overview

This guide covers deploying Q Flow MCP Server in STDIO (Standard Input/Output) mode for local development with Amazon Q Developer.

## Prerequisites

- Node.js 18+ installed
- Amazon Q Developer IDE extension
- Q Flow package installed (`npm install -g q-flow`)

## Installation

### 1. Build Q Flow MCP Server

```bash
# Clone the repository
git clone https://github.com/your-org/q-flow.git
cd q-flow

# Install dependencies
npm install

# Build the project
npm run build
```

### 2. Configure Amazon Q Developer

Update your Amazon Q Developer configuration file to include the Q Flow MCP server.

**Location**: `~/.aws/amazon-q/mcp-config.json` (or IDE-specific location)

```json
{
  "mcpServers": {
    "q-flow": {
      "command": "node",
      "args": [
        "/absolute/path/to/q-flow/dist/index.js"
      ],
      "env": {
        "NODE_ENV": "development",
        "LOG_LEVEL": "info",
        "Q_FLOW_MODE": "stdio"
      }
    }
  },
  "allowedTools": [
    "q-flow:*"
  ]
}
```

### 3. Verify Configuration

Copy the provided configuration template:

```bash
cp config/q-developer/stdio.json ~/.aws/amazon-q/mcp-config.json
```

Update the `args` path to point to your Q Flow installation:

```bash
# Find your Q Flow installation path
which q-flow
# or
npm list -g q-flow
```

## Configuration Options

### Environment Variables

| Variable | Description | Default | Values |
|----------|-------------|---------|--------|
| `NODE_ENV` | Runtime environment | `development` | `development`, `production` |
| `LOG_LEVEL` | Logging verbosity | `info` | `error`, `warn`, `info`, `debug` |
| `Q_FLOW_MODE` | MCP transport mode | `stdio` | `stdio`, `http` |
| `MEMORY_BACKEND` | Memory storage backend | `sqlite` | `sqlite`, `memory` |
| `SQLITE_PATH` | SQLite database path | `./.swarm/memory.db` | Any valid path |

### Example Development Configuration

```json
{
  "mcpServers": {
    "q-flow": {
      "command": "node",
      "args": [
        "/Users/developer/projects/q-flow/dist/index.js"
      ],
      "env": {
        "NODE_ENV": "development",
        "LOG_LEVEL": "debug",
        "Q_FLOW_MODE": "stdio",
        "MEMORY_BACKEND": "sqlite",
        "SQLITE_PATH": "/Users/developer/.q-flow/dev.db"
      }
    }
  },
  "allowedTools": [
    "q-flow:swarm:*",
    "q-flow:agent:*",
    "q-flow:task:*",
    "q-flow:memory:*",
    "q-flow:neural:*",
    "q-flow:github:*"
  ]
}
```

## Starting the Server

### From IDE

1. Open Amazon Q Developer in your IDE
2. The MCP server will start automatically when Q Developer initializes
3. Check the MCP logs to verify startup

### Manual Testing

Test the MCP server manually using stdio:

```bash
# Run the server in stdio mode
NODE_ENV=development LOG_LEVEL=debug Q_FLOW_MODE=stdio node dist/index.js
```

Send a test message via stdin:

```json
{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}
```

You should receive a JSON-RPC response with available tools.

## Troubleshooting

### Server Not Starting

**Symptom**: MCP server doesn't appear in Q Developer

**Solutions**:
1. Check the path to `index.js` is absolute and correct
2. Verify Node.js version: `node --version` (must be 18+)
3. Check Q Developer logs for error messages
4. Ensure the build is complete: `npm run build`

### Module Not Found Errors

**Symptom**: `Error: Cannot find module...`

**Solutions**:
1. Run `npm install` in the Q Flow directory
2. Check that `dist/` folder exists and contains built files
3. Verify `package.json` dependencies are installed

### Permission Denied

**Symptom**: `EACCES: permission denied`

**Solutions**:
1. Ensure the MCP server files are readable: `chmod +x dist/index.js`
2. Check directory permissions
3. Run with appropriate user permissions

### Database Lock Errors

**Symptom**: `SQLITE_BUSY: database is locked`

**Solutions**:
1. Close other instances of Q Flow MCP
2. Delete the lock file: `rm /path/to/memory.db-wal`
3. Use a unique database path per instance

## Logs and Debugging

### Enable Debug Logging

```json
{
  "env": {
    "LOG_LEVEL": "debug",
    "DEBUG": "q-flow:*"
  }
}
```

### Log Locations

- **IDE Console**: Check Q Developer output panel
- **File Logs**: `./logs/q-flow.log` (if configured)
- **System Logs**:
  - macOS: `~/Library/Logs/Amazon Q/`
  - Windows: `%APPDATA%\Amazon Q\logs\`
  - Linux: `~/.local/share/amazon-q/logs/`

### Common Log Messages

```
[INFO] Q Flow MCP Server starting in STDIO mode
[INFO] Memory backend: sqlite (/path/to/memory.db)
[INFO] Server ready, awaiting commands
```

## Testing the Integration

### 1. Verify Tool Discovery

In Amazon Q Developer, ask:

```
What Q Flow tools are available?
```

Expected response should list all Q Flow MCP tools:
- `q-flow:swarm:init`
- `q-flow:agent:spawn`
- `q-flow:task:orchestrate`
- etc.

### 2. Test Basic Commands

Initialize a swarm:

```
Use Q Flow to initialize a mesh swarm with 5 agents
```

This should invoke `q-flow:swarm:init` tool.

### 3. Verify Memory Persistence

```
Store the value "test-data" in Q Flow memory with key "test-key"
Retrieve the value from Q Flow memory with key "test-key"
```

## Performance Optimization

### SQLite Optimization

For better STDIO performance:

```json
{
  "env": {
    "SQLITE_JOURNAL_MODE": "WAL",
    "SQLITE_SYNCHRONOUS": "NORMAL",
    "SQLITE_CACHE_SIZE": "-64000"
  }
}
```

### Memory Backend

For maximum speed in development (no persistence):

```json
{
  "env": {
    "MEMORY_BACKEND": "memory"
  }
}
```

## Upgrading

### Update Q Flow

```bash
cd /path/to/q-flow
git pull
npm install
npm run build
```

Restart your IDE to reload the MCP server.

### Version Compatibility

| Q Flow Version | Amazon Q Developer | Node.js |
|----------------|-------------------|---------|
| 2.x | Latest | 18+ |
| 1.x | 1.0+ | 16+ |

## Security Considerations

### STDIO Mode Security

- STDIO mode runs with your user permissions
- No network exposure
- Direct process communication only
- Safe for local development

### Data Privacy

- All data stored locally in SQLite
- No external network calls (unless using GitHub integration)
- Memory database cleared on restart (if using `memory` backend)

## Next Steps

- [HTTP Deployment Guide](HTTP_DEPLOYMENT.md) - Team collaboration
- [Kubernetes Deployment](KUBERNETES_DEPLOYMENT.md) - Enterprise deployment
- [Monitoring Guide](MONITORING.md) - Observability setup

## Support

- GitHub Issues: https://github.com/your-org/q-flow/issues
- Documentation: https://q-flow.docs.example.com
- Community: https://discord.gg/q-flow
