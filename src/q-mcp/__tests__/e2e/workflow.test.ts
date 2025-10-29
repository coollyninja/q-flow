/**
 * End-to-End Workflow Tests
 * Tests for complete Q Developer workflows
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { QMCPServer } from '../../server.js';
import { createRepoInfoTool } from '../../tools/repo-info.js';
import { createCodeSearchTool } from '../../tools/code-search.js';
import { createMemoryUpsertTool, createMemorySearchTool } from '../../tools/memory.js';
import { createGitOpsTool } from '../../tools/git-ops.js';
import { createTestsRunTool } from '../../tools/tests.js';
import { createPatchApplyTool } from '../../tools/patch.js';
import { QToolContext } from '../../types.js';
import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';

describe('Q Developer E2E Workflows', () => {
  let testRepoPath: string;
  let context: QToolContext;
  let tools: {
    repoInfo: ReturnType<typeof createRepoInfoTool>;
    codeSearch: ReturnType<typeof createCodeSearchTool>;
    memoryUpsert: ReturnType<typeof createMemoryUpsertTool>;
    memorySearch: ReturnType<typeof createMemorySearchTool>;
    gitOps: ReturnType<typeof createGitOpsTool>;
    testsRun: ReturnType<typeof createTestsRunTool>;
    patchApply: ReturnType<typeof createPatchApplyTool>;
  };

  beforeEach(async () => {
    testRepoPath = await fs.mkdtemp(path.join(os.tmpdir(), 'test-e2e-'));
    context = { workingDirectory: testRepoPath };

    // Initialize Git repo
    execSync('git init', { cwd: testRepoPath });
    execSync('git config user.email "test@example.com"', { cwd: testRepoPath });
    execSync('git config user.name "Test User"', { cwd: testRepoPath });

    // Create initial project structure
    await fs.writeFile(
      path.join(testRepoPath, 'package.json'),
      JSON.stringify({
        name: 'test-project',
        scripts: {
          test: 'echo "5 tests passed" && exit 0',
        },
      }),
    );

    await fs.writeFile(
      path.join(testRepoPath, 'auth.ts'),
      'export function authenticate(token: string) { return true; }',
    );

    execSync('git add .', { cwd: testRepoPath });
    execSync('git commit -m "Initial commit"', { cwd: testRepoPath });

    // Initialize tools
    tools = {
      repoInfo: createRepoInfoTool(),
      codeSearch: createCodeSearchTool(),
      memoryUpsert: createMemoryUpsertTool(),
      memorySearch: createMemorySearchTool(),
      gitOps: createGitOpsTool(),
      testsRun: createTestsRunTool(),
      patchApply: createPatchApplyTool(),
    };
  });

  afterEach(async () => {
    await fs.rm(testRepoPath, { recursive: true, force: true });
  });

  describe('Feature Implementation Workflow', () => {
    it('should complete full feature development cycle', async () => {
      // Step 1: Analyze repository
      const repoInfo = await tools.repoInfo.handler({}, context);
      expect(repoInfo.currentBranch).toBeDefined();
      expect(repoInfo.status).toBeDefined();

      // Step 2: Search for existing authentication code
      const searchResults = await tools.codeSearch.handler(
        { pattern: 'authenticate', useGrep: true },
        context,
      );
      expect(searchResults.length).toBeGreaterThan(0);

      // Step 3: Store decision in memory
      const decision = await tools.memoryUpsert.handler(
        {
          type: 'decision',
          content: 'Add null check to authenticate function',
          metadata: { priority: 'high' },
        },
        context,
      );
      expect(decision.id).toBeDefined();

      // Step 4: Apply patch to add feature
      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1 +1,2 @@
-export function authenticate(token: string) { return true; }
+export function authenticate(token: string) {
+  if (!token) return false;
+  return true;
+}
`;

      const patchResult = await tools.patchApply.handler({ patch }, context);
      expect(patchResult.success).toBe(true);

      // Step 5: Run tests
      const testResults = await tools.testsRun.handler({}, context);
      expect(testResults.success).toBe(true);

      // Step 6: Commit changes
      const commitResult = await tools.gitOps.handler(
        {
          operation: 'commit',
          params: { message: 'Add null check to authenticate' },
        },
        context,
      ) as any;
      expect(commitResult.hash).toBeDefined();

      // Step 7: Verify in memory
      const memoryResults = await tools.memorySearch.handler(
        { query: 'authenticate' },
        context,
      );
      expect(memoryResults.length).toBeGreaterThan(0);
    }, 30000);
  });

  describe('Bug Fix Workflow', () => {
    it('should handle bug fix with test-first approach', async () => {
      // Step 1: Store bug report in memory
      await tools.memoryUpsert.handler(
        {
          type: 'bug',
          content: 'Authentication fails with empty token',
          metadata: { severity: 'high' },
        },
        context,
      );

      // Step 2: Search affected code
      const results = await tools.codeSearch.handler(
        { pattern: 'authenticate', useGrep: true },
        context,
      );
      expect(results.length).toBeGreaterThan(0);

      // Step 3: Apply fix
      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1 +1,4 @@
-export function authenticate(token: string) { return true; }
+export function authenticate(token: string) {
+  if (!token || token.trim() === '') return false;
+  return true;
+}
`;

      const patchResult = await tools.patchApply.handler({ patch }, context);
      expect(patchResult.success).toBe(true);

      // Step 4: Run tests to verify fix
      const testResults = await tools.testsRun.handler({}, context);
      expect(testResults.success).toBe(true);

      // Step 5: Commit fix
      await tools.gitOps.handler(
        {
          operation: 'commit',
          params: { message: 'Fix: Handle empty authentication token' },
        },
        context,
      );

      // Step 6: Update memory with resolution
      await tools.memoryUpsert.handler(
        {
          type: 'bug',
          content: 'Authentication fails with empty token - RESOLVED',
          metadata: { severity: 'high', status: 'resolved' },
        },
        context,
      );
    }, 30000);
  });

  describe('Code Review Workflow', () => {
    it('should support code review process', async () => {
      // Step 1: Get repository status
      const gitStatus = await tools.gitOps.handler(
        { operation: 'status' },
        context,
      );
      expect(gitStatus).toBeDefined();

      // Step 2: View recent commits
      const log = await tools.gitOps.handler(
        { operation: 'log', params: { limit: 5 } },
        context,
      ) as any[];
      expect(log.length).toBeGreaterThan(0);

      // Step 3: Search for patterns
      const searchResults = await tools.codeSearch.handler(
        { pattern: 'function', useGrep: true },
        context,
      );
      expect(searchResults).toBeDefined();

      // Step 4: Store review comments
      await tools.memoryUpsert.handler(
        {
          type: 'review',
          content: 'Code looks good, minor improvements suggested',
          metadata: { file: 'auth.ts', reviewer: 'test-reviewer' },
        },
        context,
      );
    }, 20000);
  });

  describe('Refactoring Workflow', () => {
    it('should handle refactoring with memory tracking', async () => {
      // Step 1: Document refactoring plan
      await tools.memoryUpsert.handler(
        {
          type: 'plan',
          content: 'Refactor: Extract validation to separate function',
        },
        context,
      );

      // Step 2: Apply refactoring patch
      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1 +1,6 @@
-export function authenticate(token: string) { return true; }
+function isValidToken(token: string): boolean {
+  return token && token.trim() !== '';
+}
+
+export function authenticate(token: string) {
+  return isValidToken(token);
+}
`;

      const patchResult = await tools.patchApply.handler({ patch }, context);
      expect(patchResult.success).toBe(true);

      // Step 3: Verify with tests
      const testResults = await tools.testsRun.handler({}, context);
      expect(testResults.success).toBe(true);

      // Step 4: Commit refactoring
      await tools.gitOps.handler(
        {
          operation: 'commit',
          params: { message: 'Refactor: Extract token validation' },
        },
        context,
      );
    }, 30000);
  });

  describe('Error Recovery Workflow', () => {
    it('should handle failed patch and rollback', async () => {
      // Step 1: Try to apply conflicting patch
      const badPatch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,5 +1,3 @@
-this line does not exist
-neither does this
 export function authenticate(token: string) { return true; }
`;

      const patchResult = await tools.patchApply.handler(
        { patch: badPatch, dryRun: true },
        context,
      );
      expect(patchResult.success).toBe(false);

      // Step 2: Verify no changes were made
      const status = await tools.gitOps.handler(
        { operation: 'status' },
        context,
      ) as any;
      expect(status.modified).toHaveLength(0);

      // Step 3: Store failure in memory
      await tools.memoryUpsert.handler(
        {
          type: 'error',
          content: 'Patch application failed - requires manual intervention',
        },
        context,
      );
    }, 20000);
  });

  describe('Multi-File Workflow', () => {
    it('should handle operations across multiple files', async () => {
      // Step 1: Create additional files
      await fs.writeFile(
        path.join(testRepoPath, 'user.ts'),
        'export class User {}',
      );
      await fs.writeFile(
        path.join(testRepoPath, 'validator.ts'),
        'export function validate() { return true; }',
      );

      execSync('git add .', { cwd: testRepoPath });
      execSync('git commit -m "Add user and validator"', { cwd: testRepoPath });

      // Step 2: Search across all files
      const results = await tools.codeSearch.handler(
        { pattern: 'export', useGrep: true },
        context,
      );
      expect(results.length).toBeGreaterThan(2);

      // Step 3: Get comprehensive repo info
      const repoInfo = await tools.repoInfo.handler(
        { includeStats: true },
        context,
      );
      expect(repoInfo.stats?.totalFiles).toBeGreaterThan(1);
    }, 20000);
  });
});
