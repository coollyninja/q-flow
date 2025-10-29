/**
 * Repository Info Tool Tests
 * Tests for q/repo_info MCP tool
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { createRepoInfoTool } from '../../tools/repo-info.js';
import { QMCPError, QToolContext } from '../../types.js';
import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';

describe('repo_info tool', () => {
  let testRepoPath: string;
  let tool: ReturnType<typeof createRepoInfoTool>;

  beforeEach(async () => {
    // Create temporary Git repository
    testRepoPath = await fs.mkdtemp(path.join(os.tmpdir(), 'test-repo-'));
    tool = createRepoInfoTool();

    // Initialize Git repo
    execSync('git init', { cwd: testRepoPath });
    execSync('git config user.email "test@example.com"', { cwd: testRepoPath });
    execSync('git config user.name "Test User"', { cwd: testRepoPath });

    // Create initial commit
    await fs.writeFile(path.join(testRepoPath, 'README.md'), '# Test Repo');
    execSync('git add .', { cwd: testRepoPath });
    execSync('git commit -m "Initial commit"', { cwd: testRepoPath });
  });

  afterEach(async () => {
    await fs.rm(testRepoPath, { recursive: true, force: true });
  });

  describe('Tool Configuration', () => {
    it('should have correct name', () => {
      expect(tool.name).toBe('q/repo_info');
    });

    it('should have description', () => {
      expect(tool.description).toBeDefined();
      expect(typeof tool.description).toBe('string');
      expect(tool.description.length).toBeGreaterThan(0);
    });

    it('should have input schema', () => {
      expect(tool.inputSchema).toBeDefined();
      expect(tool.inputSchema.type).toBe('object');
    });

    it('should have handler function', () => {
      expect(tool.handler).toBeDefined();
      expect(typeof tool.handler).toBe('function');
    });
  });

  describe('Basic Repository Info', () => {
    it('should return repository information', async () => {
      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result).toHaveProperty('rootPath');
      expect(result).toHaveProperty('currentBranch');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('recentCommits');
    });

    it('should detect current branch', async () => {
      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.currentBranch).toMatch(/^(main|master)$/);
    });

    it('should return repository root path', async () => {
      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.rootPath).toBe(testRepoPath);
    });
  });

  describe('Git Status', () => {
    it('should detect modified files', async () => {
      // Modify file without staging
      await fs.writeFile(path.join(testRepoPath, 'README.md'), '# Modified');

      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.status.modified).toContain('README.md');
    });

    it('should detect added files', async () => {
      // Create and stage new file
      await fs.writeFile(path.join(testRepoPath, 'new-file.txt'), 'content');
      execSync('git add new-file.txt', { cwd: testRepoPath });

      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.status.added).toContain('new-file.txt');
    });

    it('should detect deleted files', async () => {
      // Delete and stage file
      await fs.unlink(path.join(testRepoPath, 'README.md'));
      execSync('git add -u', { cwd: testRepoPath });

      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.status.deleted).toContain('README.md');
    });

    it('should detect untracked files', async () => {
      // Create untracked file
      await fs.writeFile(path.join(testRepoPath, 'untracked.txt'), 'content');

      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.status.untracked).toContain('untracked.txt');
    });

    it('should return empty status for clean repo', async () => {
      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.status.modified).toHaveLength(0);
      expect(result.status.added).toHaveLength(0);
      expect(result.status.deleted).toHaveLength(0);
      expect(result.status.untracked).toHaveLength(0);
    });
  });

  describe('Recent Commits', () => {
    it('should return recent commits', async () => {
      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.recentCommits).toBeInstanceOf(Array);
      expect(result.recentCommits.length).toBeGreaterThan(0);
    });

    it('should include commit details', async () => {
      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      const commit = result.recentCommits[0];
      expect(commit).toHaveProperty('hash');
      expect(commit).toHaveProperty('author');
      expect(commit).toHaveProperty('date');
      expect(commit).toHaveProperty('message');
      expect(commit.message).toBe('Initial commit');
    });

    it('should respect commit limit', async () => {
      // Create multiple commits
      for (let i = 0; i < 15; i++) {
        await fs.writeFile(path.join(testRepoPath, `file${i}.txt`), 'content');
        execSync('git add .', { cwd: testRepoPath });
        execSync(`git commit -m "Commit ${i}"`, { cwd: testRepoPath });
      }

      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({ commitLimit: 5 }, context);

      expect(result.recentCommits.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Repository Statistics', () => {
    it('should include stats when requested', async () => {
      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({ includeStats: true }, context);

      expect(result.stats).toBeDefined();
      expect(result.stats).toHaveProperty('totalFiles');
      expect(result.stats).toHaveProperty('totalLines');
      expect(result.stats).toHaveProperty('languages');
    });

    it('should count files correctly', async () => {
      // Create test files
      await fs.writeFile(path.join(testRepoPath, 'file.ts'), 'console.log("test");');
      await fs.writeFile(path.join(testRepoPath, 'file.js'), 'console.log("test");');

      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({ includeStats: true }, context);

      expect(result.stats!.totalFiles).toBeGreaterThan(0);
    });

    it('should detect language distribution', async () => {
      // Create TypeScript files
      await fs.writeFile(path.join(testRepoPath, 'app.ts'), 'const x: number = 1;');
      await fs.writeFile(path.join(testRepoPath, 'util.ts'), 'export {};');

      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({ includeStats: true }, context);

      expect(result.stats!.languages).toHaveProperty('TypeScript');
    });

    it('should not include stats by default', async () => {
      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.stats).toBeUndefined();
    });
  });

  describe('Remote Information', () => {
    it('should return remote URL when configured', async () => {
      // Add remote
      execSync('git remote add origin https://github.com/test/repo.git', { cwd: testRepoPath });

      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.remoteUrl).toBe('https://github.com/test/repo.git');
    });

    it('should handle missing remote gracefully', async () => {
      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.remoteUrl).toBeUndefined();
    });
  });

  describe('Error Handling', () => {
    it('should throw error for non-Git directory', async () => {
      const nonGitPath = await fs.mkdtemp(path.join(os.tmpdir(), 'non-git-'));

      try {
        const context: QToolContext = { workingDirectory: nonGitPath };
        await expect(tool.handler({}, context)).rejects.toThrow(QMCPError);
      } finally {
        await fs.rm(nonGitPath, { recursive: true });
      }
    });

    it('should handle invalid working directory', async () => {
      const context: QToolContext = { workingDirectory: '/nonexistent/path' };
      await expect(tool.handler({}, context)).rejects.toThrow();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty repository', async () => {
      const emptyRepoPath = await fs.mkdtemp(path.join(os.tmpdir(), 'empty-repo-'));

      try {
        execSync('git init', { cwd: emptyRepoPath });
        execSync('git config user.email "test@example.com"', { cwd: emptyRepoPath });
        execSync('git config user.name "Test User"', { cwd: emptyRepoPath });

        const context: QToolContext = { workingDirectory: emptyRepoPath };
        const result = await tool.handler({}, context);

        expect(result.recentCommits).toHaveLength(0);
      } finally {
        await fs.rm(emptyRepoPath, { recursive: true });
      }
    });

    it('should handle large number of changes', async () => {
      // Create many files
      for (let i = 0; i < 100; i++) {
        await fs.writeFile(path.join(testRepoPath, `file${i}.txt`), 'content');
      }

      const context: QToolContext = { workingDirectory: testRepoPath };
      const result = await tool.handler({}, context);

      expect(result.status.untracked.length).toBe(100);
    });
  });
});
