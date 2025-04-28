import { console } from '$lib/stores/console';
import { consoleLogger } from '$lib/utils/console-logger';

/**
 * Example usage of the console store
 */
function testConsoleStore() {
  // Example: Adding messages directly to the console with sources
  console.log('info', 'System initialized', 'system');
  console.log('success', 'Connected to robot controller', 'api');
  console.log('error', 'Failed to execute command', 'pyscript');
  console.log('warning', 'Battery level low', 'controller');
  
  // Get current count
  const count = console.getCount();
  console.log('info', `Console has ${count} messages`, 'system');
  
  // Example: Using the console logger utility with different sources
  consoleLogger.info('Using console logger utility', 'system');
  consoleLogger.success('Operation completed successfully', 'api');
  consoleLogger.error('Something went wrong', 'pyscript');
  consoleLogger.warn('This is a warning', '3dsim');
  
  // Clear the console
  // console.clear();
}

/**
 * Example of subscribing to the console store
 */
function subscribeExample() {
  // Subscribe to the store
  const unsubscribe = console.subscribe(messages => {
    console.log('info', `Console has ${messages.length} messages`, 'system');
  });
  
  // Later, unsubscribe when done
  // unsubscribe();
}

// Example of API usage from other components/services
export function apiExampleUsage() {
  // When API connects
  consoleLogger.info('API connected to robot controller', 'api');
  
  // When API sends a command
  consoleLogger.log('command', '> move(10, 20, 30)', 'api');
  
  // When API gets a response
  consoleLogger.success('Command executed successfully', 'api');
  
  // When API encounters an error
  consoleLogger.error('Error: Connection timeout', 'api');
}

// Examples for different sources
export function differentSourcesExample() {
  // Python script execution
  consoleLogger.info('Script started execution', 'pyscript');
  consoleLogger.success('Script completed successfully', 'pyscript');
  
  // 3D simulation
  consoleLogger.info('Simulation initialized', '3dsim');
  consoleLogger.warn('Collision detected', '3dsim');
  
  // Robot controller
  consoleLogger.info('Controller connected', 'controller');
  consoleLogger.error('Motor overheated', 'controller');
  
  // User commands
  consoleLogger.log('command', '> help', 'user');
}

// TODO: Add actual test cases using a testing framework (Jest, Vitest, etc.)
describe('Console Store', () => {
  // Example test setup - replace with actual test framework
  test('should add messages to the store', () => {
    // Test implementation would go here
  });
  
  test('should clear all messages', () => {
    // Test implementation would go here
  });
});

// Note: These test examples are placeholders
// Actual tests would use the testing framework's assertions
function test(name, fn) {
  console.log(`Test: ${name}`);
  try {
    fn();
  } catch (e) {
    console.error(`Test failed: ${e.message}`);
  }
}

function describe(suite, fn) {
  console.log(`Test Suite: ${suite}`);
  fn();
} 