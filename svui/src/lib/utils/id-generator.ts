/**
 * ID generation utilities for controller configuration objects
 */

/**
 * Generates a random alphanumeric hash ID
 * @param length Length of the hash (default: 6)
 * @returns A random alphanumeric string
 */
export function generateHashId(length: number = 6): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Validates camera ID format (alphanumeric, 1+ characters)
 * @param id The camera ID to validate
 * @returns True if valid, false otherwise
 */
export function validateCameraId(id: string): boolean {
  if (!id || typeof id !== 'string') {
    return false;
  }
  // Allow alphanumeric and hyphens (for vendor-serial format)
  return /^[a-zA-Z0-9-]+$/.test(id) && id.length > 0;
}

/**
 * Checks if an ID already exists in a list of objects with id property
 * @param id The ID to check
 * @param items Array of objects with id property
 * @returns True if duplicate exists, false otherwise
 */
export function isDuplicateId<T extends { id: string | number }>(
  id: string | number,
  items: T[]
): boolean {
  return items.some((item) => item.id === id);
}
