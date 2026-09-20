import type { AxisName } from '$lib/services/jog.service';

export interface JogPanelState {
  currentPosition: number[]; // Array of joint angles
  activeTab: 'world' | 'axis';
  stepSize: 'small' | 'medium' | 'large';
  isMoving: boolean;
  lastError: string | null;
  axisSettings: Array<{ enabled: boolean; min: number; max: number }>; // Dynamic array based on number of axes
}

export interface StepSizeConfig {
  small: number;
  medium: number;
  large: number;
}

export interface MovementCommand {
  axis: 'x' | 'y' | 'z' | 'rz';
  value: number;
  isRelative: boolean;
}

export interface AxisConfig {
  key: AxisName;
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
  servoControls: {
    individualAxes: boolean[];
    worldGroupEnabled: boolean;
    isOperating: boolean;
  };
  onTabChange: (tab: 'world' | 'axis') => void;
  onStepSizeChange: (stepSize: JogPanelState['stepSize']) => void;
  onAxisMove: (axis: AxisName, value: number) => void;
  onWorldMove?: (axis: string, value: number) => void;
  onErrorDismiss?: () => void;
  onAxisServoToggle: (axisIndex: number, enabled: boolean) => void;
}

export interface AxisSliderProps {
  axisKey: AxisName;
  label: string;
  color: string; // Use string instead of union to support any color
  isLinear: boolean;
  stepSize: number;
  currentValue: number;
  settings: { enabled: boolean; min: number; max: number };
  disabled: boolean;
  servoEnabled: boolean;
  onMove: (axis: AxisName, value: number) => void;
  onServoToggle: (enabled: boolean) => void;
} 