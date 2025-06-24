/**
 * Simple toast notification system
 */
import { logger } from '$lib/utils/logger';

// Toast notification types
type ToastType = 'success' | 'error' | 'info' | 'warning';

// Toast notification interface
interface ToastOptions {
  title?: string;
  description?: string;
  duration?: number;
}

// Default options
const defaultOptions: ToastOptions = {
  duration: 3000
};

/**
 * Show a toast notification
 * This is a simple implementation that logs messages and can be expanded later
 * with a proper UI component
 */
function showToast(type: ToastType, message: string, options: ToastOptions = {}) {
  const opts = { ...defaultOptions, ...options };
  
  // Log the message based on type
  switch (type) {
    case 'error':
      logger.error(message);
      console.error(message);
      break;
    case 'warning':
      logger.warn(message);
      console.warn(message);
      break;
    case 'success':
      logger.info(message);
      console.log('%c✓ ' + message, 'color: green');
      break;
    case 'info':
    default:
      logger.info(message);
      console.info(message);
      break;
  }
  
  // In a real implementation, this would display a UI toast
  // For now, we just log to console
}

// Export toast functions
export const toast = {
  success: (message: string, options?: ToastOptions) => showToast('success', message, options),
  error: (message: string, options?: ToastOptions) => showToast('error', message, options),
  warning: (message: string, options?: ToastOptions) => showToast('warning', message, options),
  info: (message: string, options?: ToastOptions) => showToast('info', message, options)
};
