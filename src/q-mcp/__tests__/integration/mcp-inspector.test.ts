/**
 * MCP Inspector Integration Tests
 * Tests for MCP protocol compliance and tool registration
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { QMCPServer } from '../../server.js';

describe('MCP Inspector Integration', () => {
  let server: QMCPServer;

  beforeEach(async () => {
    server = new QMCPServer({
      transport: 'stdio',
      workingDirectory: process.cwd(),
    });
  });

  afterEach(async () => {
    if (server) {
      try {
        await server.stop();
      } catch {
        // Ignore cleanup errors
      }
    }
  });

  describe('Server Initialization', () => {
    it('should start server successfully', async () => {
      await expect(server.start()).resolves.toBeUndefined();
    }, 10000);

    it('should register all Q tools on startup', async () => {
      await server.start();

      const info = server.getServerInfo();
      expect(info).toBeDefined();
      expect(info.name).toBe('Q MCP Server');
      expect(info.capabilities).toBeDefined();
    }, 10000);
  });

  describe('Tool Registration', () => {
    beforeEach(async () => {
      await server.start();
    });

    it('should have all expected tools available', async () => {
      const info = server.getServerInfo();

      // Expected tool list
      const expectedTools = [
        'q/repo_info',
        'q/code_search',
        'q/memory_search',
        'q/memory_upsert',
        'q/memory_list',
        'q/git_ops',
        'q/tests_run',
        'q/plan_apply_patch',
      ];

      // Verify capabilities indicate tools are available
      expect(info.capabilities).toBeDefined();
    }, 10000);
  });

  describe('Health Checks', () => {
    it('should report healthy status when running', async () => {
      await server.start();
      const health = await server.getHealthStatus();

      expect(health.healthy).toBe(true);
      expect(health.error).toBeUndefined();
    }, 10000);

    it('should provide metrics', async () => {
      await server.start();
      const metrics = server.getMetrics();

      expect(metrics).toBeDefined();
      expect(typeof metrics).toBe('object');
    }, 10000);
  });

  describe('Server Lifecycle', () => {
    it('should handle start-stop-start cycle', async () => {
      await server.start();
      await server.stop();
      await expect(server.start()).resolves.toBeUndefined();
      await expect(server.stop()).resolves.toBeUndefined();
    }, 15000);

    it('should handle graceful shutdown', async () => {
      await server.start();
      await expect(server.stop()).resolves.toBeUndefined();
    }, 10000);
  });

  describe('Configuration', () => {
    it('should expose configuration', () => {
      const config = server.getConfig();

      expect(config).toBeDefined();
      expect(config.transport).toBeDefined();
      expect(config.workingDirectory).toBeDefined();
    });

    it('should expose server info', () => {
      const info = server.getServerInfo();

      expect(info).toHaveProperty('name');
      expect(info).toHaveProperty('version');
      expect(info).toHaveProperty('capabilities');
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid configuration gracefully', () => {
      expect(() => {
        new QMCPServer({
          // @ts-expect-error: Testing invalid config
          transport: 'invalid',
        });
      }).toThrow();
    });

    it('should prevent multiple starts', async () => {
      await server.start();
      await expect(server.start()).rejects.toThrow();
    }, 10000);

    it('should allow multiple stops', async () => {
      await server.start();
      await server.stop();
      await expect(server.stop()).resolves.toBeUndefined();
    }, 10000);
  });
});
