/**
 * Example 4: Memory & State Management for Q Framework
 *
 * Shows how to implement persistent memory patterns that work with Q.
 * Uses ReasoningBank-style SQLite storage for cross-session state.
 *
 * Key differences from Claude Flow:
 * - Server-side state (not client-side)
 * - Works across Q sessions
 * - Supports both STDIO and HTTP transports
 */

import { Server } from "@modelcontextprotocol/sdk/server";
import { z } from "zod";
import Database from "better-sqlite3";
import * as path from "node:path";
import * as fs from "node:fs";

// ❌ BEFORE: Claude-specific ephemeral state
// const state = new Map(); // ❌ Lost between sessions
// server.onRequest((req) => {
//   const context = claudeSession.get(req.userId); // ❌ Claude-specific
// });

// ✅ AFTER: Persistent, vendor-neutral state

/**
 * Memory store interface
 */
interface MemoryEntry {
  key: string;
  namespace: string;
  value: string;
  metadata?: Record<string, unknown>;
  createdAt: number;
  updatedAt: number;
  expiresAt?: number;
}

/**
 * ReasoningBank-style memory storage
 */
export class MemoryStore {
  private db: Database.Database;

  constructor(dbPath: string = ".swarm/memory.db") {
    // ✅ Ensure directory exists
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(dbPath);
    this.initializeSchema();
  }

