/**
 * Example 3: Transport Abstraction Layer
 *
 * Shows how to support both STDIO (local/air-gapped) and HTTP (remote/OAuth)
 * transports without changing server logic.
 *
 * Q Developer supports both transports:
 * - STDIO: Q spawns your MCP as a child process
 * - HTTP: Q connects to remote MCP with OAuth 2.0
 */

import { Server } from "@modelcontextprotocol/sdk/server";
import express, { Request, Response } from "express";
import { z } from "zod";

// ❌ BEFORE: Hard-coded for single transport
// const server = new Server({ name: "flow" });
// server.listen(3000); // ❌ Assumes HTTP only

// ✅ AFTER: Transport-agnostic server

/**
 * Transport interface that both STDIO and HTTP implement
 */
interface Transport {
  start(): Promise<void>;
  stop(): Promise<void>;
  send(message: unknown): Promise<void>;
  onMessage(handler: (message: unknown) => void): void;
}

/**
 * STDIO Transport for local/air-gapped use
 *
 * Q spawns your server as a child process:
 * {
 *   "mcpServers": {
 *     "flow": {
 *       "command": "/usr/local/bin/flow-mcp",
 *       "args": ["--stdio"]
 *     }
 *   }
 * }
 */
class StdioTransport implements Transport {
  private messageHandler?: (message: unknown) => void;

  async start(): Promise<void> {
    // ✅ STDIO uses stdin/stdout for MCP protocol
    // All other logs go to stderr
    console.error("[STDIO] MCP server starting...");

    // Read JSON-RPC messages from stdin
    process.stdin.setEncoding("utf8");

    let buffer = "";
    process.stdin.on("data", (chunk: string) => {
      buffer += chunk;

      // Process complete JSON messages
      let newlineIndex;
      while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);

        if (line.trim()) {
          try {
            const message = JSON.parse(line);
            this.messageHandler?.(message);
          } catch (error) {
            console.error("[STDIO] Failed to parse message:", error);
          }
        }
      }
    });

    console.error("[STDIO] MCP server ready");
  }

  async stop(): Promise<void> {
    console.error("[STDIO] MCP server stopping...");
    // Cleanup if needed
  }

  async send(message: unknown): Promise<void> {
    // ✅ Write to stdout (MCP protocol channel)
    process.stdout.write(JSON.stringify(message) + "\n");
  }

  onMessage(handler: (message: unknown) => void): void {
    this.messageHandler = handler;
  }
}

/**
 * HTTP Transport for remote deployment with OAuth
 *
 * Q connects via HTTP with OAuth 2.0:
 * {
 *   "mcpServers": {
 *     "flow": {
 *       "type": "http",
 *       "url": "https://mcp.internal.example/mcp",
 *       "timeout": 60000
 *     }
 *   }
 * }
 */
class HttpTransport implements Transport {
  private app: express.Application;
  private messageHandler?: (message: unknown) => void;
  private port: number;
  private server?: ReturnType<typeof this.app.listen>;

  constructor(port: number = 3000) {
    this.app = express();
    this.port = port;

    // ✅ Security middleware
    this.app.use(express.json({ limit: "10mb" }));
    this.app.use((req, res, next) => {
      // CORS for specific origins only
      const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || [];
      const origin = req.headers.origin;

      if (origin && allowedOrigins.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
      }

      res.setHeader("Content-Type", "application/json");
      next();
    });

    this.setupRoutes();
  }

  private setupRoutes(): void {
    // ✅ Health check endpoint
    this.app.get("/health", (req: Request, res: Response) => {
      res.json({
        status: "healthy",
        version: process.env.npm_package_version,
        timestamp: Date.now()
      });
    });

    // ✅ MCP protocol endpoint
    this.app.post("/mcp", async (req: Request, res: Response) => {
      try {
        // Validate OAuth token (implement based on your IdP)
        const token = req.headers.authorization?.replace("Bearer ", "");
        if (!await this.validateToken(token)) {
          return res.status(401).json({
            error: "Unauthorized",
            message: "Invalid or missing OAuth token"
          });
        }

        // Process MCP message
        const message = req.body;

        // ✅ Create response promise
        const response = await new Promise((resolve) => {
          const originalHandler = this.messageHandler;

          // Temporary handler that resolves promise
          this.messageHandler = (msg) => {
            resolve(msg);
            this.messageHandler = originalHandler;
          };

          originalHandler?.(message);
        });

        res.json(response);

      } catch (error) {
        console.error("[HTTP] Request failed:", error);
        res.status(500).json({
          error: "Internal Server Error",
          message: error instanceof Error ? error.message : "Unknown error"
        });
      }
    });

    // ✅ OAuth metadata endpoint
    this.app.get("/.well-known/oauth-authorization-server", (req: Request, res: Response) => {
      res.json({
        issuer: process.env.OAUTH_ISSUER,
        authorization_endpoint: `${process.env.OAUTH_ISSUER}/authorize`,
        token_endpoint: `${process.env.OAUTH_ISSUER}/token`,
        jwks_uri: `${process.env.OAUTH_ISSUER}/.well-known/jwks.json`,
        response_types_supported: ["code"],
        grant_types_supported: ["authorization_code"],
        code_challenge_methods_supported: ["S256"]
      });
    });
  }

