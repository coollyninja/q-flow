/**
 * Example 6: Testing Patterns for Q Framework MCP Servers
 *
 * Shows comprehensive testing strategies for MCP servers that work with Q.
 * Includes unit tests, integration tests, and MCP Inspector usage.
 *
 * Key testing approaches:
 * - Unit test individual tools
 * - Integration test with MCP Inspector
 * - Mock Q's built-in tools
 * - Test both STDIO and HTTP transports
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, jest } from "@jest/globals";
import { Server } from "@modelcontextprotocol/sdk/server";
import { MemoryStore } from "../state-management/01-memory-patterns";
import * as fs from "node:fs/promises";
import * as path from "node:path";

// ❌ BEFORE: No testing strategy
// // Just hope it works...

// ✅ AFTER: Comprehensive test suite

/**
 * Test utilities
 */
class TestMCPServer {
  private server: Server;
  private testDir: string;

  constructor() {
    this.server = new Server({ name: "test-server", version: "0.0.0" });
    this.testDir = path.join(process.cwd(), ".test-tmp");
  }

  getServer(): Server {
    return this.server;
  }

  async setup(): Promise<void> {
    // Create test directory
    await fs.mkdir(this.testDir, { recursive: true });
  }

  async teardown(): Promise<void> {
    // Clean up test directory
    await fs.rm(this.testDir, { recursive: true, force: true });
  }

  async callTool(name: string, input: unknown): Promise<unknown> {
    // Simulate MCP tool call
    const tools = this.server.listTools();
    const tool = tools.find(t => t.name === name);

    if (!tool) {
      throw new Error(`Tool not found: ${name}`);
    }

    // @ts-ignore - accessing private method for testing
    return await tool.handler({ input });
  }
}

/**
 * Unit Tests - Individual Tools
 */
describe("MCP Tools", () => {
  let testServer: TestMCPServer;

  beforeAll(async () => {
    testServer = new TestMCPServer();
    await testServer.setup();

    // Register tools
    const server = testServer.getServer();
    // ... register your tools ...
  });

  afterAll(async () => {
    await testServer.teardown();
  });

  describe("repo_info tool", () => {
    it("should return current branch and changes", async () => {
      const result = await testServer.callTool("repo_info", {
        cwd: process.cwd()
      });

      expect(result).toMatchObject({
        branch: expect.any(String),
        changes: expect.any(Array)
      });
    });

    it("should handle non-git directories", async () => {
      await expect(
        testServer.callTool("repo_info", {
          cwd: "/tmp"
        })
      ).rejects.toThrow(/git/i);
    });

    it("should detect uncommitted changes", async () => {
      // Create test git repo
      const testRepo = path.join(testServer["testDir"], "test-repo");
      await fs.mkdir(testRepo, { recursive: true });

      // Initialize git
      const { execFile } = await import("node:child_process");
      const { promisify } = await import("node:util");
      const execFileAsync = promisify(execFile);

      await execFileAsync("git", ["init"], { cwd: testRepo });
      await execFileAsync("git", ["config", "user.name", "Test"], { cwd: testRepo });
      await execFileAsync("git", ["config", "user.email", "test@example.com"], { cwd: testRepo });

      // Create file
      await fs.writeFile(path.join(testRepo, "test.txt"), "content");

      const result = await testServer.callTool("repo_info", {
        cwd: testRepo
      });

      expect(result).toMatchObject({
        changes: expect.arrayContaining([
          expect.objectContaining({
            path: "test.txt",
            status: expect.stringContaining("untracked")
          })
        ])
      });
    });
  });

  describe("code_search tool", () => {
    beforeEach(async () => {
      // Create test files
      const testFiles = [
        { path: "test1.ts", content: "export function hello() { return 'world'; }" },
        { path: "test2.ts", content: "export function goodbye() { return 'world'; }" },
        { path: "test3.js", content: "console.log('hello');" }
      ];

      for (const file of testFiles) {
        await fs.writeFile(
          path.join(testServer["testDir"], file.path),
          file.content
        );
      }
    });

    it("should find matching patterns", async () => {
      const result = await testServer.callTool("code_search", {
        query: "function",
        cwd: testServer["testDir"]
      });

      expect(result).toMatchObject({
        success: true,
        matches: expect.arrayContaining([
          expect.objectContaining({
            file: expect.stringMatching(/test[12]\.ts$/),
            preview: expect.stringContaining("function")
          })
        ])
      });
    });

    it("should respect file pattern filter", async () => {
      const result = await testServer.callTool("code_search", {
        query: "hello",
        filePattern: "*.ts",
        cwd: testServer["testDir"]
      });

      expect(result).toMatchObject({
        success: true,
        matches: expect.arrayContaining([
          expect.objectContaining({
            file: expect.stringMatching(/\.ts$/)
          })
        ])
      });

      // Should not include .js files
      const jsMatches = (result as any).matches.filter((m: any) => m.file.endsWith(".js"));
      expect(jsMatches).toHaveLength(0);
    });

    it("should limit results", async () => {
      const result = await testServer.callTool("code_search", {
        query: "world",
        maxResults: 1,
        cwd: testServer["testDir"]
      });

      expect((result as any).matches).toHaveLength(1);
      expect((result as any).truncated).toBe(true);
    });
  });
});

/**
 * Memory Store Tests
 */
