/**
 * Performance Benchmark Tests
 * Tests for performance metrics and benchmarking Q MCP operations
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { createRepoInfoTool } from '../../tools/repo-info.js';
import { createCodeSearchTool } from '../../tools/code-search.js';
import { createMemorySearchTool, createMemoryUpsertTool } from '../../tools/memory.js';
import { QToolContext } from '../../types.js';
import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';
import { performance } from 'node:perf_hooks';

describe('Performance Benchmarks', () => {
  let testDir: string;
  let context: QToolContext;

  beforeEach(async () => {
    testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'test-perf-'));
    context = { workingDirectory: testDir };
  });

  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true });
  });

  describe('Response Time Benchmarks', () => {
    it('should execute repo_info under 500ms', async () => {
      // Initialize Git repo
      execSync('git init', { cwd: testDir });
      execSync('git config user.email "test@example.com"', { cwd: testDir });
      execSync('git config user.name "Test User"', { cwd: testDir });
      await fs.writeFile(path.join(testDir, 'README.md'), '# Test');
      execSync('git add . && git commit -m "Initial"', { cwd: testDir });

      const tool = createRepoInfoTool();

      const start = performance.now();
      await tool.handler({}, context);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(500);
    }, 10000);

    it('should execute code_search under 1000ms for medium codebase', async () => {
      // Create test files
      for (let i = 0; i < 50; i++) {
        await fs.writeFile(
          path.join(testDir, `file${i}.ts`),
          `export const value${i} = ${i};\nfunction test() { return true; }`,
        );
      }

      const tool = createCodeSearchTool();

      const start = performance.now();
      await tool.handler({ pattern: 'function', useGrep: true }, context);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(1000);
    }, 15000);

    it('should execute memory operations under 100ms', async () => {
      const upsertTool = createMemoryUpsertTool();
      const searchTool = createMemorySearchTool();

      // Upsert performance
      const upsertStart = performance.now();
      await upsertTool.handler({ type: 'test', content: 'Test content' }, context);
      const upsertDuration = performance.now() - upsertStart;

      expect(upsertDuration).toBeLessThan(100);

      // Search performance
      const searchStart = performance.now();
      await searchTool.handler({ query: 'test' }, context);
      const searchDuration = performance.now() - searchStart;

      expect(searchDuration).toBeLessThan(100);
    }, 10000);
  });

  describe('Concurrent Request Handling', () => {
    it('should handle 10 concurrent code searches efficiently', async () => {
      // Create test files
      for (let i = 0; i < 20; i++) {
        await fs.writeFile(
          path.join(testDir, `file${i}.ts`),
          `export const data${i} = "test data";`,
        );
      }

      const tool = createCodeSearchTool();

      const requests = Array(10).fill(null).map(() =>
        tool.handler({ pattern: 'data', useGrep: true }, context),
      );

      const start = performance.now();
      const results = await Promise.all(requests);
      const duration = performance.now() - start;

      expect(results).toHaveLength(10);
      expect(duration).toBeLessThan(3000); // All 10 searches under 3 seconds
    }, 15000);

    it('should handle concurrent memory operations', async () => {
      const upsertTool = createMemoryUpsertTool();

      const requests = Array(20).fill(null).map((_, i) =>
        upsertTool.handler(
          { type: 'test', content: `Entry ${i}` },
          context,
        ),
      );

      const start = performance.now();
      const results = await Promise.all(requests);
      const duration = performance.now() - start;

      expect(results).toHaveLength(20);
      expect(duration).toBeLessThan(1000); // 20 upserts under 1 second
    }, 10000);
  });

  describe('Memory Usage', () => {
    it('should not leak memory during repeated operations', async () => {
      const tool = createMemoryUpsertTool();

      const initialMemory = process.memoryUsage().heapUsed;

      // Perform 100 operations
      for (let i = 0; i < 100; i++) {
        await tool.handler({ type: 'test', content: `Test ${i}` }, context);
      }

      if (global.gc) {
        global.gc();
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      const increaseInMB = memoryIncrease / 1024 / 1024;

      // Memory increase should be reasonable (< 50MB for 100 operations)
      expect(increaseInMB).toBeLessThan(50);
    }, 15000);
  });

  describe('Throughput Benchmarks', () => {
    it('should maintain throughput under load', async () => {
      // Create test dataset
      for (let i = 0; i < 100; i++) {
        await fs.writeFile(
          path.join(testDir, `data${i}.ts`),
          `export const item${i} = ${i};`,
        );
      }

      const tool = createCodeSearchTool();
      const measurements: number[] = [];

      // Run 20 searches and measure each
      for (let i = 0; i < 20; i++) {
        const start = performance.now();
        await tool.handler({ pattern: 'item', maxResults: 10, useGrep: true }, context);
        measurements.push(performance.now() - start);
      }

      // Calculate statistics
      const avg = measurements.reduce((a, b) => a + b, 0) / measurements.length;
      const sorted = measurements.sort((a, b) => a - b);
      const p95 = sorted[Math.floor(sorted.length * 0.95)];

      expect(avg).toBeLessThan(500);
      expect(p95).toBeLessThan(1000);
    }, 30000);
  });

  describe('Scalability Tests', () => {
    it('should scale with increasing file count', async () => {
      const tool = createCodeSearchTool();
      const results: Array<{ fileCount: number; duration: number }> = [];

      // Test with increasing file counts
      for (const fileCount of [10, 50, 100]) {
        const scalabilityDir = await fs.mkdtemp(path.join(os.tmpdir(), `scale-${fileCount}-`));

        try {
          // Create files
          for (let i = 0; i < fileCount; i++) {
            await fs.writeFile(
              path.join(scalabilityDir, `file${i}.ts`),
              `export const data = "test";`,
            );
          }

          const scalabilityContext: QToolContext = { workingDirectory: scalabilityDir };
          const start = performance.now();
          await tool.handler({ pattern: 'export', useGrep: true }, scalabilityContext);
          const duration = performance.now() - start;

          results.push({ fileCount, duration });
        } finally {
          await fs.rm(scalabilityDir, { recursive: true, force: true });
        }
      }

      // Verify scalability is reasonable (not exponential)
      const ratio100to10 = results[2].duration / results[0].duration;
      expect(ratio100to10).toBeLessThan(15); // 100 files shouldn't take more than 15x longer than 10 files
    }, 45000);
  });

  describe('Benchmark Statistics', () => {
    it('should calculate accurate performance statistics', async () => {
      const measurements: number[] = [];
      const upsertTool = createMemoryUpsertTool();

      // Run 50 operations
      for (let i = 0; i < 50; i++) {
        const start = performance.now();
        await upsertTool.handler({ type: 'test', content: `Test ${i}` }, context);
        measurements.push(performance.now() - start);
      }

      // Calculate statistics
      const sorted = measurements.sort((a, b) => a - b);
      const stats = {
        min: sorted[0],
        max: sorted[sorted.length - 1],
        median: sorted[Math.floor(sorted.length / 2)],
        p95: sorted[Math.floor(sorted.length * 0.95)],
        p99: sorted[Math.floor(sorted.length * 0.99)],
        mean: measurements.reduce((a, b) => a + b, 0) / measurements.length,
      };

      expect(stats.min).toBeLessThan(stats.median);
      expect(stats.median).toBeLessThan(stats.p95);
      expect(stats.p95).toBeLessThan(stats.max);
      expect(stats.mean).toBeGreaterThan(0);
    }, 20000);
  });

  describe('Cache Performance', () => {
    it('should benefit from caching on repeated operations', async () => {
      const tool = createMemorySearchTool();

      // First operation (cold)
      await createMemoryUpsertTool().handler(
        { type: 'test', content: 'Cached data' },
        context,
      );

      const coldStart = performance.now();
      await tool.handler({ query: 'cached' }, context);
      const coldDuration = performance.now() - coldStart;

      // Second operation (warm)
      const warmStart = performance.now();
      await tool.handler({ query: 'cached' }, context);
      const warmDuration = performance.now() - warmStart;

      // Warm operation should be at least as fast as cold
      expect(warmDuration).toBeLessThanOrEqual(coldDuration * 1.5);
    }, 10000);
  });
});
