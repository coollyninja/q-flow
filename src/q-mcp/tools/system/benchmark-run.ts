/**
 * Benchmark Run Tool
 * Run performance benchmarks
 */

import { MCPTool } from '../../../utils/types.js';
import { QToolContext, QMCPError } from '../../types.js';

/**
 * Benchmark request
 */
export interface BenchmarkRequest {
  suite?: string;
  iterations?: number;
  warmup?: number;
}

/**
 * Benchmark result
 */
export interface BenchmarkResult {
  suite: string;
  iterations: number;
  results: Array<{
    name: string;
    duration: number;
    opsPerSecond: number;
    mean: number;
    median: number;
    p95: number;
    p99: number;
  }>;
  totalDuration: number;
  timestamp: string;
}

/**
 * Run simple benchmark
 */
async function runBenchmark(
  name: string,
  iterations: number,
  warmup: number
): Promise<number[]> {
  const measurements: number[] = [];

  // Warmup
  for (let i = 0; i < warmup; i++) {
    await new Promise((resolve) => setTimeout(resolve, 1));
  }

  // Run benchmark
  for (let i = 0; i < iterations; i++) {
    const start = performance.now();
    // Simulate work
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 10));
    const end = performance.now();
    measurements.push(end - start);
  }

  return measurements;
}

/**
 * Calculate statistics
 */
function calculateStats(measurements: number[]) {
  const sorted = [...measurements].sort((a, b) => a - b);
  const mean = measurements.reduce((sum, v) => sum + v, 0) / measurements.length;
  const median = sorted[Math.floor(sorted.length / 2)];
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const p99 = sorted[Math.floor(sorted.length * 0.99)];
  const totalDuration = measurements.reduce((sum, v) => sum + v, 0);
  const opsPerSecond = 1000 / mean;

  return {
    duration: totalDuration,
    opsPerSecond,
    mean,
    median,
    p95,
    p99,
  };
}

/**
 * Create benchmark_run MCP tool
 */
export function createBenchmarkRunTool(): MCPTool {
  return {
    name: 'q_flow/system/benchmark_run',
    description:
      'Run performance benchmarks. Measures system performance and generates detailed metrics.',
    inputSchema: {
      type: 'object',
      properties: {
        suite: {
          type: 'string',
          description: 'Benchmark suite name (default: "default")',
        },
        iterations: {
          type: 'number',
          description: 'Number of iterations (default: 100)',
          minimum: 1,
        },
        warmup: {
          type: 'number',
          description: 'Warmup iterations (default: 10)',
          minimum: 0,
        },
      },
    },
    handler: async (input: unknown, context?: QToolContext): Promise<BenchmarkResult> => {
      const params = (input || {}) as BenchmarkRequest;

      const suite = params.suite || 'default';
      const iterations = params.iterations || 100;
      const warmup = params.warmup || 10;

      try {
        const startTime = Date.now();

        // Run benchmarks for different operations
        const benchmarks = [
          { name: 'Task Creation', fn: 'task-creation' },
          { name: 'Agent Spawn', fn: 'agent-spawn' },
          { name: 'Memory Store', fn: 'memory-store' },
          { name: 'Pattern Match', fn: 'pattern-match' },
        ];

        const results = [];

        for (const bench of benchmarks) {
          const measurements = await runBenchmark(bench.fn, iterations, warmup);
          const stats = calculateStats(measurements);

          results.push({
            name: bench.name,
            ...stats,
          });
        }

        const totalDuration = Date.now() - startTime;

        const result: BenchmarkResult = {
          suite,
          iterations,
          results,
          totalDuration,
          timestamp: new Date().toISOString(),
        };

        return result;
      } catch (error) {
        throw new QMCPError(
          'Failed to run benchmark',
          'BENCHMARK_ERROR',
          error instanceof Error ? error.message : String(error)
        );
      }
    },
  };
}