describe("MemoryStore", () => {
  let store: MemoryStore;
  let testDbPath: string;

  beforeAll(() => {
    testDbPath = path.join(process.cwd(), ".test-tmp", "test-memory.db");
  });

  beforeEach(() => {
    store = new MemoryStore(testDbPath);
  });

  afterEach(() => {
    store.close();
  });

  afterAll(async () => {
    await fs.rm(testDbPath, { force: true });
  });

  describe("upsert and get", () => {
    it("should store and retrieve values", () => {
      store.upsert("test-key", "test-value");
      const entry = store.get("test-key");

      expect(entry).toMatchObject({
        key: "test-key",
        value: "test-value",
        namespace: "default"
      });
    });

    it("should support namespaces", () => {
      store.upsert("key1", "value1", "ns1");
      store.upsert("key1", "value2", "ns2");

      const entry1 = store.get("key1", "ns1");
      const entry2 = store.get("key1", "ns2");

      expect(entry1?.value).toBe("value1");
      expect(entry2?.value).toBe("value2");
    });

    it("should update existing values", () => {
      store.upsert("test-key", "value1");
      store.upsert("test-key", "value2");

      const entry = store.get("test-key");
      expect(entry?.value).toBe("value2");
    });

    it("should support metadata", () => {
      store.upsert("test-key", "test-value", "default", {
        author: "test",
        version: 1
      });

      const entry = store.get("test-key");
      expect(entry?.metadata).toMatchObject({
        author: "test",
        version: 1
      });
    });
  });

  describe("TTL (time-to-live)", () => {
    it("should expire entries after TTL", async () => {
      // Store with 100ms TTL
      store.upsert("temp-key", "temp-value", "default", undefined, 100);

      // Should exist immediately
      let entry = store.get("temp-key");
      expect(entry).not.toBeNull();

      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 150));

      // Should be expired
      entry = store.get("temp-key");
      expect(entry).toBeNull();
    });

    it("should not return expired entries in search", async () => {
      store.upsert("temp-1", "temporary value", "default", undefined, 100);
      store.upsert("perm-1", "permanent value");

      await new Promise(resolve => setTimeout(resolve, 150));

      const results = store.search("value");
      expect(results).toHaveLength(1);
      expect(results[0].key).toBe("perm-1");
    });
  });

  describe("search", () => {
    beforeEach(() => {
      store.upsert("doc1", "The quick brown fox jumps", "docs");
      store.upsert("doc2", "The lazy dog sleeps", "docs");
      store.upsert("doc3", "Quick reflexes help", "docs");
      store.upsert("code1", "function quickSort() {}", "code");
    });

    it("should find matching entries", () => {
      const results = store.search("quick");
      expect(results.length).toBeGreaterThan(0);
      expect(results.some(r => r.key === "doc1")).toBe(true);
    });

    it("should filter by namespace", () => {
      const results = store.search("quick", "code");
      expect(results).toHaveLength(1);
      expect(results[0].key).toBe("code1");
    });

    it("should limit results", () => {
      const results = store.search("the", undefined, 1);
      expect(results).toHaveLength(1);
    });
  });

  describe("list", () => {
    beforeEach(() => {
      store.upsert("user:1", "Alice", "users");
      store.upsert("user:2", "Bob", "users");
      store.upsert("post:1", "Hello", "posts");
    });

    it("should list all keys in namespace", () => {
      const keys = store.list("users");
      expect(keys).toEqual(["user:1", "user:2"]);
    });

    it("should filter by prefix", () => {
      const keys = store.list("users", "user:1");
      expect(keys).toEqual(["user:1"]);
    });
  });

  describe("statistics", () => {
    beforeEach(() => {
      store.upsert("key1", "value1", "ns1");
      store.upsert("key2", "value2", "ns1");
      store.upsert("key3", "value3", "ns2");
    });

    it("should return correct counts", () => {
      const stats = store.getStats();
      expect(stats.total).toBe(3);
      expect(stats.byNamespace).toEqual({
        ns1: 2,
        ns2: 1
      });
    });

    it("should filter by namespace", () => {
      const stats = store.getStats("ns1");
      expect(stats.total).toBe(2);
    });
  });
});

/**
 * Integration Tests - MCP Inspector
 *
 * These tests use the MCP Inspector to test the server end-to-end.
 * Run with: npx @modelcontextprotocol/inspector ./build/server.js
 */
describe("MCP Inspector Integration", () => {
  // ✅ Integration test example
  it("should list all tools", async () => {
    // This would be run manually with MCP Inspector
    // Document expected behavior:
    const expectedTools = [
      "repo_info",
      "code_search",
      "plan_apply_patch",
      "memory_upsert",
      "memory_get",
      "memory_search",
      "git_commit_plan",
      "git_push_plan"
    ];

    // In actual test, verify Inspector shows these tools
    console.log("Expected tools:", expectedTools);
  });
});

/**
 * BEST PRACTICES:
 *
 * 1. Test individual tools in isolation (unit tests)
 * 2. Test tool interactions (integration tests)
 * 3. Test error handling and edge cases
 * 4. Use MCP Inspector for manual testing
 * 5. Mock external dependencies (git, filesystem)
 * 6. Test both success and failure paths
 * 7. Verify schema validation
 * 8. Test TTL and expiration
 * 9. Test concurrency and race conditions
 * 10. Benchmark performance
 *
 * COMMON MISTAKES TO AVOID:
 *
 * ❌ Don't skip error cases
 * ❌ Don't test against production data
 * ❌ Don't ignore edge cases (empty inputs, large inputs)
 * ❌ Don't forget to clean up test data
 * ❌ Don't test implementation details (test behavior)
 *
 * PERFORMANCE CONSIDERATIONS:
 *
 * - Use beforeEach/afterEach for cleanup
 * - Run tests in parallel when possible
 * - Use in-memory databases for speed
 * - Mock slow operations (network, filesystem)
 * - Set timeouts for async tests
 */
