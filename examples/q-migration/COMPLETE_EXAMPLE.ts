/**
 * COMPLETE MINIMAL EXAMPLE
 *
 * This file shows a complete, working MCP server for Q Developer.
 * It combines patterns from all examples into a minimal production-ready server.
 *
 * To use this:
 * 1. Copy to your project: cp COMPLETE_EXAMPLE.ts src/server.ts
 * 2. Install deps: npm install @modelcontextprotocol/sdk zod better-sqlite3
 * 3. Build: npm run build
 * 4. Test: npx @modelcontextprotocol/inspector ./build/server.js
 * 5. Configure Q: Copy config/01-q-configuration.json to ~/.aws/amazonq/default.json
 * 6. Connect Q: q chat → /mcp
 */

import { Server } from "@modelcontextprotocol/sdk/server";
import { z } from "zod";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import Database from "better-sqlite3";
import * as path from "node:path";
import * as fs from "node:fs";

const execFileAsync = promisify(execFile);

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  name: "flow-mcp",
  version: "0.1.0",
  transport: process.env.MCP_TRANSPORT || "stdio", // "stdio" or "http"
  port: parseInt(process.env.PORT || "3000", 10),
  memoryDbPath: process.env.MEMORY_DB_PATH || ".swarm/memory.db",
  logLevel: process.env.LOG_LEVEL || "info"
};

// ============================================================================
// MEMORY STORE
// ============================================================================

class MemoryStore {
  private db: Database.Database;

  constructor(dbPath: string) {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(dbPath);
    this.initSchema();
  }

