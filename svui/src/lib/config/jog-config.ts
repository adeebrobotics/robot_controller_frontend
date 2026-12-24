import type { JogPanelState, StepSizeConfig, AxisConfig } from '../components/panels/jog/types/jog-panel.types';
import type { AxisName } from '../services/jog.service';
import { controllerStore } from '../stores/controller/index.svelte';
import { uiConfig } from '$lib/stores/system/ui-config.svelte';

/**
 * Jog Configuration
 * 
 * This file contains all configuration parameters for the jog panel functionality,
 * including step sizes, axis colors, and UI settings sourced from static UI config.
 */

// Step sizes for different axis types (proxied to uiConfig for dynamic updates)
export const LINEAR_STEP_SIZES: StepSizeConfig = new Proxy({} as StepSizeConfig, {
  get(_, prop: keyof StepSizeConfig) {
    return uiConfig.jog.stepSizes.linear[prop];
  }
});

export const ANGULAR_STEP_SIZES: StepSizeConfig = new Proxy({} as StepSizeConfig, {
  get(_, prop: keyof StepSizeConfig) {
    return uiConfig.jog.stepSizes.angular[prop];
  }
});

// Available step size options
export const STEP_SIZE_OPTIONS: Array<JogPanelState['stepSize']> = ['small', 'medium', 'large'];

// Default jog panel state
export const JOG_PANEL_DEFAULTS = {
  get activeTab() { return uiConfig.jog.defaults.activeTab; },
  get stepSize() { return uiConfig.jog.defaults.stepSize; },
  isMoving: false,
  lastError: null,
};

// Color palette for axis visualization (cycles through these colors by index)
export const AXIS_COLORS: string[] = new Proxy([] as string[], {
  get(target, prop) {
    const palette = uiConfig.jog.drawing.axisPalette;
    if (prop === 'length') return palette.length;
    if (typeof prop === 'string' && !isNaN(Number(prop))) {
      return palette[Number(prop)];
    }
    const val = (palette as any)[prop];
    return typeof val === 'function' ? val.bind(palette) : val;
  }
});

// Tailwind CSS color classes for consistent styling with dark mode support
export const COLOR_CLASSES: Record<string, { text: string; bg: string; border: string; button: string }> = {
  cyan: {
    text: 'text-cyan-600 dark:text-cyan-400',
    bg: 'bg-cyan-50 dark:bg-cyan-900/20',
    border: 'border-cyan-200 dark:border-cyan-800',
    button: 'border-cyan-300 hover:bg-cyan-100 text-cyan-700 dark:border-cyan-700 dark:hover:bg-cyan-800/20 dark:text-cyan-300'
  },
  magenta: {
    text: 'text-fuchsia-600 dark:text-fuchsia-400',
    bg: 'bg-fuchsia-50 dark:bg-fuchsia-900/20',
    border: 'border-fuchsia-200 dark:border-fuchsia-800',
    button: 'border-fuchsia-300 hover:bg-fuchsia-100 text-fuchsia-700 dark:border-fuchsia-700 dark:hover:bg-fuchsia-800/20 dark:text-fuchsia-300'
  },
  yellow: {
    text: 'text-yellow-600 dark:text-yellow-400',
    bg: 'bg-yellow-50 dark:bg-yellow-900/20',
    border: 'border-yellow-200 dark:border-yellow-800',
    button: 'border-yellow-300 hover:bg-yellow-100 text-yellow-700 dark:border-yellow-700 dark:hover:bg-yellow-800/20 dark:text-yellow-300'
  },
  purple: {
    text: 'text-purple-600 dark:text-purple-400',
    bg: 'bg-purple-50 dark:bg-purple-900/20',
    border: 'border-purple-200 dark:border-purple-800',
    button: 'border-purple-300 hover:bg-purple-100 text-purple-700 dark:border-purple-700 dark:hover:bg-purple-800/20 dark:text-purple-300'
  },
  orange: {
    text: 'text-orange-600 dark:text-orange-400',
    bg: 'bg-orange-50 dark:bg-orange-900/20',
    border: 'border-orange-200 dark:border-orange-800',
    button: 'border-orange-300 hover:bg-orange-100 text-orange-700 dark:border-orange-700 dark:hover:bg-orange-800/20 dark:text-orange-300'
  },
  emerald: {
    text: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
    border: 'border-emerald-200 dark:border-emerald-800',
    button: 'border-emerald-300 hover:bg-emerald-100 text-emerald-700 dark:border-emerald-700 dark:hover:bg-emerald-800/20 dark:text-emerald-300'
  },
  rose: {
    text: 'text-rose-600 dark:text-rose-400',
    bg: 'bg-rose-50 dark:bg-rose-900/20',
    border: 'border-rose-200 dark:border-rose-800',
    button: 'border-rose-300 hover:bg-rose-100 text-rose-700 dark:border-rose-700 dark:hover:bg-rose-800/20 dark:text-rose-300'
  },
  indigo: {
    text: 'text-indigo-600 dark:text-indigo-400',
    bg: 'bg-indigo-50 dark:bg-indigo-900/20',
    border: 'border-indigo-200 dark:border-indigo-800',
    button: 'border-indigo-300 hover:bg-indigo-100 text-indigo-700 dark:border-indigo-700 dark:hover:bg-indigo-800/20 dark:text-indigo-300'
  },
  amber: {
    text: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-900/20',
    border: 'border-amber-200 dark:border-amber-800',
    button: 'border-amber-300 hover:bg-amber-100 text-amber-700 dark:border-amber-700 dark:hover:bg-amber-800/20 dark:text-amber-300'
  },
  teal: {
    text: 'text-teal-600 dark:text-teal-400',
    bg: 'bg-teal-50 dark:bg-teal-900/20',
    border: 'border-teal-200 dark:border-teal-800',
    button: 'border-teal-300 hover:bg-teal-100 text-teal-700 dark:border-teal-700 dark:hover:bg-teal-800/20 dark:text-teal-300'
  }
};

