/**
 * Mock Implementations for Testing
 * Mocks for Q MCP tools and dependencies
 */

import { QToolContext, RepoInfo, CodeSearchResult, MemoryEntry } from '../../types.js';

/**
 * Mock repository info response
 */
export function createMockRepoInfo(): RepoInfo {
  return {
    rootPath: '/mock/repo',
    currentBranch: 'main',
    remoteUrl: 'https://github.com/mock/repo.git',
    status: {
      modified: [],
      added: [],
      deleted: [],
      untracked: [],
    },
    recentCommits: [
      {
        hash: 'abc123',
        author: 'Test User',
        date: '2025-01-01',
        message: 'Initial commit',
      },
    ],
  };
}

/**
 * Mock code search results
 */
export function createMockSearchResults(count: number = 5): CodeSearchResult[] {
  return Array.from({ length: count }, (_, i) => ({
    file: `file${i}.ts`,
    line: i + 1,
    content: `export const value${i} = ${i};`,
  }));
}

/**
 * Mock memory entry
 */
export function createMockMemoryEntry(overrides: Partial<MemoryEntry> = {}): MemoryEntry {
  return {
    id: 'mock-id-123',
    type: 'task',
    content: 'Mock memory content',
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    ...overrides,
  };
}

/**
 * Mock tool context
 */
export function createMockContext(overrides: Partial<QToolContext> = {}): QToolContext {
  return {
    workingDirectory: '/mock/directory',
    ...overrides,
  };
}

/**
 * Mock Git command execution
 */
export class MockGitExecutor {
  private commands: Map<string, string> = new Map();

  setResponse(command: string, response: string): void {
    this.commands.set(command, response);
  }

  execute(command: string): string {
    const response = this.commands.get(command);
    if (!response) {
      throw new Error(`No mock response for command: ${command}`);
    }
    return response;
  }
}

/**
 * Mock file system for testing
 */
export class MockFileSystem {
  private files: Map<string, string> = new Map();

  writeFile(path: string, content: string): void {
    this.files.set(path, content);
  }

  readFile(path: string): string | undefined {
    return this.files.get(path);
  }

  exists(path: string): boolean {
    return this.files.has(path);
  }

  delete(path: string): void {
    this.files.delete(path);
  }

  clear(): void {
    this.files.clear();
  }

  listFiles(): string[] {
    return Array.from(this.files.keys());
  }
}

/**
 * Mock memory store for testing
 */
export class MockMemoryStore {
  private entries: Map<string, MemoryEntry> = new Map();

  async upsert(entry: Omit<MemoryEntry, 'id' | 'createdAt' | 'updatedAt'>): Promise<MemoryEntry> {
    const fullEntry: MemoryEntry = {
      ...entry,
      id: `mock-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.entries.set(fullEntry.id, fullEntry);
    return fullEntry;
  }

  async search(query: string): Promise<MemoryEntry[]> {
    return Array.from(this.entries.values()).filter(
      (entry) =>
        entry.content.toLowerCase().includes(query.toLowerCase()) ||
        entry.type.toLowerCase().includes(query.toLowerCase()),
    );
  }

  async list(): Promise<MemoryEntry[]> {
    return Array.from(this.entries.values());
  }

  clear(): void {
    this.entries.clear();
  }
}

/**
 * Create mock test data for performance testing
 */
export function createMockPerformanceData(size: number): Record<string, string> {
  const data: Record<string, string> = {};
  for (let i = 0; i < size; i++) {
    data[`file${i}.ts`] = `export const data${i} = ${i};\nfunction test() { return true; }`;
  }
  return data;
}
