#!/usr/bin/env node
/**
 * Sample MCP Server Implementation for Q Flow
 *
 * This is a template for creating custom MCP servers that integrate
 * with Amazon Q Developer and Q Flow orchestration.
 *
 * Based on Model Context Protocol specification:
 * https://modelcontextprotocol.io/
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} = require('@modelcontextprotocol/sdk/types.js');

/**
 * Custom MCP Server for Q Flow
 */
class QFlowMCPServer {
  constructor(name, version = '1.0.0') {
    this.name = name;
    this.version = version;
    this.server = new Server(
      {
        name: this.name,
        version: this.version,
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
  }

  /**
   * Define available tools
   */
  getTools() {
    return [
      {
        name: 'example_tool',
        description: 'An example tool that demonstrates MCP server capabilities',
        inputSchema: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              description: 'Message to process',
            },
            options: {
              type: 'object',
              description: 'Optional configuration',
              properties: {
                uppercase: {
                  type: 'boolean',
                  description: 'Convert to uppercase',
                  default: false,
                },
                reverse: {
                  type: 'boolean',
                  description: 'Reverse the message',
                  default: false,
                },
              },
            },
          },
          required: ['message'],
        },
      },
      {
        name: 'execute_command',
        description: 'Execute a system command with safety checks',
        inputSchema: {
          type: 'object',
          properties: {
            command: {
              type: 'string',
              description: 'Command to execute',
            },
            args: {
              type: 'array',
              items: { type: 'string' },
              description: 'Command arguments',
            },
            workingDirectory: {
              type: 'string',
              description: 'Working directory for command execution',
            },
            timeout: {
              type: 'number',
              description: 'Timeout in milliseconds',
              default: 30000,
            },
          },
          required: ['command'],
        },
      },
    ];
  }

  /**
   * Setup request handlers
   */
  setupHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: this.getTools(),
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'example_tool':
            return await this.handleExampleTool(args);

          case 'execute_command':
            return await this.handleExecuteCommand(args);

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error executing tool ${name}: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  /**
   * Example tool implementation
   */
  async handleExampleTool(args) {
    let { message, options = {} } = args;

    if (options.uppercase) {
      message = message.toUpperCase();
    }

    if (options.reverse) {
      message = message.split('').reverse().join('');
    }

    return {
      content: [
        {
          type: 'text',
          text: `Processed: ${message}`,
        },
      ],
    };
  }

  /**
   * Command execution with safety checks
   */
  async handleExecuteCommand(args) {
    const { spawn } = require('child_process');
    const { command, args: cmdArgs = [], workingDirectory, timeout = 30000 } = args;

    // Safety checks
    const dangerousCommands = ['rm -rf', 'sudo', 'chmod', 'chown', 'dd'];
    if (dangerousCommands.some(cmd => command.includes(cmd))) {
      throw new Error(`Dangerous command blocked: ${command}`);
    }

    return new Promise((resolve, reject) => {
      const process = spawn(command, cmdArgs, {
        cwd: workingDirectory || process.cwd(),
        shell: true,
      });

      let stdout = '';
      let stderr = '';

      process.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      process.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      const timeoutId = setTimeout(() => {
        process.kill();
        reject(new Error(`Command timeout after ${timeout}ms`));
      }, timeout);

      process.on('close', (code) => {
        clearTimeout(timeoutId);

        if (code === 0) {
          resolve({
            content: [
              {
                type: 'text',
                text: stdout || '(no output)',
              },
            ],
          });
        } else {
          reject(new Error(`Command failed with code ${code}: ${stderr}`));
        }
      });

      process.on('error', (error) => {
        clearTimeout(timeoutId);
        reject(error);
      });
    });
  }

  /**
   * Start the server
   */
  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error(`${this.name} MCP server v${this.version} running on stdio`);
  }
}

/**
 * Main entry point
 */
async function main() {
  const serverName = process.env.MCP_SERVER_NAME || 'qflow-example';
  const server = new QFlowMCPServer(serverName);
  await server.start();
}

// Handle errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (error) => {
  console.error('Unhandled rejection:', error);
  process.exit(1);
});

// Start server
if (require.main === module) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = { QFlowMCPServer };
