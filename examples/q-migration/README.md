# Q Framework Migration Examples

Comprehensive code examples for migrating Claude Flow to Amazon Q Developer MCP servers.

## 📁 Directory Structure

```
q-migration/
├── basic-setup/          # MCP server initialization and tool registration
├── components/           # Transport abstraction (STDIO/HTTP)
├── state-management/     # Persistent memory with ReasoningBank patterns
├── api-integration/      # Git operations and external APIs
├── testing/              # Testing patterns and strategies
├── performance/          # Optimization and caching
├── error-handling/       # Robust error handling and recovery
├── config/               # Q Developer configuration examples
└── README.md            # This file
```

## 🚀 Quick Start

### 1. Basic Setup

Start with the basic MCP server setup:

```bash
# Install dependencies
npm install @modelcontextprotocol/sdk zod better-sqlite3

# Create server from example
cp examples/q-migration/basic-setup/01-mcp-server-setup.ts src/server.ts
cp examples/q-migration/basic-setup/02-tool-registration.ts src/tools.ts
```

### 2. Configure Q Developer

Copy the configuration template:

```bash
# For HTTP (remote) deployment
mkdir -p ~/.aws/amazonq
cp examples/q-migration/config/01-q-configuration.json ~/.aws/amazonq/default.json

# For workspace-specific config
mkdir -p .amazonq
cp examples/q-migration/config/01-q-configuration.json .amazonq/default.json
```

Edit the configuration:
- For **STDIO**: Set `command` and `args`
- For **HTTP**: Set `url` and `auth` details

### 3. Test with MCP Inspector

Before connecting to Q, test your server:

```bash
# STDIO mode
npx @modelcontextprotocol/inspector ./build/server.js

# HTTP mode
npx @modelcontextprotocol/inspector --url https://your-server.com/mcp
```

### 4. Connect to Q Developer

#### CLI:
```bash
q chat
/mcp        # Trigger OAuth flow (HTTP) or verify connection (STDIO)
/tools      # List available tools
```

#### IDE:
1. Open Q Developer panel
2. Go to Settings → Tools → MCP Servers
3. Add server configuration
4. Set tool permissions

## 📚 Example Overview

### Basic Setup

**01-mcp-server-setup.ts**
- Vendor-neutral MCP server initialization
- Environment configuration
- Graceful startup/shutdown
- Transport-agnostic design

**02-tool-registration.ts**
- Tool registration with Zod schemas
- Input validation
- Error handling
- Q-compatible patterns (returns instructions, not side effects)

**Key Differences from Claude:**
```typescript
// ❌ Claude-specific
const server = new ClaudeFlowServer({
  hostIntegration: "claude-code"  // Doesn't work with Q
});

// ✅ Q-compatible
const server = new Server({
  name: "flow-mcp",
  version: "0.1.0"
  // No host-specific config
});
```

### Components

**01-transport-abstraction.ts**
- STDIO transport for local/air-gapped use
- HTTP transport with OAuth 2.0 for remote deployment
- Transport factory for automatic selection
- Unified server interface

**Usage:**
```typescript
const server = new TransportAgnosticServer();
await server.start(); // Automatically uses STDIO or HTTP based on env
```

### State Management

**01-memory-patterns.ts**
- ReasoningBank-style SQLite storage
- Persistent cross-session memory
- Full-text search
- TTL (time-to-live) support
- Namespace organization

**Key Features:**
- Survives Q restarts
- Works in both STDIO and HTTP modes
- Fast full-text search (FTS5)
- Automatic expiration

### API Integration

**01-git-operations.ts**
- Read-only git operations (safe)
- Write operations via Q approval
- Protected branch checks
- Conventional commits validation
- Force push prevention

**Q Approval Flow:**
```typescript
// Tool returns plan, Q executes with approval
{
  plan: {
    commands: [
      { command: "git add .", requiresApproval: false },
      { command: "git commit -m 'msg'", requiresApproval: false },
      { command: "git push origin main", requiresApproval: true }
    ]
  },
  instructions: ["Q: Please execute with execute_bash..."]
}
```

### Testing

**01-test-patterns.ts**
- Unit tests for individual tools
- Integration tests with MCP Inspector
- Memory store tests
- Mocking strategies
- Performance benchmarks

**Run tests:**
```bash
npm test                           # All tests
npm test -- memory-patterns        # Specific test
npm test -- --coverage            # With coverage
```

### Performance

**01-optimization-patterns.ts**
- LRU caching with configurable TTL
- Batch processing for multiple operations
- Lazy loading for heavy dependencies
- Performance monitoring
- Memoization

**Example:**
```typescript
const optimized = new OptimizedMCPServer();

optimized.registerTool("search", {
  cacheable: true,      // Enable caching
  cacheTtl: 60000,     // 1 minute
  cacheKeyFn: (input) => `${input.query}:${input.path}`
}, handler);
```

