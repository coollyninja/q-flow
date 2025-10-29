/**
 * Patch Application Tool
 * Apply unified diff patches to files
 */

import { MCPTool } from '../../utils/types.js';
import { QToolContext, PatchApplyRequest, PatchApplyResult, QMCPError } from '../types.js';
import { execSync } from 'node:child_process';
import { writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { randomBytes } from 'node:crypto';

/**
 * Apply patch using Git apply
 */
function applyPatchWithGit(
  patchContent: string,
  cwd: string,
  dryRun: boolean = false,
  stripLevel: number = 1,
): PatchApplyResult {
  const tempPatchFile = join(cwd, `.patch-${randomBytes(8).toString('hex')}.tmp`);

  try {
    // Write patch to temporary file
    writeFileSync(tempPatchFile, patchContent, 'utf-8');

    // Build git apply command
    const args = ['apply', '--verbose', `-p${stripLevel}`];
    if (dryRun) {
      args.push('--check');
    }
    args.push(tempPatchFile);

    const command = `git ${args.join(' ')}`;

    try {
      const output = execSync(command, {
        cwd,
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      // Parse affected files from patch
      const filesModified = parsePatchFiles(patchContent);

      return {
        success: true,
        filesModified,
        output: output.trim() || 'Patch applied successfully',
      };
    } catch (error: any) {
      // Parse conflicts from error output
      const conflicts = parseConflicts(error.stderr || error.message);

      return {
        success: false,
        filesModified: [],
        output: error.stderr || error.message,
        conflicts,
      };
    }
  } finally {
    // Clean up temporary file
    try {
      if (existsSync(tempPatchFile)) {
        unlinkSync(tempPatchFile);
      }
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Apply patch using patch command (fallback)
 */
function applyPatchWithCommand(
  patchContent: string,
  cwd: string,
  dryRun: boolean = false,
  stripLevel: number = 1,
): PatchApplyResult {
  const tempPatchFile = join(cwd, `.patch-${randomBytes(8).toString('hex')}.tmp`);

  try {
    // Write patch to temporary file
    writeFileSync(tempPatchFile, patchContent, 'utf-8');

    // Build patch command
    const args = [`-p${stripLevel}`, '--verbose'];
    if (dryRun) {
      args.push('--dry-run');
    }
    args.push('-i', tempPatchFile);

    const command = `patch ${args.join(' ')}`;

    try {
      const output = execSync(command, {
        cwd,
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      const filesModified = parsePatchFiles(patchContent);

      return {
        success: true,
        filesModified,
        output: output.trim() || 'Patch applied successfully',
      };
    } catch (error: any) {
      const conflicts = parseConflicts(error.stderr || error.message);

      return {
        success: false,
        filesModified: [],
        output: error.stderr || error.message,
        conflicts,
      };
    }
  } finally {
    // Clean up temporary file
    try {
      if (existsSync(tempPatchFile)) {
        unlinkSync(tempPatchFile);
      }
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Parse file paths from patch content
 */
function parsePatchFiles(patchContent: string): string[] {
  const files: string[] = [];
  const lines = patchContent.split('\n');

  for (const line of lines) {
    // Match unified diff file headers
    const match = line.match(/^(?:\+\+\+|---)\s+([^\s]+)/);
    if (match) {
      const file = match[1];
      // Skip /dev/null entries and extract actual file paths
      if (file !== '/dev/null' && !file.startsWith('a/') && !file.startsWith('b/')) {
        if (!files.includes(file)) {
          files.push(file);
        }
      } else if (file.startsWith('a/') || file.startsWith('b/')) {
        const cleanFile = file.substring(2);
        if (!files.includes(cleanFile)) {
          files.push(cleanFile);
        }
      }
    }
  }

  return files;
}

/**
 * Parse conflicts from error output
 */
function parseConflicts(
  output: string,
): Array<{ file: string; line: number; message: string }> {
  const conflicts: Array<{ file: string; line: number; message: string }> = [];
  const lines = output.split('\n');

  for (const line of lines) {
    // Match Git apply error format
    let match = line.match(/error:\s+(.+?):\s+(.+)/);
    if (match) {
      conflicts.push({
        file: match[1],
        line: 0,
        message: match[2],
      });
      continue;
    }

    // Match patch command error format
    match = line.match(/(.+?):\s+(\d+):\s+(.+)/);
    if (match) {
      conflicts.push({
        file: match[1],
        line: parseInt(match[2]),
        message: match[3],
      });
    }
  }

  return conflicts;
}

/**
 * Validate patch format
 */
function validatePatch(patchContent: string): void {
  // Check for unified diff markers
  const hasUnifiedDiff =
    patchContent.includes('---') &&
    patchContent.includes('+++') &&
    patchContent.includes('@@');

  if (!hasUnifiedDiff) {
    throw new QMCPError(
      'Invalid patch format. Expected unified diff format.',
      'INVALID_PATCH_FORMAT',
    );
  }
}

/**
 * Create plan_apply_patch MCP tool
 */
export function createPatchApplyTool(): MCPTool {
  return {
    name: 'q/plan_apply_patch',
    description:
      'Apply unified diff patches to files. Supports git apply and standard patch command.',
    inputSchema: {
      type: 'object',
      properties: {
        patch: {
          type: 'string',
          description: 'Patch content in unified diff format',
        },
        targetFile: {
          type: 'string',
          description: 'Target file path (optional, extracted from patch if not provided)',
        },
        dryRun: {
          type: 'boolean',
          description: 'Perform dry run without applying changes (default: false)',
        },
        stripLevel: {
          type: 'number',
          description: 'Number of leading path components to strip (default: 1)',
        },
      },
      required: ['patch'],
    },
    handler: async (input: unknown, context?: QToolContext): Promise<PatchApplyResult> => {
      const request = input as PatchApplyRequest;

      if (!request.patch) {
        throw new QMCPError('Patch content is required', 'INVALID_INPUT');
      }

      // Validate patch format
      validatePatch(request.patch);

      const workingDir = context?.workingDirectory || process.cwd();
      const dryRun = request.dryRun || false;
      const stripLevel = request.stripLevel || 1;

      // Try git apply first (more robust)
      try {
        return applyPatchWithGit(request.patch, workingDir, dryRun, stripLevel);
      } catch (error) {
        // Fallback to patch command
        try {
          return applyPatchWithCommand(request.patch, workingDir, dryRun, stripLevel);
        } catch (fallbackError) {
          throw new QMCPError(
            'Failed to apply patch with both git apply and patch command',
            'PATCH_APPLY_FAILED',
            {
              gitError: error instanceof Error ? error.message : String(error),
              patchError:
                fallbackError instanceof Error ? fallbackError.message : String(fallbackError),
            },
          );
        }
      }
    },
  };
}
