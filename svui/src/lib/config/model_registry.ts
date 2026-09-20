/**
 * Model Registry
 * 
 * Provides canonical model IDs and aliases for resolving model names
 * from configuration files. This allows the config layer to validate
 * model names without depending on the viz/loader layer.
 */

// Canonical model IDs
export type RobotModelType = 'Adeeb-D1000Z' | 'KUKA-LBR-iiwa-14-R820';

// Model name aliases for config file flexibility
const MODEL_ALIASES: Record<string, RobotModelType> = {
  'Adeeb-D1000Z': 'Adeeb-D1000Z',
  'adeeb-d1000z': 'Adeeb-D1000Z',
  'D1000Z': 'Adeeb-D1000Z',
  'd1000z': 'Adeeb-D1000Z',
  'KUKA-LBR-iiwa-14-R820': 'KUKA-LBR-iiwa-14-R820',
  'kuka-lbr-iiwa-14-r820': 'KUKA-LBR-iiwa-14-R820',
  'KUKA': 'KUKA-LBR-iiwa-14-R820',
  'kuka': 'KUKA-LBR-iiwa-14-R820',
};

/**
 * Normalize a model name to its canonical ID
 * Returns null if the model name is not recognized
 */
export function normalizeModelId(name: string): RobotModelType | null {
  if (!name) return null;
  return MODEL_ALIASES[name] || null;
}

/**
 * Check if a model name is recognized
 */
export function isKnownModelId(name: string): boolean {
  return normalizeModelId(name) !== null;
}

/**
 * List of all supported model IDs
 */
export const SUPPORTED_ROBOT_MODELS: RobotModelType[] = [
  'Adeeb-D1000Z',
  'KUKA-LBR-iiwa-14-R820'
];