### Error Handling

**01-error-patterns.ts**
- Structured error codes
- Recovery suggestions
- Retry logic with exponential backoff
- Circuit breakers
- Error logging and monitoring

**Structured Errors:**
```typescript
{
  code: "GIT_ERROR",
  message: "Not a git repository",
  recoverable: false,
  retryable: false,
  suggestions: [
    "Initialize git: git init",
    "Clone a repository: git clone <url>"
  ]
}
```

### Configuration

**01-q-configuration.json**
- Complete Q Developer configuration
- STDIO and HTTP examples
- Tool permissions (allowedCommands, deniedCommands)
- Security settings
- Monitoring setup

## 🎯 Migration Checklist

Use this checklist when migrating from Claude Flow:

### Pre-Migration
- [ ] Fork Claude Flow repository
- [ ] Review tool dependencies
- [ ] Identify Claude-specific code
- [ ] Plan transport strategy (STDIO vs HTTP)
- [ ] Review security requirements

### Core Changes
- [ ] Replace Claude-specific server with MCP SDK
- [ ] Convert tools to MCP format with Zod schemas
- [ ] Remove direct file I/O (return instructions for Q)
- [ ] Implement transport abstraction
- [ ] Add ReasoningBank-style memory
- [ ] Implement structured error handling

### Testing
- [ ] Unit test all tools
- [ ] Test with MCP Inspector (STDIO)
- [ ] Test with MCP Inspector (HTTP)
- [ ] Test OAuth flow (HTTP only)
- [ ] Test Q integration (end-to-end)
- [ ] Performance benchmarks

### Deployment
- [ ] Configure Q Developer (CLI or IDE)
- [ ] Set tool permissions
- [ ] Configure allow/deny lists
- [ ] Deploy server (HTTP) or package binary (STDIO)
- [ ] Enable monitoring
- [ ] Document for users

### Post-Deployment
- [ ] Monitor error rates
- [ ] Review logs
- [ ] Optimize cache hit rates
- [ ] Gather user feedback
- [ ] Iterate on tool designs

## 🔒 Security Best Practices

1. **Tool Permissions**
   - Start restrictive, expand gradually
   - Use deniedCommands for dangerous operations
   - Require approval for git push, file delete

2. **OAuth (HTTP mode)**
   - Use short-lived tokens (15-60 minutes)
   - Implement token rotation
   - Validate all requests
   - Use mTLS for extra security

3. **Input Validation**
   - Always use Zod schemas with `.strict()`
   - Validate file paths (no ../)
   - Sanitize shell commands
   - Limit input sizes

4. **Secrets Management**
   - Never store secrets in code
   - Use environment variables
   - Rotate credentials regularly
   - Use secure vaults (AWS Secrets Manager, etc.)

## 📊 Performance Targets

- **Tool Response Time**: < 100ms (P95)
- **Cache Hit Rate**: > 80%
- **Memory Usage**: < 512MB
- **Concurrent Requests**: 100+ (HTTP mode)
- **Database Size**: < 100MB (memory store)

## 🐛 Common Issues

### "Tool not found"
- Verify tool is registered: `/tools` in Q CLI
- Check tool permissions in Q config
- Restart Q Developer

### "Permission denied"
- Review allowedCommands/deniedCommands
- Check allowedPaths/deniedPaths
- Enable tool in Q settings

### "OAuth failed" (HTTP mode)
- Verify clientId and secrets
- Check authorization URL
- Ensure token endpoint is accessible
- Review CORS settings

### "Circuit breaker open"
- Wait for reset timeout (30-60s)
- Check external service health
- Review error logs

## 📖 Additional Resources

- [MCP Specification](https://modelcontextprotocol.io)
- [Amazon Q Developer Docs](https://docs.aws.amazon.com/amazonq/)
- [MCP SDK TypeScript](https://www.npmjs.com/package/@modelcontextprotocol/sdk)
- [MCP Inspector](https://modelcontextprotocol.io/docs/tools/inspector)

## 🤝 Contributing

To add new examples:

1. Create new file in appropriate directory
2. Follow existing naming convention (NN-descriptive-name.ts)
3. Include:
   - ❌ BEFORE: Claude-specific pattern
   - ✅ AFTER: Q-compatible pattern
   - Clear comments explaining the code
   - Best practices section
   - Common mistakes section
   - Performance considerations

## 📝 License

MIT - Same as Claude Flow

---

**Need Help?**
- Review docs/PORT_TO_Q.md for detailed migration guide
- Check examples for specific patterns
- Test with MCP Inspector before connecting to Q
- Start with STDIO mode (simpler) before HTTP

**Ready to migrate?** Start with `basic-setup/01-mcp-server-setup.ts`!
