/**
 * Example 7: Performance Optimization Patterns for Q Framework
 *
 * Shows how to optimize MCP servers for production use with Q Developer.
 * Includes caching, batching, lazy loading, and monitoring.
 *
 * Key optimization strategies:
 * - Request caching and memoization
 * - Batch operations
 * - Lazy loading
 * - Connection pooling
 * - Resource management
 */

import { Server } from "@modelcontextprotocol/sdk/server";
import { z } from "zod";
import { LRUCache } from "lru-cache";
import { performance } from "node:perf_hooks";

// ❌ BEFORE: No caching, repeated expensive operations
// server.tool("expensive_op", async () => {
//   const result = await heavyComputation(); // ❌ Runs every time
//   return result;
// });

// ✅ AFTER: Optimized with caching and monitoring

/**
 * Cache manager for expensive operations
 */
export class CacheManager {
  private cache: LRUCache<string, unknown>;
  private hits = 0;
  private misses = 0;

  constructor(options: { max?: number; ttl?: number } = {}) {
    this.cache = new LRUCache({
      max: options.max || 500,
      ttl: options.ttl || 5 * 60 * 1000, // 5 minutes default
      updateAgeOnGet: true,
      updateAgeOnHas: true
    });
  }

  get<T>(key: string): T | undefined {
    const value = this.cache.get(key) as T | undefined;

    if (value !== undefined) {
      this.hits++;
    } else {
      this.misses++;
    }

    return value;
  }

  set<T>(key: string, value: T, ttl?: number): void {
    this.cache.set(key, value, { ttl });
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  getStats() {
    return {
      size: this.cache.size,
      maxSize: this.cache.max,
      hits: this.hits,
      misses: this.misses,
      hitRate: this.hits / (this.hits + this.misses) || 0
    };
  }
}

/**
 * Performance monitor for tracking operation latency
 */
export class PerformanceMonitor {
  private metrics: Map<string, number[]> = new Map();

  track(operation: string, durationMs: number): void {
    if (!this.metrics.has(operation)) {
      this.metrics.set(operation, []);
    }

    const durations = this.metrics.get(operation)!;
    durations.push(durationMs);

    // Keep only last 1000 measurements
    if (durations.length > 1000) {
      durations.shift();
    }
  }

  getStats(operation: string) {
    const durations = this.metrics.get(operation) || [];

    if (durations.length === 0) {
      return null;
    }

    const sorted = [...durations].sort((a, b) => a - b);
    const sum = durations.reduce((a, b) => a + b, 0);

    return {
      count: durations.length,
      avg: sum / durations.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      p50: sorted[Math.floor(sorted.length * 0.5)],
      p95: sorted[Math.floor(sorted.length * 0.95)],
      p99: sorted[Math.floor(sorted.length * 0.99)]
    };
  }

  getAllStats() {
    const stats: Record<string, ReturnType<typeof this.getStats>> = {};

    for (const [operation, _] of this.metrics) {
      stats[operation] = this.getStats(operation);
    }

    return stats;
  }
}

/**
 * Memoization decorator for expensive functions
 */
export function memoize<T extends (...args: any[]) => any>(
  fn: T,
  options: {
    keyFn?: (...args: Parameters<T>) => string;
    ttl?: number;
  } = {}
): T {
  const cache = new CacheManager({ ttl: options.ttl });

  return ((...args: Parameters<T>) => {
    // Generate cache key
    const key = options.keyFn
      ? options.keyFn(...args)
      : JSON.stringify(args);

    // Check cache
    const cached = cache.get(key);
    if (cached !== undefined) {
      return cached;
    }

    // Compute and cache
    const result = fn(...args);

    // Handle promises
    if (result instanceof Promise) {
      return result.then((value: any) => {
        cache.set(key, value);
        return value;
      });
    }

    cache.set(key, result);
    return result;
  }) as T;
}

/**
 * Batch processor for combining multiple operations
 */
export class BatchProcessor<TInput, TOutput> {
  private queue: Array<{
    input: TInput;
    resolve: (output: TOutput) => void;
    reject: (error: Error) => void;
  }> = [];

  private timer?: NodeJS.Timeout;
  private processing = false;

  constructor(
    private processBatch: (inputs: TInput[]) => Promise<TOutput[]>,
    private options: {
      maxBatchSize?: number;
      maxWaitMs?: number;
    } = {}
  ) {
    this.options.maxBatchSize = options.maxBatchSize || 100;
    this.options.maxWaitMs = options.maxWaitMs || 10;
  }

  async add(input: TInput): Promise<TOutput> {
    return new Promise((resolve, reject) => {
      this.queue.push({ input, resolve, reject });

      // Process if batch is full
      if (this.queue.length >= this.options.maxBatchSize!) {
        this.flush();
      }
      // Otherwise schedule flush
      else if (!this.timer) {
        this.timer = setTimeout(() => this.flush(), this.options.maxWaitMs);
      }
    });
  }

  private async flush(): Promise<void> {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    // Clear timer
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }

    this.processing = true;

    // Take batch from queue
    const batch = this.queue.splice(0, this.options.maxBatchSize);

    try {
      // Process batch
      const inputs = batch.map(item => item.input);
      const outputs = await this.processBatch(inputs);

      // Resolve promises
      batch.forEach((item, index) => {
        item.resolve(outputs[index]);
      });

    } catch (error) {
      // Reject all
      batch.forEach(item => {
        item.reject(error instanceof Error ? error : new Error(String(error)));
      });

    } finally {
      this.processing = false;

      // Process remaining items
      if (this.queue.length > 0) {
        setImmediate(() => this.flush());
      }
    }
  }
}

