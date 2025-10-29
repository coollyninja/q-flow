/**
 * Example 5: Git Operations for Q Framework
 *
 * Shows how to implement safe git operations that work with Q Developer.
 * Q handles dangerous operations through its allow/deny lists.
 *
 * Key principles:
 * - Read-only operations in MCP tools
 * - Write operations via Q's execute_bash with approval
 * - Clear instructions for Q to follow
 */

import { Server } from "@modelcontextprotocol/sdk/server";
import { z } from "zod";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

// ❌ BEFORE: Direct git operations without approval
// server.addTool("git_push", async (params) => {
//   // ❌ Dangerous: pushes without asking
//   await exec(`git push origin ${params.branch}`);
// });

// ✅ AFTER: Safe git operations with Q approval flow

/**
 * Git repository information (read-only)
 */
export function registerGitInfoTool(server: Server) {
  server.tool(
    "git_info",
    {
      description: "Get comprehensive git repository information. " +
                   "Safe read-only operation that works in any repository.",
      inputSchema: z.object({
        cwd: z.string()
          .optional()
          .default(process.cwd())
          .describe("Repository path")
      }).strict()
    },
    async ({ input }) => {
      try {
        // ✅ Parallel execution of safe git commands
        const [
          branch,
          status,
          remotes,
          lastCommit,
          uncommitted
        ] = await Promise.all([
          // Current branch
          execFileAsync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: input.cwd }),

          // Working tree status
          execFileAsync("git", ["status", "--porcelain"], { cwd: input.cwd }),

          // Remote repositories
          execFileAsync("git", ["remote", "-v"], { cwd: input.cwd }),

          // Last commit info
          execFileAsync("git", ["log", "-1", "--pretty=format:%H|%an|%ae|%at|%s"], { cwd: input.cwd }),

          // Check for uncommitted changes
          execFileAsync("git", ["diff", "--stat"], { cwd: input.cwd })
        ]);

        // Parse status
        const changes = status.stdout
          .split("\n")
          .filter(Boolean)
          .map(line => {
            const statusCode = line.substring(0, 2);
            const file = line.substring(3);

            return {
              file,
              status: parseGitStatus(statusCode),
              staged: statusCode[0] !== " " && statusCode[0] !== "?",
              unstaged: statusCode[1] !== " "
            };
          });

        // Parse last commit
        const [hash, author, email, timestamp, message] = lastCommit.stdout.split("|");

        // Parse remotes
        const remotesMap: Record<string, { fetch: string; push: string }> = {};
        remotes.stdout.split("\n").filter(Boolean).forEach(line => {
          const match = line.match(/^(\S+)\s+(\S+)\s+\((\w+)\)$/);
          if (match) {
            const [, name, url, type] = match;
            if (!remotesMap[name]) {
              remotesMap[name] = { fetch: "", push: "" };
            }
            remotesMap[name][type as "fetch" | "push"] = url;
          }
        });

        return {
          success: true,
          repository: {
            branch: branch.stdout.trim(),
            hasUncommittedChanges: uncommitted.stdout.length > 0 || changes.length > 0,
            changes,
            remotes: remotesMap
          },
          lastCommit: {
            hash,
            author,
            email,
            timestamp: parseInt(timestamp, 10),
            message
          },
          suggestions: [
            changes.length > 0 ? "Review changes with 'git diff'" : null,
            changes.some(c => !c.staged) ? "Stage changes with 'git add'" : null,
            changes.some(c => c.staged) ? "Ready to commit" : null
          ].filter(Boolean)
        };

      } catch (error) {
        throw {
          code: "GIT_INFO_FAILED",
          message: error instanceof Error ? error.message : "Failed to get git info",
          recoverable: true,
          suggestion: "Ensure cwd is a valid git repository"
        };
      }
    }
  );
}

function parseGitStatus(code: string): string {
  const statusMap: Record<string, string> = {
    "??": "untracked",
    "A ": "added",
    "M ": "modified-staged",
    " M": "modified-unstaged",
    "MM": "modified-both",
    "D ": "deleted-staged",
    " D": "deleted-unstaged",
    "R ": "renamed",
    "C ": "copied"
  };

  return statusMap[code] || "unknown";
}

