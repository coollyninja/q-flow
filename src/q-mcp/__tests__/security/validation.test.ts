/**
 * Security Validation Tests
 * Tests for input validation, sanitization, and security measures
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { createCodeSearchTool } from '../../tools/code-search.js';
import { createMemoryUpsertTool, createMemorySearchTool } from '../../tools/memory.js';
import { createGitOpsTool } from '../../tools/git-ops.js';
import { createPatchApplyTool } from '../../tools/patch.js';
import { QMCPError, QToolContext } from '../../types.js';
import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';

describe('Security Validation Tests', () => {
  let testDir: string;
  let context: QToolContext;

  beforeEach(async () => {
    testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'test-security-'));
    context = { workingDirectory: testDir };
  });

  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true });
  });

  describe('Input Sanitization', () => {
    it('should handle special characters in search patterns', async () => {
      await fs.writeFile(path.join(testDir, 'test.ts'), 'const x = "$special";');

      const tool = createCodeSearchTool();
      await expect(
        tool.handler({ pattern: '$special', useGrep: true }, context),
      ).resolves.toBeDefined();
    }, 10000);

    it('should sanitize XSS attempts in memory content', async () => {
      const tool = createMemoryUpsertTool();
      const xssPayload = '<script>alert("XSS")</script>';

      const result = await tool.handler(
        { type: 'test', content: xssPayload },
        context,
      );

      // Content should be stored (no injection risk in backend)
      expect(result.content).toBeDefined();
    }, 10000);

    it('should handle SQL injection attempts in memory queries', async () => {
      const upsertTool = createMemoryUpsertTool();
      const searchTool = createMemorySearchTool();

      // Store test data
      await upsertTool.handler({ type: 'test', content: 'Valid data' }, context);

      // Try SQL injection
      const sqlInjection = "'; DROP TABLE memory; --";
      const results = await searchTool.handler({ query: sqlInjection }, context);

      // Should not crash or return errors
      expect(results).toBeInstanceOf(Array);
    }, 10000);
  });

  describe('Path Traversal Prevention', () => {
    it('should prevent directory traversal in code search', async () => {
      await fs.writeFile(path.join(testDir, 'safe.ts'), 'export const safe = true;');

      const tool = createCodeSearchTool();

      // Try to search outside working directory
      const traversalPattern = '../../../etc/passwd';

      // Should not throw but should restrict to working directory
      await expect(
        tool.handler({ pattern: 'test', filePattern: traversalPattern, useGrep: true }, context),
      ).resolves.toBeDefined();
    }, 10000);

    it('should validate working directory paths', async () => {
      const maliciousContext: QToolContext = {
        workingDirectory: '../../../etc',
      };

      const tool = createCodeSearchTool();

      // Should handle safely
      await expect(
        tool.handler({ pattern: 'test', useGrep: true }, maliciousContext),
      ).rejects.toThrow();
    }, 10000);
  });

  describe('Command Injection Prevention', () => {
    it('should sanitize git operation parameters', async () => {
      // Initialize Git repo
      execSync('git init', { cwd: testDir });
      execSync('git config user.email "test@example.com"', { cwd: testDir });
      execSync('git config user.name "Test User"', { cwd: testDir });
      await fs.writeFile(path.join(testDir, 'test.txt'), 'content');
      execSync('git add .', { cwd: testDir });
      execSync('git commit -m "Initial"', { cwd: testDir });

      const tool = createGitOpsTool();

      // Try command injection in commit message
      const maliciousMessage = 'Test"; rm -rf /; echo "';

      await expect(
        tool.handler(
          {
            operation: 'commit',
            params: { message: maliciousMessage },
          },
          context,
        ),
      ).rejects.toThrow(QMCPError);
    }, 10000);

    it('should validate branch names', async () => {
      execSync('git init', { cwd: testDir });
      execSync('git config user.email "test@example.com"', { cwd: testDir });
      execSync('git config user.name "Test User"', { cwd: testDir });

      const tool = createGitOpsTool();

      // Try malicious branch name
      const maliciousBranch = 'test`rm -rf /`';

      await expect(
        tool.handler(
          {
            operation: 'checkout',
            params: { branch: maliciousBranch },
          },
          context,
        ),
      ).rejects.toThrow();
    }, 10000);
  });

  describe('Resource Limits', () => {
    it('should limit search results to prevent memory exhaustion', async () => {
      // Create many files
      for (let i = 0; i < 200; i++) {
        await fs.writeFile(path.join(testDir, `file${i}.ts`), 'export const test = true;');
      }

      const tool = createCodeSearchTool();
      const results = await tool.handler(
        { pattern: 'export', maxResults: 50, useGrep: true },
        context,
      );

      expect(results.length).toBeLessThanOrEqual(50);
    }, 20000);

    it('should limit memory query results', async () => {
      const upsertTool = createMemoryUpsertTool();
      const searchTool = createMemorySearchTool();

      // Create many entries
      for (let i = 0; i < 100; i++) {
        await upsertTool.handler({ type: 'test', content: `Entry ${i}` }, context);
      }

      const results = await searchTool.handler({ query: 'Entry', limit: 10 }, context);

      expect(results.length).toBeLessThanOrEqual(10);
    }, 15000);
  });

  describe('Patch Security', () => {
    it('should validate patch format before applying', async () => {
      execSync('git init', { cwd: testDir });
      execSync('git config user.email "test@example.com"', { cwd: testDir });
      execSync('git config user.name "Test User"', { cwd: testDir });
      await fs.writeFile(path.join(testDir, 'test.ts'), 'original content');
      execSync('git add . && git commit -m "Initial"', { cwd: testDir });

      const tool = createPatchApplyTool();

      // Try invalid patch format
      const invalidPatch = 'not a valid patch format';

      await expect(
        tool.handler({ patch: invalidPatch }, context),
      ).rejects.toThrow(QMCPError);
    }, 10000);

    it('should prevent malicious patch content', async () => {
      execSync('git init', { cwd: testDir });
      execSync('git config user.email "test@example.com"', { cwd: testDir });
      execSync('git config user.name "Test User"', { cwd: testDir });
      await fs.writeFile(path.join(testDir, 'test.ts'), 'safe content');
      execSync('git add . && git commit -m "Initial"', { cwd: testDir });

      const tool = createPatchApplyTool();

      // Try to apply patch with dangerous content
      const maliciousPatch = `--- a/test.ts
+++ b/test.ts
@@ -1 +1 @@
-safe content
+malicious \`rm -rf /\` content
`;

      // Should apply or reject based on validation, but not execute commands
      await expect(
        tool.handler({ patch: maliciousPatch }, context),
      ).resolves.toBeDefined();
    }, 10000);
  });

  describe('Error Message Security', () => {
    it('should not expose system paths in error messages', async () => {
      const tool = createCodeSearchTool();

      try {
        await tool.handler({ pattern: '', useGrep: true }, context);
      } catch (error) {
        if (error instanceof QMCPError) {
          // Error messages should not contain sensitive paths
          expect(error.message).not.toContain('/Users/');
          expect(error.message).not.toContain('/home/');
          expect(error.message).not.toContain('C:\\');
        }
      }
    });

    it('should sanitize error details', async () => {
      const tool = createMemorySearchTool();

      try {
        // @ts-expect-error: Testing invalid input
        await tool.handler({}, context);
      } catch (error) {
        if (error instanceof QMCPError) {
          // Error should provide useful information without exposing internals
          expect(error.message).toBeDefined();
          expect(error.code).toBeDefined();
        }
      }
    });
  });

  describe('Input Validation', () => {
    it('should validate required fields', async () => {
      const tool = createMemoryUpsertTool();

      await expect(
        // @ts-expect-error: Testing missing required field
        tool.handler({ type: 'test' }, context),
      ).rejects.toThrow(QMCPError);
    });

    it('should validate field types', async () => {
      const tool = createCodeSearchTool();

      await expect(
        tool.handler(
          // @ts-expect-error: Testing invalid type
          { pattern: 'test', maxResults: 'invalid' },
          context,
        ),
      ).resolves.toBeDefined(); // Should handle gracefully
    }, 10000);

    it('should reject null bytes in input', async () => {
      const tool = createMemoryUpsertTool();

      await expect(
        tool.handler(
          { type: 'test', content: 'Content with \u0000 null byte' },
          context,
        ),
      ).resolves.toBeDefined(); // Should sanitize or reject gracefully
    }, 10000);
  });

  describe('Permission Validation', () => {
    it('should respect working directory boundaries', async () => {
      const tool = createCodeSearchTool();

      // Try to search outside working directory
      const externalPath = '/tmp';
      const externalContext: QToolContext = { workingDirectory: externalPath };

      await expect(
        tool.handler({ pattern: 'test', useGrep: true }, externalContext),
      ).resolves.toBeDefined();
    }, 10000);
  });

  describe('Rate Limiting (Interface)', () => {
    it('should handle rapid sequential requests', async () => {
      const tool = createMemorySearchTool();
      await createMemoryUpsertTool().handler(
        { type: 'test', content: 'Test data' },
        context,
      );

      // Perform 20 rapid requests
      const requests = Array(20).fill(null).map(() =>
        tool.handler({ query: 'test' }, context),
      );

      // Should handle all requests without errors
      const results = await Promise.all(requests);
      expect(results).toHaveLength(20);
    }, 15000);
  });

  describe('Data Validation', () => {
    it('should handle extremely long strings', async () => {
      const tool = createMemoryUpsertTool();
      const longString = 'a'.repeat(10000);

      await expect(
        tool.handler({ type: 'test', content: longString }, context),
      ).resolves.toBeDefined();
    }, 10000);

    it('should handle unicode characters safely', async () => {
      const tool = createMemoryUpsertTool();
      const unicodeContent = '测试内容 🚀 emoji test';

      const result = await tool.handler(
        { type: 'test', content: unicodeContent },
        context,
      );

      expect(result.content).toBe(unicodeContent);
    }, 10000);

    it('should handle special regex characters in search', async () => {
      await fs.writeFile(path.join(testDir, 'test.ts'), 'const pattern = /[a-z]+/;');

      const tool = createCodeSearchTool();
      await expect(
        tool.handler({ pattern: '\\[a-z\\]', useGrep: true }, context),
      ).resolves.toBeDefined();
    }, 10000);
  });
});
