/**
 * Example 8: Error Handling Patterns for Q Framework
 *
 * Shows comprehensive error handling strategies for MCP servers with Q.
 * Includes structured errors, recovery suggestions, and retry logic.
 *
 * Key principles:
 * - Always return structured errors
 * - Provide actionable recovery suggestions
 * - Log errors appropriately
 * - Implement retry logic for transient failures
 */

import { Server } from "@modelcontextprotocol/sdk/server";
import { z } from "zod";

// ❌ BEFORE: Generic error handling
// try {
//   return await operation();
// } catch (error) {
//   return { error: error.message }; // ❌ Not helpful
// }

// ✅ AFTER: Structured error handling with recovery

/**
 * Standard error codes for MCP operations
 */
export enum ErrorCode {
  // Input validation errors
  INVALID_INPUT = "INVALID_INPUT",
  MISSING_REQUIRED_FIELD = "MISSING_REQUIRED_FIELD",

  // Resource errors
  NOT_FOUND = "NOT_FOUND",
  ALREADY_EXISTS = "ALREADY_EXISTS",
  PERMISSION_DENIED = "PERMISSION_DENIED",

  // Operation errors
  OPERATION_FAILED = "OPERATION_FAILED",
  TIMEOUT = "TIMEOUT",
  RATE_LIMITED = "RATE_LIMITED",

  // External service errors
  GIT_ERROR = "GIT_ERROR",
  FILESYSTEM_ERROR = "FILESYSTEM_ERROR",
  DATABASE_ERROR = "DATABASE_ERROR",

  // System errors
  INTERNAL_ERROR = "INTERNAL_ERROR",
  NOT_IMPLEMENTED = "NOT_IMPLEMENTED"
}

/**
 * Structured error type
 */
export interface MCPError {
  code: ErrorCode;
  message: string;
  details?: Record<string, unknown>;
  recoverable: boolean;
  suggestions: string[];
  timestamp: number;
  retryable: boolean;
  retryAfterMs?: number;
}

/**
 * Create a structured error
 */
export function createError(
  code: ErrorCode,
  message: string,
  options: {
    details?: Record<string, unknown>;
    recoverable?: boolean;
    suggestions?: string[];
    retryable?: boolean;
    retryAfterMs?: number;
  } = {}
): MCPError {
  return {
    code,
    message,
    details: options.details,
    recoverable: options.recoverable ?? true,
    suggestions: options.suggestions || [],
    timestamp: Date.now(),
    retryable: options.retryable ?? false,
    retryAfterMs: options.retryAfterMs
  };
}

/**
 * Error logger with structured output
 */
export class ErrorLogger {
  private errors: MCPError[] = [];
  private maxErrors = 1000;

  log(error: MCPError, context?: Record<string, unknown>): void {
    // Add context
    const errorWithContext = {
      ...error,
      context
    };

    // Log to console (stderr in STDIO mode)
    console.error(JSON.stringify({
      level: "error",
      timestamp: new Date().toISOString(),
      ...errorWithContext
    }));

    // Store in memory
    this.errors.push(error);

    // Limit size
    if (this.errors.length > this.maxErrors) {
      this.errors.shift();
    }
  }

  getRecentErrors(limit: number = 10): MCPError[] {
    return this.errors.slice(-limit);
  }

  getErrorStats(): Record<string, number> {
    const stats: Record<string, number> = {};

    for (const error of this.errors) {
      stats[error.code] = (stats[error.code] || 0) + 1;
    }

    return stats;
  }
}

/**
 * Retry logic for transient failures
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  options: {
    maxAttempts?: number;
    initialDelayMs?: number;
    maxDelayMs?: number;
    backoffMultiplier?: number;
    shouldRetry?: (error: unknown) => boolean;
  } = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    initialDelayMs = 100,
    maxDelayMs = 5000,
    backoffMultiplier = 2,
    shouldRetry = () => true
  } = options;

  let lastError: unknown;
  let delay = initialDelayMs;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      // Don't retry if not retryable
      if (!shouldRetry(error)) {
        throw error;
      }

      // Don't retry on last attempt
      if (attempt === maxAttempts) {
        throw error;
      }

      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, delay));

      // Exponential backoff
      delay = Math.min(delay * backoffMultiplier, maxDelayMs);
    }
  }

  throw lastError;
}

/**
 * Circuit breaker for preventing cascading failures
 */
