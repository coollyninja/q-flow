# Q Framework Migration Examples - Quick Reference

## 📑 Examples at a Glance

### 1. Basic Setup (Start Here!)

#### 01-mcp-server-setup.ts
**What**: Initialize a vendor-neutral MCP server for Q Developer
**When**: Starting a new MCP server project
**Key Patterns**:
- ✅ Standard MCP SDK usage (not Claude-specific)
- ✅ Environment-aware configuration
- ✅ Graceful shutdown handling
- ✅ Transport-agnostic design

**Before/After**:
```typescript
// ❌ Claude-specific
new ClaudeFlowServer({ hostIntegration: "claude-code" })

// ✅ Q-compatible
new Server({ name: "flow-mcp", version: "0.1.0" })
```

#### 02-tool-registration.ts
**What**: Register MCP tools with Zod schemas
**When**: Adding new functionality to your MCP server
**Key Patterns**:
- ✅ Zod schema validation with `.strict()`
- ✅ Return instructions (not side effects)
- ✅ Structured error handling
- ✅ Q coordination patterns

**Key Insight**: Tools should return plans/instructions for Q to execute, not perform side effects directly.

---

### 2. Components

#### 01-transport-abstraction.ts
**What**: Support both STDIO and HTTP transports
**When**: Need to deploy locally (STDIO) or remotely (HTTP)
**Key Patterns**:
- ✅ STDIO for air-gapped/local use
- ✅ HTTP with OAuth 2.0 for remote teams
- ✅ Automatic transport selection via env vars
- ✅ Unified server interface

**Deploy Options**:
- **STDIO**: `MCP_TRANSPORT=stdio node server.js`
- **HTTP**: `MCP_TRANSPORT=http PORT=3000 node server.js`

---

### 3. State Management

#### 01-memory-patterns.ts
**What**: Persistent cross-session memory with SQLite
**When**: Need to store context, decisions, or TODOs between Q sessions
**Key Patterns**:
- ✅ ReasoningBank-style SQLite storage
- ✅ Full-text search (FTS5)
- ✅ TTL (automatic expiration)
- ✅ Namespace organization

**Use Cases**:
- Store implementation decisions
- Track TODOs and progress
- Cache expensive computations
- Build session context

**Example**:
```typescript
store.upsert("decision:auth", "Use JWT with 15min expiry", "decisions");
store.search("JWT");  // Find related decisions
```

---

### 4. API Integration

#### 01-git-operations.ts
**What**: Safe git operations with Q approval flow
**When**: Need to interact with git repositories
**Key Patterns**:
- ✅ Read-only operations (safe, no approval)
- ✅ Write operations return plans for Q to approve
- ✅ Protected branch checks
- ✅ Force push prevention
- ✅ Conventional commits validation

**Safety Features**:
- Validates commit messages
- Prevents force push to main/master
- Returns command sequences for Q to execute
- Checks for uncommitted changes

**Example**:
```typescript
// Tool returns plan:
{
  commands: [
    { command: "git add .", requiresApproval: false },
    { command: "git push origin main", requiresApproval: true }
  ],
  instructions: ["Q: Execute with allowedCommands..."]
}
```

---

### 5. Testing

#### 01-test-patterns.ts
**What**: Comprehensive testing strategies
**When**: Building production-ready MCP servers
**Key Patterns**:
- ✅ Unit tests for individual tools
- ✅ Integration tests with MCP Inspector
- ✅ Memory store tests
- ✅ Performance benchmarks
- ✅ Mocking strategies

**Test Types**:
1. **Unit**: Test tool logic in isolation
2. **Integration**: Test with MCP Inspector
3. **Memory**: Test persistence and search
4. **Performance**: Benchmark response times

**Run Tests**:
```bash
npm test                      # All tests
npm test -- --coverage       # With coverage
npx @modelcontextprotocol/inspector ./build/server.js  # Manual testing
```

---

### 6. Performance

#### 01-optimization-patterns.ts
**What**: Caching, batching, and monitoring
**When**: Optimizing for production workloads
**Key Patterns**:
- ✅ LRU caching with TTL
- ✅ Batch processing (10-100 items)
- ✅ Memoization for expensive functions
- ✅ Performance monitoring (P50, P95, P99)
- ✅ Lazy loading

**Performance Targets**:
- Response time: < 100ms (P95)
- Cache hit rate: > 80%
- Memory usage: < 512MB
- Concurrent requests: 100+ (HTTP)

**Example**:
```typescript
const optimized = new OptimizedMCPServer();
optimized.registerTool("search", {
  cacheable: true,
  cacheTtl: 60000,  // 1 minute
  cacheKeyFn: (input) => `${input.query}:${input.path}`
}, handler);
```

---

### 7. Error Handling

