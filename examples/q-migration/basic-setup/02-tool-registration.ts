/**
 * Example 2: Tool Registration Patterns for Q Framework
 *
 * Shows how to register MCP tools that work seamlessly with Amazon Q Developer.
 * Includes schema validation, error handling, and permission patterns.
 *
 * Key Q-specific considerations:
 * - Q uses built-in tools (fs_read, fs_write, execute_bash) for side effects
 * - Your MCP tools should focus on domain logic, not file I/O
 * - Schema validation is critical for Q's tool discovery
 */

import { Server, Tool } from "@modelcontextprotocol/sdk/server";
import { z } from "zod";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

// ❌ BEFORE: Claude-specific tool with side effects
// server.addTool({
//   name: "edit_file",
//   description: "Edit a file directly",
//   handler: async (params) => {
//     // ❌ Direct file manipulation - Q should handle this
//     await fs.writeFile(params.path, params.content);
//     return { success: true };
//   }
// });

// ✅ AFTER: Q-compatible tool that returns instructions
export function registerRepoInfoTool(server: Server) {
  server.tool(
    "repo_info",
    {
      description: "Get current repository branch and changed files. " +
                   "Returns information only - Q's built-in tools handle file access.",
      // ✅ Explicit schema with Zod for Q's tool discovery
      inputSchema: z.object({
        cwd: z.string()
          .optional()
          .default(process.cwd())
          .describe("Working directory path")
      }).strict() // ✅ Strict mode prevents unexpected properties
    },
    async ({ input }) => {
      try {
        // ✅ Read-only operations are safe
        const branch = await execFileAsync("git",
          ["rev-parse", "--abbrev-ref", "HEAD"],
          { cwd: input.cwd }
        );

        const status = await execFileAsync("git",
          ["status", "--porcelain"],
          { cwd: input.cwd }
        );

        // ✅ Return structured data, let Q decide what to do
        return {
          branch: branch.stdout.trim(),
          changes: status.stdout
            .split("\n")
            .filter(Boolean)
            .map(line => ({
              status: line.substring(0, 2).trim(),
              path: line.substring(3).trim()
            })),
          // ✅ Provide actionable suggestions
          suggestions: [
            "Use Q's fs_read tool to examine changed files",
            "Use Q's execute_bash with 'git diff' for details"
          ]
        };

      } catch (error) {
        // ✅ Structured error handling
        throw {
          code: "GIT_ERROR",
          message: error instanceof Error ? error.message : "Git operation failed",
          recoverable: true,
          suggestion: "Ensure git is installed and cwd is a valid repository"
        };
      }
    }
  );
}

// ✅ CORRECT: Tool that generates diffs, Q applies them
export function registerPatchTool(server: Server) {
  server.tool(
    "plan_apply_patch",
    {
      description: "Apply a unified diff to the workspace. " +
                   "Can run in dry-run mode. Q's fs_write applies actual changes.",
      inputSchema: z.object({
        patch: z.string()
          .min(1)
          .describe("Unified diff format patch"),
        cwd: z.string()
          .optional()
          .default(process.cwd())
          .describe("Working directory"),
        dryRun: z.boolean()
          .optional()
          .default(true)
          .describe("If true, only validate patch without applying")
      }).strict()
    },
    async ({ input }) => {
      // ✅ Always validate first
      const validation = await validatePatch(input.patch);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.error,
          // ✅ Provide fixes when possible
          suggestedFix: validation.suggestedFix
        };
      }

      if (input.dryRun) {
        // ✅ Dry run: return what WOULD happen
        return {
          success: true,
          dryRun: true,
          changes: validation.affectedFiles,
          instructions: [
            "To apply: call this tool with dryRun=false",
            "Or: use Q's execute_bash with 'git apply' command"
          ]
        };
      }

      try {
        // Write patch to temp file
        const tmpFile = `/tmp/patch-${Date.now()}.diff`;
        // ✅ Return instructions for Q to execute
        return {
          success: true,
          instructions: [
            `Q: Please write the patch to ${tmpFile} using fs_write`,
            `Q: Then execute 'git apply --check ${tmpFile}' to validate`,
            `Q: If valid, execute 'git apply ${tmpFile}' to apply`
          ],
          patch: input.patch,
          affectedFiles: validation.affectedFiles
        };

      } catch (error) {
        throw {
          code: "PATCH_FAILED",
          message: error instanceof Error ? error.message : "Patch application failed",
          recoverable: true
        };
      }
    }
  );
}