  private async validateToken(token?: string): Promise<boolean> {
    if (!token) return false;

    // ✅ Implement JWT validation
    // - Verify signature using JWKS
    // - Check expiration
    // - Validate scopes
    // - Check audience

    // Placeholder implementation
    return true;
  }

  async start(): Promise<void> {
    return new Promise((resolve) => {
      this.server = this.app.listen(this.port, () => {
        console.log(`[HTTP] MCP server listening on port ${this.port}`);
        resolve();
      });
    });
  }

  async stop(): Promise<void> {
    return new Promise((resolve) => {
      this.server?.close(() => {
        console.log("[HTTP] MCP server stopped");
        resolve();
      });
    });
  }

  async send(message: unknown): Promise<void> {
    // For HTTP, sending is handled by response in the route handler
    // This method is called by the server when it has a response
    this.messageHandler?.(message);
  }

  onMessage(handler: (message: unknown) => void): void {
    this.messageHandler = handler;
  }
}

/**
 * Transport factory for automatic selection
 */
export function createTransport(): Transport {
  const mode = process.env.MCP_TRANSPORT || "stdio";

  switch (mode) {
    case "http":
      const port = parseInt(process.env.PORT || "3000", 10);
      return new HttpTransport(port);

    case "stdio":
    default:
      return new StdioTransport();
  }
}

/**
 * Server with transport abstraction
 */
export class TransportAgnosticServer {
  private mcpServer: Server;
  private transport: Transport;

  constructor() {
    this.mcpServer = new Server({
      name: "flow-mcp",
      version: "0.1.0"
    });

    this.transport = createTransport();
    this.setupMessageHandling();
  }

  private setupMessageHandling(): void {
    // ✅ Connect transport to MCP server
    this.transport.onMessage(async (message) => {
      try {
        // MCP server processes the message
        const response = await this.mcpServer.handleMessage(message);
        await this.transport.send(response);
      } catch (error) {
        console.error("Message handling error:", error);
        await this.transport.send({
          error: {
            code: -32603,
            message: "Internal error"
          }
        });
      }
    });
  }

  async start(): Promise<void> {
    await this.transport.start();
  }

  async stop(): Promise<void> {
    await this.transport.stop();
  }

  getServer(): Server {
    return this.mcpServer;
  }
}

/**
 * BEST PRACTICES:
 *
 * 1. Support both transports from day one
 * 2. Use environment variables for configuration
 * 3. Implement proper OAuth validation for HTTP
 * 4. Use stderr for logs in STDIO mode
 * 5. Implement health checks for HTTP mode
 *
 * COMMON MISTAKES TO AVOID:
 *
 * ❌ Don't write logs to stdout in STDIO mode (breaks protocol)
 * ❌ Don't skip OAuth validation in HTTP mode
 * ❌ Don't hard-code ports or URLs
 * ❌ Don't expose STDIO-specific logic in server code
 * ❌ Don't forget timeout handling
 *
 * PERFORMANCE CONSIDERATIONS:
 *
 * - STDIO is faster (no network overhead)
 * - HTTP allows load balancing and scaling
 * - Implement request timeouts (Q uses 60s default)
 * - Use connection pooling for HTTP
 * - Consider message size limits (10MB recommended)
 */

// Usage example
if (require.main === module) {
  const server = new TransportAgnosticServer();

  // Register tools
  const mcpServer = server.getServer();
  // ... register your tools ...

  // Start server
  server.start().catch(error => {
    console.error("Failed to start server:", error);
    process.exit(1);
  });

  // Graceful shutdown
  process.on("SIGTERM", () => server.stop());
  process.on("SIGINT", () => server.stop());
}
