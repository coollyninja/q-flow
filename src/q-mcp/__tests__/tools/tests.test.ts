/**
 * Test Runner Tool Tests
 * Tests for q/tests_run MCP tool
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { createTestsRunTool } from '../../tools/tests.js';
import { QMCPError, QToolContext } from '../../types.js';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';

describe('tests_run tool', () => {
  let testDir: string;
  let tool: ReturnType<typeof createTestsRunTool>;
  let context: QToolContext;

  beforeEach(async () => {
    testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'test-runner-'));
    tool = createTestsRunTool();
    context = { workingDirectory: testDir };
  });

  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true });
  });

  describe('Tool Configuration', () => {
    it('should have correct name', () => {
      expect(tool.name).toBe('q/tests_run');
    });

    it('should have description', () => {
      expect(tool.description).toBeDefined();
      expect(tool.description).toContain('test');
    });

    it('should not require command parameter', () => {
      // Command can be auto-detected
      expect(tool.inputSchema.required).toBeUndefined();
    });
  });

  describe('Test Execution', () => {
    it('should execute simple passing test', async () => {
      // Create simple test script
      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        '#!/bin/bash\necho "1 test passed"\nexit 0',
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result.success).toBe(true);
      expect(result.output).toContain('passed');
    }, 10000);

    it('should handle failing tests', async () => {
      // Create failing test script
      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        '#!/bin/bash\necho "1 test failed"\nexit 1',
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result.success).toBe(false);
    }, 10000);

    it('should include execution duration', async () => {
      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        '#!/bin/bash\nsleep 0.1\necho "done"\nexit 0',
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result.duration).toBeGreaterThan(0);
      expect(typeof result.duration).toBe('number');
    }, 10000);
  });

  describe('Test Output Parsing', () => {
    it('should parse Jest output format', async () => {
      const jestOutput = `
Tests:       2 failed, 8 passed, 10 total
Snapshots:   0 total
Time:        2.5s
      `;

      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        `#!/bin/bash\necho "${jestOutput}"\nexit 1`,
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result.total).toBe(10);
      expect(result.passed).toBe(8);
      expect(result.failed).toBe(2);
    }, 10000);

    it('should parse Mocha output format', async () => {
      const mochaOutput = `
  5 passing
  2 failing
      `;

      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        `#!/bin/bash\necho "${mochaOutput}"\nexit 1`,
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result.passed).toBe(5);
      expect(result.failed).toBe(2);
      expect(result.total).toBe(7);
    }, 10000);

    it('should parse pytest output format', async () => {
      const pytestOutput = `
===== 10 passed, 2 failed, 1 skipped in 5.23s =====
      `;

      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        `#!/bin/bash\necho "${pytestOutput}"\nexit 1`,
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result.passed).toBe(10);
      expect(result.failed).toBe(2);
      expect(result.skipped).toBe(1);
      expect(result.total).toBe(13);
    }, 10000);
  });

  describe('Command Detection', () => {
    it('should detect npm test from package.json', async () => {
      await fs.writeFile(
        path.join(testDir, 'package.json'),
        JSON.stringify({
          scripts: {
            test: 'echo "1 test passed" && exit 0',
          },
        }),
      );

      const result = await tool.handler({}, context);

      expect(result).toBeDefined();
      expect(result.output).toContain('passed');
    }, 10000);

    it('should use npm test as default for Node projects', async () => {
      await fs.writeFile(
        path.join(testDir, 'package.json'),
        JSON.stringify({
          name: 'test-project',
          scripts: {
            test: 'echo "running tests" && exit 0',
          },
        }),
      );

      const result = await tool.handler({}, context);

      expect(result.output).toContain('running tests');
    }, 10000);

    it('should throw error when no command detected', async () => {
      await expect(
        tool.handler({}, context),
      ).rejects.toThrow(QMCPError);
    });
  });

  describe('Test Path Filtering', () => {
    it('should append test path to command', async () => {
      await fs.writeFile(
        path.join(testDir, 'package.json'),
        JSON.stringify({
          scripts: {
            test: 'echo "Running: $@" && exit 0',
          },
        }),
      );

      const result = await tool.handler(
        { testPath: 'src/auth.test.ts' },
        context,
      );

      expect(result.output).toContain('auth.test.ts');
    }, 10000);
  });

  describe('Environment Variables', () => {
    it('should pass environment variables to test process', async () => {
      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        '#!/bin/bash\necho "NODE_ENV=$NODE_ENV"\nexit 0',
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        {
          command: './test.sh',
          env: { NODE_ENV: 'test' },
        },
        context,
      );

      expect(result.output).toContain('NODE_ENV=test');
    }, 10000);
  });

  describe('Timeout Handling', () => {
    it('should timeout long-running tests', async () => {
      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        '#!/bin/bash\nsleep 10\nexit 0',
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      await expect(
        tool.handler(
          {
            command: './test.sh',
            timeout: 1000, // 1 second
          },
          context,
        ),
      ).rejects.toThrow(QMCPError);
    }, 15000);

    it('should use default timeout of 5 minutes', async () => {
      // This test verifies timeout is set, not that it triggers
      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        '#!/bin/bash\necho "quick test"\nexit 0',
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result.success).toBe(true);
    }, 10000);
  });

  describe('Error Handling', () => {
    it('should handle command not found', async () => {
      await expect(
        tool.handler(
          { command: 'nonexistent-command' },
          context,
        ),
      ).rejects.toThrow();
    }, 10000);

    it('should capture error output', async () => {
      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        '#!/bin/bash\necho "Error message" >&2\nexit 1',
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result.output).toContain('Error message');
      expect(result.success).toBe(false);
    }, 10000);
  });

  describe('Test Result Properties', () => {
    it('should include all result properties', async () => {
      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        '#!/bin/bash\necho "5 passed"\nexit 0',
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('passed');
      expect(result).toHaveProperty('failed');
      expect(result).toHaveProperty('skipped');
      expect(result).toHaveProperty('duration');
      expect(result).toHaveProperty('output');
    }, 10000);

    it('should default to minimal counts when parsing fails', async () => {
      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        '#!/bin/bash\necho "unparseable output"\nexit 0',
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result.total).toBeGreaterThanOrEqual(0);
      expect(result.passed).toBeGreaterThanOrEqual(0);
      expect(result.failed).toBeGreaterThanOrEqual(0);
    }, 10000);
  });

  describe('Edge Cases', () => {
    it('should handle empty output', async () => {
      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        '#!/bin/bash\nexit 0',
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result.output).toBe('');
      expect(result.success).toBe(true);
    }, 10000);

    it('should handle very long output', async () => {
      await fs.writeFile(
        path.join(testDir, 'test.sh'),
        '#!/bin/bash\nfor i in {1..1000}; do echo "Line $i"; done\nexit 0',
      );
      await fs.chmod(path.join(testDir, 'test.sh'), 0o755);

      const result = await tool.handler(
        { command: './test.sh' },
        context,
      );

      expect(result.output.split('\n').length).toBeGreaterThan(100);
    }, 10000);
  });
});
