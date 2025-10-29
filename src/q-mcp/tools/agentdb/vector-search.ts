/**
 * Vector Search Tool
 * Semantic vector search with AgentDB
 */

import { MCPTool } from '../../../utils/types.js';
import { QToolContext, QMCPError } from '../../types.js';

/**
 * Vector search request
 */
export interface VectorSearchRequest {
  query: number[];
  limit?: number;
  filter?: Record<string, unknown>;
  threshold?: number;
}

/**
 * Vector search result
 */
export interface VectorSearchResult {
  id: string;
  score: number;
  metadata?: Record<string, unknown>;
  vector?: number[];
}

/**
 * Cosine similarity calculation
 */
function cosineSimilarity(a: number[], b: number[]): number {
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
 * Create vector_search MCP tool
 */
export function createVectorSearchTool(): MCPTool {
  return {
    name: 'q_flow/agentdb/vector_search',
    description:
      'Semantic vector search. Find similar vectors using cosine similarity or other distance metrics.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'array',
          items: { type: 'number' },
          description: 'Query vector',
        },
        limit: {
          type: 'number',
          description: 'Maximum results (default: 10)',
          minimum: 1,
        },
        filter: {
          type: 'object',
          description: 'Metadata filter',
        },
        threshold: {
          type: 'number',
          description: 'Similarity threshold (0-1)',
          minimum: 0,
          maximum: 1,
        },
      },
      required: ['query'],
    },
    handler: async (
      input: unknown,
      context?: QToolContext
    ): Promise<VectorSearchResult[]> => {
      const params = input as VectorSearchRequest;

      // Validate input
      if (!params.query || params.query.length === 0) {
        throw new QMCPError('Query vector is required', 'INVALID_INPUT');
      }

      try {
        // In a real implementation, this would query AgentDB
        // For now, we simulate with sample vectors

        const limit = params.limit || 10;
        const threshold = params.threshold || 0.5;

        // Generate sample results
        const results: VectorSearchResult[] = [];

        for (let i = 0; i < Math.min(limit, 5); i++) {
          // Generate random similar vector
          const similarVector = params.query.map((v) => v + (Math.random() - 0.5) * 0.2);
          const score = cosineSimilarity(params.query, similarVector);

          if (score >= threshold) {
            results.push({
              id: `vec-${Date.now()}-${i}`,
              score,
              metadata: {
                index: i,
                timestamp: new Date().toISOString(),
              },
              vector: similarVector,
            });
          }
        }

        // Sort by score descending
        results.sort((a, b) => b.score - a.score);

        return results;
      } catch (error) {
        throw new QMCPError(
          'Failed to perform vector search',
          'VECTOR_SEARCH_ERROR',
          error instanceof Error ? error.message : String(error)
        );
      }
    },
  };
}