  private initializeSchema(): void {
    // ✅ Create tables with proper indexes
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS memory (
        key TEXT NOT NULL,
        namespace TEXT NOT NULL DEFAULT 'default',
        value TEXT NOT NULL,
        metadata TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        expires_at INTEGER,
        PRIMARY KEY (key, namespace)
      );

      CREATE INDEX IF NOT EXISTS idx_namespace ON memory(namespace);
      CREATE INDEX IF NOT EXISTS idx_expires_at ON memory(expires_at);
      CREATE INDEX IF NOT EXISTS idx_updated_at ON memory(updated_at);

      -- Full-text search for memory values
      CREATE VIRTUAL TABLE IF NOT EXISTS memory_fts USING fts5(
        key, namespace, value, content='memory', content_rowid='rowid'
      );

      -- Trigger to keep FTS in sync
      CREATE TRIGGER IF NOT EXISTS memory_ai AFTER INSERT ON memory BEGIN
        INSERT INTO memory_fts(rowid, key, namespace, value)
        VALUES (new.rowid, new.key, new.namespace, new.value);
      END;

      CREATE TRIGGER IF NOT EXISTS memory_ad AFTER DELETE ON memory BEGIN
        DELETE FROM memory_fts WHERE rowid = old.rowid;
      END;

      CREATE TRIGGER IF NOT EXISTS memory_au AFTER UPDATE ON memory BEGIN
        UPDATE memory_fts SET key=new.key, namespace=new.namespace, value=new.value
        WHERE rowid = new.rowid;
      END;
    `);
  }

  /**
   * Store a value in memory
   */
  upsert(
    key: string,
    value: string,
    namespace: string = "default",
    metadata?: Record<string, unknown>,
    ttlMs?: number
  ): void {
    const now = Date.now();
    const expiresAt = ttlMs ? now + ttlMs : null;

    const stmt = this.db.prepare(`
      INSERT INTO memory (key, namespace, value, metadata, created_at, updated_at, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (key, namespace) DO UPDATE SET
        value = excluded.value,
        metadata = excluded.metadata,
        updated_at = excluded.updated_at,
        expires_at = excluded.expires_at
    `);

    stmt.run(
      key,
      namespace,
      value,
      metadata ? JSON.stringify(metadata) : null,
      now,
      now,
      expiresAt
    );
  }

  /**
   * Retrieve a value from memory
   */
  get(key: string, namespace: string = "default"): MemoryEntry | null {
    // ✅ Clean expired entries
    this.cleanExpired();

    const stmt = this.db.prepare(`
      SELECT * FROM memory
      WHERE key = ? AND namespace = ?
      AND (expires_at IS NULL OR expires_at > ?)
    `);

    const row = stmt.get(key, namespace, Date.now()) as any;
    if (!row) return null;

    return {
      key: row.key,
      namespace: row.namespace,
      value: row.value,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      expiresAt: row.expires_at
    };
  }

  /**
   * Search memory using full-text search
   */
  search(query: string, namespace?: string, limit: number = 20): MemoryEntry[] {
    this.cleanExpired();

    let sql = `
      SELECT m.* FROM memory m
      INNER JOIN memory_fts fts ON m.rowid = fts.rowid
      WHERE memory_fts MATCH ?
    `;

    const params: any[] = [query];

    if (namespace) {
      sql += " AND m.namespace = ?";
      params.push(namespace);
    }

    sql += " AND (m.expires_at IS NULL OR m.expires_at > ?)";
    params.push(Date.now());

    sql += " ORDER BY rank LIMIT ?";
    params.push(limit);

    const stmt = this.db.prepare(sql);
    const rows = stmt.all(...params) as any[];

    return rows.map(row => ({
      key: row.key,
      namespace: row.namespace,
      value: row.value,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      expiresAt: row.expires_at
    }));
  }

  /**
   * List all keys in a namespace
   */
  list(namespace: string = "default", prefix?: string): string[] {
    this.cleanExpired();

    let sql = `
      SELECT key FROM memory
      WHERE namespace = ?
      AND (expires_at IS NULL OR expires_at > ?)
    `;

    const params: any[] = [namespace, Date.now()];

    if (prefix) {
      sql += " AND key LIKE ?";
      params.push(`${prefix}%`);
    }

    sql += " ORDER BY key";

    const stmt = this.db.prepare(sql);
    const rows = stmt.all(...params) as any[];

    return rows.map(row => row.key);
  }

  /**
   * Delete a value from memory
   */
  delete(key: string, namespace: string = "default"): boolean {
    const stmt = this.db.prepare(`
      DELETE FROM memory WHERE key = ? AND namespace = ?
    `);

    const result = stmt.run(key, namespace);
    return result.changes > 0;
  }

  /**
   * Clear all entries in a namespace
   */
  clear(namespace: string = "default"): number {
    const stmt = this.db.prepare(`
      DELETE FROM memory WHERE namespace = ?
    `);

    const result = stmt.run(namespace);
    return result.changes;
  }

  /**
   * Clean expired entries
   */
  private cleanExpired(): void {
    const stmt = this.db.prepare(`
      DELETE FROM memory WHERE expires_at IS NOT NULL AND expires_at <= ?
    `);

    stmt.run(Date.now());
  }

  /**
   * Get statistics
   */
  getStats(namespace?: string): { total: number; byNamespace: Record<string, number> } {
    this.cleanExpired();

    if (namespace) {
      const stmt = this.db.prepare(`
        SELECT COUNT(*) as count FROM memory
        WHERE namespace = ?
        AND (expires_at IS NULL OR expires_at > ?)
      `);

      const row = stmt.get(namespace, Date.now()) as any;
      return {
        total: row.count,
        byNamespace: { [namespace]: row.count }
      };
    }

    const stmt = this.db.prepare(`
      SELECT namespace, COUNT(*) as count FROM memory
      WHERE expires_at IS NULL OR expires_at > ?
      GROUP BY namespace
    `);

    const rows = stmt.all(Date.now()) as any[];
    const byNamespace: Record<string, number> = {};
    let total = 0;

    for (const row of rows) {
      byNamespace[row.namespace] = row.count;
      total += row.count;
    }

    return { total, byNamespace };
  }

  close(): void {
    this.db.close();
  }
}

/**
 * Register memory tools for Q
 */
export function registerMemoryTools(server: Server, store: MemoryStore) {
  // ✅ Memory upsert tool
  server.tool(
    "memory_upsert",
    {
      description: "Store a value in persistent memory. " +
                   "Survives across Q sessions. Use for decisions, context, TODOs.",
      inputSchema: z.object({
        key: z.string().min(1).describe("Unique key for the value"),
        value: z.string().min(1).describe("Value to store (any string data)"),
        namespace: z.string().optional().default("default").describe("Namespace for organization"),
        metadata: z.record(z.unknown()).optional().describe("Optional metadata"),
        ttlMs: z.number().int().positive().optional().describe("Time-to-live in milliseconds")
      }).strict()
    },
    async ({ input }) => {
      try {
        store.upsert(
          input.key,
          input.value,
          input.namespace,
          input.metadata,
          input.ttlMs
        );

        return {
          success: true,
          key: input.key,
          namespace: input.namespace,
          expiresAt: input.ttlMs ? Date.now() + input.ttlMs : null
        };

      } catch (error) {
        throw {
          code: "MEMORY_UPSERT_FAILED",
          message: error instanceof Error ? error.message : "Failed to store value",
          recoverable: true
        };
      }
    }
  );

  // ✅ Memory retrieval tool
  server.tool(
    "memory_get",
    {
      description: "Retrieve a value from persistent memory by key.",
      inputSchema: z.object({
        key: z.string().min(1).describe("Key to retrieve"),
        namespace: z.string().optional().default("default").describe("Namespace")
      }).strict()
    },
    async ({ input }) => {
      const entry = store.get(input.key, input.namespace);

      if (!entry) {
        return {
          success: false,
          error: "Key not found",
          key: input.key,
          namespace: input.namespace
        };
      }

      return {
        success: true,
        key: entry.key,
        value: entry.value,
        metadata: entry.metadata,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
        expiresAt: entry.expiresAt
      };
    }
  );

  // ✅ Memory search tool
  server.tool(
    "memory_search",
    {
      description: "Search persistent memory using full-text search. " +
                   "Useful for finding related context or past decisions.",
      inputSchema: z.object({
        query: z.string().min(1).describe("Search query"),
        namespace: z.string().optional().describe("Limit to namespace"),
        limit: z.number().int().positive().optional().default(20).describe("Max results")
      }).strict()
    },
    async ({ input }) => {
      try {
        const results = store.search(input.query, input.namespace, input.limit);

        return {
          success: true,
          results: results.map(r => ({
            key: r.key,
            namespace: r.namespace,
            value: r.value,
            metadata: r.metadata,
            updatedAt: r.updatedAt
          })),
          total: results.length
        };

      } catch (error) {
        throw {
          code: "MEMORY_SEARCH_FAILED",
          message: error instanceof Error ? error.message : "Search failed",
          recoverable: true
        };
      }
    }
  );

  // ✅ Memory list tool
  server.tool(
    "memory_list",
    {
      description: "List all keys in a namespace, optionally filtered by prefix.",
      inputSchema: z.object({
        namespace: z.string().optional().default("default"),
        prefix: z.string().optional().describe("Filter keys by prefix")
      }).strict()
    },
    async ({ input }) => {
      const keys = store.list(input.namespace, input.prefix);

      return {
        success: true,
        keys,
        namespace: input.namespace,
        total: keys.length
      };
    }
  );
}

/**
 * BEST PRACTICES:
 *
 * 1. Use namespaces for organization (e.g., "decisions", "context", "todos")
 * 2. Store structured data as JSON strings
 * 3. Use TTL for temporary data
 * 4. Implement full-text search for discovery
 * 5. Clean expired entries regularly
 *
 * COMMON MISTAKES TO AVOID:
 *
 * ❌ Don't store binary data (use base64 if needed)
 * ❌ Don't skip namespaces (makes cleanup hard)
 * ❌ Don't store secrets (use secure vaults)
 * ❌ Don't forget to handle concurrent access
 * ❌ Don't ignore expired entries (wastes space)
 *
 * PERFORMANCE CONSIDERATIONS:
 *
 * - SQLite is fast for < 1M entries
 * - Use indexes for common queries
 * - Implement FTS for search (50-100x faster)
 * - Clean expired entries in background
 * - Consider sharding for > 10M entries
 * - Use transactions for bulk operations
 */
