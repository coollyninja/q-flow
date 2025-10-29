/**
 * GitHub Tools
 * GitHub integration and automation
 */

export { createRepoAnalyzeTool } from './repo-analyze.js';

// Re-export all GitHub tools
export function getGitHubTools() {
  return [
    createRepoAnalyzeTool(),
  ];
}
