/**
 * AgentDB Tools
 * Vector database operations
 */

export { createVectorSearchTool } from './vector-search.js';

// Re-export all AgentDB tools
export function getAgentDBTools() {
  return [
    createVectorSearchTool(),
  ];
}
