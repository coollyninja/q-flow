/**
 * Code Search Tool Tests
 * Tests for q/code_search MCP tool
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { createCodeSearchTool } from '../../tools/code-search.js';
import { QMCPError, QToolContext } from '../../types.js';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';

describe('code_search tool', () => {
  let testDir: string;
  let tool: ReturnType<typeof createCodeSearchTool>;

  beforeEach(async () => {
    testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'test-search-'));
    tool = createCodeSearchTool();

    // Create test files
    await fs.writeFile(
      path.join(testDir, 'auth.ts'),
      'export function authenticate(token: string) {\n  return validateToken(token);\n}',
    );

    await fs.writeFile(
      path.join(testDir, 'user.ts'),
      'export class User {\n  constructor(public name: string) {}\n}',
    );

    await fs.mkdir(path.join(testDir, 'lib'));
    await fs.writeFile(
      path.join(testDir, 'lib/validator.ts'),
      'export function validateToken(token: string) {\n  return token.length > 0;\n}',
    );

    await fs.mkdir(path.join(testDir, 'tests'));
    await fs.writeFile(
      path.join(testDir, 'tests/auth.test.ts'),
      'import { authenticate } from "../auth";\n\ntest("authenticate", () => {\n  expect(authenticate("token")).toBe(true);\n});',
    );
  });

  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true });
  });

  describe('Tool Configuration', () => {
    it('should have correct name', () => {
      expect(tool.name).toBe('q/code_search');
    });

    it('should have description', () => {
      expect(tool.description).toBeDefined();
      expect(tool.description).toContain('search');
    });

    it('should have input schema with required pattern', () => {
      expect(tool.inputSchema).toBeDefined();
      expect(tool.inputSchema.required).toContain('pattern');
    });
  });

  describe('Basic Search', () => {
    it('should find matches in files', async () => {
      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'authenticate', useGrep: true },
        context,
      );

      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0]).toHaveProperty('file');
      expect(results[0]).toHaveProperty('line');
      expect(results[0]).toHaveProperty('content');
    });

    it('should return file paths relative to working directory', async () => {
      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'authenticate', useGrep: true },
        context,
      );

      expect(results[0].file).not.toContain(testDir);
      expect(results[0].file).toMatch(/\.ts$/);
    });

    it('should include matching content', async () => {
      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'authenticate', useGrep: true },
        context,
      );

      expect(results[0].content).toContain('authenticate');
    });

    it('should include line numbers', async () => {
      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'authenticate', useGrep: true },
        context,
      );

      expect(results[0].line).toBeGreaterThan(0);
      expect(typeof results[0].line).toBe('number');
    });
  });

  describe('Search Options', () => {
    it('should search case-insensitively by default', async () => {
      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'AUTHENTICATE', useGrep: true },
        context,
      );

      expect(results.length).toBeGreaterThan(0);
    });

    it('should support case-sensitive search', async () => {
      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'AUTHENTICATE', caseSensitive: true, useGrep: true },
        context,
      );

      expect(results.length).toBe(0);
    });

    it('should filter by file pattern', async () => {
      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'export', filePattern: '**/auth.ts', useGrep: true },
        context,
      );

      expect(results.every((r) => r.file.includes('auth.ts'))).toBe(true);
    });

    it('should respect max results limit', async () => {
      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'export', maxResults: 1, useGrep: true },
        context,
      );

      expect(results.length).toBeLessThanOrEqual(1);
    });
  });

  describe('Search in Subdirectories', () => {
    it('should search in subdirectories', async () => {
      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'validateToken', useGrep: true },
        context,
      );

      const libResults = results.filter((r) => r.file.includes('lib'));
      expect(libResults.length).toBeGreaterThan(0);
    });

    it('should exclude node_modules by default', async () => {
      await fs.mkdir(path.join(testDir, 'node_modules'));
      await fs.writeFile(
        path.join(testDir, 'node_modules/package.js'),
        'authenticate();',
      );

      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'authenticate', useGrep: true },
        context,
      );

      expect(results.every((r) => !r.file.includes('node_modules'))).toBe(true);
    });

    it('should exclude dist directory by default', async () => {
      await fs.mkdir(path.join(testDir, 'dist'));
      await fs.writeFile(
        path.join(testDir, 'dist/bundle.js'),
        'authenticate();',
      );

      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'authenticate', useGrep: true },
        context,
      );

      expect(results.every((r) => !r.file.includes('dist'))).toBe(true);
    });
  });

  describe('Pattern Matching', () => {
    it('should support regex patterns', async () => {
      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'function\\s+\\w+', useGrep: true },
        context,
      );

      expect(results.length).toBeGreaterThan(0);
    });

    it('should handle special regex characters', async () => {
      await fs.writeFile(
        path.join(testDir, 'special.ts'),
        'const pattern = /test.*[abc]+/;',
      );

      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: '\\[abc\\]', useGrep: true },
        context,
      );

      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe('Empty Results', () => {
    it('should return empty array when no matches', async () => {
      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'nonexistent-function-name', useGrep: true },
        context,
      );

      expect(results).toEqual([]);
    });

    it('should handle empty pattern gracefully', async () => {
      const context: QToolContext = { workingDirectory: testDir };

      await expect(
        tool.handler({ pattern: '' }, context),
      ).rejects.toThrow(QMCPError);
    });
  });

  describe('Error Handling', () => {
    it('should throw error when pattern is missing', async () => {
      const context: QToolContext = { workingDirectory: testDir };

      await expect(
        // @ts-expect-error: Testing missing required field
        tool.handler({}, context),
      ).rejects.toThrow(QMCPError);
    });

    it('should handle invalid working directory', async () => {
      const context: QToolContext = { workingDirectory: '/nonexistent/path' };

      await expect(
        tool.handler({ pattern: 'test' }, context),
      ).rejects.toThrow();
    });

    it('should handle invalid regex patterns gracefully', async () => {
      const context: QToolContext = { workingDirectory: testDir };

      // Invalid regex should either be handled or throw appropriate error
      await expect(
        tool.handler({ pattern: '[invalid(regex', useGrep: true }, context),
      ).rejects.toThrow();
    });
  });

  describe('Performance', () => {
    it('should handle large codebases efficiently', async () => {
      // Create many files
      for (let i = 0; i < 50; i++) {
        await fs.writeFile(
          path.join(testDir, `file${i}.ts`),
          `export const value${i} = ${i};\nauthenticate();`,
        );
      }

      const context: QToolContext = { workingDirectory: testDir };
      const startTime = Date.now();

      const results = await tool.handler(
        { pattern: 'authenticate', useGrep: true },
        context,
      );

      const duration = Date.now() - startTime;

      expect(results.length).toBeGreaterThan(0);
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });

  describe('Ripgrep Fallback', () => {
    it('should fallback to grep when ripgrep not available', async () => {
      const context: QToolContext = { workingDirectory: testDir };

      // Force grep usage
      const results = await tool.handler(
        { pattern: 'authenticate', useGrep: true },
        context,
      );

      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe('Multiple File Types', () => {
    it('should search across different file types', async () => {
      await fs.writeFile(
        path.join(testDir, 'config.json'),
        '{"auth": "enabled"}',
      );
      await fs.writeFile(
        path.join(testDir, 'README.md'),
        '# Authentication\nHow to authenticate',
      );

      const context: QToolContext = { workingDirectory: testDir };
      const results = await tool.handler(
        { pattern: 'auth', useGrep: true },
        context,
      );

      const fileTypes = new Set(results.map((r) => path.extname(r.file)));
      expect(fileTypes.size).toBeGreaterThan(1);
    });
  });
});
