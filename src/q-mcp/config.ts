/**
 * Q MCP Server Configuration
 */

import { QMCPConfig } from './types.js';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';

/**
 * Default Q MCP configuration
 */
export const DEFAULT_Q_CONFIG: QMCPConfig = {
  transport: 'stdio',
  workingDirectory: process.cwd(),
  memory: {
    backend: 'sqlite',
    dbPath: '.q-flow/memory.db',
  },
  git: {
    autoFetch: false,
    defaultBranch: 'main',
  },
  tests: {
    defaultCommand: 'npm test',
    timeout: 300000, // 5 minutes
  },
};

/**
 * Create Q MCP configuration from environment and options
 */
export function createQConfig(options: Partial<QMCPConfig> = {}): QMCPConfig {
  const config: QMCPConfig = {
    ...DEFAULT_Q_CONFIG,
    ...options,
  };

  // Resolve working directory
  config.workingDirectory = resolve(config.workingDirectory);

  // Validate working directory exists
  if (!existsSync(config.workingDirectory)) {
    throw new Error(`Working directory does not exist: ${config.workingDirectory}`);
  }

  // Configure transport from environment
  if (process.env.Q_MCP_TRANSPORT) {
    config.transport = process.env.Q_MCP_TRANSPORT as 'stdio' | 'http';
  }

  // Configure HTTP settings from environment
  if (config.transport === 'http') {
    config.host = process.env.Q_MCP_HOST || config.host || 'localhost';
    config.port = parseInt(process.env.Q_MCP_PORT || '') || config.port || 3000;
    config.tlsEnabled = process.env.Q_MCP_TLS === 'true' || config.tlsEnabled || false;
  }

  // Configure memory backend
  if (process.env.Q_MCP_MEMORY_BACKEND) {
    config.memory = {
      ...config.memory,
      backend: process.env.Q_MCP_MEMORY_BACKEND as 'sqlite' | 'memory',
    };
  }

  if (config.memory?.backend === 'sqlite' && config.memory.dbPath) {
    config.memory.dbPath = resolve(config.workingDirectory, config.memory.dbPath);
  }

  // Configure Git settings
  if (process.env.Q_MCP_GIT_AUTO_FETCH) {
    config.git = {
      ...config.git,
      autoFetch: process.env.Q_MCP_GIT_AUTO_FETCH === 'true',
    };
  }

  if (process.env.Q_MCP_GIT_DEFAULT_BRANCH) {
    config.git = {
      ...config.git,
      defaultBranch: process.env.Q_MCP_GIT_DEFAULT_BRANCH,
    };
  }

  // Configure test settings
  if (process.env.Q_MCP_TEST_COMMAND) {
    config.tests = {
      ...config.tests,
      defaultCommand: process.env.Q_MCP_TEST_COMMAND,
    };
  }

  if (process.env.Q_MCP_TEST_TIMEOUT) {
    config.tests = {
      ...config.tests,
      timeout: parseInt(process.env.Q_MCP_TEST_TIMEOUT),
    };
  }

  return config;
}

/**
 * Validate Q MCP configuration
 */
export function validateQConfig(config: QMCPConfig): void {
  if (!config.workingDirectory) {
    throw new Error('Working directory is required');
  }

  if (!existsSync(config.workingDirectory)) {
    throw new Error(`Working directory does not exist: ${config.workingDirectory}`);
  }

  if (config.transport === 'http') {
    if (!config.host) {
      throw new Error('HTTP host is required for HTTP transport');
    }
    if (!config.port || config.port < 1 || config.port > 65535) {
      throw new Error('Valid HTTP port (1-65535) is required for HTTP transport');
    }
  }

  if (config.memory?.backend === 'sqlite' && !config.memory.dbPath) {
    throw new Error('Database path is required for SQLite memory backend');
  }

  if (config.tests?.timeout && (config.tests.timeout < 1000 || config.tests.timeout > 3600000)) {
    throw new Error('Test timeout must be between 1 second and 1 hour');
  }
}

/**
 * Get server information for Q MCP
 */
export function getQServerInfo() {
  return {
    name: 'Q MCP Server',
    version: '1.0.0',
    description: 'Amazon Q Developer MCP Server for Claude Flow',
    vendor: 'Claude Flow',
    capabilities: [
      'repo_info',
      'code_search',
      'memory_search',
      'memory_upsert',
      'git_ops',
      'tests_run',
      'plan_apply_patch',
    ],
  };
}
