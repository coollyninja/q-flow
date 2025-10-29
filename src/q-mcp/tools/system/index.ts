/**
 * System Tools
 * System monitoring and management
 */

export { createBenchmarkRunTool } from './benchmark-run.js';

// Re-export all system tools
export function getSystemTools() {
  return [
    createBenchmarkRunTool(),
  ];
}
