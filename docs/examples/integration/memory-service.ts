/**
 * Q Flow Memory Service
 *
 * Hybrid memory system with vector search (semantic) and relational storage (exact)
 * for maintaining project context, decisions, and artifacts across flow executions.
 */

import { Pool, PoolClient } from 'pg';
import * as crypto from 'crypto';

// Types
interface MemoryItem {
  id: string;
  namespace: string;
  text: string;
  vector?: number[];
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

interface SearchOptions {
  namespace?: string | string[];
  tags?: string[];
  recency?: string; // e.g., "30d", "7d"
  topK?: number;
  threshold?: number;
}

interface MemoryContext {
  items: MemoryItem[];
  totalCount: number;
  relevanceScores?: number[];
}

/**
 * Vector operations (using simple cosine similarity)
 * In production, integrate with FAISS, Qdrant, or Pinecone
 */
class VectorStore {
  private embeddings: Map<string, number[]>;

  constructor() {
    this.embeddings = new Map();
  }

  /**
   * Store vector embedding
   */
  async store(id: string, vector: number[]): Promise<void> {
    this.embeddings.set(id, vector);
  }

  /**
   * Search similar vectors
   */
  async search(
    queryVector: number[],
    topK: number = 10,
    threshold: number = 0.7
  ): Promise<Array<{ id: string; score: number }>> {
    const results: Array<{ id: string; score: number }> = [];

    for (const [id, vector] of this.embeddings.entries()) {
      const similarity = this.cosineSimilarity(queryVector, vector);

      if (similarity >= threshold) {
        results.push({ id, score: similarity });
      }
    }

    // Sort by score descending
    results.sort((a, b) => b.score - a.score);

    return results.slice(0, topK);
  }

  /**
   * Cosine similarity between two vectors
   */
  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Vectors must have same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Delete vector
   */
  async delete(id: string): Promise<void> {
    this.embeddings.delete(id);
  }
}

/**
 * Memory Service - Main interface for memory operations
 */
export class MemoryService {
  private db: Pool;
  private vectorStore: VectorStore;

  constructor(databaseUrl: string) {
    this.db = new Pool({ connectionString: databaseUrl });
    this.vectorStore = new VectorStore();
    this.initialize();
  }