/**
 * Utility Functions
 */

// Get step size value for a specific axis type (linear vs angular)
export function getStepSizeForAxis(stepSize: 'small' | 'medium' | 'large', isLinear: boolean): number {
  const stepSizes = isLinear ? LINEAR_STEP_SIZES : ANGULAR_STEP_SIZES;
  return stepSizes[stepSize];
}

// Get display text for step size buttons (shows both mm and degrees)
export function getStepSizeDisplayText(stepSize: 'small' | 'medium' | 'large'): string {
  const linearValue = LINEAR_STEP_SIZES[stepSize];
  const angularValue = ANGULAR_STEP_SIZES[stepSize];
  return `${linearValue}mm/${angularValue}°`;
}

// Generate axis configuration from controller store
export function getAxisConfig(): AxisConfig[] {
  const axes = controllerStore.getAxes();
  return axes.map((axis, index) => ({
    key: `axis${index}` as AxisName,
    label: axis.name || `Axis ${index}`,
    color: AXIS_COLORS[index % AXIS_COLORS.length],
    isLinear: axis.linear || false,
    // Copy all properties from controller Axis interface
    enco_offst: axis.enco_offst,
    enco_resol: axis.enco_resol,
    gear_ratio: axis.gear_ratio,
    slv_idx: axis.slv_idx,
    min_pos: axis.min_pos,
    max_pos: axis.max_pos,
    network_idx: axis.network_idx
  }));
}

// Validate if joint positions are available and valid
export function validateJointPositions(currentJointPositions: number[]): boolean[] {
  return currentJointPositions.map(pos => pos !== undefined && pos !== null);
}

// Generate axis settings from controller configuration
export function getAxisSettings(currentJointPositions?: number[]): JogPanelState['axisSettings'] {
  const axes = controllerStore.getAxes();
  const settings: Array<{ enabled: boolean; min: number; max: number }> = [];
  
  // Validate current positions if provided
  const positionValidation = currentJointPositions ? validateJointPositions(currentJointPositions) : [];
  
  axes.forEach((axis, index) => {
    const hasConfiguredLimits = Number.isFinite(axis.min_pos) && Number.isFinite(axis.max_pos) && axis.min_pos! < axis.max_pos!;
    // Linear axes such as conveyors often have no travel limits (or carry a
    // default [0, 0] pair). Neither case should disable jogging or trap the
    // axis at zero; retain any individually configured bound where possible.
    const hasValidConfig = axis.linear === true || hasConfiguredLimits;
    // Check if current position is valid (default to true if not provided)
    const hasValidPosition = positionValidation[index] ?? true;
    
    settings.push({
      enabled: hasValidConfig && hasValidPosition,  // Disable if no limits OR no current position
      min: hasConfiguredLimits ? axis.min_pos! : axis.linear
        ? axis.min_pos !== undefined && axis.max_pos === undefined ? axis.min_pos : -999999
        : axis.min_pos ?? -90,
      max: hasConfiguredLimits ? axis.max_pos! : axis.linear
        ? axis.max_pos !== undefined && axis.min_pos === undefined ? axis.max_pos : 999999
        : axis.max_pos ?? 90
    });
  });
  
  return settings;
}

// Generate initial position data structure from controller configuration
export function getInitialPositionData(): number[] {
  const axes = controllerStore.getAxes();
  return new Array(axes.length).fill(0); // Initialize all positions to 0
}

// Create initial jog panel state
export function createInitialJogState(): JogPanelState {
  return {
    currentPosition: getInitialPositionData(),
    activeTab: JOG_PANEL_DEFAULTS.activeTab,
    stepSize: JOG_PANEL_DEFAULTS.stepSize,
    isMoving: JOG_PANEL_DEFAULTS.isMoving,
    lastError: JOG_PANEL_DEFAULTS.lastError,
    axisSettings: getAxisSettings()
  };
}
