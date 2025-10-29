/**
 * Hooks Tools
 * Automation hooks and lifecycle management
 */

export { createPreTaskTool } from './pre-task.js';
export { createPostTaskTool } from './post-task.js';

// Re-export all hooks tools
export function getHooksTools() {
  return [
    createPreTaskTool(),
    createPostTaskTool(),
  ];
}