#### 01-error-patterns.ts
**What**: Robust error handling with recovery
**When**: Building reliable production systems
**Key Patterns**:
- ✅ Structured error codes
- ✅ Recovery suggestions
- ✅ Retry logic with exponential backoff
- ✅ Circuit breakers
- ✅ Error logging and monitoring

**Error Structure**:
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

**Retry Strategy**:
- Max 3 attempts
- Exponential backoff (100ms, 200ms, 400ms)
- Only retry transient errors

**Circuit Breaker**:
- Opens after 5 failures
- Resets after 30-60 seconds
- Prevents cascading failures

---

### 8. Configuration

#### 01-q-configuration.json
**What**: Complete Q Developer configuration
**When**: Connecting your MCP server to Q
**Key Sections**:
- ✅ STDIO vs HTTP configuration
- ✅ Tool permissions (allowedCommands, deniedCommands)
- ✅ OAuth setup (HTTP mode)
- ✅ Security settings
- ✅ Monitoring configuration

**Quick Setup**:
```bash
# Global config
cp 01-q-configuration.json ~/.aws/amazonq/default.json

# Workspace config
cp 01-q-configuration.json .amazonq/default.json
```

**Security Best Practices**:
- Start with restrictive permissions
- Use deniedCommands for dangerous operations
- Require approval for git push, file delete
- Enable monitoring in production

---

## 🎯 Quick Decision Guide

**Choose STDIO if:**
- Working locally/air-gapped
- Single developer
- No central policy needed
- Simplest setup

**Choose HTTP if:**
- Team deployment
- Central policy/audit
- Remote access needed
- OAuth required

**Choose Caching if:**
- Expensive read operations
- Repeated queries
- < 5 minute TTL acceptable

**Choose Circuit Breaker if:**
- Calling external services
- Need resilience
- Prevent cascading failures

---

## 🚀 Migration Path

### Phase 1: Basic Setup (1-2 days)
1. Start with `01-mcp-server-setup.ts`
2. Add tools from `02-tool-registration.ts`
3. Test with MCP Inspector
4. Choose transport (STDIO or HTTP)

### Phase 2: Core Features (3-5 days)
1. Add memory from `01-memory-patterns.ts`
2. Implement git ops from `01-git-operations.ts`
3. Add error handling from `01-error-patterns.ts`
4. Write tests from `01-test-patterns.ts`

### Phase 3: Production Ready (2-3 days)
1. Add optimizations from `01-optimization-patterns.ts`
2. Configure Q from `01-q-configuration.json`
3. Deploy (STDIO package or HTTP server)
4. Enable monitoring

### Phase 4: Iterate
1. Monitor error rates
2. Optimize cache hit rates
3. Add new tools as needed
4. Gather user feedback

---

## 📊 Code Statistics

- **Total Examples**: 9 files
- **Lines of Code**: ~3,500
- **Comments**: ~1,000
- **Before/After Comparisons**: 20+
- **Best Practices**: 60+
- **Common Mistakes**: 40+

---

## 🔗 Cross-References

**Memory Storage** used by:
- Error logging (store errors)
- Performance monitoring (store metrics)
- Git operations (store decisions)

**Error Handling** used by:
- All tools (structured errors)
- Performance (circuit breakers)
- API integration (retry logic)

**Transport** used by:
- All deployments (STDIO or HTTP)
- OAuth (HTTP only)
- Configuration (Q config)

---

## 💡 Pro Tips

1. **Start Simple**: Begin with STDIO, add HTTP later if needed
2. **Cache Aggressively**: Most read operations can be cached
3. **Log Everything**: Errors, performance, usage patterns
4. **Test Early**: Use MCP Inspector before connecting to Q
5. **Security First**: Start restrictive, expand gradually
6. **Monitor Always**: Track errors, latency, cache hits
7. **Document Well**: Your future self will thank you

---

## 🐛 Troubleshooting Quick Links

| Issue | Check Example | Section |
|-------|---------------|---------|
| Tool not found | 02-tool-registration.ts | Tool Registration |
| Permission denied | 01-q-configuration.json | Tool Permissions |
| OAuth failed | 01-transport-abstraction.ts | HTTP Transport |
| Slow responses | 01-optimization-patterns.ts | Caching |
| Repeated errors | 01-error-patterns.ts | Circuit Breaker |
| Memory leaks | 01-memory-patterns.ts | TTL & Cleanup |
| Git failures | 01-git-operations.ts | Error Handling |

---

## 📚 Next Steps

1. **Read**: Start with README.md for overview
2. **Learn**: Read PORT_TO_Q.md for detailed guide
3. **Code**: Follow examples in order (01, 02, 03...)
4. **Test**: Use MCP Inspector at each step
5. **Deploy**: Configure Q and test end-to-end
6. **Optimize**: Add caching and monitoring
7. **Iterate**: Gather feedback and improve

---

**Questions?** Check the main README.md or PORT_TO_Q.md for detailed explanations.

**Ready to start?** → `basic-setup/01-mcp-server-setup.ts`
