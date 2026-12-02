import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DEFAULT_UI_CONFIG } from './ui-config';
import {
  deepMerge,
  loadUiConfig,
  setUiConfig,
  uiConfig,
  UI_CONFIG_STORAGE_KEY
} from '$lib/stores/system/ui-config.svelte';
import { getUpdateIntervals } from './intervals';
import { getStepSizeForAxis, getStepSizeDisplayText } from './jog-config';
import { COE_META_REQ_OPTS, COE_READ_REQ_OPTS, MOTION_REQ_OPTS } from '$lib/api/payloads';
import { visualizationConfig } from './visualization';
import { getInputStep, getUnitLabel, getDisplayDecimals } from './units-config';
import { getModelPartUrl } from '$lib/robo_models/parts/asset_loader';

describe('UI Config Architecture', () => {
  beforeEach(() => {
    setUiConfig(DEFAULT_UI_CONFIG);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('DEFAULT_UI_CONFIG', () => {
    it('has standard default polling intervals', () => {
      expect(DEFAULT_UI_CONFIG.polling.initialTracking).toBe(false);
      expect(DEFAULT_UI_CONFIG.polling.positionMs).toBe(200);
      expect(DEFAULT_UI_CONFIG.polling.positionDevMs).toBe(1000);
      expect(DEFAULT_UI_CONFIG.polling.statusTrackingMs).toBe(5000);
      expect(DEFAULT_UI_CONFIG.polling.statusStaleTimeoutMs).toBe(5500);
    });

    it('has standard visualization defaults', () => {
      expect(DEFAULT_UI_CONFIG.visualization.enableInterpolation).toBe(true);
      expect(DEFAULT_UI_CONFIG.visualization.useDraco).toBe(true);
    });

    it('has standard jog drawing defaults', () => {
      expect(DEFAULT_UI_CONFIG.jog.drawing.canvasWidth).toBe(400);
      expect(DEFAULT_UI_CONFIG.jog.drawing.canvasHeight).toBe(400);
      expect(DEFAULT_UI_CONFIG.jog.drawing.tiltAngle).toBe(15);
      expect(DEFAULT_UI_CONFIG.jog.drawing.axisLength).toBe(175);
      expect(DEFAULT_UI_CONFIG.jog.drawing.mode).toBe('projected3D');
      expect(DEFAULT_UI_CONFIG.jog.drawing.colors.x).toBe('#dc2626');
    });

    it('has standard command timeouts', () => {
      expect(DEFAULT_UI_CONFIG.commandTimeouts.defaultTimeoutMs).toBe(5000);
      expect(DEFAULT_UI_CONFIG.commandTimeouts.motion.waitTimeMs).toBe(100);
      expect(DEFAULT_UI_CONFIG.commandTimeouts.motion.maxAttempts).toBe(300);
      expect(DEFAULT_UI_CONFIG.commandTimeouts.ethercatReadTimeoutMs).toBe(10000);
    });
  });

  describe('deepMerge', () => {
    it('merges nested partial overrides without erasing unmentioned sibling fields', () => {
      const merged = deepMerge(DEFAULT_UI_CONFIG, {
        jog: {
          drawing: {
            canvasWidth: 500,
            tiltAngle: 20
          }
        }
      } as any);

      expect(merged.jog.drawing.canvasWidth).toBe(500);
      expect(merged.jog.drawing.tiltAngle).toBe(20);
      // Siblings preserved:
      expect(merged.jog.drawing.canvasHeight).toBe(400);
      expect(merged.jog.drawing.axisLength).toBe(175);
      expect(merged.jog.drawing.colors.x).toBe('#dc2626');
      expect(merged.polling.positionMs).toBe(200);
    });

    it('replaces array values completely when supplied', () => {
      const customPalette = ['#111', '#222'];
      const merged = deepMerge(DEFAULT_UI_CONFIG, {
        jog: {
          drawing: {
            axisPalette: customPalette
          }
        }
      } as any);

      expect(merged.jog.drawing.axisPalette).toEqual(customPalette);
    });

    it('ignores null or undefined fields in source', () => {
      const merged = deepMerge(DEFAULT_UI_CONFIG, {
        polling: {
          positionMs: undefined as any
        }
      } as any);

      expect(merged.polling.positionMs).toBe(200);
    });
  });

  describe('loadUiConfig', () => {
    it('successfully fetches and updates uiConfig store from mock fetch', async () => {
      const mockResponse = {
        polling: {
          positionMs: 150
        },
        jog: {
          drawing: {
            canvasWidth: 480,
            tiltAngle: 18
          }
        }
      };

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockResponse
      });

      await loadUiConfig(mockFetch as unknown as typeof fetch);

      expect(uiConfig.polling.positionMs).toBe(150);
      expect(uiConfig.jog.drawing.canvasWidth).toBe(480);
      expect(uiConfig.jog.drawing.tiltAngle).toBe(18);
      // Other values remain default
      expect(uiConfig.jog.drawing.canvasHeight).toBe(400);
      expect(uiConfig.commandTimeouts.defaultTimeoutMs).toBe(5000);
    });

    it('applies saved browser preferences over the static config', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ polling: { positionMs: 180 } })
      });
      const localStorageMock = {
        getItem: vi.fn().mockReturnValue(JSON.stringify({ polling: { positionMs: 125 } }))
      };
      vi.stubGlobal('localStorage', localStorageMock);

      await loadUiConfig(mockFetch as unknown as typeof fetch);

      expect(localStorageMock.getItem).toHaveBeenCalledWith(UI_CONFIG_STORAGE_KEY);
      expect(uiConfig.polling.positionMs).toBe(125);
      expect(uiConfig.polling.statusTrackingMs).toBe(DEFAULT_UI_CONFIG.polling.statusTrackingMs);
    });

    it('handles HTTP error responses gracefully by retaining defaults', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404
      });

      await loadUiConfig(mockFetch as unknown as typeof fetch);

      expect(uiConfig.polling.positionMs).toBe(200);
      expect(uiConfig.jog.drawing.canvasWidth).toBe(400);
    });

    it('handles network exceptions gracefully by retaining defaults', async () => {
      const mockFetch = vi.fn().mockRejectedValue(new Error('Network offline'));

      await loadUiConfig(mockFetch as unknown as typeof fetch);

      expect(uiConfig.polling.positionMs).toBe(200);
      expect(uiConfig.jog.drawing.canvasWidth).toBe(400);
    });
  });

  describe('Integrated consumers reflect uiConfig updates', () => {
    it('intervals reflect custom polling values', () => {
      setUiConfig({
        ...DEFAULT_UI_CONFIG,
        polling: {
          ...DEFAULT_UI_CONFIG.polling,
          positionDevMs: 777,
          statusTrackingMs: 3333
        }
      });

      const intervals = getUpdateIntervals();
      // Test mode uses positionDevMs
      expect(intervals.position).toBe(777);
      expect(intervals.statusTracking).toBe(3333);
    });

    it('jog step sizes reflect custom values', () => {
      setUiConfig({
        ...DEFAULT_UI_CONFIG,
        jog: {
          ...DEFAULT_UI_CONFIG.jog,
          stepSizes: {
            linear: { small: 2, medium: 20, large: 200 },
            angular: { small: 0.5, medium: 5, large: 45 }
          }
        }
      });

      expect(getStepSizeForAxis('small', true)).toBe(2);
      expect(getStepSizeForAxis('medium', false)).toBe(5);
      expect(getStepSizeDisplayText('large')).toBe('200mm/45°');
    });

    it('payloads timeout options dynamically reflect custom timeout values', () => {
      setUiConfig({
        ...DEFAULT_UI_CONFIG,
        commandTimeouts: {
          ...DEFAULT_UI_CONFIG.commandTimeouts,
          motion: { waitTimeMs: 250, maxAttempts: 500 },
          coeValue: { waitTimeMs: 30, maxAttempts: 15 },
          coeMeta: { waitTimeMs: 40, maxAttempts: 20 },
          ethercatReadTimeoutMs: 2500
        }
      });

      expect(MOTION_REQ_OPTS.waitTime).toBe(250);
      expect(MOTION_REQ_OPTS.maxAttempts).toBe(500);
      expect({ ...COE_READ_REQ_OPTS }).toEqual({
        waitTime: 30,
        maxAttempts: 15,
        timeout: 2500
      });
      expect({ ...COE_META_REQ_OPTS }).toEqual({
        waitTime: 40,
        maxAttempts: 20,
        timeout: 2500
      });
    });

    it('visualization interpolation dynamically reflects custom setting', () => {
      expect(visualizationConfig.enableInterpolation).toBe(true);

      setUiConfig({
        ...DEFAULT_UI_CONFIG,
        visualization: {
          ...DEFAULT_UI_CONFIG.visualization,
          enableInterpolation: false
        }
      });

      expect(visualizationConfig.enableInterpolation).toBe(false);
    });

    it('units display and steps reflect custom values', () => {
      setUiConfig({
        ...DEFAULT_UI_CONFIG,
        units: {
          linear: { precision: 0.5, decimals: 2, unit: 'cm' },
          angular: { precision: 1, decimals: 0, unit: 'rad' }
        }
      });

      expect(getInputStep(true)).toBe('0.5');
      expect(getUnitLabel(true)).toBe('cm');
      expect(getDisplayDecimals(true)).toBe(2);

      expect(getInputStep(false)).toBe('1');
      expect(getUnitLabel(false)).toBe('rad');
      expect(getDisplayDecimals(false)).toBe(0);
    });

    it('getModelPartUrl resolves _draco files based on useDraco configuration', () => {
      // Default: useDraco = true
      expect(uiConfig.visualization.useDraco).toBe(true);
      expect(getModelPartUrl('Adeeb-D1000Z', 'upper_plate')).toBe('/models/Adeeb-D1000Z/upper_plate_draco.glb');
      expect(getModelPartUrl('Adeeb-D1000Z', 'upper_plate_draco.glb')).toBe('/models/Adeeb-D1000Z/upper_plate_draco.glb');

      // Toggle useDraco = false
      setUiConfig({
        ...DEFAULT_UI_CONFIG,
        visualization: {
          ...DEFAULT_UI_CONFIG.visualization,
          useDraco: false
        }
      });

      expect(uiConfig.visualization.useDraco).toBe(false);
      expect(getModelPartUrl('Adeeb-D1000Z', 'upper_plate')).toBe('/models/Adeeb-D1000Z/upper_plate.glb');
      expect(getModelPartUrl('Adeeb-D1000Z', 'upper_plate_draco.glb')).toBe('/models/Adeeb-D1000Z/upper_plate.glb');

      // Explicit parameter override takes precedence
      expect(getModelPartUrl('Adeeb-D1000Z', 'upper_plate', true)).toBe('/models/Adeeb-D1000Z/upper_plate_draco.glb');
      expect(getModelPartUrl('Adeeb-D1000Z', 'upper_plate', false)).toBe('/models/Adeeb-D1000Z/upper_plate.glb');

      // Models without draco variants (e.g. ARC1000) stay standard
      expect(getModelPartUrl('ARC1000', 'upper_plate')).toBe('/models/ARC1000/upper_plate.glb');
    });
  });
});
