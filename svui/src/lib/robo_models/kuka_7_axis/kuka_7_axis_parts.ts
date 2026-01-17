import Link0Gltf from '$lib/assets/glb_files/kuka_7_axis/link_0.glb?url';
import Link1Gltf from '$lib/assets/glb_files/kuka_7_axis/link_1.glb?url';
import Link2Gltf from '$lib/assets/glb_files/kuka_7_axis/link_2.glb?url';
import Link3Gltf from '$lib/assets/glb_files/kuka_7_axis/link_3.glb?url';
import Link4Gltf from '$lib/assets/glb_files/kuka_7_axis/link_4.glb?url';
import Link5Gltf from '$lib/assets/glb_files/kuka_7_axis/link_5.glb?url';
import Link6Gltf from '$lib/assets/glb_files/kuka_7_axis/link_6.glb?url';
import Link7Gltf from '$lib/assets/glb_files/kuka_7_axis/link_7.glb?url';

type Vec3 = [number, number, number];

interface Kuka7PartDef {
  path: string;
  scale?: Vec3;
  rotation?: Vec3; // optional extra rotation when loading the GLB
}

export const Kuka7Parts: { models: Record<string, Kuka7PartDef> } = {
  models: {
    base: {
      path: Link0Gltf,
      scale: [1, 1, 1],
     
       rotation: [0, 0, 0],
    },

    link1: {
      path: Link1Gltf,
      scale: [1, 1, 1]
    },

    link2: {
      path: Link2Gltf,
      scale: [1, 1, 1]
    },

    link3: {
      path: Link3Gltf,
      scale: [1, 1, 1]
    },

    link4: {
      path: Link4Gltf,
      scale: [1, 1, 1]
    },

    link5: {
      path: Link5Gltf,
      scale: [1, 1, 1]
    },

    link6: {
      path: Link6Gltf,
      scale: [1, 1, 1]
    },

    link7: {
      path: Link7Gltf,
      scale: [1, 1, 1]
    }
  }
};

export type Kuka7PartName = keyof typeof Kuka7Parts.models;

export function getKuka7PartModel(name: Kuka7PartName) {
  return Kuka7Parts.models[name];
}