async function validatePatch(patch: string) {
  // ✅ Validation logic
  const lines = patch.split("\n");
  const affectedFiles: string[] = [];

  for (const line of lines) {
    if (line.startsWith("--- ") || line.startsWith("+++ ")) {
      const file = line.substring(4).split("\t")[0];
      if (file !== "/dev/null") {
        affectedFiles.push(file);
      }
    }
  }

  return {
    valid: affectedFiles.length > 0,
    affectedFiles: [...new Set(affectedFiles)],
    error: affectedFiles.length === 0 ? "No files found in patch" : null,
    suggestedFix: null
  };
}

/**
 * BEST PRACTICES:
 *
 * 1. Tool Naming: Use clear, action-oriented names
 * 2. Schema Validation: Always use Zod with .strict()
 * 3. Error Handling: Return structured errors with recovery suggestions
 * 4. Separation of Concerns: Your tools = logic, Q's tools = side effects
 * 5. Documentation: Describe what Q should do with the results
 *
 * COMMON MISTAKES TO AVOID:
 *
 * ❌ Don't directly modify files (use Q's fs_write)
 * ❌ Don't run dangerous commands (provide instructions for Q)
 * ❌ Don't assume tool execution order
 * ❌ Don't return unstructured data
 * ❌ Don't skip input validation
 *
 * PERFORMANCE CONSIDERATIONS:
 *
 * - Register all tools at startup, not on-demand
 * - Cache tool metadata for quick discovery
 * - Use streaming for large responses
 * - Implement timeouts for external commands
 * - Consider rate limiting for expensive operations
 */

export function registerCodeSearchTool(server: Server) {
  server.tool(
    "code_search",
    {
      description: "Search repository for code patterns using ripgrep. " +
                   "Returns file paths and line numbers for Q to examine.",
      inputSchema: z.object({
        query: z.string()
          .min(1)
          .describe("Search pattern (regex supported)"),
        cwd: z.string()
          .optional()
          .default(process.cwd()),
        filePattern: z.string()
          .optional()
          .describe("Glob pattern to filter files (e.g., '*.ts')"),
        maxResults: z.number()
          .int()
          .positive()
          .optional()
          .default(100)
          .describe("Maximum number of results")
      }).strict()
    },
    async ({ input }) => {
      // ✅ Build safe ripgrep command
      const args = [
        "--json",
        "--max-count", input.maxResults.toString(),
        input.query
      ];

      if (input.filePattern) {
        args.push("--glob", input.filePattern);
      }

      try {
        const result = await execFileAsync("rg", args, {
          cwd: input.cwd,
          maxBuffer: 10 * 1024 * 1024 // 10MB limit
        });

        // ✅ Parse and structure results
        const matches = result.stdout
          .split("\n")
          .filter(Boolean)
          .map(line => JSON.parse(line))
          .filter(item => item.type === "match");

        return {
          success: true,
          matches: matches.map(m => ({
            file: m.data.path.text,
            line: m.data.line_number,
            column: m.data.submatches[0]?.start || 0,
            preview: m.data.lines.text.trim()
          })),
          totalMatches: matches.length,
          truncated: matches.length >= input.maxResults,
          // ✅ Next steps for Q
          nextSteps: [
            "Use Q's fs_read to examine matched files",
            "Use repo_info to check if files are modified"
          ]
        };

      } catch (error) {
        if (error.code === "ENOENT") {
          throw {
            code: "RIPGREP_NOT_FOUND",
            message: "ripgrep (rg) not installed",
            recoverable: false,
            suggestion: "Install ripgrep: brew install ripgrep (macOS) or apt install ripgrep (Linux)"
          };
        }
        throw error;
      }
    }
  );
}

/**
 * Export all tool registration functions
 * Usage in main server:
 *
 * import { registerAllTools } from './tool-registration';
 * registerAllTools(server);
 */
export function registerAllTools(server: Server) {
  registerRepoInfoTool(server);
  registerPatchTool(server);
  registerCodeSearchTool(server);
}
