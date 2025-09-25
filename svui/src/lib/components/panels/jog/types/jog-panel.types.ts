export interface JogPanelState {
  currentPosition: [];
  activeTab: 'world' | 'axis';
  stepSize: 'small' | 'medium' | 'large';
  isMoving: boolean;
  lastError: string | null;
  axisSettings: {
    axis0: { enabled: boolean; min: number; max: number };
    axis1: { enabled: boolean; min: number; max: number };
    axis2: { enabled: boolean; min: number; max: number };
    axis3: { enabled: boolean; min: number; max: number };
    axis4: { enabled: boolean; min: number; max: number };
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
  color: string; // Use string instead of union to support any color
  isLinear: boolean;
  // Extended properties from controller Axis interface
  enco_offst: number;
  enco_resol?: number;
  gear_ratio: number;
  slv_idx?: number;
  min_pos?: number;
  max_pos?: number;
  network_idx?: number;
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
  color: string; // Use string instead of union to support any color
  isLinear: boolean;
  stepSize: number;
  currentValue: number;
  settings: { enabled: boolean; min: number; max: number };
  disabled: boolean;
  onMove: (axis: string, value: number) => void;
} 