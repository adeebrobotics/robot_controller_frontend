
export interface SerialDhLinkConfig {
  theta: number;   // [rad]
  alpha: number;   // [rad]
  a:     number;   // [m]
  d:     number;   // [m]
}


export const SERIAL_DH_CONFIG: SerialDhLinkConfig[] = [
  {
    theta: 0,
    alpha: -Math.PI / 2, // -90°
    a: 0,
    d: 0.36
  },
  {
    theta: 0,
    alpha: Math.PI / 2, // 90°
    a: 0,
    d: 0
  },
  {
    theta: 0,
    alpha: Math.PI / 2, // 90°
    a: 0,
    d: 0.42
  },
  {
    theta: 0,
    alpha: -Math.PI / 2, // -90°
    a: 0,
    d: 0
  },
  {
    theta: 0,
    alpha: -Math.PI / 2, // -90°
    a: 0,
    d: 0.4
  },
  {
    theta: 0,
    alpha: Math.PI / 2, // 90°
    a: 0,
    d: 0
  },
  {
    theta: 0,
    alpha: 0,
    a: 0,
    d: 0.126
  }
];
