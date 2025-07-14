// Controller store utilities
// Controller store utilities
import { logger } from '$lib/utils/logger';
import type { ErrorDetails } from './types';
import { isEqual as lodashIsEqual, cloneDeep as lodashCloneDeep } from 'lodash-es';

/**
 * Helper function to parse validation errors
 */
export function parseValidationError(error: Error): { field?: string; expected?: string; message: string } {
  const message = error.message;
  
  // Extract field name and expected type from validation error
  if (message.includes('Expected')) {
    const match = message.match(/Expected ([a-zA-Z_\d]+) to be ([a-zA-Z ]+)/);
    if (match) {
      return {
        field: match[1],
        expected: match[2],
        message: message
      };
    }
  }
  
  // Extract field details from other validation errors
  if (message.includes('must be')) {
    const match = message.match(/([a-zA-Z_\d\[\]]+) must be ([a-zA-Z ]+)/);
    if (match) {
      return {
        field: match[1],
        expected: match[2],
        message: message
      };
    }
  }
  
  return { message };
}

/**
 * Helper function to check if two objects are deeply equal
 */
export function isEqual(obj1: any, obj2: any): boolean {
  return lodashIsEqual(obj1, obj2);
}

/**
 * Helper function to create error details object
 */
export function createErrorDetails(error: unknown, errorType: ErrorDetails['type'] = 'unknown'): ErrorDetails {
  const errorMessage = error instanceof Error ? error.message : String(error);
  
  let errorDetails: ErrorDetails = {
    type: errorType,
    message: errorMessage
  };
  
  if (error instanceof Error) {
    if (errorMessage.includes('ValidationError')) {
      errorDetails = {
        type: 'validation',
        ...parseValidationError(error),
        message: errorMessage
      };
    } else if (errorMessage.includes('NetworkError') || errorMessage.includes('Failed to fetch')) {
      errorDetails = {
        type: 'network',
        message: 'Unable to connect to the server'
      };
    } else if (errorMessage.includes('SyntaxError') || errorMessage.includes('Unexpected token')) {
      errorDetails = {
        type: 'parse',
        message: 'Server returned invalid JSON data'
      };
    }
  }
  
  return errorDetails;
}

/**
 * Deep clone an object
 */
export function deepClone<T>(obj: T): T {
  return lodashCloneDeep(obj);
}

logger.debug('Controller utils module loaded');
