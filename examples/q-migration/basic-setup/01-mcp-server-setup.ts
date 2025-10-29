/**
 * Example 1: Basic MCP Server Setup for Q Framework
 *
 * This example shows how to initialize a basic MCP server that works with Amazon Q Developer.
 * Unlike Claude-specific implementations, this is vendor-neutral and follows MCP standards.
 *
 * Key differences from Claude Flow:
 * - No host-specific assumptions (works with Q as MCP host)
 * - Standard MCP SDK usage (@modelcontextprotocol/sdk)
 * - OAuth-ready for remote deployments
 * - STDIO-ready for local/air-gapped use
 */

import { Server } from "@modelcontextprotocol/sdk/server";
import { z } from "zod";

// ❌ BEFORE: Claude-specific server initialization
// const server = new ClaudeFlowServer({
//   name: "claude-flow",
//   version: "2.7.0",
//   claudeApi: true,  // ❌ Claude-specific
//   hostIntegration: "claude-code"  // ❌ Host-specific
// });

// ✅ AFTER: Vendor-neutral MCP server
const server = new Server({
  name: "flow-mcp",
  version: "0.1.0",
  // No host-specific configuration
  // Works with any MCP-compatible client (Q, Claude, etc.)
});

/**
 * BEST PRACTICES:
 *
 * 1. Keep server configuration minimal and vendor-neutral
 * 2. Use standard MCP SDK patterns
 * 3. Avoid hard-coding host assumptions
 * 4. Design for both STDIO and HTTP transports
 * 5. Keep tool definitions portable
 *
 * COMMON MISTAKES TO AVOID:
 *
 * ❌ Don't assume Claude Code UI/flows
 * ❌ Don't hard-code authentication methods
 * ❌ Don't use proprietary APIs
 * ❌ Don't mix server logic with transport concerns
 *
 * PERFORMANCE CONSIDERATIONS:
 *
 * - Initialize server once at startup
 * - Lazy-load heavy dependencies
 * - Cache expensive computations
 * - Use connection pooling for databases
 */

// Environment-aware configuration
const config = {
  transport: process.env.MCP_TRANSPORT || "stdio", // stdio or http
  port: parseInt(process.env.PORT || "3000", 10),
  logLevel: process.env.LOG_LEVEL || "info"
};

/**
 * Server lifecycle management
 *
 * ✅ CORRECT: Graceful startup/shutdown
 */
async function startServer() {
  try {
    // Initialize resources before starting
    await initializeResources();

    // Start server (transport-agnostic)
    if (config.transport === "http") {
      // HTTP transport will be wrapped by your web framework
      // (Express, Fastify, etc.)
      console.log(`MCP server ready for HTTP on port ${config.port}`);
    } else {
      // STDIO transport - server communicates via stdin/stdout
      console.error("MCP server ready for STDIO"); // Use stderr for logs
    }

    await server.start();
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

async function initializeResources() {
  // ✅ Initialize database connections
  // ✅ Load configuration
  // ✅ Warm up caches
  // ✅ Verify permissions
}

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.error("Received SIGTERM, shutting down gracefully...");
  await server.close();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.error("Received SIGINT, shutting down gracefully...");
  await server.close();
  process.exit(0);
});

// Start the server
if (require.main === module) {
  startServer();
}

export { server, config };
