// KUKA LBR iiwa 14 R820 configuration

export const KUKA_MODEL_NAME = 'KUKA LBR IIWA 14 R820';

export const kukaAxes = [
  { enco_offst: 350343,  gear_ratio: 100, min_pos: -170.0, max_pos: 170.0 },
  { enco_offst: 1058865, gear_ratio: 100, min_pos: -120.0, max_pos: 120.0 },
  { enco_offst: 176436,  gear_ratio: 100, min_pos: -170.0, max_pos: 170.0 },
  { enco_offst: -614912, gear_ratio: 100, min_pos: -120.0, max_pos: 120.0 },
  { enco_offst: -54892,  gear_ratio: 100, min_pos: -170.0, max_pos: 170.0 },
  { enco_offst: 91494,   gear_ratio: 100, min_pos: -120.0, max_pos: 120.0 },
  { enco_offst: 71592,   gear_ratio: 100, min_pos: -175.0, max_pos: 175.0 }
];

export const kukaDh = {
  theta: [0, 0, 0, 0, 0, 0, 0],
  a:     [0, 0, 0, 0, 0, 0, 0],
  d:     [340, 0, 400, 0, 400, 0, 130],
  alpha: [-90, 90, 90, -90, -90, 90, 0],
  joint_type: [
    'Revolute',
    'Revolute',
    'Revolute',
    'Revolute',
    'Revolute',
    'Revolute',
    'Revolute'
  ],
  model_name: KUKA_MODEL_NAME
};

export const kukaGroup = {
  axs_idx_vec: [0, 1, 2, 3, 4, 5, 6],
  pos: [0, 0, 0, 0, 0, 0, 0],
  blending: 'NONE',
  group_type: {
    SerialDH: { ...kukaDh }
  },
  model_name: KUKA_MODEL_NAME
};

// ---- unified config object ----

export const Kuka7Config = {
  modelName: KUKA_MODEL_NAME,
  axes: kukaAxes,
  dh: kukaDh,
  groups: [kukaGroup],
  version: 'kuka_7_axis'
};

export type Kuka7Params = typeof Kuka7Config;