  private initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS memory (
        key TEXT NOT NULL,
        namespace TEXT NOT NULL DEFAULT 'default',
        value TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (key, namespace)
      );
      CREATE INDEX IF NOT EXISTS idx_namespace ON memory(namespace);
    `);
  }

  upsert(key: string, value: string, namespace = "default") {
    const now = Date.now();
    const stmt = this.db.prepare(`
      INSERT INTO memory (key, namespace, value, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (key, namespace) DO UPDATE SET
        value = excluded.value, updated_at = excluded.updated_at
    `);
    stmt.run(key, namespace, value, now, now);
  }

  get(key: string, namespace = "default"): string | null {
    const stmt = this.db.prepare(`
      SELECT value FROM memory WHERE key = ? AND namespace = ?
    `);
    const row = stmt.get(key, namespace) as { value: string } | undefined;
    return row?.value || null;
  }

  close() {
    this.db.close();
  }
}

// ============================================================================
// ERROR HANDLING
// ============================================================================

interface MCPError {
  code: string;
  message: string;
  recoverable: boolean;
  suggestions: string[];
}

function createError(
  code: string,
  message: string,
  options: { recoverable?: boolean; suggestions?: string[] } = {}
): MCPError {
  return {
    code,
    message,
    recoverable: options.recoverable ?? true,
    suggestions: options.suggestions || []
  };
}

// ============================================================================
// MCP SERVER
// ============================================================================

class FlowMCPServer {
  private server: Server;
  private memory: MemoryStore;

  constructor() {
    this.server = new Server({
      name: CONFIG.name,
      version: CONFIG.version
    });

    this.memory = new MemoryStore(CONFIG.memoryDbPath);
    this.registerTools();
  }

  private registerTools() {
    // Tool 1: Get git repository info (read-only, safe)
    this.server.tool(
      "repo_info",
      {
        description: "Get current git repository branch and changed files",
        inputSchema: z.object({
          cwd: z.string().optional().default(process.cwd())
        }).strict()
      },
      async ({ input }) => {
        try {
          const [branch, status] = await Promise.all([
            execFileAsync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: input.cwd }),
            execFileAsync("git", ["status", "--porcelain"], { cwd: input.cwd })
          ]);

          const changes = status.stdout
            .split("\n")
            .filter(Boolean)
            .map(line => ({
              status: line.substring(0, 2).trim(),
              path: line.substring(3).trim()
            }));

          return {
            success: true,
            branch: branch.stdout.trim(),
            changes,
            suggestions: [
              changes.length > 0 ? "Use Q's fs_read to examine changed files" : "Working tree is clean"
            ]
          };

        } catch (error: any) {
          return {
            success: false,
            error: createError(
              "GIT_ERROR",
              error.message,
              {
                suggestions: ["Ensure cwd is a valid git repository", "Check git is installed"]
              }
            )
          };
        }
      }
    );

    // Tool 2: Search code with ripgrep
    this.server.tool(
      "code_search",
      {
        description: "Search code using ripgrep. Returns file paths and line numbers for Q to examine.",
        inputSchema: z.object({
          query: z.string().min(1),
          cwd: z.string().optional().default(process.cwd()),
          filePattern: z.string().optional()
        }).strict()
      },
      async ({ input }) => {
        try {
          const args = ["--json", "--max-count", "50", input.query];
          if (input.filePattern) args.push("--glob", input.filePattern);

          const result = await execFileAsync("rg", args, { cwd: input.cwd });
          const matches = result.stdout
            .split("\n")
            .filter(Boolean)
            .map(line => JSON.parse(line))
            .filter(item => item.type === "match")
            .map(m => ({
              file: m.data.path.text,
              line: m.data.line_number,
              preview: m.data.lines.text.trim()
            }));

          return {
            success: true,
            matches,
            total: matches.length,
            nextSteps: ["Use Q's fs_read to examine matched files"]
          };

        } catch (error: any) {
          return {
            success: false,
            error: createError(
              "SEARCH_ERROR",
              error.message,
              {
                suggestions: [
                  error.code === "ENOENT" ? "Install ripgrep: brew install ripgrep" : "Check search query"
                ]
              }
            )
          };
        }
      }
    );

    // Tool 3: Plan git commit (returns commands for Q to execute)
    this.server.tool(
      "git_commit_plan",
      {
        description: "Plan a git commit. Returns commands for Q to execute with approval.",
        inputSchema: z.object({
          message: z.string().min(10),
          files: z.array(z.string()).optional(),
          cwd: z.string().optional().default(process.cwd())
        }).strict()
      },
      async ({ input }) => {
        // Validate commit message
        if (input.message.length < 10) {
          return {
            success: false,
            error: createError(
              "INVALID_INPUT",
              "Commit message too short (min 10 characters)",
              { suggestions: ["Provide a clear description of changes"] }
            )
          };
        }

        // Build command sequence
        const commands = [];

        if (input.files && input.files.length > 0) {
          commands.push({
            command: `git add ${input.files.join(" ")}`,
            description: `Stage ${input.files.length} file(s)`,
            requiresApproval: false
          });
        } else {
          commands.push({
            command: "git add -A",
            description: "Stage all changes",
            requiresApproval: false
          });
        }

        commands.push({
          command: `git commit -m "${input.message.replace(/"/g, '\\"')}"`,
          description: "Create commit",
          requiresApproval: false
        });

        return {
          success: true,
          plan: {
            message: input.message,
            commands
          },
          instructions: [
            "Q: Please execute these commands in sequence:",
            ...commands.map((cmd, i) => `${i + 1}. ${cmd.description}: ${cmd.command}`),
            "",
            "Q: Use execute_bash tool with appropriate allowedCommands"
          ]
        };
      }
    );

    // Tool 4: Store value in memory
    this.server.tool(
      "memory_set",
      {
        description: "Store a value in persistent memory across Q sessions",
        inputSchema: z.object({
          key: z.string().min(1),
          value: z.string().min(1),
          namespace: z.string().optional().default("default")
        }).strict()
      },
      async ({ input }) => {
        try {
          this.memory.upsert(input.key, input.value, input.namespace);
          return {
            success: true,
            key: input.key,
            namespace: input.namespace
          };
        } catch (error: any) {
          return {
            success: false,
            error: createError("MEMORY_ERROR", error.message)
          };
        }
      }
    );

    // Tool 5: Get value from memory
    this.server.tool(
      "memory_get",
      {
        description: "Retrieve a value from persistent memory",
        inputSchema: z.object({
          key: z.string().min(1),
          namespace: z.string().optional().default("default")
        }).strict()
      },
      async ({ input }) => {
        const value = this.memory.get(input.key, input.namespace);

        if (value === null) {
          return {
            success: false,
            error: createError(
              "NOT_FOUND",
              `Key not found: ${input.key}`,
              { recoverable: false }
            )
          };
        }

        return {
          success: true,
          key: input.key,
          value,
          namespace: input.namespace
        };
      }
    );
  }

  async start() {
    if (CONFIG.transport === "http") {
      // For HTTP mode, you'd wrap this with Express/Fastify
      // See components/01-transport-abstraction.ts for full example
      console.log(`MCP server ready for HTTP on port ${CONFIG.port}`);
      console.log("Note: HTTP transport requires additional setup (see transport-abstraction.ts)");
    } else {
      // STDIO mode - server communicates via stdin/stdout
      console.error(`[${CONFIG.name}] MCP server ready for STDIO`);
    }

    await this.server.start();
  }

  async stop() {
    this.memory.close();
    await this.server.close();
  }

  getServer(): Server {
    return this.server;
  }
}

