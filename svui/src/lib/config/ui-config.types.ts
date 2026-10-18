export interface ServerConfig {
  defaultAddress: string;
  defaultPort: string;
  connectionCheckIntervalMs: number;
}

export interface PollingConfig {
  initialTracking: boolean;
  positionMs: number;
  positionDevMs: number;
  statusTrackingMs: number;
  statusStaleTimeoutMs: number;
}

export interface PollTimeoutConfig {
  waitTimeMs: number;
  maxAttempts: number;
}

export interface CommandTimeoutsConfig {
  defaultTimeoutMs: number;
  motion: PollTimeoutConfig;
  requestOperational: PollTimeoutConfig;
  calibration: PollTimeoutConfig;
  coeValue: PollTimeoutConfig;
  coeMeta: PollTimeoutConfig;
  ethercatReadTimeoutMs: number;
}

export interface JogStepSizesConfig {
  linear: {
    small: number;
    medium: number;
    large: number;
  };
  angular: {
    small: number;
    medium: number;
    large: number;
  };
}

export interface JogDrawingColors {
  x: string;
  y: string;
  z: string;
  rz: string;
  rx: string;
  ry: string;
}

export interface JogDrawingConfig {
  canvasWidth: number;
  canvasHeight: number;
  tiltAngle: number;
  axisLength: number;
  mode: 'projected3D' | 'tiltedCircle';
  colors: JogDrawingColors;
  axisPalette: string[];
}

export interface JogConfig {
  defaults: {
    activeTab: 'axis' | 'world';
    stepSize: 'small' | 'medium' | 'large';
  };
  stepSizes: JogStepSizesConfig;
  drawing: JogDrawingConfig;
}

export interface UnitConfig {
  precision: number;
  decimals: number;
  unit: string;
}

export interface UnitsConfig {
  linear: UnitConfig;
  angular: UnitConfig;
}

export interface VisualizationConfig {
  enableInterpolation: boolean;
  useDraco: boolean;
}

export interface UiConfig {
  server: ServerConfig;
  polling: PollingConfig;
  commandTimeouts: CommandTimeoutsConfig;
  jog: JogConfig;
  units: UnitsConfig;
  visualization: VisualizationConfig;
}

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends Array<infer U>
    ? Array<DeepPartial<U>>
    : T[P] extends object
    ? DeepPartial<T[P]>
    : T[P];
};
