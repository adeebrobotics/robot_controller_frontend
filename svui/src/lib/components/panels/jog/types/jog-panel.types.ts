export interface PositionData {
  x: number;
  y: number;
  z: number;
  rz: number;
}

export interface JogPanelState {
  currentPosition: PositionData;
  activeTab: 'world' | 'axis';
  stepSize: 'small' | 'medium' | 'large' | 'xlarge';
  isMoving: boolean;
  lastError: string | null;
  axisSettings: {
    x: { enabled: boolean; min: number; max: number };
    y: { enabled: boolean; min: number; max: number };
    z: { enabled: boolean; min: number; max: number };
    rz: { enabled: boolean; min: number; max: number };
  };
}

export interface StepSizeConfig {
  small: number;
  medium: number;
  large: number;
  xlarge: number;
}

export interface MovementCommand {
  axis: 'x' | 'y' | 'z' | 'rz';
  value: number;
  isRelative: boolean;
}

export interface AxisConfig {
  key: string;
  label: string;
  color: 'red' | 'green' | 'blue' | 'purple';
  unit: string;
}

// Props interfaces for components

export interface JogTabsProps {
  activeTab: JogPanelState['activeTab'];
  stepSize: JogPanelState['stepSize'];
  axisSettings: JogPanelState['axisSettings'];
  currentPosition: JogPanelState['currentPosition'];
  isMoving: boolean;
  lastError: string | null;
  onTabChange: (tab: 'world' | 'axis') => void;
  onStepSizeChange: (stepSize: JogPanelState['stepSize']) => void;
  onAxisMove: (axis: string, value: number) => void;
  onErrorDismiss?: () => void;
}

export interface AxisSliderProps {
  axisKey: string;
  label: string;
  color: 'red' | 'green' | 'blue' | 'purple';
  unit: string;
  stepSize: number;
  currentValue: number;
  settings: { enabled: boolean; min: number; max: number };
  disabled: boolean;
  onMove: (axis: string, value: number) => void;
} 