export class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private state: "closed" | "open" | "half-open" = "closed";

  constructor(
    private options: {
      failureThreshold?: number;
      resetTimeoutMs?: number;
      halfOpenAttempts?: number;
    } = {}
  ) {
    this.options.failureThreshold = options.failureThreshold || 5;
    this.options.resetTimeoutMs = options.resetTimeoutMs || 60000; // 1 minute
    this.options.halfOpenAttempts = options.halfOpenAttempts || 1;
  }

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    // Check if circuit is open
    if (this.state === "open") {
      const timeSinceLastFailure = Date.now() - this.lastFailureTime;

      if (timeSinceLastFailure < this.options.resetTimeoutMs!) {
        throw createError(
          ErrorCode.OPERATION_FAILED,
          "Circuit breaker is open",
          {
            recoverable: true,
            retryable: true,
            retryAfterMs: this.options.resetTimeoutMs! - timeSinceLastFailure,
            suggestions: [
              "Service is temporarily unavailable",
              `Retry after ${Math.ceil((this.options.resetTimeoutMs! - timeSinceLastFailure) / 1000)}s`
            ]
          }
        );
      }

      // Try half-open
      this.state = "half-open";
    }

    try {
      const result = await operation();

      // Success - reset circuit
      if (this.state === "half-open") {
        this.state = "closed";
        this.failures = 0;
      }

      return result;

    } catch (error) {
      this.failures++;
      this.lastFailureTime = Date.now();

      // Open circuit if threshold reached
      if (this.failures >= this.options.failureThreshold!) {
        this.state = "open";
      }

      throw error;
    }
  }

  getState() {
    return {
      state: this.state,
      failures: this.failures,
      lastFailureTime: this.lastFailureTime
    };
  }

  reset(): void {
    this.state = "closed";
    this.failures = 0;
    this.lastFailureTime = 0;
  }
}

/**
 * Example: Tool with comprehensive error handling
 */
