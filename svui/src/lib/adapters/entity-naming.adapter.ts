import { CfgType } from '$lib/types/controller.types';

export type ControllerCollectionKey =
  | 'axes'
  | 'groups'
  | 'cameras'
  | 'conveyors'
  | 'containers'
  | 'parts'
  | 'cycles';

export type ControllerConfigKey = ControllerCollectionKey | 'ethernet' | 'ethercat';

export interface EntityMetadata {
  type: CfgType;
  schemaKey: ControllerConfigKey;
  singular: string;
  plural: string;
  icon: string;
  isArray: boolean;
}

export const ENTITY_METADATA: Record<CfgType, EntityMetadata> = {
  [CfgType.AXIS]: {
    type: CfgType.AXIS,
    schemaKey: 'axes',
    singular: 'Axis',
    plural: 'Axes',
    icon: '↔️',
    isArray: true
  },
  [CfgType.GROUP]: {
    type: CfgType.GROUP,
    schemaKey: 'groups',
    singular: 'Group',
    plural: 'Groups',
    icon: '🤖',
    isArray: true
  },
  [CfgType.CAMERA]: {
    type: CfgType.CAMERA,
    schemaKey: 'cameras',
    singular: 'Camera',
    plural: 'Cameras',
    icon: '📷',
    isArray: true
  },
  [CfgType.CONVEYOR]: {
    type: CfgType.CONVEYOR,
    schemaKey: 'conveyors',
    singular: 'Conveyor',
    plural: 'Conveyors',
    icon: '➡️',
    isArray: true
  },
  [CfgType.CONTAINER]: {
    type: CfgType.CONTAINER,
    schemaKey: 'containers',
    singular: 'Container',
    plural: 'Containers',
    icon: '🧱',
    isArray: true
  },
  [CfgType.PART]: {
    type: CfgType.PART,
    schemaKey: 'parts',
    singular: 'Part',
    plural: 'Parts',
    icon: '📦',
    isArray: true
  },
  [CfgType.CYCLE]: {
    type: CfgType.CYCLE,
    schemaKey: 'cycles',
    singular: 'Cycle',
    plural: 'Cycles',
    icon: '🔁',
    isArray: true
  },
  [CfgType.ETHERCAT]: {
    type: CfgType.ETHERCAT,
    schemaKey: 'ethercat',
    singular: 'EtherCAT',
    plural: 'EtherCAT',
    icon: '⚡',
    isArray: false
  },
  [CfgType.ETHERNET]: {
    type: CfgType.ETHERNET,
    schemaKey: 'ethernet',
    singular: 'Ethernet',
    plural: 'Ethernet',
    icon: '🖧',
    isArray: false
  },
  [CfgType.CONTROLLER]: {
    type: CfgType.CONTROLLER,
    schemaKey: 'ethernet', // Controller is top-level root
    singular: 'Controller',
    plural: 'Controllers',
    icon: '🎛️',
    isArray: false
  },
  [CfgType.Delta]: {
    type: CfgType.Delta,
    schemaKey: 'groups',
    singular: 'Delta Robot',
    plural: 'Delta Robots',
    icon: '🔺',
    isArray: false
  },
  [CfgType.Gantry]: {
    type: CfgType.Gantry,
    schemaKey: 'groups',
    singular: 'Gantry Robot',
    plural: 'Gantry Robots',
    icon: '🏗️',
    isArray: false
  },
  [CfgType.SerialDH]: {
    type: CfgType.SerialDH,
    schemaKey: 'groups',
    singular: 'Serial DH Robot',
    plural: 'Serial DH Robots',
    icon: '🦾',
    isArray: false
  }
};

// Aliases lookup map for robust normalization (handles legacy or plural inputs)
const ALIAS_LOOKUP: Record<string, CfgType> = {
  // Singular
  axis: CfgType.AXIS,
  group: CfgType.GROUP,
  camera: CfgType.CAMERA,
  conveyor: CfgType.CONVEYOR,
  container: CfgType.CONTAINER,
  part: CfgType.PART,
  cycle: CfgType.CYCLE,
  ethercat: CfgType.ETHERCAT,
  ethernet: CfgType.ETHERNET,
  controller: CfgType.CONTROLLER,

  // Plural / schema keys
  axes: CfgType.AXIS,
  axiss: CfgType.AXIS,
  groups: CfgType.GROUP,
  cameras: CfgType.CAMERA,
  conveyors: CfgType.CONVEYOR,
  containers: CfgType.CONTAINER,
  parts: CfgType.PART,
  cycles: CfgType.CYCLE,

  // Uppercase enum values
  AXIS: CfgType.AXIS,
  GROUP: CfgType.GROUP,
  CAMERA: CfgType.CAMERA,
  CONVEYOR: CfgType.CONVEYOR,
  CONTAINER: CfgType.CONTAINER,
  PART: CfgType.PART,
  CYCLE: CfgType.CYCLE,
  ETHERCAT: CfgType.ETHERCAT,
  ETHERNET: CfgType.ETHERNET,
  CONTROLLER: CfgType.CONTROLLER
};

/**
 * Resolves any string or CfgType to its canonical CfgType enum.
 */
export function toCfgType(input: CfgType | string): CfgType | undefined {
  if (input in ENTITY_METADATA) {
    return input as CfgType;
  }
  const normalized = String(input).toLowerCase();
  return ALIAS_LOOKUP[normalized] || ALIAS_LOOKUP[input];
}

/**
 * Resolves an entity type or alias to its canonical Controller schema key (e.g. 'axis' -> 'axes').
 */
export function toSchemaKey(input: CfgType | string): ControllerConfigKey {
  const cfgType = toCfgType(input);
  if (cfgType && ENTITY_METADATA[cfgType]) {
    return ENTITY_METADATA[cfgType].schemaKey;
  }
  // If already a schema key, pass through
  return input as ControllerConfigKey;
}

/**
 * Gets human-readable singular display name (e.g. 'axes' -> 'Axis').
 */
export function toSingularName(input: CfgType | string): string {
  const cfgType = toCfgType(input);
  if (cfgType && ENTITY_METADATA[cfgType]) {
    return ENTITY_METADATA[cfgType].singular;
  }
  const str = String(input);
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Gets human-readable plural display name (e.g. 'axis' -> 'Axes').
 */
export function toPluralName(input: CfgType | string): string {
  const cfgType = toCfgType(input);
  if (cfgType && ENTITY_METADATA[cfgType]) {
    return ENTITY_METADATA[cfgType].plural;
  }
  const str = String(input);
  return str.endsWith('s') ? str : `${str}s`;
}

/**
 * Gets full metadata for an entity type.
 */
export function getEntityMetadata(input: CfgType | string): EntityMetadata | undefined {
  const cfgType = toCfgType(input);
  return cfgType ? ENTITY_METADATA[cfgType] : undefined;
}