/**
 * Create git commit (with Q approval)
 */
export function registerGitCommitTool(server: Server) {
  server.tool(
    "git_commit_plan",
    {
      description: "Plan a git commit. Returns commands for Q to execute with approval. " +
                   "Validates commit message and checks for common issues.",
      inputSchema: z.object({
        message: z.string()
          .min(10)
          .describe("Commit message (min 10 chars)"),
        files: z.array(z.string())
          .optional()
          .describe("Specific files to commit (default: all staged)"),
        cwd: z.string()
          .optional()
          .default(process.cwd()),
        branch: z.string()
          .optional()
          .describe("Create new branch first (optional)"),
        amend: z.boolean()
          .optional()
          .default(false)
          .describe("Amend last commit (use with caution)")
      }).strict()
    },
    async ({ input }) => {
      // ✅ Validate commit message
      const validation = validateCommitMessage(input.message);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.error,
          suggestions: validation.suggestions
        };
      }

      // ✅ Check current state
      const status = await execFileAsync("git", ["status", "--porcelain"], { cwd: input.cwd });
      const changes = status.stdout.split("\n").filter(Boolean);

      if (changes.length === 0 && !input.amend) {
        return {
          success: false,
          error: "No changes to commit",
          suggestion: "Make changes first or use amend=true to amend last commit"
        };
      }

      // ✅ Build command sequence for Q to execute
      const commands: Array<{ command: string; description: string; requiresApproval: boolean }> = [];

      // Create branch if requested
      if (input.branch) {
        commands.push({
          command: `git checkout -b ${input.branch}`,
          description: `Create and switch to branch '${input.branch}'`,
          requiresApproval: true
        });
      }

      // Stage files
      if (input.files && input.files.length > 0) {
        commands.push({
          command: `git add ${input.files.join(" ")}`,
          description: `Stage ${input.files.length} file(s)`,
          requiresApproval: false
        });
      } else {
        commands.push({
          command: "git add -A",
          description: "Stage all changes",
          requiresApproval: false
        });
      }

      // Commit
      const commitCmd = input.amend
        ? `git commit --amend -m "${escapeShell(input.message)}"`
        : `git commit -m "${escapeShell(input.message)}"`;

      commands.push({
        command: commitCmd,
        description: input.amend ? "Amend last commit" : "Create commit",
        requiresApproval: !input.amend // Amend requires approval
      });

      return {
        success: true,
        plan: {
          message: input.message,
          files: input.files || ["all staged files"],
          commands,
          warnings: [
            input.amend ? "⚠️  Amending rewrites history - don't do this on pushed commits" : null,
            input.branch ? `Will create new branch: ${input.branch}` : null
          ].filter(Boolean)
        },
        instructions: [
          "Q: Please execute these commands in sequence:",
          ...commands.map((cmd, i) =>
            `${i + 1}. ${cmd.description}: ${cmd.command}${cmd.requiresApproval ? " [REQUIRES APPROVAL]" : ""}`
          ),
          "",
          "Q: Use execute_bash tool with allowedCommands configured"
        ]
      };
    }
  );
}

function validateCommitMessage(message: string): { valid: boolean; error?: string; suggestions?: string[] } {
  // ✅ Basic validation
  if (message.length < 10) {
    return {
      valid: false,
      error: "Commit message too short (min 10 characters)",
      suggestions: ["Provide a clear description of what changed and why"]
    };
  }

  if (message.length > 500) {
    return {
      valid: false,
      error: "Commit message too long (max 500 characters)",
      suggestions: ["Keep first line under 72 chars", "Add details in commit body"]
    };
  }

  // ✅ Conventional Commits check (optional)
  const conventionalPattern = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore)(\(.+\))?: .+/;
  if (!conventionalPattern.test(message)) {
    return {
      valid: true, // Not an error, just a suggestion
      suggestions: [
        "Consider using Conventional Commits format:",
        "feat: add new feature",
        "fix: resolve bug",
        "docs: update documentation"
      ]
    };
  }

  return { valid: true };
}

