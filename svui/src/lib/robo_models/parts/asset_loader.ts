/**
 * Shared Asset Loader for Robot Models
 * 
 * Eliminates duplication of load3DParts() across robot model classes.
 * Each model's parts.ts defines its GLB files and materials; this utility
 * handles the actual Three.js loading logic.
 * 
 * Architecture: Per-model parts.ts files define WHAT to load (paths, scale, materials).
 * This utility defines HOW to load it (GLTFLoader, DRACOLoader, scene construction).
 */
import { Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { logger } from '$lib/utils/logger';
import type { RobotParts, PartModel, PartMaterial } from '../interfaces/robot_parts';
import { uiConfig } from '$lib/stores/system/ui-config.svelte';

/**
 * Options for asset loading
 */
export interface AssetLoaderOptions {
  /** Enable DRACO compression support (default: from uiConfig.visualization.useDraco) */
  useDraco?: boolean;
  
  /** DRACO decoder path (default: '/draco/') */
  dracoDecoderPath?: string;
}

/**
 * Resolves the public URL for a robot model part from the static /models directory.
 * Supports choosing between Draco compressed (_draco.glb) and standard (.glb) assets.
 *
 * @param modelName - Model/folder name (e.g. 'Adeeb-D1000Z', 'ARC1000', 'CustomRobot')
 * @param partFileName - Part file name with or without .glb extension (e.g. 'upper_plate', 'link_0')
 * @param useDraco - Explicit flag to choose Draco variant (defaults to uiConfig.visualization.useDraco)
 * @returns The public URL relative to the web root
 */
export function getModelPartUrl(modelName: string, partFileName: string, useDraco?: boolean): string {
  const draco = useDraco !== undefined ? useDraco : uiConfig.visualization.useDraco;
  let cleanName = partFileName.replace(/\.glb$/, '');

  if (draco) {
    if (!cleanName.endsWith('_draco') && (modelName === 'Adeeb-D1000Z' || modelName === 'Adeeb-D1000Za')) {
      cleanName = `${cleanName}_draco`;
    }
  } else {
    if (cleanName.endsWith('_draco') && modelName !== 'Adeeb-D1000Za') {
      cleanName = cleanName.replace(/_draco$/, '');
    }
  }

  return `/models/${modelName}/${cleanName}.glb`;
}

/**
 * Result of loading robot parts
 */
export interface LoadedParts {
  /** Root Three.js group containing all parts */
  rootGroup: Group;
  
  /** Map of part name to its Three.js group */
  partGroups: Map<string, Group>;
}

/**
 * Load all robot parts from a RobotParts configuration.
 * 
 * This is the shared implementation used by all robot model classes.
 * It handles:
 * - Parallel loading of all GLB files
 * - Optional DRACO compression support
 * - Optional material application
 * - Scene graph construction (root group + part groups)
 * 
 * @param parts - RobotParts configuration defining what to load
 * @param options - Loading options (DRACO support, etc.)
 * @returns Loaded parts with root group and part map
 * @throws Error if no parts are loaded or if critical errors occur
 */
export async function loadPartsFromConfig(
  parts: RobotParts,
  options: AssetLoaderOptions = {}
): Promise<LoadedParts> {
  const { useDraco = uiConfig.visualization.useDraco, dracoDecoderPath = '/draco/' } = options;
  
  logger.info(`Loading robot parts: ${parts.partsId}`);
  
  // Setup loaders
  const loader = new GLTFLoader();
  
  if (useDraco) {
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(dracoDecoderPath);
    loader.setDRACOLoader(dracoLoader);
  }
  
  const rootGroup = new Group();
  const partGroups = new Map<string, Group>();
  
  try {
    // Load all parts in parallel
    const loadPromises = Object.entries(parts.models).map(
      async ([partName, partModel]) => {
        if (!partModel) {
          logger.debug(`Skipping part ${partName}: no model configuration`);
          return;
        }
        
        try {
          logger.debug(`Loading part ${partName} from: ${partModel.path}`);
          
          // Load the GLB file
          const gltf = await loader.loadAsync(partModel.path);
          const mesh = gltf.scene.clone();
          
          // Apply scale if specified
          if (partModel.scale) {
            mesh.scale.set(...partModel.scale);
          }
          
          // Create a group for this part (allows kinematic transforms)
          const partGroup = new Group();
          partGroup.name = partName;
          partGroup.add(mesh);
          
          // Apply materials if specified
          const materialConfig = parts.materials?.[partName];
          if (materialConfig) {
            applyMaterialToModel(mesh, materialConfig);
          }
          
          // Store reference
          partGroups.set(partName, partGroup);
          
          // Add to root group
          rootGroup.add(partGroup);
          
          logger.debug(`Successfully loaded part: ${partName}`);
          
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : String(error);
          logger.error(`Failed to load part ${partName} from ${partModel.path}: ${errorMsg}`);
          throw new Error(`Failed to load 3D part '${partName}': ${errorMsg}`);
        }
      }
    );
    
    // Wait for all parts to load
    await Promise.all(loadPromises);
    
    // Validate that we loaded at least some parts
    if (partGroups.size === 0) {
      throw new Error(`No 3D parts were successfully loaded for: ${parts.partsId}`);
    }
    
    logger.info(`Successfully loaded ${partGroups.size} parts for ${parts.partsId}`);
    
    return { rootGroup, partGroups };
    
  } catch (error) {
    logger.error(`Critical error loading parts for ${parts.partsId}:`, error);
    throw error;
  }
}

/**
 * Apply material properties to a 3D model.
 * 
 * @param model - The Three.js object to apply materials to
 * @param materialConfig - Material properties (color, metalness, roughness, etc.)
 */
function applyMaterialToModel(model: any, materialConfig: PartMaterial): void {
  model.traverse((child: any) => {
    if ('material' in child && child.material) {
      const material = child.material as any;
      
      // Apply color
      if (materialConfig.color) {
        material.color?.setHex(materialConfig.color.replace('#', '0x'));
      }
      
      // Apply metalness
      if (typeof materialConfig.metalness === 'number') {
        material.metalness = materialConfig.metalness;
      }
      
      // Apply roughness
      if (typeof materialConfig.roughness === 'number') {
        material.roughness = materialConfig.roughness;
      }
      
      // Apply any additional custom properties
      for (const [key, value] of Object.entries(materialConfig)) {
        if (key !== 'color' && key !== 'metalness' && key !== 'roughness' && value !== undefined) {
          if (key in material) {
            material[key] = value;
          }
        }
      }
      
      material.needsUpdate = true;
    }
  });
}

/**
 * Dispose all resources in a loaded parts set.
 * 
 * @param loadedParts - The loaded parts to dispose
 */
export function disposeLoadedParts(loadedParts: LoadedParts): void {
  loadedParts.rootGroup.traverse((object: any) => {
    // Dispose geometry
    if (object.geometry && typeof object.geometry.dispose === 'function') {
      object.geometry.dispose();
    }
    
    // Dispose materials
    if (object.material) {
      if (Array.isArray(object.material)) {
        object.material.forEach((mat: any) => {
          if (mat && typeof mat.dispose === 'function') {
            mat.dispose();
          }
        });
      } else if (typeof object.material.dispose === 'function') {
        object.material.dispose();
      }
    }
  });
  
  loadedParts.rootGroup.clear();
  loadedParts.partGroups.clear();
}
