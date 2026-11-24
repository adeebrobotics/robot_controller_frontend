import type { UiConfig } from './ui-config.types';

export const DEFAULT_UI_CONFIG: UiConfig = {
  server: {
    defaultAddress: '127.0.0.1',
    defaultPort: '55000',
    connectionCheckIntervalMs: 10000
  },
  polling: {
    initialTracking: false,
    positionMs: 200,
    positionDevMs: 1000,
    statusTrackingMs: 5000,
    statusStaleTimeoutMs: 5500
  },
  commandTimeouts: {
    defaultTimeoutMs: 5000,
    motion: {
      waitTimeMs: 100,
      maxAttempts: 300
    },
    requestOperational: {
      waitTimeMs: 5000,
      maxAttempts: 20
    },
    calibration: {
      waitTimeMs: 2000,
      maxAttempts: 10
    },
    coeValue: {
      waitTimeMs: 50,
      maxAttempts: 12
    },
    coeMeta: {
      waitTimeMs: 20,
      maxAttempts: 10
    },
    ethercatReadTimeoutMs: 10000
  },
  jog: {
    defaults: {
      activeTab: 'axis',
      stepSize: 'medium'
    },
    stepSizes: {
      linear: {
        small: 1,
        medium: 10,
        large: 100
      },
      angular: {
        small: 0.1,
        medium: 1,
        large: 10
      }
    },
    drawing: {
      canvasWidth: 400,
      canvasHeight: 400,
      tiltAngle: 15,
      axisLength: 175,
      mode: 'projected3D',
      colors: {
        x: '#dc2626',
        y: '#16a34a',
        z: '#2563eb',
        rz: '#9333ea',
        rx: '#f43f5e',
        ry: '#0d9488'
      },
      axisPalette: [
        'cyan',
        'magenta',
        'yellow',
        'purple',
        'orange',
        'emerald',
        'rose',
        'indigo',
        'amber',
        'teal'
      ]
    }
  },
  units: {
    linear: {
      precision: 1,
      decimals: 0,
      unit: 'mm'
    },
    angular: {
      precision: 0.1,
      decimals: 1,
      unit: '°'
    }
  },
  visualization: {
    enableInterpolation: true,
    useDraco: true
  }
};
