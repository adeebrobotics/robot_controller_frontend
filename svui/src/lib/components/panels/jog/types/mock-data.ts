import type { PositionData, JogPanelState, StepSizeConfig, AxisConfig } from './jog-panel.types';
import { controllerStore } from '$lib/stores/controller/index.svelte';

export const MOCK_POSITION: PositionData = {
  axis0: 15.0,  // Joint 1 angle in degrees
  axis1: -25.0, // Joint 2 angle in degrees  
  axis2: 30.0,  // Joint 3 angle in degrees
  axis3: 0.0,   // Joint 4 angle in degrees
  axis4: 100.0  // Linear axis position in mm
};

export const STEP_SIZES: StepSizeConfig = {
  small: 0.1,  // 0.1° for angular / 1mm for linear
  medium: 1,   // 1° for angular / 10mm for linear
  large: 10,   // 10° for angular / 100mm for linear
  xlarge: 25   // 25° (unused)
};

// Separate step sizes for linear and angular axes
export const LINEAR_STEP_SIZES: StepSizeConfig = {
  small: 1,    // 1mm
  medium: 10,  // 10mm
  large: 100,  // 100mm
  xlarge: 25   // 25mm (unused)
};

export const ANGULAR_STEP_SIZES: StepSizeConfig = {
  small: 0.1,  // 0.1°
  medium: 1,   // 1°
  large: 10,   // 10°
  xlarge: 25   // 25° (unused)
};

export const INITIAL_STATE: JogPanelState = {
  currentPosition: getInitialPositionData(),
  activeTab: 'axis',  // Default to axis tab since that's the correct one now
  stepSize: 'medium',
  isMoving: false,
  lastError: null,
  axisSettings: getAxisSettings()
};

// Color list for axes - cycles through these colors by index
const AXIS_COLORS = [
  'cyan', 'magenta', 'yellow', 'purple', 'orange', 'emerald', 'rose', 'indigo', 'amber', 'teal'
];

// Generate AXIS_CONFIG from controller configuration
export function getAxisConfig(): AxisConfig[] {
  const axes = controllerStore.getAxes();
  return axes.map((axis, index) => ({
    key: `axis${index}`,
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
  const settings: any = {};
  
  // Validate current positions if provided
  const positionValidation = currentJointPositions ? validateJointPositions(currentJointPositions) : [];
  
  axes.forEach((axis, index) => {
    // Check if axis has valid position configuration
    const hasValidConfig = axis.min_pos !== undefined || axis.max_pos !== undefined;
    // Check if current position is valid (default to true if not provided)
    const hasValidPosition = positionValidation[index] ?? true;
    
    settings[`axis${index}`] = {
      enabled: hasValidConfig && hasValidPosition,  // Disable if no limits OR no current position
      min: axis.min_pos ?? (axis.linear ? -999999 : -90),  // No limits for linear, ±90° for angular
      max: axis.max_pos ?? (axis.linear ? 999999 : 90)
    };
  });
  
  return settings;
}

// Generate initial position data structure from controller configuration
export function getInitialPositionData(): PositionData {
  const axes = controllerStore.getAxes();
  const position: any = {};
  
  axes.forEach((axis, index) => {
    position[`axis${index}`] = 0; // Start all axes at 0
  });
  
  return position as PositionData;
}

// Static axis config for backwards compatibility (will be replaced by dynamic version)
export const AXIS_CONFIG: AxisConfig[] = [
  { key: 'axis0', label: 'Motor 1 (Delta)', color: 'cyan', isLinear: false, enco_offst: 0, gear_ratio: 1 },
  { key: 'axis1', label: 'Motor 2 (Delta)', color: 'magenta', isLinear: false, enco_offst: 0, gear_ratio: 1 },
  { key: 'axis2', label: 'Motor 3 (Delta)', color: 'yellow', isLinear: false, enco_offst: 0, gear_ratio: 1 },
  { key: 'axis3', label: 'RZ Rotation', color: 'purple', isLinear: false, enco_offst: 0, gear_ratio: 1 },
  { key: 'axis4', label: 'Conveyor', color: 'orange', isLinear: true, enco_offst: 0, gear_ratio: 1 }
];

// Mock API utilities
export const mockApiDelay = (ms: number = 500) => 
  new Promise(resolve => setTimeout(resolve, ms));

export const mockMoveToZero = async (): Promise<{ success: boolean; position: PositionData }> => {
  await mockApiDelay(1000);
  return {
    success: true,
    position: { axis0: 0, axis1: 0, axis2: 0, axis3: 0, axis4: 0 }
  };
};

export const mockJogMove = async (axis: string, value: number): Promise<{ success: boolean; newPosition: PositionData }> => {
  await mockApiDelay(300);
  // Simulate position change
  const newPosition = { ...MOCK_POSITION };
  (newPosition as any)[axis] += value;
  return {
    success: true,
    newPosition
  };
};

// Color class mappings for consistent styling with dark mode support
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

export const STEP_SIZE_OPTIONS: Array<JogPanelState['stepSize']> = ['small', 'medium', 'large'];

// Helper function to get step size based on axis type
export function getStepSizeForAxis(stepSizeKey: JogPanelState['stepSize'], isLinear: boolean): number {
  const stepSizes = isLinear ? LINEAR_STEP_SIZES : ANGULAR_STEP_SIZES;
  return stepSizes[stepSizeKey];
}

// Helper function to get display text for step size button
export function getStepSizeDisplayText(stepSizeKey: JogPanelState['stepSize']): string {
  const linearValue = LINEAR_STEP_SIZES[stepSizeKey];
  const angularValue = ANGULAR_STEP_SIZES[stepSizeKey];
  return `${linearValue}mm/${angularValue}°`;
} 