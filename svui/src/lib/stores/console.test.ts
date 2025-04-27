import { console } from './console';
import { consoleLogger } from '../utils/console-logger';

/**
 * Example usage of the console store
 */
function testConsoleStore() {
  // Example: Adding messages directly to the console
  console.log('info', 'System initialized');
  console.log('success', 'Connected to robot controller');
  console.log('error', 'Failed to execute command');
  console.log('warning', 'Battery level low');
  
  // Get current count
  const count = console.getCount();
  console.log('info', `Console has ${count} messages`);
  
  // Example: Using the console logger utility
  consoleLogger.info('Using console logger utility');
  consoleLogger.success('Operation completed successfully');
  consoleLogger.error('Something went wrong');
  consoleLogger.warn('This is a warning');
  
  // Clear the console
  // console.clear();
}

// In a real application, this would be executed by application code
// This is just a demonstration
// testConsoleStore();

/**
 * Example of subscribing to the console store
 */
function subscribeExample() {
  // Subscribe to the store
  const unsubscribe = console.subscribe(messages => {
    console.log('info', `Console has ${messages.length} messages`);
  });
  
  // Later, unsubscribe when done
  // unsubscribe();
}

// Example of API usage from other components/services
export function apiExampleUsage() {
  // When API connects
  consoleLogger.info('API connected to robot controller');
  
  // When API sends a command
  consoleLogger.log('command', '> move(10, 20, 30)');
  
  // When API gets a response
  consoleLogger.success('Command executed successfully');
  
  // When API encounters an error
  consoleLogger.error('Error: Connection timeout');
} 