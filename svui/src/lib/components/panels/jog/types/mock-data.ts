import type { PositionData, JogPanelState, StepSizeConfig, AxisConfig } from './jog-panel.types';

export const MOCK_POSITION: PositionData = {
  x: 125.5,
  y: -78.2,
  z: 234.8,
  rz: 45.0
};

export const STEP_SIZES: StepSizeConfig = {
  small: 1,    // 1mm
  medium: 5,   // 5mm
  large: 10,   // 10mm
  xlarge: 25   // 25mm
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

// Color class mappings for consistent styling
export const COLOR_CLASSES = {
  red: {
    text: 'text-red-600',
    bg: 'bg-red-50',
    border: 'border-red-200',
    button: 'border-red-300 hover:bg-red-100 text-red-700'
  },
  green: {
    text: 'text-green-600',
    bg: 'bg-green-50',
    border: 'border-green-200',
    button: 'border-green-300 hover:bg-green-100 text-green-700'
  },
  blue: {
    text: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    button: 'border-blue-300 hover:bg-blue-100 text-blue-700'
  },
  purple: {
    text: 'text-purple-600',
    bg: 'bg-purple-50',
    border: 'border-purple-200',
    button: 'border-purple-300 hover:bg-purple-100 text-purple-700'
  }
};

export const STEP_SIZE_OPTIONS: Array<JogPanelState['stepSize']> = ['small', 'medium', 'large', 'xlarge']; 