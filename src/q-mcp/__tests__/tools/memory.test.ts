/**
 * Memory Tools Tests
 * Tests for memory search, upsert, and list MCP tools
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { createMemorySearchTool, createMemoryUpsertTool, createMemoryListTool } from '../../tools/memory.js';
import { QMCPError, QToolContext } from '../../types.js';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';

describe('Memory Tools', () => {
  let testDir: string;
  let context: QToolContext;

  beforeEach(async () => {
    testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'test-memory-'));
    context = { workingDirectory: testDir };
  });

  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true });
  });

  describe('memory_upsert tool', () => {
    let tool: ReturnType<typeof createMemoryUpsertTool>;

    beforeEach(() => {
      tool = createMemoryUpsertTool();
    });

    describe('Tool Configuration', () => {
      it('should have correct name', () => {
        expect(tool.name).toBe('q/memory_upsert');
      });

      it('should have description', () => {
        expect(tool.description).toBeDefined();
        expect(tool.description).toContain('Store');
      });

      it('should require type and content', () => {
        expect(tool.inputSchema.required).toContain('type');
        expect(tool.inputSchema.required).toContain('content');
      });
    });

    describe('Create Memory Entry', () => {
      it('should create new memory entry', async () => {
        const result = await tool.handler(
          {
            type: 'task',
            content: 'Implement feature X',
          },
          context,
        );

        expect(result).toHaveProperty('id');
        expect(result.type).toBe('task');
        expect(result.content).toBe('Implement feature X');
        expect(result.createdAt).toBeInstanceOf(Date);
        expect(result.updatedAt).toBeInstanceOf(Date);
      });

      it('should generate unique IDs', async () => {
        const result1 = await tool.handler(
          { type: 'task', content: 'Task 1' },
          context,
        );
        const result2 = await tool.handler(
          { type: 'task', content: 'Task 2' },
          context,
        );

        expect(result1.id).not.toBe(result2.id);
      });

      it('should store metadata', async () => {
        const result = await tool.handler(
          {
            type: 'decision',
            content: 'Use TypeScript',
            metadata: { priority: 'high', category: 'architecture' },
          },
          context,
        );

        expect(result.metadata).toEqual({ priority: 'high', category: 'architecture' });
      });
    });

    describe('Update Memory Entry', () => {
      it('should update existing entry', async () => {
        const created = await tool.handler(
          { type: 'task', content: 'Original content' },
          context,
        );

        const updated = await tool.handler(
          {
            id: created.id,
            type: 'task',
            content: 'Updated content',
          },
          context,
        );

        expect(updated.id).toBe(created.id);
        expect(updated.content).toBe('Updated content');
        expect(updated.updatedAt.getTime()).toBeGreaterThan(created.updatedAt.getTime());
      });

      it('should preserve metadata when updating', async () => {
        const created = await tool.handler(
          {
            type: 'task',
            content: 'Content',
            metadata: { key: 'value' },
          },
          context,
        );

        const updated = await tool.handler(
          {
            id: created.id,
            type: 'task',
            content: 'New content',
          },
          context,
        );

        expect(updated.metadata).toEqual({ key: 'value' });
      });
    });

    describe('Validation', () => {
      it('should require type field', async () => {
        await expect(
          // @ts-expect-error: Testing missing required field
          tool.handler({ content: 'test' }, context),
        ).rejects.toThrow(QMCPError);
      });

      it('should require content field', async () => {
        await expect(
          // @ts-expect-error: Testing missing required field
          tool.handler({ type: 'task' }, context),
        ).rejects.toThrow(QMCPError);
      });
    });

    describe('Persistence', () => {
      it('should persist entries to disk', async () => {
        await tool.handler(
          { type: 'task', content: 'Persist me' },
          context,
        );

        const dbPath = path.join(testDir, '.q-flow/memory.db');
        const exists = await fs.access(dbPath).then(() => true).catch(() => false);
        expect(exists).toBe(true);
      });
    });
  });

  describe('memory_search tool', () => {
    let upsertTool: ReturnType<typeof createMemoryUpsertTool>;
    let searchTool: ReturnType<typeof createMemorySearchTool>;

    beforeEach(() => {
      upsertTool = createMemoryUpsertTool();
      searchTool = createMemorySearchTool();
    });

    describe('Tool Configuration', () => {
      it('should have correct name', () => {
        expect(searchTool.name).toBe('q/memory_search');
      });

      it('should require query parameter', () => {
        expect(searchTool.inputSchema.required).toContain('query');
      });
    });

    describe('Search Functionality', () => {
      beforeEach(async () => {
        // Create test data
        await upsertTool.handler(
          { type: 'task', content: 'Implement authentication feature' },
          context,
        );
        await upsertTool.handler(
          { type: 'decision', content: 'Use JWT for auth tokens' },
          context,
        );
        await upsertTool.handler(
          { type: 'task', content: 'Write unit tests' },
          context,
        );
      });

      it('should find matching entries', async () => {
        const results = await searchTool.handler(
          { query: 'authentication' },
          context,
        );

        expect(results).toBeInstanceOf(Array);
        expect(results.length).toBeGreaterThan(0);
        expect(results[0].content).toContain('authentication');
      });

      it('should search case-insensitively', async () => {
        const results = await searchTool.handler(
          { query: 'AUTHENTICATION' },
          context,
        );

        expect(results.length).toBeGreaterThan(0);
      });

      it('should filter by type', async () => {
        const results = await searchTool.handler(
          { query: 'auth', type: 'decision' },
          context,
        );

        expect(results.every((r) => r.type === 'decision')).toBe(true);
      });

      it('should respect limit parameter', async () => {
        const results = await searchTool.handler(
          { query: 'test', limit: 1 },
          context,
        );

        expect(results.length).toBeLessThanOrEqual(1);
      });

      it('should return empty array when no matches', async () => {
        const results = await searchTool.handler(
          { query: 'nonexistent-query-string' },
          context,
        );

        expect(results).toEqual([]);
      });
    });

    describe('Search Validation', () => {
      it('should require query parameter', async () => {
        await expect(
          // @ts-expect-error: Testing missing required field
          searchTool.handler({}, context),
        ).rejects.toThrow(QMCPError);
      });
    });

    describe('Sorting', () => {
      it('should return most recent entries first', async () => {
        const entry1 = await upsertTool.handler(
          { type: 'task', content: 'First entry' },
          context,
        );

        // Wait a bit to ensure different timestamps
        await new Promise((resolve) => setTimeout(resolve, 10));

        const entry2 = await upsertTool.handler(
          { type: 'task', content: 'Second entry' },
          context,
        );

        const results = await searchTool.handler(
          { query: 'entry' },
          context,
        );

        expect(results[0].id).toBe(entry2.id);
        expect(results[1].id).toBe(entry1.id);
      });
    });
  });

  describe('memory_list tool', () => {
    let upsertTool: ReturnType<typeof createMemoryUpsertTool>;
    let listTool: ReturnType<typeof createMemoryListTool>;

    beforeEach(() => {
      upsertTool = createMemoryUpsertTool();
      listTool = createMemoryListTool();
    });

    describe('Tool Configuration', () => {
      it('should have correct name', () => {
        expect(listTool.name).toBe('q/memory_list');
      });

      it('should not require parameters', () => {
        expect(listTool.inputSchema.required).toBeUndefined();
      });
    });

    describe('List Functionality', () => {
      beforeEach(async () => {
        // Create test data
        for (let i = 0; i < 5; i++) {
          await upsertTool.handler(
            { type: 'task', content: `Task ${i}` },
            context,
          );
        }
        for (let i = 0; i < 3; i++) {
          await upsertTool.handler(
            { type: 'decision', content: `Decision ${i}` },
            context,
          );
        }
      });

      it('should list all entries', async () => {
        const results = await listTool.handler({}, context);

        expect(results).toBeInstanceOf(Array);
        expect(results.length).toBe(8);
      });

      it('should filter by type', async () => {
        const results = await listTool.handler({ type: 'task' }, context);

        expect(results.length).toBe(5);
        expect(results.every((r) => r.type === 'task')).toBe(true);
      });

      it('should respect limit parameter', async () => {
        const results = await listTool.handler({ limit: 3 }, context);

        expect(results.length).toBe(3);
      });

      it('should sort by update time descending', async () => {
        const results = await listTool.handler({}, context);

        for (let i = 0; i < results.length - 1; i++) {
          expect(results[i].updatedAt.getTime()).toBeGreaterThanOrEqual(
            results[i + 1].updatedAt.getTime(),
          );
        }
      });

      it('should use default limit of 50', async () => {
        // Create more than 50 entries
        for (let i = 0; i < 60; i++) {
          await upsertTool.handler(
            { type: 'test', content: `Entry ${i}` },
            context,
          );
        }

        const results = await listTool.handler({}, context);

        expect(results.length).toBeLessThanOrEqual(50);
      });
    });

    describe('Empty Database', () => {
      it('should return empty array when no entries', async () => {
        const results = await listTool.handler({}, context);

        expect(results).toEqual([]);
      });
    });
  });

  describe('Integration Tests', () => {
    let upsertTool: ReturnType<typeof createMemoryUpsertTool>;
    let searchTool: ReturnType<typeof createMemorySearchTool>;
    let listTool: ReturnType<typeof createMemoryListTool>;

    beforeEach(() => {
      upsertTool = createMemoryUpsertTool();
      searchTool = createMemorySearchTool();
      listTool = createMemoryListTool();
    });

    it('should handle full memory workflow', async () => {
      // Create entry
      const created = await upsertTool.handler(
        {
          type: 'architecture',
          content: 'Use microservices pattern',
          metadata: { priority: 'high' },
        },
        context,
      );

      // Search for it
      const searchResults = await searchTool.handler(
        { query: 'microservices' },
        context,
      );
      expect(searchResults.length).toBe(1);
      expect(searchResults[0].id).toBe(created.id);

      // List all
      const listResults = await listTool.handler({}, context);
      expect(listResults.length).toBe(1);

      // Update entry
      const updated = await upsertTool.handler(
        {
          id: created.id,
          type: 'architecture',
          content: 'Use microservices pattern with event sourcing',
        },
        context,
      );

      // Search updated content
      const updatedSearch = await searchTool.handler(
        { query: 'event sourcing' },
        context,
      );
      expect(updatedSearch.length).toBe(1);
      expect(updatedSearch[0].content).toContain('event sourcing');
    });
  });
});
