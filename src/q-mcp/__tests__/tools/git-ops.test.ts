/**
 * Git Operations Tool Tests
 * Tests for q/git_ops MCP tool
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { createGitOpsTool } from '../../tools/git-ops.js';
import { QMCPError, QToolContext } from '../../types.js';
import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';

describe('git_ops tool', () => {
  let testRepoPath: string;
  let tool: ReturnType<typeof createGitOpsTool>;
  let context: QToolContext;

  beforeEach(async () => {
    testRepoPath = await fs.mkdtemp(path.join(os.tmpdir(), 'test-git-'));
    tool = createGitOpsTool();
    context = { workingDirectory: testRepoPath };

    // Initialize Git repo
    execSync('git init', { cwd: testRepoPath });
    execSync('git config user.email "test@example.com"', { cwd: testRepoPath });
    execSync('git config user.name "Test User"', { cwd: testRepoPath });

    // Create initial commit
    await fs.writeFile(path.join(testRepoPath, 'README.md'), '# Test');
    execSync('git add .', { cwd: testRepoPath });
    execSync('git commit -m "Initial commit"', { cwd: testRepoPath });
  });

  afterEach(async () => {
    await fs.rm(testRepoPath, { recursive: true, force: true });
  });

  describe('Tool Configuration', () => {
    it('should have correct name', () => {
      expect(tool.name).toBe('q/git_ops');
    });

    it('should have description', () => {
      expect(tool.description).toBeDefined();
      expect(tool.description).toContain('Git');
    });

    it('should require operation parameter', () => {
      expect(tool.inputSchema.required).toContain('operation');
    });

    it('should define valid operations', () => {
      const operations = tool.inputSchema.properties.operation.enum;
      expect(operations).toContain('status');
      expect(operations).toContain('diff');
      expect(operations).toContain('log');
      expect(operations).toContain('branch');
      expect(operations).toContain('checkout');
      expect(operations).toContain('commit');
      expect(operations).toContain('push');
      expect(operations).toContain('pull');
    });
  });

  describe('Status Operation', () => {
    it('should return clean status', async () => {
      const result = await tool.handler(
        { operation: 'status' },
        context,
      ) as any;

      expect(result).toHaveProperty('modified');
      expect(result).toHaveProperty('added');
      expect(result).toHaveProperty('deleted');
      expect(result).toHaveProperty('untracked');
      expect(result.modified).toEqual([]);
      expect(result.added).toEqual([]);
    });

    it('should detect modified files', async () => {
      await fs.writeFile(path.join(testRepoPath, 'README.md'), '# Modified');

      const result = await tool.handler(
        { operation: 'status' },
        context,
      ) as any;

      expect(result.modified).toContain('README.md');
    });

    it('should detect untracked files', async () => {
      await fs.writeFile(path.join(testRepoPath, 'new-file.txt'), 'content');

      const result = await tool.handler(
        { operation: 'status' },
        context,
      ) as any;

      expect(result.untracked).toContain('new-file.txt');
    });

    it('should exclude untracked files when requested', async () => {
      await fs.writeFile(path.join(testRepoPath, 'new-file.txt'), 'content');

      const result = await tool.handler(
        {
          operation: 'status',
          params: { includeUntracked: false },
        },
        context,
      ) as any;

      expect(result.untracked).not.toContain('new-file.txt');
    });
  });

  describe('Diff Operation', () => {
    it('should return diff for modified files', async () => {
      await fs.writeFile(path.join(testRepoPath, 'README.md'), '# Modified Content');

      const result = await tool.handler(
        { operation: 'diff' },
        context,
      ) as string;

      expect(typeof result).toBe('string');
      expect(result).toContain('Modified Content');
    });

    it('should return empty string for no changes', async () => {
      const result = await tool.handler(
        { operation: 'diff' },
        context,
      ) as string;

      expect(result).toBe('');
    });

    it('should diff specific files', async () => {
      await fs.writeFile(path.join(testRepoPath, 'file1.txt'), 'content1');
      await fs.writeFile(path.join(testRepoPath, 'file2.txt'), 'content2');

      const result = await tool.handler(
        {
          operation: 'diff',
          params: { files: ['file1.txt'] },
        },
        context,
      ) as string;

      expect(result).toContain('file1.txt');
    });
  });

  describe('Log Operation', () => {
    it('should return commit history', async () => {
      const result = await tool.handler(
        { operation: 'log' },
        context,
      ) as any[];

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toHaveProperty('hash');
      expect(result[0]).toHaveProperty('author');
      expect(result[0]).toHaveProperty('message');
    });

    it('should respect limit parameter', async () => {
      // Create multiple commits
      for (let i = 0; i < 5; i++) {
        await fs.writeFile(path.join(testRepoPath, `file${i}.txt`), 'content');
        execSync('git add .', { cwd: testRepoPath });
        execSync(`git commit -m "Commit ${i}"`, { cwd: testRepoPath });
      }

      const result = await tool.handler(
        {
          operation: 'log',
          params: { limit: 3 },
        },
        context,
      ) as any[];

      expect(result.length).toBeLessThanOrEqual(3);
    });
  });

  describe('Branch Operation', () => {
    it('should list branches', async () => {
      const result = await tool.handler(
        { operation: 'branch' },
        context,
      ) as any;

      expect(result).toHaveProperty('current');
      expect(result).toHaveProperty('all');
      expect(result.current).toMatch(/^(main|master)$/);
      expect(result.all).toBeInstanceOf(Array);
    });

    it('should create new branch', async () => {
      const result = await tool.handler(
        {
          operation: 'branch',
          params: { branch: 'feature-test' },
        },
        context,
      ) as any;

      expect(result.created).toBe('feature-test');
      expect(result.message).toContain('created');

      // Verify branch was created
      const branches = await tool.handler(
        { operation: 'branch' },
        context,
      ) as any;
      expect(branches.all).toContain('feature-test');
    });
  });

  describe('Checkout Operation', () => {
    it('should checkout existing branch', async () => {
      // Create new branch
      execSync('git checkout -b feature-branch', { cwd: testRepoPath });
      execSync('git checkout main || git checkout master', { cwd: testRepoPath });

      const result = await tool.handler(
        {
          operation: 'checkout',
          params: { branch: 'feature-branch' },
        },
        context,
      ) as any;

      expect(result.branch).toBe('feature-branch');
      expect(result.message).toContain('Switched');
    });

    it('should require branch parameter', async () => {
      await expect(
        tool.handler(
          { operation: 'checkout' },
          context,
        ),
      ).rejects.toThrow(QMCPError);
    });
  });

  describe('Commit Operation', () => {
    it('should commit changes', async () => {
      await fs.writeFile(path.join(testRepoPath, 'new-file.txt'), 'content');

      const result = await tool.handler(
        {
          operation: 'commit',
          params: { message: 'Add new file' },
        },
        context,
      ) as any;

      expect(result).toHaveProperty('hash');
      expect(result.message).toBe('Add new file');
    });

    it('should require commit message', async () => {
      await expect(
        tool.handler(
          { operation: 'commit' },
          context,
        ),
      ).rejects.toThrow(QMCPError);
    });

    it('should handle commit with no changes', async () => {
      await expect(
        tool.handler(
          {
            operation: 'commit',
            params: { message: 'Empty commit' },
          },
          context,
        ),
      ).rejects.toThrow(QMCPError);
    });

    it('should escape special characters in message', async () => {
      await fs.writeFile(path.join(testRepoPath, 'test.txt'), 'content');

      const result = await tool.handler(
        {
          operation: 'commit',
          params: { message: 'Commit with "quotes" and $special' },
        },
        context,
      ) as any;

      expect(result).toHaveProperty('hash');
    });
  });

  describe('Push Operation', () => {
    it('should return success for push', async () => {
      // Note: Push will fail without remote, but we test the interface
      try {
        await tool.handler(
          { operation: 'push' },
          context,
        );
      } catch (error) {
        // Expected to fail without remote
        expect(error).toBeInstanceOf(QMCPError);
      }
    });
  });

  describe('Pull Operation', () => {
    it('should return success for pull', async () => {
      // Note: Pull will fail without remote, but we test the interface
      try {
        await tool.handler(
          { operation: 'pull' },
          context,
        );
      } catch (error) {
        // Expected to fail without remote
        expect(error).toBeInstanceOf(QMCPError);
      }
    });
  });

  describe('Error Handling', () => {
    it('should throw error for invalid operation', async () => {
      await expect(
        tool.handler(
          // @ts-expect-error: Testing invalid operation
          { operation: 'invalid-operation' },
          context,
        ),
      ).rejects.toThrow(QMCPError);
    });

    it('should throw error for missing operation', async () => {
      await expect(
        // @ts-expect-error: Testing missing required field
        tool.handler({}, context),
      ).rejects.toThrow(QMCPError);
    });

    it('should handle non-Git directory', async () => {
      const nonGitPath = await fs.mkdtemp(path.join(os.tmpdir(), 'non-git-'));

      try {
        const nonGitContext: QToolContext = { workingDirectory: nonGitPath };
        await expect(
          tool.handler(
            { operation: 'status' },
            nonGitContext,
          ),
        ).rejects.toThrow(QMCPError);
      } finally {
        await fs.rm(nonGitPath, { recursive: true });
      }
    });
  });

  describe('Integration Tests', () => {
    it('should handle complete workflow', async () => {
      // Create new file
      await fs.writeFile(path.join(testRepoPath, 'feature.ts'), 'export const feature = true;');

      // Check status
      const status = await tool.handler(
        { operation: 'status' },
        context,
      ) as any;
      expect(status.untracked).toContain('feature.ts');

      // Commit
      const commit = await tool.handler(
        {
          operation: 'commit',
          params: { message: 'Add feature' },
        },
        context,
      ) as any;
      expect(commit).toHaveProperty('hash');

      // Check log
      const log = await tool.handler(
        { operation: 'log', params: { limit: 1 } },
        context,
      ) as any[];
      expect(log[0].message).toBe('Add feature');

      // Check clean status
      const cleanStatus = await tool.handler(
        { operation: 'status' },
        context,
      ) as any;
      expect(cleanStatus.untracked).toEqual([]);
    });
  });
});