/**
 * Lazy resource loader
 */
export class LazyLoader<T> {
  private resource?: T;
  private loading?: Promise<T>;

  constructor(private loader: () => Promise<T>) {}

  async get(): Promise<T> {
    // Return if already loaded
    if (this.resource !== undefined) {
      return this.resource;
    }

    // Wait if currently loading
    if (this.loading) {
      return this.loading;
    }

    // Start loading
    this.loading = this.loader().then(resource => {
      this.resource = resource;
      this.loading = undefined;
      return resource;
    });

    return this.loading;
  }

  isLoaded(): boolean {
    return this.resource !== undefined;
  }

  unload(): void {
    this.resource = undefined;
    this.loading = undefined;
  }
}

/**
 * Optimized MCP Server with performance features
 */
export class OptimizedMCPServer {
  private server: Server;
  private cache: CacheManager;
  private monitor: PerformanceMonitor;

  constructor() {
    this.server = new Server({ name: "optimized-mcp", version: "0.1.0" });
    this.cache = new CacheManager();
    this.monitor = new PerformanceMonitor();
  }

  /**
   * Register tool with automatic performance tracking and caching
   */
  registerTool(
    name: string,
    config: {
      description: string;
      inputSchema: z.ZodTypeAny;
      cacheable?: boolean;
      cacheKeyFn?: (input: any) => string;
      cacheTtl?: number;
    },
    handler: (input: any) => Promise<any>
  ): void {
    this.server.tool(
      name,
      {
        description: config.description,
        inputSchema: config.inputSchema
      },
      async ({ input }) => {
        const startTime = performance.now();

        try {
          // Check cache if enabled
          if (config.cacheable) {
            const cacheKey = config.cacheKeyFn
              ? config.cacheKeyFn(input)
              : `${name}:${JSON.stringify(input)}`;

            const cached = this.cache.get(cacheKey);
            if (cached !== undefined) {
              return cached;
            }

            // Execute handler
            const result = await handler(input);

            // Cache result
            this.cache.set(cacheKey, result, config.cacheTtl);

            return result;
          }

          // Execute without caching
          return await handler(input);

        } finally {
          // Track performance
          const duration = performance.now() - startTime;
          this.monitor.track(name, duration);
        }
      }
    );
  }

  /**
   * Get performance statistics
   */
  getPerformanceStats() {
    return {
      cache: this.cache.getStats(),
      operations: this.monitor.getAllStats()
    };
  }

  getServer(): Server {
    return this.server;
  }
}

/**
 * Example: Optimized code search with caching
 */
export function registerOptimizedCodeSearch(optimizedServer: OptimizedMCPServer) {
  // ✅ Memoized ripgrep execution
  const executeRipgrep = memoize(
    async (query: string, cwd: string, filePattern?: string) => {
      const { execFile } = await import("node:child_process");
      const { promisify } = await import("node:util");
      const execFileAsync = promisify(execFile);

      const args = ["--json", "--max-count", "100", query];
      if (filePattern) args.push("--glob", filePattern);

      const result = await execFileAsync("rg", args, { cwd });
      return JSON.parse(result.stdout);
    },
    {
      keyFn: (query, cwd, pattern) => `${query}:${cwd}:${pattern || ""}`,
      ttl: 30 * 1000 // 30 seconds
    }
  );

  optimizedServer.registerTool(
    "code_search_optimized",
    {
      description: "Fast code search with caching and performance monitoring",
      inputSchema: z.object({
        query: z.string(),
        cwd: z.string().optional().default(process.cwd()),
        filePattern: z.string().optional()
      }).strict(),
      cacheable: true,
      cacheKeyFn: (input) => `search:${input.query}:${input.cwd}:${input.filePattern || ""}`,
      cacheTtl: 60 * 1000 // 1 minute
    },
    async (input) => {
      const results = await executeRipgrep(
        input.query,
        input.cwd,
        input.filePattern
      );

      return {
        success: true,
        results,
        cached: false // Set to true if from cache
      };
    }
  );
}

/**
 * BEST PRACTICES:
 *
 * 1. Cache expensive read operations (1-5 minute TTL)
 * 2. Batch similar operations when possible
 * 3. Lazy load heavy dependencies
 * 4. Monitor performance metrics
 * 5. Set appropriate cache sizes (based on memory)
 * 6. Use LRU eviction for caches
 * 7. Track cache hit rates
 * 8. Profile slow operations
 * 9. Use connection pooling for databases
 * 10. Implement backpressure for queues
 *
 * COMMON MISTAKES TO AVOID:
 *
 * ❌ Don't cache write operations
 * ❌ Don't set TTL too long (stale data)
 * ❌ Don't cache user-specific data in shared cache
 * ❌ Don't ignore cache memory usage
 * ❌ Don't skip performance monitoring
 * ❌ Don't load all dependencies at startup
 *
 * PERFORMANCE CONSIDERATIONS:
 *
 * - Cache hit rate > 80% is excellent
 * - P95 latency should be < 100ms
 * - Batch size: 10-100 items optimal
 * - Cache size: 100-1000 items typical
 * - TTL: 1-5 minutes for most data
 * - Monitor memory usage (cache + buffers)
 * - Use streaming for large responses (>1MB)
 * - Implement request timeouts (30-60s)
 */
