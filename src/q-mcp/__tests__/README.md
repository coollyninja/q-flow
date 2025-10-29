# Q MCP Server Test Suite

Comprehensive test suite for Q Developer MCP server with 80%+ code coverage.

## Test Structure

```
__tests__/
├── server.test.ts           # MCP server tests
├── tools/                   # Tool-specific tests
│   ├── repo-info.test.ts    # Repository info tool
│   ├── code-search.test.ts  # Code search tool
│   ├── memory.test.ts       # Memory tools (search/upsert/list)
│   ├── git-ops.test.ts      # Git operations tool
│   ├── tests.test.ts        # Test runner tool
│   └── patch.test.ts        # Patch application tool
├── integration/             # Integration tests
│   └── mcp-inspector.test.ts # MCP protocol compliance
├── e2e/                     # End-to-end tests
│   └── workflow.test.ts     # Complete Q Developer workflows
├── performance/             # Performance tests
│   └── benchmarks.test.ts   # Performance benchmarks
├── security/                # Security tests
│   └── validation.test.ts   # Security validation
├── utils/                   # Test utilities
│   └── test-helpers.ts      # Helper functions
├── mocks/                   # Mock implementations
│   └── tool-mocks.ts        # Tool mocks
├── jest.config.js           # Jest configuration
├── setup.ts                 # Test setup
└── README.md                # This file
```

## Running Tests

### All Tests
```bash
npm test -- src/q-mcp/__tests__/
```

### Specific Test Categories
```bash
# Unit tests
npm test -- src/q-mcp/__tests__/tools/

# Integration tests
npm test -- src/q-mcp/__tests__/integration/

# E2E tests
npm test -- src/q-mcp/__tests__/e2e/

# Performance tests
npm test -- src/q-mcp/__tests__/performance/

# Security tests
npm test -- src/q-mcp/__tests__/security/
```

### Coverage Report
```bash
npm test -- src/q-mcp/__tests__/ --coverage
```

### Watch Mode
```bash
npm test -- src/q-mcp/__tests__/ --watch
```

## Test Categories

### 1. Unit Tests (tools/)
- **repo_info**: Repository information and Git status
- **code_search**: Code search with ripgrep/grep
- **memory**: Memory search, upsert, and list operations
- **git_ops**: Git operations (status, diff, log, commit, etc.)
- **tests**: Test execution and result parsing
- **patch**: Patch application and conflict detection

### 2. Integration Tests (integration/)
- **mcp-inspector**: MCP protocol compliance and tool registration
- Server initialization and lifecycle
- Health checks and metrics

### 3. End-to-End Tests (e2e/)
- **workflow**: Complete Q Developer workflows
  - Feature implementation cycle
  - Bug fix workflow
  - Code review process
  - Refactoring workflow
  - Error recovery
  - Multi-file operations

### 4. Performance Tests (performance/)
- **benchmarks**: Performance benchmarks
  - Response time benchmarks
  - Concurrent request handling
  - Memory usage monitoring
  - Throughput under load
  - Scalability tests
  - Cache performance

### 5. Security Tests (security/)
- **validation**: Security validation
  - Input sanitization
  - Path traversal prevention
  - Command injection prevention
  - Resource limits
  - Patch security
  - Error message security
  - Data validation

## Coverage Goals

- **Statements**: >80%
- **Branches**: >75%
- **Functions**: >80%
- **Lines**: >80%

## Test Conventions

### Naming
- Test files: `*.test.ts`
- Test suites: `describe('ToolName', ...)`
- Test cases: `it('should do something', ...)`

### Structure
```typescript
describe('Tool/Feature', () => {
  // Setup
  beforeEach(() => {
    // Test setup
  });

  afterEach(() => {
    // Cleanup
  });

  describe('Category', () => {
    it('should test specific behavior', () => {
      // Arrange
      // Act
      // Assert
    });
  });
});
```

### Assertions
- Use `expect()` for assertions
- Test both success and error cases
- Test edge cases and boundary conditions
- Include performance assertions where relevant

## Mock Data

Test utilities and mocks are available in:
- `utils/test-helpers.ts`: Helper functions
- `mocks/tool-mocks.ts`: Mock implementations

## Best Practices

1. **Isolation**: Tests should be independent
2. **Cleanup**: Always clean up resources in `afterEach`
3. **Timeouts**: Set appropriate timeouts for long-running tests
4. **Assertions**: Use clear, descriptive assertions
5. **Coverage**: Aim for 80%+ coverage
6. **Performance**: Include performance benchmarks
7. **Security**: Test input validation and sanitization
8. **Documentation**: Document test purpose and expectations

## Continuous Integration

Tests are run automatically on:
- Pull requests
- Main branch commits
- Release branches

CI configuration ensures:
- All tests pass
- Coverage thresholds are met
- Performance benchmarks are within limits
- Security tests pass

## Troubleshooting

### Common Issues

1. **Timeout errors**: Increase timeout in test or Jest config
2. **File cleanup**: Ensure `afterEach` cleans up temp files
3. **Git operations**: Some tests require Git to be installed
4. **Permissions**: Some tests may require specific file permissions

### Debug Mode
```bash
npm test -- src/q-mcp/__tests__/ --verbose --detectOpenHandles
```

## Contributing

When adding new features:
1. Write tests first (TDD)
2. Ensure 80%+ coverage
3. Include edge cases
4. Add performance tests for critical paths
5. Add security tests for user input
6. Update this README if needed

## Contact

For questions or issues with tests, please refer to the main project documentation or open an issue on GitHub.

---

**Test Suite Version**: 1.0.0
**Last Updated**: 2025-10-28
**Maintainer**: Q Flow Testing Team
