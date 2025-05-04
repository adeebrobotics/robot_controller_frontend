/**
 * Represents a 3D model file (typically GLB/GLTF) for a robot part
 */
export interface PartModel {
    /** Path to the 3D model file relative to the project root */
    path: string;

    /** Initial scale to apply to the model when loading */
    scale?: [number, number, number];

    /** Initial offset to apply to the model when loading */
    offset?: [number, number, number];
}

/**
 * Material properties for a robot part
 */
export interface PartMaterial {
    /** Color in hex format (e.g., '#ff0000') */
    color?: string;

    /** Metalness value (0-1) */
    metalness?: number;

    /** Roughness value (0-1) */
    roughness?: number;

    /** Any additional material properties */
    [key: string]: any;
}

/**
 * Base interface for defining the parts that make up a robot model.
 * Designed to be model-agnostic while maintaining backward compatibility.
 */
export interface RobotParts {
    /** Unique identifier for this parts configuration */
    partsId: string;

    /** Version of the parts configuration */
    version: string;

    /**
     * Map of part names to their 3D model files.
     * The keys should match the part names used in the robot's kinematic calculations.
     */
    models: {
        /** Base or frame of the robot */
        base: PartModel;

        /** End effector or tool */
        endEffector?: PartModel;

        /** Additional parts specific to each robot model */
        [key: string]: PartModel | undefined;
    };

    /**
     * Optional generic parts map for model-agnostic implementations
     * This is the preferred way to define parts for new robot models
     */
    genericParts?: Record<string, PartModel>;

    /**
     * Optional materials configuration for parts that need specific materials
     * The keys should match the part names in the models object
     */
    materials?: {
        [partName: string]: PartMaterial;
    };
}