/**
 * Q MCP Server
 * Amazon Q Developer MCP Server implementation for Claude Flow
 */

import { MCPServer } from '../mcp/server.js';
import { createLogger, ILogger } from '../core/logger.js';
import { createEventBus } from '../core/event-bus.js';
import { MCPConfig, MCPTool } from '../utils/types.js';
import { QMCPConfig, QMCPError, QToolContext } from './types.js';
import { createQConfig, validateQConfig, getQServerInfo } from './config.js';
import { getQTools } from './tools/index.js';

/**
 * Q MCP Server
 * Specialized MCP server for Amazon Q Developer integration
 */
export class QMCPServer {
  private mcpServer: MCPServer;
  private logger: ILogger;
  private config: QMCPConfig;

  constructor(config?: Partial<QMCPConfig>) {
    // Create Q-specific configuration
    this.config = createQConfig(config);
    validateQConfig(this.config);

    // Create logger
    this.logger = createLogger({
      level: 'info',
      format: 'json',
      destination: 'console',
    });

    // Convert Q config to MCP config
    const mcpConfig: MCPConfig = {
      transport: this.config.transport,
      host: this.config.host,
      port: this.config.port,
      tlsEnabled: this.config.tlsEnabled,
      auth: {
        enabled: false,
        method: 'token',
      },
    };

    // Create event bus
    const eventBus = createEventBus();

    // Initialize MCP server
    this.mcpServer = new MCPServer(mcpConfig, eventBus, this.logger);

    this.logger.info('Q MCP Server initialized', {
      transport: this.config.transport,
      workingDirectory: this.config.workingDirectory,
    });
  }

  /**
   * Start the Q MCP server
   */
  async start(): Promise<void> {
    try {
      this.logger.info('Starting Q MCP Server');

      // Register Q-specific tools
      await this.registerQTools();

      // Start underlying MCP server
      await this.mcpServer.start();

      const serverInfo = getQServerInfo();
      this.logger.info('Q MCP Server started successfully', {
        name: serverInfo.name,
        version: serverInfo.version,
        capabilities: serverInfo.capabilities,
        transport: this.config.transport,
      });
    } catch (error) {
      this.logger.error('Failed to start Q MCP Server', error);
      throw new QMCPError(
        'Failed to start Q MCP Server',
        'STARTUP_ERROR',
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  /**
   * Stop the Q MCP server
   */
  async stop(): Promise<void> {
    try {
      this.logger.info('Stopping Q MCP Server');
      await this.mcpServer.stop();
      this.logger.info('Q MCP Server stopped successfully');
    } catch (error) {
      this.logger.error('Error stopping Q MCP Server', error);
      throw error;
    }
  }

  /**
   * Register Q-specific tools
   */
  private async registerQTools(): Promise<void> {
    const tools = getQTools();

    for (const tool of tools) {
      // Wrap tool handler to inject Q context
      const originalHandler = tool.handler;
      tool.handler = async (input: unknown, context?: any) => {
        const qContext: QToolContext = {
          workingDirectory: this.config.workingDirectory,
          sessionId: context?.sessionId,
          permissions: context?.permissions,
          metadata: context?.metadata,
        };

        return await originalHandler(input, qContext);
      };

      this.mcpServer.registerTool(tool);
    }

    this.logger.info('Registered Q tools', { count: tools.length });
  }

  /**
   * Get server health status
   */
  async getHealthStatus(): Promise<{
    healthy: boolean;
    error?: string;
    metrics?: Record<string, number>;
  }> {
    return this.mcpServer.getHealthStatus();
  }

  /**
   * Get server metrics
   */
  getMetrics() {
    return this.mcpServer.getMetrics();
  }

  /**
   * Get Q server configuration
   */
  getConfig(): QMCPConfig {
    return { ...this.config };
  }

  /**
   * Get Q server information
   */
  getServerInfo() {
    return getQServerInfo();
  }
}

/**
 * Create and start Q MCP server
 */
export async function createQMCPServer(config?: Partial<QMCPConfig>): Promise<QMCPServer> {
  const server = new QMCPServer(config);
  await server.start();
  return server;
}

/**
 * CLI entry point for Q MCP server
 */
export async function startQMCPServerCLI(): Promise<void> {
  const logger = createLogger({
    level: 'info',
    format: 'json',
    destination: 'console',
  });

  try {
    // Parse command line arguments
    const args = process.argv.slice(2);
    const config: Partial<QMCPConfig> = {
      workingDirectory: process.cwd(),
    };

    // Parse arguments
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];

      switch (arg) {
        case '--transport':
        case '-t':
          config.transport = args[++i] as 'stdio' | 'http';
          break;

        case '--host':
        case '-h':
          config.host = args[++i];
          break;

        case '--port':
        case '-p':
          config.port = parseInt(args[++i]);
          break;

        case '--cwd':
        case '-d':
          config.workingDirectory = args[++i];
          break;

        case '--tls':
          config.tlsEnabled = true;
          break;

        case '--help':
          printHelp();
          process.exit(0);
          break;

        default:
          if (arg.startsWith('-')) {
            logger.error(`Unknown argument: ${arg}`);
            printHelp();
            process.exit(1);
          }
      }
    }

    // Create and start server
    const server = new QMCPServer(config);

    // Handle graceful shutdown
    const shutdown = async () => {
      logger.info('Received shutdown signal');
      try {
        await server.stop();
        process.exit(0);
      } catch (error) {
        logger.error('Error during shutdown', error);
        process.exit(1);
      }
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

    // Start server
    await server.start();

    // Log server info
    const serverInfo = server.getServerInfo();
    logger.info('Q MCP Server ready', {
      ...serverInfo,
      config: server.getConfig(),
    });
  } catch (error) {
    logger.error('Fatal error', error);
    process.exit(1);
  }
}

/**
 * Print CLI help
 */
function printHelp(): void {
  console.log(`
Q MCP Server - Amazon Q Developer MCP Server for Claude Flow

Usage: q-mcp-server [options]

Options:
  -t, --transport <type>   Transport type: stdio or http (default: stdio)
  -h, --host <host>        Server host for HTTP mode (default: localhost)
  -p, --port <port>        Server port for HTTP mode (default: 3000)
  -d, --cwd <dir>          Working directory (default: current directory)
  --tls                    Enable TLS for HTTP mode
  --help                   Show this help message

Environment Variables:
  Q_MCP_TRANSPORT          Transport type (stdio or http)
  Q_MCP_HOST               Server host for HTTP mode
  Q_MCP_PORT               Server port for HTTP mode
  Q_MCP_TLS                Enable TLS (true or false)
  Q_MCP_MEMORY_BACKEND     Memory backend (sqlite or memory)
  Q_MCP_GIT_AUTO_FETCH     Auto-fetch Git updates (true or false)
  Q_MCP_TEST_COMMAND       Default test command

Examples:
  # Start in stdio mode (for CLI integration)
  q-mcp-server

  # Start in HTTP mode
  q-mcp-server --transport http --port 3000

  # Start with specific working directory
  q-mcp-server --cwd /path/to/project

Tools Available:
  - q/repo_info          Get repository information and status
  - q/code_search        Search codebase with ripgrep
  - q/memory_search      Search ReasoningBank memory
  - q/memory_upsert      Store/update memory entries
  - q/memory_list        List all memory entries
  - q/git_ops            Execute Git operations
  - q/tests_run          Run test suites
  - q/plan_apply_patch   Apply code patches

For more information, visit: https://github.com/ruvnet/claude-flow
`);
}
