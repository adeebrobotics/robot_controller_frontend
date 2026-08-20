import {
    Scene,
    PerspectiveCamera,
    WebGLRenderer,
    AmbientLight,
    DirectionalLight,
    Vector3,
    Group,
    GridHelper,
    Color,
    AxesHelper,
    Quaternion,
    Euler,
    BoxGeometry,
    MeshStandardMaterial,
    Mesh
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { RobotModel, RobotPartOrientations } from '../robo_models/interfaces/robot_model';
import { logger } from '../utils/logger';

/**
 * Transform data for 3D visualization
 */
interface Transform3D {
  position: Vector3;
  rotation: Quaternion;
  scale?: Vector3;
}

/**
 * Pre-calculated part orientations update for data-driven rendering
 */
interface PartOrientationsUpdate {
  parts: any; // RobotPartOrientations.parts
  timestamp: number;
  modelId: string;
}

/**
 * Configuration options for the Viz3dRenderer
 */
export interface Viz3dRendererConfig {
    /** Background color for the scene */
    backgroundColor?: string;

    /** Whether to show the grid helper */
    showGrid?: boolean;

    /** Grid size (width and height) */
    gridSize?: number;

    /** Grid divisions */
    gridDivisions?: number;

    /** Camera initial position */
    cameraPosition?: [number, number, number];

    /** Camera look at point */
    cameraTarget?: [number, number, number];

    /** Size of the axes helper */
    axesHelperSize?: number;

    /** Position of the axes helper overlay */
    axesHelperPosition?: { top: number; left: number; size: number };

    /** Pixel ratio for the renderer */
    pixelRatio?: number;
}

/**
 * Runtime options passed alongside the config. `getLatestOrientations` is a
 * pull-only data source — the animate loop calls it on every frame. It is
 * intentionally NOT in the merged config (DEFAULT_CONFIG has no value for it),
 * so it is stored on the instance separately.
 */
export interface Viz3dRendererOptions extends Viz3dRendererConfig {
    getLatestOrientations?: () => RobotPartOrientations | null;
}

/**
 * Static default values for the tunable configuration. `getLatestOrientations`
 * is delivered separately via `Viz3dRendererOptions` and is never part of
 * this default set.
 */
const DEFAULT_CONFIG: Required<Viz3dRendererConfig> = {
    backgroundColor: '#e5e5e5', // Match original light gray
    showGrid: true,
    gridSize: 10,
    gridDivisions: 10,
    cameraPosition: [0, 0, 2], // Match original camera position
    cameraTarget: [0, 0, 0],
    axesHelperSize: 60,
    axesHelperPosition: { top: 20, left: 20, size: 150 },
    pixelRatio: 1
};

/**
 * WebGL rendering settings to match the original renderer
 */
const WEBGL_SETTINGS = {
    antialias: false,
    alpha: false,
    powerPreference: "low-power" as const,
    precision: "lowp" as const
};

/**
 * Light configuration type
 */
interface LightConfig {
    position: [number, number, number];
    intensity: number;
}

/**
 * Handles Three.js scene setup, rendering, and camera controls for the 3D simulation.
 * This class is responsible for:
 * - Setting up and managing the Three.js scene, camera, and renderer
 * - Managing the render loop
 * - Handling window resize events
 * - Providing camera controls via OrbitControls
 */
export class Viz3dRenderer {
    private scene: Scene;
    private camera: PerspectiveCamera;
    private renderer: WebGLRenderer;
    private controls: OrbitControls;
    private animationFrameId: number | null = null;
    private config: Required<Viz3dRendererConfig>;
    private rootGroup: Group;
    private resizeObserver: ResizeObserver | null = null;

    /**
     * Imported source of truth for "what to draw right now".
     * Plain JS getter — the animation loop pulls from it on each frame.
     * No reactive read, no proxy allocation in the hot path. Stored
     * separately from `this.config` because it has no static default.
     */
    private getLatestOrientations: (() => RobotPartOrientations | null) | null = null;

    // ✅ Pure visualization mapping (no model dependency)
    private partMeshes = new Map<string, Group>();
    private conveyorMeshes = new Map<string, Group>();
    private containerMeshes = new Map<string, Group>();

    // Global transformation for converting from robot model's coordinate system to Three.js scene's coordinate system
    // This quaternion rotates PI/2 around the X-axis to transform from the Robot Model's Y-up coordinate system
    // (where +X is forward, +Y is up, +Z is right) to Three.js scene's Z-up coordinate system
    // (where +X is right, +Y is forward, +Z is up).
    private readonly GLOBAL_TRANSFORM = new Quaternion().setFromEuler(
        new Euler(Math.PI/2, 0, 0, 'XYZ')
    );

    // Camera settings
    private readonly CAMERA_SETTINGS = {
        fov: 60,
        near: 0.1,
        far: 1000,

    }

    // Axes helper properties
    private axesScene: Scene | null = null;
    private axesCamera: PerspectiveCamera | null = null;
    private axesRenderer: WebGLRenderer | null = null;
    private axesRootGroup: Group | null = null;

    constructor(container: HTMLElement, options: Viz3dRendererOptions = {}) {
        // Pull out the runtime callback before merging config with defaults.
        // The callback is never part of `this.config` — only the static tunables are.
        const { getLatestOrientations, ...tunables } = options;
        this.config = { ...DEFAULT_CONFIG, ...tunables };
        this.getLatestOrientations = getLatestOrientations ?? null;

        // Create scene and root group
        this.scene = new Scene();
        this.scene.background = new Color(this.config.backgroundColor);

        // Create root group and apply global transform
        this.rootGroup = new Group();
        this.rootGroup.quaternion.copy(this.GLOBAL_TRANSFORM);
        this.scene.add(this.rootGroup);

        // Set up camera
        const aspect = container.clientWidth / container.clientHeight;
        this.camera = new PerspectiveCamera(
            this.CAMERA_SETTINGS.fov,
            aspect,
            this.CAMERA_SETTINGS.near,
            this.CAMERA_SETTINGS.far);
        this.camera.position.set(...this.config.cameraPosition);
        this.camera.lookAt(new Vector3(...this.config.cameraTarget));

        // Set up renderer
        this.renderer = new WebGLRenderer(WEBGL_SETTINGS);
        this.renderer.setSize(container.clientWidth, container.clientHeight);
        this.renderer.setPixelRatio(this.config.pixelRatio);
        this.renderer.shadowMap.enabled = false; // Disable shadows for better performance
        container.appendChild(this.renderer.domElement);

        // Set up controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        // this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;

        // Add lights
        this.setupLights();

        // Add grid
        if (this.config.showGrid) {
            const grid = new GridHelper(
                this.config.gridSize,
                this.config.gridDivisions,
                0x888888,
                0x444444
            );
            this.rootGroup.add(grid);
        }

        this.setupAxesHelper();

        // Setup container resize observer
        this.setupContainerResizeObserver();
    }

    /**
     * Set up scene lighting
     */
    private setupLights(): void {
        // Ambient light matching original settings
        const ambientLight = new AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        // Single directional light matching original settings
        const directionalLight = new DirectionalLight(0xffffff, 0.1);
        directionalLight.position.set(5, 10, 7.5);
        this.scene.add(directionalLight);
    }

    /**
     * Set up axes helper overlay
     */
    private setupAxesHelper(): void {
        // Create axes scene and camera
        this.axesScene = new Scene();
        this.axesCamera = new PerspectiveCamera(50, 1, 1, 1000);

        // Create root group for axes and apply global transform
        this.axesRootGroup = new Group();
        this.axesRootGroup.quaternion.copy(this.GLOBAL_TRANSFORM);
        this.axesScene.add(this.axesRootGroup);

        // Create renderer with transparent background
        this.axesRenderer = new WebGLRenderer({ alpha: true });
        this.axesRenderer.setClearColor(0x000000, 0);
        this.axesRenderer.setSize(this.config.axesHelperPosition.size, this.config.axesHelperPosition.size);

        // Style and position the axes canvas
        const axesCanvas = this.axesRenderer.domElement;
        axesCanvas.style.position = 'absolute';
        axesCanvas.style.top = `${this.config.axesHelperPosition.top}px`;
        axesCanvas.style.left = `${this.config.axesHelperPosition.left}px`;
        axesCanvas.style.width = `${this.config.axesHelperPosition.size}px`;
        axesCanvas.style.height = `${this.config.axesHelperPosition.size}px`;
        axesCanvas.style.pointerEvents = 'none';

        // Add axes helper to scene
        const axesHelper = new AxesHelper(this.config.axesHelperSize);
        this.axesRootGroup?.add(axesHelper);

        // Set initial camera position
        this.axesCamera.position.set(200, 200, 200);
        this.axesCamera.lookAt(new Vector3(0, 0, 0));

        // Add to container
        this.renderer.domElement.parentElement?.appendChild(axesCanvas);
    }

    /**
     * Setup ResizeObserver to watch container size changes
     */
    private setupContainerResizeObserver(): void {
        this.resizeObserver = new ResizeObserver((entries) => {
            for (const entry of entries) {
                const { width, height } = entry.contentRect;
                this.handleContainerResize(width, height);
            }
        });

        const container = this.renderer.domElement.parentElement;
        if (container) {
            this.resizeObserver.observe(container);
        }
    }

    /**
     * Handle container resize events (triggered by ResizeObserver)
     */
    private handleContainerResize(width: number, height: number): void {
        // Ignore invalid dimensions
        if (width <= 0 || height <= 0) return;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
        // The animate loop will redraw on the next throttled frame automatically.
    }

    /**
     * ✅ Set up robot visuals (one-time setup during model loading)
     *
     * This method is purely about wiring meshes into the scene. The kinematics
     * are owned by the store: `loadModel` on the roboViz store computes the
     * default snapshot synchronously, so by the time this method runs the
     * latest orientations are already available via the getter.
     *
     * As a defensive measure we still apply whatever the getter returns right
     * after `mapPartMeshes`, so the first paint shows the seeded pose even
     * if a position-update callback somehow hasn't fired yet.
     */
    public setupRobotVisuals(model: RobotModel): void {
        const object3D = model.getObject3D();

        // ✅ Map part names to their meshes for direct access BEFORE adding the group
        this.mapPartMeshes(object3D);

        // Apply the seeded snapshot (if any) to guarantee a consistent first frame
        const seeded = this.getLatestOrientations?.() ?? null;
        if (seeded) {
            try { this.applyOrientations(seeded); } catch (e) {
                logger.warn('Failed to apply seeded orientations on init:', e);
            }
        }

        // ✅ NOW add the group to the scene
        this.rootGroup.add(object3D);
    }

    /**
     * Internal: copy orientation values into the corresponding three.js
     * meshes. Pure property writes — no math, no allocations beyond the
     * Vector3/Quaternion references the caller already produced.
     */
    private applyOrientations(partOrientations: RobotPartOrientations): void {
        Object.entries(partOrientations).forEach(([partName, orientation]: [string, any]) => {
            if (orientation?.o && orientation?.R) {
                const partMesh = this.partMeshes.get(partName);
                if (partMesh) {
                    partMesh.position.copy(orientation.o);
                    partMesh.quaternion.copy(orientation.R);
                }
            }
        });
    }

    /**
     * ✅ Helper method to map part names to their mesh groups
     */
    private mapPartMeshes(object3D: Group): void {
        // Map each child group by name for direct access
        object3D.traverse((child) => {
            if (child instanceof Group && child.name) {
                this.partMeshes.set(child.name, child);
            }
        });
    }

    /**
     * Setup workspace objects (conveyors and containers)
     */
    public setupWorkspaceObjects(conveyors: any[], containers: any[]): void {
        // Clear existing workspace objects
        this.clearWorkspaceObjects();

        // Create conveyor meshes
        conveyors.forEach((conveyor, idx) => {
            const conveyorGroup = this.createConveyorMesh(conveyor, idx);
            this.conveyorMeshes.set(conveyor.id || `${idx}`, conveyorGroup);
            this.rootGroup.add(conveyorGroup);
        });

        // Create container meshes
        containers.forEach((container, idx) => {
            const containerGroup = this.createContainerMesh(container, idx);
            this.containerMeshes.set(container.id || `${idx}`, containerGroup);
            this.rootGroup.add(containerGroup);
        });

        // The animate loop will pick up the new geometry on its next frame.
    }

    /**
     * Create a conveyor mesh from config
     */
    private createConveyorMesh(conveyor: any, index: number): Group {
        const group = new Group();
        group.name = `conveyor_${index}`;

        // Convert mm to meters for Three.js scene
        const length = conveyor.length / 1000;
        const width = conveyor.width / 1000;
        const height = 0.01; // Thin height (10mm) for conveyor belt

        // Create box geometry (width, height, depth in Three.js)
        const geometry = new BoxGeometry(length, width, height);

        const material = new MeshStandardMaterial({
            color: 0x4a5568,  // Gray color
            metalness: 0.3,
            roughness: 0.7,
            transparent: true,
            opacity: 0.8
        });

        const mesh = new Mesh(geometry, material);
        group.add(mesh);

        // Apply position and rotation from config
        // pos: [x, y, z, rx, ry, rz] - translations in mm, rotations in degrees

        // Convert degrees to radians for rotations
        const rx = conveyor.pos[3] * Math.PI / 180;
        const ry = conveyor.pos[4] * Math.PI / 180;
        const rz = conveyor.pos[5] * Math.PI / 180;
        const euler = new Euler(rx, ry, rz, 'XYZ');
        group.quaternion.setFromEuler(euler);

        // unfortunetly, BoxGeometry places the orgin of the part at the center, while Adeeb robotics places the origin at the corner
        // so a rotation of the part is done againts the center and not the corner, which requires that we not only apply a translation
        // vector from the center to the corner, but also it needs to be rotated
        const corner_to_center = new Vector3(length/2.0, width/2.0, height/2.0);
        corner_to_center.applyEuler(euler);

        const x = conveyor.pos[0] / 1000 + corner_to_center.x; // mm to meters
        const y = conveyor.pos[1] / 1000 + corner_to_center.y;
        const z = conveyor.pos[2] / 1000 + corner_to_center.z;
        group.position.set(x, y, z);

        return group;
    }

    /**
     * Create a container mesh from config
     */
    private createContainerMesh(container: any, index: number): Group {
        const group = new Group();
        group.name = `container_${index}`;

        // Convert mm to meters for Three.js scene
        const length = container.length / 1000;
        const width = container.width / 1000;
        const height = container.height / 1000;

        // Create box geometry
        const geometry = new BoxGeometry(length, width, height);

        const material = new MeshStandardMaterial({
            color: 0x3b82f6,  // Blue color
            metalness: 0.2,
            roughness: 0.8,
            transparent: true,
            opacity: 0.6
        });

        const mesh = new Mesh(geometry, material);
        group.add(mesh);

        // Apply position and rotation from config
        // pos: [x, y, z, rx, ry, rz] - translations in mm, rotations in degrees

        // Convert degrees to radians for rotations
        const rx = container.pos[3] * Math.PI / 180;
        const ry = container.pos[4] * Math.PI / 180;
        const rz = container.pos[5] * Math.PI / 180;
        const euler = new Euler(rx, ry, rz, 'XYZ');
        group.quaternion.setFromEuler(euler);

        // unfortunetly, BoxGeometry places the orgin of the part at the center, while Adeeb robotics places the origin at the corner
        // so a rotation of the part is done againts the center and not the corner, which requires that we not only apply a translation
        // vector from the center to the corner, but also it needs to be rotated
        const corner_to_center = new Vector3(length/2.0, width/2.0, -height/2.0); // use -height/2 bec container height extends in neg z dir of the container frame
        corner_to_center.applyEuler(euler);

        const x = container.pos[0] / 1000 + corner_to_center.x; // mm to meters
        const y = container.pos[1] / 1000 + corner_to_center.y;
        const z = container.pos[2] / 1000 + corner_to_center.z;
        group.position.set(x, y, z);

        return group;
    }

    /**
     * Clear all workspace objects (conveyors and containers)
     */
    private clearWorkspaceObjects(): void {
        // Clear conveyors
        this.conveyorMeshes.forEach(mesh => {
            this.rootGroup.remove(mesh);
            mesh.traverse((obj: any) => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) obj.material.dispose();
            });
        });
        this.conveyorMeshes.clear();

        // Clear containers
        this.containerMeshes.forEach(mesh => {
            this.rootGroup.remove(mesh);
            mesh.traverse((obj: any) => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) obj.material.dispose();
            });
        });
        this.containerMeshes.clear();
    }

    /**
     * Start the render loop.
     *
     * The loop pulls the latest precomputed orientations from the bound source
     * and applies them to the meshes on each throttled frame. There is no
     * "needsUpdate" gate — the renderer runs at a steady cadence, matching
     * the model's natural motion. No reactive subscriptions are involved.
     */
    public startRendering(): void {
        // If the render loop is already running, do not start it again
        if (this.animationFrameId !== null) {
            logger.info('Rendering already active, restarting...');
            this.stopRendering();
        }

        let lastFrameTime = 0;
        const targetFPS = 30; // Adjust as needed
        const frameInterval = 1000 / targetFPS;

        const animate = (timestamp: number) => {
            this.animationFrameId = requestAnimationFrame(animate);

            // Throttle work to ~targetFPS regardless of monitor refresh rate
            const delta = timestamp - lastFrameTime;
            if (delta < frameInterval) return;
            lastFrameTime = timestamp - (delta % frameInterval);

            // Always update controls for smooth interaction (needed for damping)
            this.controls.update();

            // Pull the latest snapshot and apply to the meshes — no math here
            const orientations = this.getLatestOrientations?.() ?? null;
            if (orientations) {
                try {
                    this.applyOrientations(orientations);
                } catch (e) {
                    logger.warn('Failed to apply orientations in animate loop:', e);
                }
            }

            // Pure draw. No second WebGL pass for the disabled axes helper.
            this.renderer.render(this.scene, this.camera);
        };

        animate(performance.now());
    }

    /**
     * Stop the render loop
     */
    public stopRendering(): void {
        if (this.animationFrameId !== null) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }

    /**
     * Update the scene background color (e.g. for theme changes)
     * Accepts any color format that Three.js Color supports (rgb, hex, etc.)
     */
    public updateBackgroundColor(color: string): void {
        this.scene.background = new Color(color);
        // Animate loop will redraw on the next throttled frame.
    }

    /**
     * Clean up resources
     */
    public dispose(): void {
        this.stopRendering();

        // Clean up workspace objects
        this.clearWorkspaceObjects();

        // Clean up ResizeObserver
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }

        // Dispose of Three.js resources
        this.renderer.dispose();

        // Clean up axes helper resources
        if (this.axesRenderer) {
            this.axesRenderer.dispose();
            this.axesRenderer.domElement.remove();
        }

        // Clean up main scene resources
        this.scene.traverse((object: any) => {
            if (object.geometry) {
                object.geometry.dispose();
            }
            if (object.material) {
                if (Array.isArray(object.material)) {
                    object.material.forEach((material: any) => material.dispose());
                } else {
                    object.material.dispose();
                }
            }
        });

        // Remove canvas from DOM
        this.renderer.domElement.remove();

        // Clean up controls
        this.controls.dispose();

        // Clear part meshes mapping
        this.partMeshes.clear();
    }
}
