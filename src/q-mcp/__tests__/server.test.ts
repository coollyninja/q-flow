/**
 * Q MCP Server Tests
 * Tests for Q MCP server initialization, startup, and lifecycle
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { QMCPServer } from '../server.js';
import { QMCPError } from '../types.js';

describe('QMCPServer', () => {
  let server: QMCPServer;

  afterEach(async () => {
    if (server) {
      try {
        await server.stop();
      } catch {
        // Ignore stop errors in cleanup
      }
    }
  });

  describe('Constructor', () => {
    it('should create server with default configuration', () => {
      server = new QMCPServer();
      expect(server).toBeInstanceOf(QMCPServer);
    });

    it('should create server with custom configuration', () => {
      server = new QMCPServer({
        transport: 'http',
        port: 3001,
        workingDirectory: '/tmp/test',
      });
      expect(server).toBeInstanceOf(QMCPServer);

      const config = server.getConfig();
      expect(config.transport).toBe('http');
      expect(config.port).toBe(3001);
      expect(config.workingDirectory).toBe('/tmp/test');
    });

    it('should throw on invalid configuration', () => {
      expect(() => {
        new QMCPServer({
          // @ts-expect-error: Testing invalid transport
          transport: 'invalid',
        });
      }).toThrow();
    });
  });

  describe('Lifecycle', () => {
    it('should start and stop successfully', async () => {
      server = new QMCPServer({
        transport: 'stdio',
        workingDirectory: process.cwd(),
      });

      await expect(server.start()).resolves.toBeUndefined();
      await expect(server.stop()).resolves.toBeUndefined();
    }, 10000);

    it('should handle start errors gracefully', async () => {
      server = new QMCPServer({
        transport: 'http',
        port: -1, // Invalid port
      });

      await expect(server.start()).rejects.toThrow(QMCPError);
    });

    it('should prevent duplicate starts', async () => {
      server = new QMCPServer({
        transport: 'stdio',
      });

      await server.start();
      await expect(server.start()).rejects.toThrow();
    }, 10000);
  });

  describe('Server Info', () => {
    it('should return server information', () => {
      server = new QMCPServer();
      const info = server.getServerInfo();

      expect(info).toHaveProperty('name');
      expect(info).toHaveProperty('version');
      expect(info).toHaveProperty('capabilities');
      expect(info.name).toBe('Q MCP Server');
    });

    it('should return server configuration', () => {
      server = new QMCPServer({
        workingDirectory: '/test/path',
      });

      const config = server.getConfig();
      expect(config.workingDirectory).toBe('/test/path');
    });
  });

  describe('Health Status', () => {
    it('should return healthy status when running', async () => {
      server = new QMCPServer({
        transport: 'stdio',
      });

      await server.start();
      const health = await server.getHealthStatus();

      expect(health.healthy).toBe(true);
      expect(health.error).toBeUndefined();
    }, 10000);

    it('should return metrics', async () => {
      server = new QMCPServer({
        transport: 'stdio',
      });

      await server.start();
      const metrics = server.getMetrics();

      expect(metrics).toBeDefined();
      expect(typeof metrics).toBe('object');
    }, 10000);
  });

  describe('Tool Registration', () => {
    it('should register Q tools on startup', async () => {
      server = new QMCPServer({
        transport: 'stdio',
      });

      await server.start();

      // Tools should be registered (tested via MCP protocol)
      const info = server.getServerInfo();
      expect(info.capabilities).toBeDefined();
    }, 10000);
  });

  describe('Error Handling', () => {
    it('should handle invalid working directory', async () => {
      server = new QMCPServer({
        workingDirectory: '/nonexistent/path/that/does/not/exist',
      });

      // Should still create server, but may fail on tool execution
      expect(server).toBeInstanceOf(QMCPServer);
    });

    it('should handle stop when not started', async () => {
      server = new QMCPServer();
      await expect(server.stop()).resolves.toBeUndefined();
    });
  });

  describe('Configuration Validation', () => {
    it('should validate transport type', () => {
      expect(() => {
        new QMCPServer({
          // @ts-expect-error: Testing invalid transport
          transport: 'websocket',
        });
      }).toThrow();
    });

    it('should validate port for HTTP transport', () => {
      expect(() => {
        new QMCPServer({
          transport: 'http',
          port: 99999, // Invalid port
        });
      }).toThrow();
    });

    it('should require working directory', () => {
      const server = new QMCPServer();
      const config = server.getConfig();
      expect(config.workingDirectory).toBeDefined();
      expect(typeof config.workingDirectory).toBe('string');
    });
  });
});
