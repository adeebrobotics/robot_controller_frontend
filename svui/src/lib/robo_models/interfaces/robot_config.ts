/**
 * Base interface for robot configuration parameters.
 * Designed to be model-agnostic while maintaining backward compatibility.
 */
export interface RobotConfig {
    /** Unique identifier for this robot model */
    modelId: string;

    /** Display name for the robot model */
    displayName: string;

    /** Version of the robot model configuration */
    version: string;

    /** Units used for dimensions (e.g., 'meters', 'millimeters') */
    units: string;

    /**
     * Configuration parameters for the robot model.
     * This can be structured in two ways:
     *
     * 1. Using the legacy structure with common fields (backward compatibility)
     * 2. Using a generic modelParams approach (preferred for new implementations)
     */
    params: {
        /** Maximum reach of the robot in the configured units */
        maxReach?: number;

        /** Maximum payload in kilograms */
        maxPayload?: number;

        /** Number of degrees of freedom */
        dof?: number;

        /** Joint limits in degrees [min, max] for each joint */
        jointLimits?: [number, number][];

        /**
         * Generic parameter structure for model-specific configuration
         * This is the preferred way to store model-specific parameters
         */
        modelParams?: Record<string, any>;

        /** Additional model-specific parameters (legacy approach) */
        [key: string]: any;
    };

    /** 
     * Optional metadata about the robot model
     * This can include manufacturer information, documentation links, etc.
     */
    metadata?: {
        manufacturer?: string;
        model?: string;
        serialNumber?: string;
        documentation?: string;
        [key: string]: any;
    };

    /**
     * Optional visualization settings specific to this robot model
     * These can be used to customize how the model appears in the 3D view
     */
    visualization?: {
        /** Default camera position relative to robot base */
        defaultCameraPosition?: [number, number, number];
        
        /** Default camera target point */
        defaultCameraTarget?: [number, number, number];
        
        /** Whether to show coordinate frames at joints */
        showJointFrames?: boolean;
        
        /** Whether to show the robot's workspace boundary */
        showWorkspace?: boolean;
        
        /** Additional visualization settings */
        [key: string]: any;
    };
}