/**
 * Test Execution Tool
 * Run test suites and report results
 */

import { MCPTool } from '../../utils/types.js';
import { QToolContext, TestRunRequest, TestRunResult, QMCPError } from '../types.js';
import { spawn } from 'node:child_process';

/**
 * Execute test command
 */
async function executeTests(
  command: string,
  cwd: string,
  timeout: number = 300000,
  env?: Record<string, string>,
): Promise<TestRunResult> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    let output = '';

    // Parse command and arguments
    const [cmd, ...args] = command.split(/\s+/);

    // Merge environment variables
    const processEnv = {
      ...process.env,
      ...env,
    };

    const childProcess = spawn(cmd, args, {
      cwd,
      env: processEnv,
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    // Collect stdout
    childProcess.stdout?.on('data', (data) => {
      output += data.toString();
    });

    // Collect stderr
    childProcess.stderr?.on('data', (data) => {
      output += data.toString();
    });

    // Handle timeout
    const timeoutId = setTimeout(() => {
      childProcess.kill('SIGTERM');
      reject(
        new QMCPError(`Test execution timed out after ${timeout}ms`, 'TEST_TIMEOUT', output),
      );
    }, timeout);

    // Handle completion
    childProcess.on('close', (code) => {
      clearTimeout(timeoutId);
      const duration = Date.now() - startTime;

      try {
        const result = parseTestOutput(output, code === 0, duration);
        resolve(result);
      } catch (error) {
        reject(
          new QMCPError(
            'Failed to parse test output',
            'PARSE_ERROR',
            error instanceof Error ? error.message : String(error),
          ),
        );
      }
    });

    // Handle error
    childProcess.on('error', (error) => {
      clearTimeout(timeoutId);
      reject(new QMCPError('Test execution failed', 'EXECUTION_ERROR', error.message));
    });
  });
}

/**
 * Parse test output to extract results
 */
function parseTestOutput(output: string, success: boolean, duration: number): TestRunResult {
  const result: TestRunResult = {
    success,
    total: 0,
    passed: 0,
    failed: 0,
    skipped: 0,
    duration,
    output,
    failures: [],
  };

  // Try to parse Jest output
  const jestMatch = output.match(/Tests:\s+(\d+)\s+failed.*?(\d+)\s+passed.*?(\d+)\s+total/);
  if (jestMatch) {
    result.failed = parseInt(jestMatch[1]);
    result.passed = parseInt(jestMatch[2]);
    result.total = parseInt(jestMatch[3]);
    result.skipped = result.total - result.passed - result.failed;
    return result;
  }

  // Try to parse Mocha output
  const mochaMatch = output.match(/(\d+)\s+passing.*?(\d+)\s+failing/);
  if (mochaMatch) {
    result.passed = parseInt(mochaMatch[1]);
    result.failed = parseInt(mochaMatch[2]);
    result.total = result.passed + result.failed;
    return result;
  }

  // Try to parse TAP output
  const tapMatch = output.match(/# tests\s+(\d+)/);
  const tapPassMatch = output.match(/# pass\s+(\d+)/);
  const tapFailMatch = output.match(/# fail\s+(\d+)/);
  if (tapMatch && tapPassMatch) {
    result.total = parseInt(tapMatch[1]);
    result.passed = parseInt(tapPassMatch[1]);
    result.failed = tapFailMatch ? parseInt(tapFailMatch[1]) : 0;
    result.skipped = result.total - result.passed - result.failed;
    return result;
  }

  // Try to parse pytest output
  const pytestMatch = output.match(/(\d+)\s+passed(?:,\s+(\d+)\s+failed)?(?:,\s+(\d+)\s+skipped)?/);
  if (pytestMatch) {
    result.passed = parseInt(pytestMatch[1]);
    result.failed = pytestMatch[2] ? parseInt(pytestMatch[2]) : 0;
    result.skipped = pytestMatch[3] ? parseInt(pytestMatch[3]) : 0;
    result.total = result.passed + result.failed + result.skipped;
    return result;
  }

  // Generic pattern matching
  const passedMatch = output.match(/(\d+)\s+(?:test(?:s)?|spec(?:s)?)\s+passed/i);
  const failedMatch = output.match(/(\d+)\s+(?:test(?:s)?|spec(?:s)?)\s+failed/i);

  if (passedMatch) {
    result.passed = parseInt(passedMatch[1]);
  }
  if (failedMatch) {
    result.failed = parseInt(failedMatch[1]);
  }

  result.total = result.passed + result.failed;

  // If we couldn't parse anything meaningful, return basic result
  if (result.total === 0) {
    result.total = success ? 1 : 0;
    result.passed = success ? 1 : 0;
    result.failed = success ? 0 : 1;
  }

  return result;
}

/**
 * Detect test command from package.json
 */
function detectTestCommand(cwd: string): string | undefined {
  try {
    const packageJsonPath = `${cwd}/package.json`;
    const { readFileSync, existsSync } = require('node:fs');

    if (existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      return packageJson.scripts?.test;
    }
  } catch {
    // Ignore errors
  }
  return undefined;
}

/**
 * Create tests_run MCP tool
 */
export function createTestsRunTool(): MCPTool {
  return {
    name: 'q/tests_run',
    description:
      'Execute test suites and report results. Supports Jest, Mocha, pytest, and other test frameworks.',
    inputSchema: {
      type: 'object',
      properties: {
        command: {
          type: 'string',
          description: 'Test command to execute (auto-detected from package.json if not provided)',
        },
        testPath: {
          type: 'string',
          description: 'Specific test file or pattern to run',
        },
        suite: {
          type: 'string',
          description: 'Test suite name or pattern',
        },
        timeout: {
          type: 'number',
          description: 'Timeout in milliseconds (default: 300000 = 5 minutes)',
        },
        env: {
          type: 'object',
          description: 'Environment variables for test execution',
        },
      },
    },
    handler: async (input: unknown, context?: QToolContext): Promise<TestRunResult> => {
      const request = (input || {}) as TestRunRequest;
      const workingDir = context?.workingDirectory || process.cwd();

      // Determine test command
      let command = request.command;

      if (!command) {
        // Try to detect from package.json
        command = detectTestCommand(workingDir);
      }

      if (!command) {
        // Default commands based on available test runners
        const { existsSync } = require('node:fs');

        if (existsSync(`${workingDir}/package.json`)) {
          command = 'npm test';
        } else if (existsSync(`${workingDir}/pytest.ini`)) {
          command = 'pytest';
        } else if (existsSync(`${workingDir}/Makefile`)) {
          command = 'make test';
        } else {
          throw new QMCPError(
            'No test command specified and could not auto-detect',
            'NO_TEST_COMMAND',
          );
        }
      }

      // Append test path if specified
      if (request.testPath) {
        command += ` ${request.testPath}`;
      }

      // Append suite filter if specified
      if (request.suite) {
        // Jest/Mocha style
        command += ` --testNamePattern="${request.suite}"`;
      }

      const timeout = request.timeout || 300000;

      try {
        const result = await executeTests(command, workingDir, timeout, request.env);
        return result;
      } catch (error) {
        if (error instanceof QMCPError) {
          throw error;
        }
        throw new QMCPError(
          'Test execution failed',
          'TEST_ERROR',
          error instanceof Error ? error.message : String(error),
        );
      }
    },
  };
}
