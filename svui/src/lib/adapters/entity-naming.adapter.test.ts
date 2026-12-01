import { describe, it, expect } from 'vitest';
import { CfgType } from '$lib/types/config.types';
import {
  toCfgType,
  toSchemaKey,
  toSingularName,
  toPluralName,
  getEntityMetadata
} from './entity-naming.adapter';

describe('Entity Naming Adapter', () => {
  it('converts CfgType and string aliases to canonical CfgType', () => {
    expect(toCfgType(CfgType.AXIS)).toBe(CfgType.AXIS);
    expect(toCfgType('axis')).toBe(CfgType.AXIS);
    expect(toCfgType('axes')).toBe(CfgType.AXIS);
    expect(toCfgType('axiss')).toBe(CfgType.AXIS);
    expect(toCfgType('AXIS')).toBe(CfgType.AXIS);
    expect(toCfgType('camera')).toBe(CfgType.CAMERA);
    expect(toCfgType('cameras')).toBe(CfgType.CAMERA);
  });

  it('resolves entity types to correct Config schema keys', () => {
    expect(toSchemaKey(CfgType.AXIS)).toBe('axes');
    expect(toSchemaKey('axis')).toBe('axes');
    expect(toSchemaKey('axiss')).toBe('axes');
    expect(toSchemaKey('axes')).toBe('axes');

    expect(toSchemaKey(CfgType.GROUP)).toBe('groups');
    expect(toSchemaKey('group')).toBe('groups');
    expect(toSchemaKey(CfgType.CAMERA)).toBe('cameras');
    expect(toSchemaKey('camera')).toBe('cameras');
    expect(toSchemaKey(CfgType.CONVEYOR)).toBe('conveyors');
    expect(toSchemaKey(CfgType.CONTAINER)).toBe('containers');
    expect(toSchemaKey(CfgType.PART)).toBe('parts');
    expect(toSchemaKey(CfgType.CYCLE)).toBe('cycles');
    expect(toSchemaKey(CfgType.ETHERNET)).toBe('ethernet');
    expect(toSchemaKey(CfgType.ETHERCAT)).toBe('ethercat');
    expect(toSchemaKey(CfgType.CONFIG)).toBe('config');
    expect(toSchemaKey('config')).toBe('config');
  });

  it('resolves correct human-readable singular names', () => {
    expect(toSingularName(CfgType.AXIS)).toBe('Axis');
    expect(toSingularName('axes')).toBe('Axis');
    expect(toSingularName('axis')).toBe('Axis');
    expect(toSingularName(CfgType.CAMERA)).toBe('Camera');
    expect(toSingularName(CfgType.ETHERCAT)).toBe('EtherCAT');
  });

  it('resolves correct human-readable plural names without broken string concatenation', () => {
    expect(toPluralName(CfgType.AXIS)).toBe('Axes');
    expect(toPluralName('axis')).toBe('Axes');
    expect(toPluralName('axiss')).toBe('Axes');
    expect(toPluralName(CfgType.CAMERA)).toBe('Cameras');
    expect(toPluralName(CfgType.GROUP)).toBe('Groups');
    expect(toPluralName(CfgType.CONVEYOR)).toBe('Conveyors');
  });

  it('provides complete metadata for UI sections', () => {
    const meta = getEntityMetadata(CfgType.AXIS);
    expect(meta).toBeDefined();
    expect(meta?.schemaKey).toBe('axes');
    expect(meta?.singular).toBe('Axis');
    expect(meta?.plural).toBe('Axes');
    expect(meta?.icon).toBe('↔️');
    expect(meta?.isArray).toBe(true);
  });

  it('safely handles store canRemoveComponent calls with collection keys', async () => {
    const { config } = await import('$lib/stores/controller/config.svelte');
    await config.loadDefaultConfig();

    // canRemoveComponent accepts ConfigCollectionKey values
    const r1 = config.canRemoveComponent('axes');
    const r2 = config.canRemoveComponent('cameras');
    const r3 = config.canRemoveComponent('groups');

    expect(r1.reason ?? '').not.toContain('does not exist in configuration');
    expect(r2.reason ?? '').not.toContain('does not exist in configuration');
    expect(r3.reason ?? '').not.toContain('does not exist in configuration');
  }, 30000);
});
