/**
 * Test Helper Utilities
 * Common utilities for Q MCP testing
 */

import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { QToolContext } from '../../types.js';

/**
 * Create a temporary Git repository for testing
 */
export async function createTestGitRepo(repoPath: string): Promise<void> {
  execSync('git init', { cwd: repoPath });
  execSync('git config user.email "test@example.com"', { cwd: repoPath });
  execSync('git config user.name "Test User"', { cwd: repoPath });
}

/**
 * Create initial commit in Git repository
 */
export async function createInitialCommit(repoPath: string, files: Record<string, string> = { 'README.md': '# Test' }): Promise<void> {
  for (const [filename, content] of Object.entries(files)) {
    await fs.writeFile(path.join(repoPath, filename), content);
  }

  execSync('git add .', { cwd: repoPath });
  execSync('git commit -m "Initial commit"', { cwd: repoPath });
}

/**
 * Create test context for a directory
 */
export function createTestContext(workingDirectory: string): QToolContext {
  return { workingDirectory };
}

/**
 * Wait for a specified duration
 */
export async function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Measure execution time of an async function
 */
export async function measureTime<T>(fn: () => Promise<T>): Promise<{ result: T; duration: number }> {
  const start = performance.now();
  const result = await fn();
  const duration = performance.now() - start;
  return { result, duration };
}

/**
 * Create test files in a directory
 */
export async function createTestFiles(
  dir: string,
  files: Record<string, string>,
): Promise<void> {
  for (const [filename, content] of Object.entries(files)) {
    const fullPath = path.join(dir, filename);
    const fileDir = path.dirname(fullPath);

    // Create parent directories if needed
    await fs.mkdir(fileDir, { recursive: true });
    await fs.writeFile(fullPath, content);
  }
}

/**
 * Create a large test codebase for performance testing
 */
export async function createLargeCodebase(
  dir: string,
  fileCount: number,
): Promise<void> {
  for (let i = 0; i < fileCount; i++) {
    await fs.writeFile(
      path.join(dir, `file${i}.ts`),
      `export const value${i} = ${i};\nexport function test${i}() { return true; }`,
    );
  }
}

/**
 * Clean up test directory
 */
export async function cleanupTestDir(dir: string): Promise<void> {
  try {
    await fs.rm(dir, { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * Assert that duration is within acceptable range
 */
export function assertPerformance(duration: number, maxMs: number, message?: string): void {
  if (duration > maxMs) {
    throw new Error(
      message || `Performance assertion failed: ${duration.toFixed(2)}ms > ${maxMs}ms`,
    );
  }
}

/**
 * Calculate performance statistics from measurements
 */
export function calculateStats(measurements: number[]): {
  min: number;
  max: number;
  mean: number;
  median: number;
  p95: number;
  p99: number;
} {
  const sorted = [...measurements].sort((a, b) => a - b);
  const sum = measurements.reduce((a, b) => a + b, 0);

  return {
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean: sum / measurements.length,
    median: sorted[Math.floor(sorted.length / 2)],
    p95: sorted[Math.floor(sorted.length * 0.95)],
    p99: sorted[Math.floor(sorted.length * 0.99)],
  };
}

/**
 * Verify that a file exists
 */
export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Read file content safely
 */
export async function readFileSafe(filePath: string): Promise<string | null> {
  try {
    return await fs.readFile(filePath, 'utf-8');
  } catch {
    return null;
  }
}
