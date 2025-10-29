#!/usr/bin/env node
/**
 * Q MCP Server CLI Entry Point
 */

import { startQMCPServerCLI } from './server.js';

// Start Q MCP Server from CLI
startQMCPServerCLI().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
