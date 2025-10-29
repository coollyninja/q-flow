/**
 * Memory Tools
 * Search and store data in ReasoningBank memory system
 */

import { MCPTool } from '../../utils/types.js';
import {
  QToolContext,
  MemoryEntry,
  MemorySearchQuery,
  MemoryUpsertRequest,
  QMCPError,
} from '../types.js';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

/**
 * Simple in-memory store (fallback)
 */
let memoryStore: Map<string, MemoryEntry> = new Map();

/**
 * SQLite-based memory store
 */
class SQLiteMemoryStore {
  private dbPath: string;
  private entries: Map<string, MemoryEntry> = new Map();

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    this.loadFromFile();
  }

  private loadFromFile(): void {
    try {
      if (existsSync(this.dbPath)) {
        const data = readFileSync(this.dbPath, 'utf-8');
        const entries = JSON.parse(data) as MemoryEntry[];
        for (const entry of entries) {
          // Restore Date objects
          entry.createdAt = new Date(entry.createdAt);
          entry.updatedAt = new Date(entry.updatedAt);
          this.entries.set(entry.id, entry);
        }
      }
    } catch (error) {
      throw new QMCPError(
        'Failed to load memory database',
        'MEMORY_LOAD_ERROR',
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  private saveToFile(): void {
    try {
      const dir = dirname(this.dbPath);
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
      const entries = Array.from(this.entries.values());
      writeFileSync(this.dbPath, JSON.stringify(entries, null, 2), 'utf-8');
    } catch (error) {
      throw new QMCPError(
        'Failed to save memory database',
        'MEMORY_SAVE_ERROR',
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  async search(query: MemorySearchQuery): Promise<MemoryEntry[]> {
    const results: MemoryEntry[] = [];
    const queryLower = query.query.toLowerCase();

    for (const entry of this.entries.values()) {
      // Filter by type if specified
      if (query.type && entry.type !== query.type) {
        continue;
      }

      // Simple text search
      const contentMatch = entry.content.toLowerCase().includes(queryLower);
      const typeMatch = entry.type.toLowerCase().includes(queryLower);

      if (contentMatch || typeMatch) {
        results.push(entry);
      }
    }

    // Sort by update time (most recent first)
    results.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    // Apply limit
    const limit = query.limit || 10;
    return results.slice(0, limit);
  }

  async upsert(request: MemoryUpsertRequest): Promise<MemoryEntry> {
    const now = new Date();
    let entry: MemoryEntry;

    if (request.id && this.entries.has(request.id)) {
      // Update existing entry
      const existing = this.entries.get(request.id)!;
      entry = {
        ...existing,
        type: request.type,
        content: request.content,
        metadata: request.metadata || existing.metadata,
        updatedAt: now,
      };
    } else {
      // Create new entry
      entry = {
        id: request.id || randomUUID(),
        type: request.type,
        content: request.content,
        metadata: request.metadata,
        createdAt: now,
        updatedAt: now,
      };
    }

    this.entries.set(entry.id, entry);
    this.saveToFile();

    return entry;
  }

  async get(id: string): Promise<MemoryEntry | undefined> {
    return this.entries.get(id);
  }

  async delete(id: string): Promise<boolean> {
    const deleted = this.entries.delete(id);
    if (deleted) {
      this.saveToFile();
    }
    return deleted;
  }

  async list(type?: string, limit?: number): Promise<MemoryEntry[]> {
    let entries = Array.from(this.entries.values());

    if (type) {
      entries = entries.filter((e) => e.type === type);
    }

    // Sort by update time
    entries.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    if (limit) {
      entries = entries.slice(0, limit);
    }

    return entries;
  }
}

/**
 * Get or create memory store instance
 */
let memoryStoreInstance: SQLiteMemoryStore | null = null;

function getMemoryStore(dbPath?: string): SQLiteMemoryStore {
  if (!memoryStoreInstance && dbPath) {
    memoryStoreInstance = new SQLiteMemoryStore(dbPath);
  }
  if (!memoryStoreInstance) {
    throw new QMCPError('Memory store not initialized', 'MEMORY_NOT_INITIALIZED');
  }
  return memoryStoreInstance;
}

/**
 * Create memory_search MCP tool
 */
export function createMemorySearchTool(): MCPTool {
  return {
    name: 'q/memory_search',
    description:
      'Search ReasoningBank memory for stored information. Supports text search with type filtering.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query text',
        },
        type: {
          type: 'string',
          description: 'Filter by memory entry type',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results (default: 10)',
        },
        threshold: {
          type: 'number',
          description: 'Similarity threshold for semantic search (0-1)',
        },
      },
      required: ['query'],
    },
    handler: async (input: unknown, context?: QToolContext): Promise<MemoryEntry[]> => {
      const params = input as MemorySearchQuery;

      if (!params.query) {
        throw new QMCPError('Search query is required', 'INVALID_INPUT');
      }

      const workingDir = context?.workingDirectory || process.cwd();
      const dbPath = resolve(workingDir, '.q-flow/memory.db');

      const store = getMemoryStore(dbPath);
      const results = await store.search(params);

      return results;
    },
  };
}

/**
 * Create memory_upsert MCP tool
 */
export function createMemoryUpsertTool(): MCPTool {
  return {
    name: 'q/memory_upsert',
    description:
      'Store or update information in ReasoningBank memory. Creates new entry if ID not provided, updates existing if ID matches.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Entry ID for updates (omit for new entries)',
        },
        type: {
          type: 'string',
          description: 'Entry type/category (e.g., "task", "decision", "knowledge")',
        },
        content: {
          type: 'string',
          description: 'Memory content',
        },
        metadata: {
          type: 'object',
          description: 'Additional metadata (JSON object)',
        },
      },
      required: ['type', 'content'],
    },
    handler: async (input: unknown, context?: QToolContext): Promise<MemoryEntry> => {
      const params = input as MemoryUpsertRequest;

      if (!params.type || !params.content) {
        throw new QMCPError('Type and content are required', 'INVALID_INPUT');
      }

      const workingDir = context?.workingDirectory || process.cwd();
      const dbPath = resolve(workingDir, '.q-flow/memory.db');

      const store = getMemoryStore(dbPath);
      const entry = await store.upsert(params);

      return entry;
    },
  };
}

/**
 * Create memory_list MCP tool (bonus)
 */
export function createMemoryListTool(): MCPTool {
  return {
    name: 'q/memory_list',
    description: 'List all memory entries with optional type filtering',
    inputSchema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          description: 'Filter by memory entry type',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of entries (default: 50)',
        },
      },
    },
    handler: async (input: unknown, context?: QToolContext): Promise<MemoryEntry[]> => {
      const params = (input || {}) as {
        type?: string;
        limit?: number;
      };

      const workingDir = context?.workingDirectory || process.cwd();
      const dbPath = resolve(workingDir, '.q-flow/memory.db');

      const store = getMemoryStore(dbPath);
      const entries = await store.list(params.type, params.limit || 50);

      return entries;
    },
  };
}