  /**
   * Initialize database schema
   */
  private async initialize(): Promise<void> {
    const client = await this.db.connect();

    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS memory_items (
          id VARCHAR(255) PRIMARY KEY,
          namespace VARCHAR(255) NOT NULL,
          text TEXT NOT NULL,
          metadata JSONB DEFAULT '{}',
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_memory_namespace ON memory_items(namespace);
        CREATE INDEX IF NOT EXISTS idx_memory_created_at ON memory_items(created_at);
        CREATE INDEX IF NOT EXISTS idx_memory_metadata ON memory_items USING GIN(metadata);
      `);
    } finally {
      client.release();
    }
  }

  /**
   * Write memory item
   */
  async write(
    namespace: string,
    text: string,
    metadata: Record<string, any> = {},
    vectorize: boolean = true
  ): Promise<string> {
    const id = this.generateId();
    const client = await this.db.connect();

    try {
      // Store in relational DB
      await client.query(
        `INSERT INTO memory_items (id, namespace, text, metadata, created_at, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), NOW())`,
        [id, namespace, text, JSON.stringify(metadata)]
      );

      // Generate and store vector embedding if requested
      if (vectorize) {
        const vector = await this.generateEmbedding(text);
        await this.vectorStore.store(id, vector);
      }

      return id;
    } finally {
      client.release();
    }
  }

  /**
   * Read memory item by ID
   */
  async read(id: string): Promise<MemoryItem | null> {
    const client = await this.db.connect();

    try {
      const result = await client.query(
        'SELECT * FROM memory_items WHERE id = $1',
        [id]
      );

      if (result.rows.length === 0) {
        return null;
      }

      return this.mapRowToMemoryItem(result.rows[0]);
    } finally {
      client.release();
    }
  }

  /**
   * Search memory with filters
   */
  async search(query: string, options: SearchOptions = {}): Promise<MemoryContext> {
    const {
      namespace,
      tags,
      recency,
      topK = 10,
      threshold = 0.7,
    } = options;

    // Generate query vector for semantic search
    const queryVector = await this.generateEmbedding(query);

    // Search vector store
    const vectorResults = await this.vectorStore.search(queryVector, topK * 2, threshold);
    const ids = vectorResults.map((r) => r.id);

    if (ids.length === 0) {
      return { items: [], totalCount: 0 };
    }

    // Fetch full items from DB with filters
    const client = await this.db.connect();

    try {
      let sql = 'SELECT * FROM memory_items WHERE id = ANY($1)';
      const params: any[] = [ids];
      let paramIndex = 2;

      // Apply namespace filter
      if (namespace) {
        if (Array.isArray(namespace)) {
          sql += ` AND namespace = ANY($${paramIndex})`;
          params.push(namespace);
        } else {
          sql += ` AND namespace = $${paramIndex}`;
          params.push(namespace);
        }
        paramIndex++;
      }

      // Apply tags filter
      if (tags && tags.length > 0) {
        sql += ` AND metadata @> $${paramIndex}`;
        params.push(JSON.stringify({ tags }));
        paramIndex++;
      }

      // Apply recency filter
      if (recency) {
        const duration = this.parseRecency(recency);
        sql += ` AND created_at >= NOW() - INTERVAL '${duration}'`;
      }

      sql += ' ORDER BY updated_at DESC LIMIT $' + paramIndex;
      params.push(topK);

      const result = await client.query(sql, params);

      const items = result.rows.map(this.mapRowToMemoryItem);
      const relevanceScores = items.map((item) => {
        const vectorResult = vectorResults.find((r) => r.id === item.id);
        return vectorResult?.score || 0;
      });

      return {
        items,
        totalCount: items.length,
        relevanceScores,
      };
    } finally {
      client.release();
    }
  }

  /**
   * List items by namespace
   */
  async listByNamespace(
    namespace: string,
    limit: number = 100
  ): Promise<MemoryItem[]> {
    const client = await this.db.connect();

    try {
      const result = await client.query(
        'SELECT * FROM memory_items WHERE namespace = $1 ORDER BY created_at DESC LIMIT $2',
        [namespace, limit]
      );

      return result.rows.map(this.mapRowToMemoryItem);
    } finally {
      client.release();
    }
  }

  /**
   * Update memory item
   */
  async update(
    id: string,
    updates: Partial<Pick<MemoryItem, 'text' | 'metadata'>>
  ): Promise<void> {
    const client = await this.db.connect();

    try {
      const setClauses: string[] = [];
      const params: any[] = [];
      let paramIndex = 1;

      if (updates.text !== undefined) {
        setClauses.push(`text = $${paramIndex}`);
        params.push(updates.text);
        paramIndex++;

        // Update vector embedding
        const vector = await this.generateEmbedding(updates.text);
        await this.vectorStore.store(id, vector);
      }

      if (updates.metadata !== undefined) {
        setClauses.push(`metadata = $${paramIndex}`);
        params.push(JSON.stringify(updates.metadata));
        paramIndex++;
      }

      setClauses.push(`updated_at = NOW()`);

      params.push(id);

      await client.query(
        `UPDATE memory_items SET ${setClauses.join(', ')} WHERE id = $${paramIndex}`,
        params
      );
    } finally {
      client.release();
    }
  }

  /**
   * Delete memory item
   */
  async delete(id: string): Promise<void> {
    const client = await this.db.connect();

    try {
      await client.query('DELETE FROM memory_items WHERE id = $1', [id]);
      await this.vectorStore.delete(id);
    } finally {
      client.release();
    }
  }

  /**
   * Delete items by namespace
   */
  async deleteNamespace(namespace: string): Promise<number> {
    const client = await this.db.connect();

    try {
      // Get IDs first
      const result = await client.query(
        'SELECT id FROM memory_items WHERE namespace = $1',
        [namespace]
      );

      const ids = result.rows.map((row) => row.id);

      // Delete from vector store
      for (const id of ids) {
        await this.vectorStore.delete(id);
      }

      // Delete from DB
      const deleteResult = await client.query(
        'DELETE FROM memory_items WHERE namespace = $1',
        [namespace]
      );

      return deleteResult.rowCount || 0;
    } finally {
      client.release();
    }
  }

  /**
   * Get context for agents
   */
  async getContext(options: SearchOptions): Promise<string> {
    const { namespace, tags, recency, topK = 5 } = options;

    const client = await this.db.connect();

    try {
      let sql = 'SELECT text, metadata, created_at FROM memory_items WHERE 1=1';
      const params: any[] = [];
      let paramIndex = 1;

      if (namespace) {
        if (Array.isArray(namespace)) {
          sql += ` AND namespace = ANY($${paramIndex})`;
          params.push(namespace);
        } else {
          sql += ` AND namespace = $${paramIndex}`;
          params.push(namespace);
        }
        paramIndex++;
      }

      if (tags && tags.length > 0) {
        sql += ` AND metadata @> $${paramIndex}`;
        params.push(JSON.stringify({ tags }));
        paramIndex++;
      }

      if (recency) {
        const duration = this.parseRecency(recency);
        sql += ` AND created_at >= NOW() - INTERVAL '${duration}'`;
      }

      sql += ` ORDER BY created_at DESC LIMIT $${paramIndex}`;
      params.push(topK);

      const result = await client.query(sql, params);

      // Format as context string
      return result.rows
        .map((row, idx) => {
          const date = new Date(row.created_at).toISOString().split('T')[0];
          return `[${idx + 1}] (${date}): ${row.text}`;
        })
        .join('\n\n');
    } finally {
      client.release();
    }
  }

  /**
   * Generate embedding vector (placeholder)
   * In production, use OpenAI embeddings, Amazon Bedrock, or similar
   */
  private async generateEmbedding(text: string): Promise<number[]> {
    // Simple hash-based pseudo-embedding for demonstration
    // In production, use a real embedding model
    const hash = crypto.createHash('sha256').update(text).digest();
    const vector: number[] = [];

    for (let i = 0; i < 128; i++) {
      vector.push((hash[i % hash.length] / 255) * 2 - 1);
    }

    return vector;
  }

  /**
   * Parse recency string (e.g., "30d", "7d", "2h")
   */
  private parseRecency(recency: string): string {
    const match = recency.match(/^(\d+)([dhm])$/);
    if (!match) {
      throw new Error(`Invalid recency format: ${recency}`);
    }

    const [, amount, unit] = match;
    const units = { d: 'days', h: 'hours', m: 'minutes' };

    return `${amount} ${units[unit as keyof typeof units]}`;
  }

  /**
   * Map database row to MemoryItem
   */
  private mapRowToMemoryItem(row: any): MemoryItem {
    return {
      id: row.id,
      namespace: row.namespace,
      text: row.text,
      metadata: row.metadata || {},
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `mem_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  /**
   * Close database connection
   */
  async close(): Promise<void> {
    await this.db.end();
  }
}

// Example usage
export async function example() {
  const memory = new MemoryService('postgresql://localhost:5432/qflow');

  // Write memory
  const id = await memory.write(
    'planning',
    'Decision: Use tiered pricing model instead of flat rate',
    { tags: ['decision', 'pricing'], source: 'plan-node' }
  );

  console.log('Memory ID:', id);

  // Search memory
  const results = await memory.search('pricing decisions', {
    namespace: 'planning',
    tags: ['decision'],
    topK: 5,
  });

  console.log('Search results:', results);

  // Get context for agent
  const context = await memory.getContext({
    namespace: ['planning', 'implementation'],
    recency: '30d',
    topK: 10,
  });

  console.log('Agent context:', context);

  await memory.close();
}
