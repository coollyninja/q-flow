/**
 * Jest Test Setup
 * Global setup for Q MCP tests
 */

// Increase timeout for integration tests
jest.setTimeout(30000);

// Setup global test utilities
global.beforeAll(() => {
  // Global setup
});

global.afterAll(() => {
  // Global cleanup
});

// Suppress console output during tests (optional)
if (process.env.SILENT_TESTS === 'true') {
  global.console = {
    ...console,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
}