// ============================================================================
// MAIN
// ============================================================================

async function main() {
  const server = new FlowMCPServer();

  // Graceful shutdown
  const shutdown = async () => {
    console.error("Shutting down gracefully...");
    await server.stop();
    process.exit(0);
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);

  // Start server
  await server.start();
}

// Run if executed directly
if (require.main === module) {
  main().catch(error => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
}

export { FlowMCPServer, CONFIG };

/*
 * USAGE EXAMPLES:
 *
 * 1. STDIO Mode (Local):
 *    $ node build/server.js
 *    (Q spawns this as a child process)
 *
 * 2. Test with Inspector:
 *    $ npx @modelcontextprotocol/inspector ./build/server.js
 *
 * 3. Q Configuration (~/.aws/amazonq/default.json):
 *    {
 *      "mcpServers": {
 *        "flow": {
 *          "command": "/path/to/build/server.js",
 *          "args": ["--stdio"]
 *        }
 *      },
 *      "allowedTools": ["fs_read", "fs_write", "execute_bash"],
 *      "toolsSettings": {
 *        "execute_bash": {
 *          "allowedCommands": [
 *            "git status", "git diff .*", "git add .*",
 *            "git commit .*", "rg .*"
 *          ],
 *          "deniedCommands": ["git push .*", "rm -rf .*"]
 *        }
 *      }
 *    }
 *
 * 4. Using in Q:
 *    Q: "What files have changed?"
 *    (Q calls repo_info tool)
 *
 *    Q: "Search for 'TODO' in TypeScript files"
 *    (Q calls code_search with query="TODO" filePattern="*.ts")
 *
 *    Q: "Commit these changes with message 'Fix authentication bug'"
 *    (Q calls git_commit_plan, then executes commands with approval)
 *
 *    Q: "Remember that we decided to use JWT tokens"
 *    (Q calls memory_set with key="decision:auth" value="JWT tokens")
 *
 *    Q: "What did we decide about authentication?"
 *    (Q calls memory_get with key="decision:auth")
 *
 * NEXT STEPS:
 *
 * 1. Add more tools as needed (see other examples)
 * 2. Add caching (see performance/01-optimization-patterns.ts)
 * 3. Add retry logic (see error-handling/01-error-patterns.ts)
 * 4. Add HTTP transport (see components/01-transport-abstraction.ts)
 * 5. Add tests (see testing/01-test-patterns.ts)
 *
 * PRODUCTION CHECKLIST:
 *
 * □ Implement error logging
 * □ Add performance monitoring
 * □ Set up caching for expensive operations
 * □ Configure proper OAuth (HTTP mode)
 * □ Set restrictive Q permissions
 * □ Write comprehensive tests
 * □ Document all tools
 * □ Set up CI/CD
 * □ Monitor in production
 */
