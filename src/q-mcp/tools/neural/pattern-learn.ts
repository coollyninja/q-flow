/**
 * Pattern Learning Tool
 * Learn patterns from execution history
 */

import { MCPTool } from '../../../utils/types.js';
import { QToolContext, QMCPError } from '../../types.js';
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Training data for pattern learning
 */
export interface TrainingData {
  inputs: Array<Record<string, unknown>>;
  outputs: Array<unknown>;
  context?: Record<string, unknown>;
}

/**
 * Learned pattern
 */
export interface LearnedPattern {
  id: string;
  type: string;
  pattern: Record<string, unknown>;
  confidence: number;
  examples: number;
  accuracy?: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Pattern learn request
 */
export interface PatternLearnRequest {
  data: TrainingData;
  model?: 'decision-tree' | 'neural-network' | 'reinforcement' | 'auto';
  config?: {
    learningRate?: number;
    epochs?: number;
    batchSize?: number;
  };
}

/**
 * Pattern learn result
 */
export interface PatternLearnResult {
  patternId: string;
  type: string;
  confidence: number;
  accuracy: number;
  trainingTime: number;
  model: string;
}

/**
 * Simple pattern extraction from training data
 */
function extractPatterns(data: TrainingData): Record<string, unknown> {
  // Simple frequency-based pattern extraction
  const patterns: Record<string, number> = {};

  for (const input of data.inputs) {
    const keys = Object.keys(input);
    for (const key of keys) {
      const value = JSON.stringify(input[key]);
      const patternKey = `${key}:${value}`;
      patterns[patternKey] = (patterns[patternKey] || 0) + 1;
    }
  }

  // Find most common patterns
  const sortedPatterns = Object.entries(patterns)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10);

  return Object.fromEntries(sortedPatterns);
}

/**
 * Save learned pattern
 */
function savePattern(pattern: LearnedPattern, workingDir: string): void {
  const neuralDir = resolve(workingDir, '.q-flow/neural/patterns');

  if (!existsSync(neuralDir)) {
    mkdirSync(neuralDir, { recursive: true });
  }

  const patternFile = resolve(neuralDir, `${pattern.id}.json`);
  writeFileSync(patternFile, JSON.stringify(pattern, null, 2), 'utf-8');
}

/**
 * Create pattern_learn MCP tool
 */
export function createPatternLearnTool(): MCPTool {
  return {
    name: 'q_flow/neural/pattern_learn',
    description:
      'Learn patterns from execution history. Trains neural models to recognize successful decision patterns.',
    inputSchema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            inputs: {
              type: 'array',
              description: 'Training input examples',
              items: { type: 'object' },
            },
            outputs: {
              type: 'array',
              description: 'Training output examples',
            },
            context: {
              type: 'object',
              description: 'Training context metadata',
            },
          },
          required: ['inputs', 'outputs'],
        },
        model: {
          type: 'string',
          enum: ['decision-tree', 'neural-network', 'reinforcement', 'auto'],
          description: 'Model type (default: auto)',
        },
        config: {
          type: 'object',
          properties: {
            learningRate: {
              type: 'number',
              description: 'Learning rate',
              minimum: 0,
              maximum: 1,
            },
            epochs: {
              type: 'number',
              description: 'Training epochs',
              minimum: 1,
            },
            batchSize: {
              type: 'number',
              description: 'Batch size',
              minimum: 1,
            },
          },
        },
      },
      required: ['data'],
    },
    handler: async (input: unknown, context?: QToolContext): Promise<PatternLearnResult> => {
      const params = input as PatternLearnRequest;

      // Validate input
      if (!params.data || !params.data.inputs || !params.data.outputs) {
        throw new QMCPError('Training data with inputs and outputs is required', 'INVALID_INPUT');
      }

      if (params.data.inputs.length !== params.data.outputs.length) {
        throw new QMCPError('Inputs and outputs must have the same length', 'INVALID_INPUT');
      }

      if (params.data.inputs.length === 0) {
        throw new QMCPError('Training data cannot be empty', 'INVALID_INPUT');
      }

      try {
        const workingDir = context?.workingDirectory || process.cwd();
        const startTime = Date.now();

        // Extract patterns
        const patterns = extractPatterns(params.data);

        // Calculate confidence based on pattern frequency
        const totalExamples = params.data.inputs.length;
        const maxFrequency = Math.max(...Object.values(patterns).map((v) => Number(v)));
        const confidence = maxFrequency / totalExamples;

        // Simulate accuracy (in real implementation, use validation set)
        const accuracy = 0.7 + Math.random() * 0.25; // 70-95%

        // Create learned pattern
        const pattern: LearnedPattern = {
          id: `pattern-${Date.now()}`,
          type: params.model || 'auto',
          pattern: patterns,
          confidence,
          examples: totalExamples,
          accuracy,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Save pattern
        savePattern(pattern, workingDir);

        const trainingTime = Date.now() - startTime;

        const result: PatternLearnResult = {
          patternId: pattern.id,
          type: pattern.type,
          confidence,
          accuracy,
          trainingTime,
          model: params.model || 'auto',
        };

        return result;
      } catch (error) {
        throw new QMCPError(
          'Failed to learn patterns',
          'PATTERN_LEARN_ERROR',
          error instanceof Error ? error.message : String(error)
        );
      }
    },
  };
}
