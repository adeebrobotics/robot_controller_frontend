/**
 * Syslog message types
 */
export type MessageType = 'info' | 'warning' | 'error' | 'success';

/**
 * Message source identifiers
 */
export type MessageSource = 'system' | 'api' | 'controller' | 'ui' | 'pyscript' | '3dsim';

/**
 * Core syslog message interface
 */
export interface SyslogMessage {
  id?: string;
  type: MessageType;
  message: string;
  time: Date;
  source: MessageSource;
}

/**
 * Utility function to create a syslog message
 */
export function createSyslogMessage(
  type: MessageType,
  message: string,
  source: MessageSource = 'system'
): SyslogMessage {
  return {
    type,
    message,
    time: new Date(),
    source
  };
}
