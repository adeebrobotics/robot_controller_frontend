
export interface SerialDhLinkConfig {
  thetaOffset: number; // θ offset   config
  alpha: number;       // [rad]
  a: number;           // [m]
  d: number;           // [m]
}


export const SERIAL_DH_CONFIG: SerialDhLinkConfig[] = [
  {
    thetaOffset: 0,
    alpha: -Math.PI / 2, // -90°
    a: 0,
    d: 0.36
  },
  {
    thetaOffset: 0,
    alpha: Math.PI / 2, // 90°
    a: 0,
    d: 0
  },
  {
    thetaOffset: 0,
    alpha: Math.PI / 2, // 90°
    a: 0,
    d: 0.42
  },
  {
    thetaOffset: 0,
    alpha: -Math.PI / 2, // -90°
    a: 0,
    d: 0
  },
  {
    thetaOffset: 0,
    alpha: -Math.PI / 2, // -90°
    a: 0,
    d: 0.4
  },
  {
    thetaOffset: 0,
    alpha: Math.PI / 2, // 90°
    a: 0,
    d: 0
  },
  {
    thetaOffset: 0,
    alpha: 0,
    a: 0,
    d: 0.126
  }
];
