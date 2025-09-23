import type { PositionData, JogPanelState, StepSizeConfig, AxisConfig } from './jog-panel.types';

export const MOCK_POSITION: PositionData = {
  x: 125.5,
  y: -78.2,
  z: 234.8,
  rz: 45.0
};

export const STEP_SIZES: StepSizeConfig = {
  small: 1,    // 1mm/0.1°
  medium: 10,  // 10mm/1°
  large: 100,  // 100mm/10°
  xlarge: 25   // 25mm (unused for axis jog)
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
  currentPosition: MOCK_POSITION,
  activeTab: 'world',
  stepSize: 'medium',
  isMoving: false,
  lastError: null,
  axisSettings: {
    x: { enabled: true, min: -500, max: 500 },
    y: { enabled: true, min: -500, max: 500 },
    z: { enabled: true, min: 0, max: 600 },
    rz: { enabled: true, min: -180, max: 180 }
  }
};

export const AXIS_CONFIG: AxisConfig[] = [
  { key: 'x', label: 'X Axis', color: 'red', unit: 'mm' },
  { key: 'y', label: 'Y Axis', color: 'green', unit: 'mm' },
  { key: 'z', label: 'Z Axis', color: 'blue', unit: 'mm' },
  { key: 'rz', label: 'RZ Rotation', color: 'purple', unit: '°' }
];

// Mock API utilities
export const mockApiDelay = (ms: number = 500) => 
  new Promise(resolve => setTimeout(resolve, ms));

export const mockMoveToZero = async (): Promise<{ success: boolean; position: PositionData }> => {
  await mockApiDelay(1000);
  return {
    success: true,
    position: { x: 0, y: 0, z: 0, rz: 0 }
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
export const COLOR_CLASSES = {
  red: {
    text: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-50 dark:bg-red-900/20',
    border: 'border-red-200 dark:border-red-800',
    button: 'border-red-300 hover:bg-red-100 text-red-700 dark:border-red-700 dark:hover:bg-red-800/20 dark:text-red-300'
  },
  green: {
    text: 'text-green-600 dark:text-green-400',
    bg: 'bg-green-50 dark:bg-green-900/20',
    border: 'border-green-200 dark:border-green-800',
    button: 'border-green-300 hover:bg-green-100 text-green-700 dark:border-green-700 dark:hover:bg-green-800/20 dark:text-green-300'
  },
  blue: {
    text: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-900/20',
    border: 'border-blue-200 dark:border-blue-800',
    button: 'border-blue-300 hover:bg-blue-100 text-blue-700 dark:border-blue-700 dark:hover:bg-blue-800/20 dark:text-blue-300'
  },
  purple: {
    text: 'text-purple-600 dark:text-purple-400',
    bg: 'bg-purple-50 dark:bg-purple-900/20',
    border: 'border-purple-200 dark:border-purple-800',
    button: 'border-purple-300 hover:bg-purple-100 text-purple-700 dark:border-purple-700 dark:hover:bg-purple-800/20 dark:text-purple-300'
  }
};

export const STEP_SIZE_OPTIONS: Array<JogPanelState['stepSize']> = ['small', 'medium', 'large', 'xlarge'];

// Helper function to get step size based on axis type
export function getStepSizeForAxis(stepSizeKey: JogPanelState['stepSize'], unit: string): number {
  const isAngular = unit === '°';
  const stepSizes = isAngular ? ANGULAR_STEP_SIZES : LINEAR_STEP_SIZES;
  return stepSizes[stepSizeKey];
}

// Helper function to get display text for step size button
export function getStepSizeDisplayText(stepSizeKey: JogPanelState['stepSize']): string {
  const linearValue = LINEAR_STEP_SIZES[stepSizeKey];
  const angularValue = ANGULAR_STEP_SIZES[stepSizeKey];
  return `${linearValue}mm/${angularValue}°`;
} 