function escapeShell(str: string): string {
  // ✅ Escape special characters for shell
  return str.replace(/"/g, '\\"');
}

/**
 * Git push operations (requires Q approval)
 */
export function registerGitPushTool(server: Server) {
  server.tool(
    "git_push_plan",
    {
      description: "Plan a git push operation. Returns commands for Q to execute with explicit approval. " +
                   "Use this to safely push to remote repositories.",
      inputSchema: z.object({
        remote: z.string()
          .optional()
          .default("origin")
          .describe("Remote name"),
        branch: z.string()
          .optional()
          .describe("Branch to push (default: current)"),
        force: z.boolean()
          .optional()
          .default(false)
          .describe("Force push (dangerous!)"),
        setUpstream: z.boolean()
          .optional()
          .default(false)
          .describe("Set upstream branch"),
        cwd: z.string()
          .optional()
          .default(process.cwd())
      }).strict()
    },
    async ({ input }) => {
      // ✅ Get current branch if not specified
      let branch = input.branch;
      if (!branch) {
        const result = await execFileAsync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: input.cwd });
        branch = result.stdout.trim();
      }

      // ✅ Check if branch is protected
      const protectedBranches = ["main", "master", "production", "prod"];
      const isProtected = protectedBranches.includes(branch);

      // ✅ Validate force push
      if (input.force && isProtected) {
        return {
          success: false,
          error: `Cannot force push to protected branch '${branch}'`,
          suggestion: "Force push to protected branches is disabled for safety"
        };
      }

      // ✅ Check if push is needed
      try {
        await execFileAsync("git", ["fetch", input.remote], { cwd: input.cwd });
        const status = await execFileAsync("git", ["status", "-sb"], { cwd: input.cwd });

        if (status.stdout.includes("ahead 0")) {
          return {
            success: false,
            error: "Nothing to push",
            info: "Local branch is up to date with remote"
          };
        }
      } catch (error) {
        // Continue if fetch fails (might be new branch)
      }

      // ✅ Build push command
      let command = `git push ${input.remote} ${branch}`;

      if (input.setUpstream) {
        command += " --set-upstream";
      }

      if (input.force) {
        // ✅ Use --force-with-lease (safer than --force)
        command += " --force-with-lease";
      }

      return {
        success: true,
        plan: {
          remote: input.remote,
          branch,
          command,
          warnings: [
            input.force ? "⚠️  FORCE PUSH - This rewrites remote history!" : null,
            isProtected ? `⚠️  Pushing to protected branch '${branch}'` : null,
            "⚠️  This will make changes visible to others"
          ].filter(Boolean)
        },
        instructions: [
          "Q: This operation requires explicit approval",
          `Command: ${command}`,
          "",
          "Q: Configure execute_bash to allow this command:",
          `"allowedCommands": ["git push ${input.remote} ${branch}*"]`,
          "",
          "Or deny if this is a protected branch:",
          `"deniedCommands": ["git push ${input.remote} (main|master|production)"]`
        ]
      };
    }
  );
}

/**
 * BEST PRACTICES:
 *
 * 1. Always validate git operations before execution
 * 2. Use --force-with-lease instead of --force
 * 3. Check for protected branches
 * 4. Return command plans for Q to approve
 * 5. Provide clear error messages and suggestions
 *
 * COMMON MISTAKES TO AVOID:
 *
 * ❌ Don't execute dangerous operations directly
 * ❌ Don't skip validation
 * ❌ Don't use --force on shared branches
 * ❌ Don't ignore uncommitted changes
 * ❌ Don't hard-code branch names
 *
 * PERFORMANCE CONSIDERATIONS:
 *
 * - Run git commands in parallel when possible
 * - Cache git info for short periods
 * - Use --porcelain format for parsing
 * - Limit log depth for performance
 * - Use --no-pager for non-interactive commands
 */

export function registerAllGitTools(server: Server) {
  registerGitInfoTool(server);
  registerGitCommitTool(server);
  registerGitPushTool(server);
}
