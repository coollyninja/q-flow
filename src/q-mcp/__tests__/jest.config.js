/**
 * Jest Configuration for Q MCP Tests
 * Comprehensive test configuration for Q MCP server
 */

export default {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        useESM: true,
        tsconfig: {
          allowSyntheticDefaultImports: true,
          esModuleInterop: true,
        },
      },
    ],
  },
  collectCoverageFrom: [
    'src/q-mcp/**/*.{ts,js}',
    '!src/q-mcp/**/*.d.ts',
    '!src/q-mcp/**/__tests__/**',
    '!src/q-mcp/**/*.test.ts',
  ],
  coverageThreshold: {
    global: {
      branches: 75,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  testMatch: [
    '**/src/q-mcp/__tests__/**/*.test.ts',
    '**/src/q-mcp/__tests__/**/*.spec.ts',
  ],
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/build/',
  ],
  setupFilesAfterEnv: ['<rootDir>/src/q-mcp/__tests__/setup.ts'],
  testTimeout: 30000,
  maxWorkers: '50%',
  verbose: true,
  bail: false,
  forceExit: true,
  detectOpenHandles: false,
};
