/**
 * Q MCP Tools Registry
 * Central export for all Q Developer MCP tools
 */

import { MCPTool } from '../../utils/types.js';
import { createRepoInfoTool } from './repo-info.js';
import { createCodeSearchTool } from './code-search.js';
import { createMemorySearchTool, createMemoryUpsertTool, createMemoryListTool } from './memory.js';
import { createGitOpsTool } from './git-ops.js';
import { createTestsRunTool } from './tests.js';
import { createPatchApplyTool } from './patch.js';

// Advanced tool categories
import { getCoordinationTools } from './coordination/index.js';
import { getMemoryTools } from './memory/index.js';
import { getNeuralTools } from './neural/index.js';
import { getGitHubTools } from './github/index.js';
import { getSystemTools } from './system/index.js';
import { getAgentDBTools } from './agentdb/index.js';
import { getHooksTools } from './hooks/index.js';

/**
 * Get all Q MCP tools
 */
export function getQTools(): MCPTool[] {
  return [
    // Core tools (8 tools)
    createRepoInfoTool(),
    createCodeSearchTool(),
    createMemorySearchTool(),
    createMemoryUpsertTool(),
    createMemoryListTool(),
    createGitOpsTool(),
    createTestsRunTool(),
    createPatchApplyTool(),

    // Advanced tools (organized by category)
    ...getCoordinationTools(), // Swarm coordination (3 tools)
    ...getMemoryTools(), // ReasoningBank memory (2 tools)
    ...getNeuralTools(), // Neural pattern learning (1 tool)
    ...getGitHubTools(), // GitHub integration (1 tool)
    ...getSystemTools(), // System monitoring (1 tool)
    ...getAgentDBTools(), // Vector database (1 tool)
    ...getHooksTools(), // Automation hooks (2 tools)
  ];
}

/**
 * Get Q tool by name
 */
export function getQTool(name: string): MCPTool | undefined {
  const tools = getQTools();
  return tools.find((tool) => tool.name === name);
}

/**
 * Get Q tool names
 */
export function getQToolNames(): string[] {
  return getQTools().map((tool) => tool.name);
}

/**
 * Get Q tool descriptions
 */
export function getQToolDescriptions(): Array<{ name: string; description: string }> {
  return getQTools().map((tool) => ({
    name: tool.name,
    description: tool.description,
  }));
}

// Export individual tool creators
export {
  createRepoInfoTool,
  createCodeSearchTool,
  createMemorySearchTool,
  createMemoryUpsertTool,
  createMemoryListTool,
  createGitOpsTool,
  createTestsRunTool,
  createPatchApplyTool,
};

// Export advanced tool categories
export {
  getCoordinationTools,
  getMemoryTools,
  getNeuralTools,
  getGitHubTools,
  getSystemTools,
  getAgentDBTools,
  getHooksTools,
};