export function registerRobustGitTool(server: Server, errorLogger: ErrorLogger) {
  const gitCircuitBreaker = new CircuitBreaker({
    failureThreshold: 3,
    resetTimeoutMs: 30000 // 30 seconds
  });

  server.tool(
    "git_info_robust",
    {
      description: "Get git repository info with robust error handling and retry logic",
      inputSchema: z.object({
        cwd: z.string().optional().default(process.cwd())
      }).strict()
    },
    async ({ input }) => {
      try {
        // ✅ Execute with circuit breaker and retry
        return await gitCircuitBreaker.execute(async () => {
          return await withRetry(
            async () => {
              const { execFile } = await import("node:child_process");
              const { promisify } = await import("node:util");
              const execFileAsync = promisify(execFile);

              // Validate input
              if (!input.cwd) {
                throw createError(
                  ErrorCode.INVALID_INPUT,
                  "Working directory is required",
                  {
                    suggestions: ["Provide a valid directory path"]
                  }
                );
              }

              // Check if directory exists
              const fs = await import("node:fs/promises");
              try {
                await fs.access(input.cwd);
              } catch {
                throw createError(
                  ErrorCode.NOT_FOUND,
                  `Directory not found: ${input.cwd}`,
                  {
                    recoverable: false,
                    suggestions: [
                      "Check the path is correct",
                      "Ensure directory exists"
                    ]
                  }
                );
              }

              // Execute git command
              try {
                const result = await execFileAsync(
                  "git",
                  ["rev-parse", "--abbrev-ref", "HEAD"],
                  {
                    cwd: input.cwd,
                    timeout: 5000 // 5 second timeout
                  }
                );

                return {
                  success: true,
                  branch: result.stdout.trim()
                };

              } catch (error: any) {
                // Specific git errors
                if (error.code === "ENOENT") {
                  throw createError(
                    ErrorCode.GIT_ERROR,
                    "Git is not installed",
                    {
                      recoverable: false,
                      suggestions: [
                        "Install git: brew install git (macOS)",
                        "Install git: apt install git (Linux)",
                        "Download from: https://git-scm.com"
                      ]
                    }
                  );
                }

                if (error.code === 128 || error.stderr?.includes("not a git repository")) {
                  throw createError(
                    ErrorCode.GIT_ERROR,
                    `Not a git repository: ${input.cwd}`,
                    {
                      recoverable: false,
                      suggestions: [
                        "Initialize git: git init",
                        "Clone a repository: git clone <url>",
                        "Check you're in the right directory"
                      ]
                    }
                  );
                }

                if (error.killed || error.signal === "SIGTERM") {
                  throw createError(
                    ErrorCode.TIMEOUT,
                    "Git operation timed out",
                    {
                      retryable: true,
                      suggestions: [
                        "Repository might be very large",
                        "Check network connection",
                        "Try again in a moment"
                      ]
                    }
                  );
                }

                // Generic git error
                throw createError(
                  ErrorCode.GIT_ERROR,
                  `Git operation failed: ${error.message}`,
                  {
                    retryable: true,
                    suggestions: ["Check git status", "Ensure repository is valid"]
                  }
                );
              }
            },
            {
              maxAttempts: 3,
              initialDelayMs: 100,
              shouldRetry: (error: any) => {
                // Only retry transient errors
                return error.retryable === true;
              }
            }
          );
        });

      } catch (error: any) {
        // Log error
        errorLogger.log(error, { tool: "git_info_robust", input });

        // Return structured error response
        if (error.code && error.message) {
          // Already a structured error
          return {
            success: false,
            error
          };
        }

        // Wrap unknown errors
        const wrappedError = createError(
          ErrorCode.INTERNAL_ERROR,
          error instanceof Error ? error.message : "Unknown error",
          {
            recoverable: false,
            suggestions: ["Contact support if this persists"]
          }
        );

        errorLogger.log(wrappedError, { tool: "git_info_robust", input });

        return {
          success: false,
          error: wrappedError
        };
      }
    }
  );
}

/**
 * Error reporting tool for monitoring
 */
export function registerErrorReportingTool(server: Server, errorLogger: ErrorLogger) {
  server.tool(
    "get_error_stats",
    {
      description: "Get error statistics and recent errors for debugging",
      inputSchema: z.object({
        limit: z.number().int().positive().optional().default(10)
      }).strict()
    },
    async ({ input }) => {
      return {
        success: true,
        stats: errorLogger.getErrorStats(),
        recentErrors: errorLogger.getRecentErrors(input.limit)
      };
    }
  );
}

/**
 * BEST PRACTICES:
 *
 * 1. Always return structured errors with codes
 * 2. Provide actionable recovery suggestions
 * 3. Mark errors as recoverable/retryable
 * 4. Log all errors for debugging
 * 5. Implement retry logic for transient failures
 * 6. Use circuit breakers for external services
 * 7. Set appropriate timeouts
 * 8. Validate inputs early
 * 9. Catch specific error types
 * 10. Return helpful error messages
 *
 * COMMON MISTAKES TO AVOID:
 *
 * ❌ Don't return generic error messages
 * ❌ Don't swallow errors silently
 * ❌ Don't retry non-transient errors
 * ❌ Don't expose internal implementation details
 * ❌ Don't forget to log errors
 * ❌ Don't retry indefinitely
 * ❌ Don't ignore circuit breaker state
 *
 * PERFORMANCE CONSIDERATIONS:
 *
 * - Set timeouts for all external operations (5-30s)
 * - Limit retry attempts (3-5 max)
 * - Use exponential backoff (100ms, 200ms, 400ms...)
 * - Implement circuit breakers (5 failures, 1 min timeout)
 * - Log errors async (don't block)
 * - Keep error history bounded (1000 max)
 */
