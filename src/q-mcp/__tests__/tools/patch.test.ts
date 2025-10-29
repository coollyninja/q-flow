/**
 * Patch Application Tool Tests
 * Tests for q/plan_apply_patch MCP tool
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { createPatchApplyTool } from '../../tools/patch.js';
import { QMCPError, QToolContext } from '../../types.js';
import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';

describe('plan_apply_patch tool', () => {
  let testRepoPath: string;
  let tool: ReturnType<typeof createPatchApplyTool>;
  let context: QToolContext;

  beforeEach(async () => {
    testRepoPath = await fs.mkdtemp(path.join(os.tmpdir(), 'test-patch-'));
    tool = createPatchApplyTool();
    context = { workingDirectory: testRepoPath };

    // Initialize Git repo
    execSync('git init', { cwd: testRepoPath });
    execSync('git config user.email "test@example.com"', { cwd: testRepoPath });
    execSync('git config user.name "Test User"', { cwd: testRepoPath });

    // Create test file
    const testFile = path.join(testRepoPath, 'auth.ts');
    await fs.writeFile(testFile, `export function authenticate(token: string): boolean {
  return validateToken(token);
}
`);

    execSync('git add .', { cwd: testRepoPath });
    execSync('git commit -m "Initial commit"', { cwd: testRepoPath });
  });

  afterEach(async () => {
    await fs.rm(testRepoPath, { recursive: true, force: true });
  });

  describe('Tool Configuration', () => {
    it('should have correct name', () => {
      expect(tool.name).toBe('q/plan_apply_patch');
    });

    it('should have description', () => {
      expect(tool.description).toBeDefined();
      expect(tool.description).toContain('patch');
    });

    it('should require patch parameter', () => {
      expect(tool.inputSchema.required).toContain('patch');
    });
  });

  describe('Valid Patch Application', () => {
    it('should apply valid patch successfully', async () => {
      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      const result = await tool.handler({ patch }, context);

      expect(result.success).toBe(true);
      expect(result.filesModified).toContain('auth.ts');

      // Verify file was modified
      const fileContent = await fs.readFile(
        path.join(testRepoPath, 'auth.ts'),
        'utf-8',
      );
      expect(fileContent).toContain('if (!token) return false;');
    });

    it('should return modified files list', async () => {
      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      const result = await tool.handler({ patch }, context);

      expect(result.filesModified).toBeInstanceOf(Array);
      expect(result.filesModified.length).toBeGreaterThan(0);
      expect(result.filesModified).toContain('auth.ts');
    });

    it('should include success message', async () => {
      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      const result = await tool.handler({ patch }, context);

      expect(result.output).toBeDefined();
      expect(typeof result.output).toBe('string');
    });
  });

  describe('Dry Run Mode', () => {
    it('should validate patch without modifying files', async () => {
      const originalContent = await fs.readFile(
        path.join(testRepoPath, 'auth.ts'),
        'utf-8',
      );

      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      const result = await tool.handler(
        { patch, dryRun: true },
        context,
      );

      expect(result.success).toBe(true);

      // Verify file was NOT modified
      const currentContent = await fs.readFile(
        path.join(testRepoPath, 'auth.ts'),
        'utf-8',
      );
      expect(currentContent).toBe(originalContent);
    });

    it('should detect conflicts in dry run', async () => {
      // Modify file differently than patch expects
      await fs.writeFile(
        path.join(testRepoPath, 'auth.ts'),
        'export function authenticate(token: string): boolean { return true; }',
      );

      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      const result = await tool.handler(
        { patch, dryRun: true },
        context,
      );

      expect(result.success).toBe(false);
    });
  });

  describe('Patch Format Validation', () => {
    it('should reject invalid patch format', async () => {
      const invalidPatch = 'not a valid patch';

      await expect(
        tool.handler({ patch: invalidPatch }, context),
      ).rejects.toThrow(QMCPError);
    });

    it('should require unified diff format', async () => {
      const contextDiff = `*** auth.ts
--- auth.ts
***************
*** 1,3 ****
`;

      await expect(
        tool.handler({ patch: contextDiff }, context),
      ).rejects.toThrow(QMCPError);
    });

    it('should accept standard unified diff markers', async () => {
      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      await expect(
        tool.handler({ patch }, context),
      ).resolves.toBeDefined();
    });
  });

  describe('Patch Conflicts', () => {
    it('should detect and report conflicts', async () => {
      // Modify file to create conflict
      await fs.writeFile(
        path.join(testRepoPath, 'auth.ts'),
        'export function authenticate(token: string): boolean { return true; }',
      );

      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      const result = await tool.handler({ patch }, context);

      expect(result.success).toBe(false);
      expect(result.conflicts).toBeDefined();
      expect(result.conflicts!.length).toBeGreaterThan(0);
    });

    it('should include conflict details', async () => {
      await fs.writeFile(
        path.join(testRepoPath, 'auth.ts'),
        'completely different content',
      );

      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      const result = await tool.handler({ patch }, context);

      expect(result.conflicts).toBeDefined();
      if (result.conflicts && result.conflicts.length > 0) {
        expect(result.conflicts[0]).toHaveProperty('file');
        expect(result.conflicts[0]).toHaveProperty('message');
      }
    });
  });

  describe('Strip Level', () => {
    it('should respect strip level parameter', async () => {
      const patch = `--- auth.ts
+++ auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      const result = await tool.handler(
        { patch, stripLevel: 0 },
        context,
      );

      expect(result).toBeDefined();
    });

    it('should use strip level 1 by default', async () => {
      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      const result = await tool.handler({ patch }, context);

      expect(result).toBeDefined();
    });
  });

  describe('Multiple Files', () => {
    it('should handle patches affecting multiple files', async () => {
      // Create second file
      await fs.writeFile(
        path.join(testRepoPath, 'user.ts'),
        'export class User {}',
      );
      execSync('git add .', { cwd: testRepoPath });
      execSync('git commit -m "Add user"', { cwd: testRepoPath });

      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
--- a/user.ts
+++ b/user.ts
@@ -1 +1,2 @@
-export class User {}
+export class User {
+  constructor(public id: string) {}
+}
`;

      const result = await tool.handler({ patch }, context);

      expect(result.filesModified.length).toBe(2);
      expect(result.filesModified).toContain('auth.ts');
      expect(result.filesModified).toContain('user.ts');
    });
  });

  describe('Error Handling', () => {
    it('should require patch content', async () => {
      await expect(
        // @ts-expect-error: Testing missing required field
        tool.handler({}, context),
      ).rejects.toThrow(QMCPError);
    });

    it('should handle empty patch', async () => {
      await expect(
        tool.handler({ patch: '' }, context),
      ).rejects.toThrow(QMCPError);
    });

    it('should handle malformed patch header', async () => {
      const malformedPatch = `invalid header
@@ -1,3 +1,4 @@
 some content
`;

      await expect(
        tool.handler({ patch: malformedPatch }, context),
      ).rejects.toThrow(QMCPError);
    });
  });

  describe('File Path Handling', () => {
    it('should extract file paths from patch', async () => {
      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      const result = await tool.handler({ patch }, context);

      expect(result.filesModified).toContain('auth.ts');
    });

    it('should handle relative paths', async () => {
      await fs.mkdir(path.join(testRepoPath, 'src'));
      await fs.writeFile(
        path.join(testRepoPath, 'src/helper.ts'),
        'export const helper = true;',
      );
      execSync('git add .', { cwd: testRepoPath });
      execSync('git commit -m "Add helper"', { cwd: testRepoPath });

      const patch = `--- a/src/helper.ts
+++ b/src/helper.ts
@@ -1 +1,2 @@
-export const helper = true;
+export const helper = true;
+export const additional = false;
`;

      const result = await tool.handler({ patch }, context);

      expect(result.filesModified).toContain('src/helper.ts');
    });
  });

  describe('Edge Cases', () => {
    it('should handle new file creation', async () => {
      const patch = `--- /dev/null
+++ b/newfile.ts
@@ -0,0 +1,3 @@
+export function newFunction() {
+  return true;
+}
`;

      const result = await tool.handler({ patch }, context);

      expect(result).toBeDefined();
    });

    it('should handle file deletion', async () => {
      const patch = `--- a/auth.ts
+++ /dev/null
@@ -1,3 +0,0 @@
-export function authenticate(token: string): boolean {
-  return validateToken(token);
-}
`;

      const result = await tool.handler({ patch }, context);

      expect(result).toBeDefined();
    });
  });

  describe('Cleanup', () => {
    it('should clean up temporary files', async () => {
      const patch = `--- a/auth.ts
+++ b/auth.ts
@@ -1,3 +1,4 @@
 export function authenticate(token: string): boolean {
+  if (!token) return false;
   return validateToken(token);
 }
`;

      await tool.handler({ patch }, context);

      // Check for temp files
      const files = await fs.readdir(testRepoPath);
      const tempFiles = files.filter((f) => f.includes('.patch-') && f.endsWith('.tmp'));
      expect(tempFiles.length).toBe(0);
    });
  });
});
