import {
    Scene,
    PerspectiveCamera,
    WebGLRenderer,
    AmbientLight,
    DirectionalLight,
    HemisphereLight,
    Vector3,
    Vector2,
    Group,
    GridHelper,
    Color,
    AxesHelper,
    Quaternion,
    Euler,
    BoxGeometry,
    MeshStandardMaterial,
    Mesh,
    ArrowHelper,
    CylinderGeometry,
    ConeGeometry
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type { RobotModel, RobotPartOrientations } from '../robo_models/interfaces/robot_model';
import type { WorkspaceModel } from '$lib/types/config.types';
import { degreesToRadians } from '$lib/robo_models/interfaces/position-units';
import { uiConfig } from '$lib/stores/system/ui-config.svelte';
import { logger } from '../utils/logger';

/**
 * Cached part binding for zero-allocation hot-path interpolation
 */
interface PartBinding {
  name: string;
  mesh: Group;
  startPos: Vector3;
  startQuat: Quaternion;
  targetPos: Vector3;
  targetQuat: Quaternion;
}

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

    /** Whether to smoothly interpolate motion between telemetry snapshots */
    enableInterpolation?: boolean;

    /** Use a Z-up robot frame for SerialDH scenes instead of the Delta frame. */
    serialDhZUp?: boolean;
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
    pixelRatio: 1,
    enableInterpolation: true,
    serialDhZUp: false
};

const CAMERA_VIEW_COOKIE = 'simulator-camera-view';

function readSavedCameraView(): { position: [number, number, number]; target: [number, number, number] } | undefined {
    if (typeof document === 'undefined') return;
    const cookie = document.cookie.split('; ').find((item) => item.startsWith(`${CAMERA_VIEW_COOKIE}=`));
    if (!cookie) return;
    try {
        const view = JSON.parse(decodeURIComponent(cookie.slice(CAMERA_VIEW_COOKIE.length + 1)));
        const validVector = (value: unknown): value is [number, number, number] =>
            Array.isArray(value) && value.length === 3 && value.every((part) => typeof part === 'number' && Number.isFinite(part));
        if (validVector(view.position) && validVector(view.target)) return view;
    } catch {
        // Ignore malformed cookies and use the configured defaults.
    }
}

function saveCameraView(position: Vector3, target: Vector3): void {
    if (typeof document === 'undefined') return;
    const value = encodeURIComponent(JSON.stringify({ position: position.toArray(), target: target.toArray() }));
    document.cookie = `${CAMERA_VIEW_COOKIE}=${value}; Max-Age=31536000; Path=/; SameSite=Lax`;
    window.dispatchEvent(new CustomEvent('simulator-camera-view-change'));
}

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
    private partBindings: PartBinding[] = [];
    private partBindingsMap = new Map<string, PartBinding>();
    private endEffectorFrameAxes: Group | null = null;
    private endEffectorFrameAxesParent: Group | null = null;
    private endEffectorRotationOutput: Group | null = null;
    private conveyorMeshes = new Map<string, Group>();
    private containerMeshes = new Map<string, Group>();
    private workspaceGroup = new Group();
    private fixedWorkspaceModels: Group[] = [];
    private workspaceModelGeneration = 0;

    // Global transformation for converting from robot model's coordinate system to Three.js scene's coordinate system.
    // Rotates PI/2 around X to transform from robotics frame (+Z down default) to Three.js scene's frame.
    private readonly GLOBAL_TRANSFORM: Quaternion;

    // Camera settings
    private readonly CAMERA_SETTINGS = {
        fov: 60,
        near: 0.1,
        far: 1000,
    };

    // Axes helper properties (Single-renderer viewport pass)
    private axesScene: Scene | null = null;
    private axesCamera: PerspectiveCamera | null = null;
    private axesRootGroup: Group | null = null;
    private readonly axesCameraDir = new Vector3();
    private readonly viewSize = new Vector2();

    // Interpolation and adaptive render loop state
    private isRenderingActive = false;
    private isInterpolating = false;
    private singleFrameRequested = false;
    private singleFrameId: number | null = null;
    private interpolationStartTime = 0;
    private interpolationDuration = 200; // ms
    private lastSnapshotTime = 0;
    private lastPulledOrientations: RobotPartOrientations | null = null;

    constructor(container: HTMLElement, options: Viz3dRendererOptions = {}) {
        // Pull out the runtime callback before merging config with defaults.
        // The callback is never part of `this.config` — only the static tunables are.
        const { getLatestOrientations, ...tunables } = options;
        this.config = { ...DEFAULT_CONFIG, ...tunables };
        this.getLatestOrientations = getLatestOrientations ?? null;
        this.GLOBAL_TRANSFORM = new Quaternion().setFromEuler(
            new Euler(this.config.serialDhZUp ? -Math.PI / 2 : Math.PI / 2, 0, 0, 'XYZ')
        );

        // Create scene and root group
        this.scene = new Scene();
        const backgroundColor = new Color(this.config.backgroundColor);
        this.scene.background = backgroundColor;

        // Create root group and apply global transform
        this.rootGroup = new Group();
        this.rootGroup.quaternion.copy(this.GLOBAL_TRANSFORM);
        this.rootGroup.add(this.workspaceGroup);
        this.scene.add(this.rootGroup);

        // Set up camera
        const aspect = container.clientWidth / container.clientHeight;
        this.camera = new PerspectiveCamera(
            this.CAMERA_SETTINGS.fov,
            aspect,
            this.CAMERA_SETTINGS.near,
            this.CAMERA_SETTINGS.far);
        const savedView = readSavedCameraView();
        this.camera.position.set(...(savedView?.position ?? this.config.cameraPosition));
        this.camera.lookAt(new Vector3(...(savedView?.target ?? this.config.cameraTarget)));

        // Set up renderer
        this.renderer = new WebGLRenderer(WEBGL_SETTINGS);
        // Keep the manual clear pass aligned with the scene background. This
        // matters on Linux/Mesa where the canvas clear color can otherwise be
        // shown behind the scene as white when autoClear is disabled.
        this.renderer.setClearColor?.(backgroundColor, 1);
        this.renderer.setSize(container.clientWidth, container.clientHeight);
        this.renderer.setPixelRatio(this.config.pixelRatio);
        this.renderer.shadowMap.enabled = false; // Disable shadows for better performance
        this.renderer.autoClear = false; // Manual clear for multi-pass viewport overlay
        container.appendChild(this.renderer.domElement);

        // Set up controls without damping (renders on-demand via 'change' event when idle)
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = false;
        this.controls.addEventListener('change', () => {
            saveCameraView(this.camera.position, this.controls.target);
            this.requestSingleFrame();
        });
        window.addEventListener('simulator-camera-view-request', this.handleCameraViewRequest);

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
        // Broad sky/floor fill prevents dark sides from collapsing into flat
        // silhouettes while keeping enough contrast for metallic surfaces.
        const hemisphereLight = new HemisphereLight(0xdceaff, 0x263247, 1.15);
        this.scene.add(hemisphereLight);

        const ambientLight = new AmbientLight(0xffffff, 0.32);
        this.scene.add(ambientLight);

        // Warm key light and cool blue fill/rim lights make white, black and
        // blue material details readable without changing robot geometry.
        const keyLight = new DirectionalLight(0xfff2df, 2.2);
        keyLight.position.set(5, 8, 6);
        const fillLight = new DirectionalLight(0x9bbdff, 1.05);
        fillLight.position.set(-6, 3, 4);
        const rimLight = new DirectionalLight(0xffffff, 1.4);
        rimLight.position.set(1, 5, -6);
        this.scene.add(keyLight, fillLight, rimLight);
    }

    /**
     * Set up axes helper overlay scene and camera for single-renderer viewport pass
     */
    private setupAxesHelper(): void {
        // Create axes scene and camera
        this.axesScene = new Scene();
        this.axesCamera = new PerspectiveCamera(50, 1, 1, 1000);

        // Create root group for axes and apply global transform
        this.axesRootGroup = new Group();
        this.axesRootGroup.quaternion.copy(this.GLOBAL_TRANSFORM);
        this.axesScene.add(this.axesRootGroup);

        // Add axes helper to scene
        const axesHelper = new AxesHelper(this.config.axesHelperSize);
        this.axesRootGroup.add(axesHelper);

        // Set initial camera position
        this.axesCamera.position.set(200, 200, 200);
        this.axesCamera.lookAt(new Vector3(0, 0, 0));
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
        this.requestSingleFrame();
    }

    /**
     * ✅ Set up robot visuals (one-time setup during model loading)
     */
    public setupRobotVisuals(model: RobotModel): void {
        const object3D = model.getObject3D();

        // ✅ Map part names and build pre-allocated PartBinding cache
        this.mapPartMeshes(object3D);

        // Apply the seeded snapshot (if any) immediately to guarantee a consistent first frame
        const seeded = this.getLatestOrientations?.() ?? null;
        if (seeded) {
            try {
                this.lastPulledOrientations = seeded;
                this.applyOrientationsImmediately(seeded);
            } catch (e) {
                logger.warn('Failed to apply seeded orientations on init:', e);
            }
        }

        // ✅ NOW add the group to the scene
        // The robot frame currently coincides with the global frame in the backend,
        // but attach the marker to the robot model so it follows future base poses.
        object3D.add(this.createFrameAxes('robot_frame_axes', 0.25));
        const platformBinding = this.partBindings.find(({ name }) => /^(?:.*[_-])?platform$/i.test(name));
        const rotationOutputBinding = this.partBindings.find(({ name }) => /^lowerRz$/i.test(name));
        const endEffectorBinding = platformBinding
            ?? this.partBindings.find(({ name }) => /^link7$/i.test(name))
            ?? this.partBindings.find(({ name }) => /end.?effector|tool|flange/i.test(name))
            ?? this.partBindings.filter(({ name }) => !/base|frame/i.test(name)).at(-1);
        if (endEffectorBinding) {
            this.endEffectorFrameAxes = this.createFrameAxes('end_effector_frame_axes');
            endEffectorBinding.mesh.add(this.endEffectorFrameAxes);
            if (platformBinding && rotationOutputBinding) {
                this.endEffectorFrameAxesParent = platformBinding.mesh;
                this.endEffectorRotationOutput = rotationOutputBinding.mesh;
                this.syncEndEffectorFrameAxes();
            }
        }
        this.rootGroup.add(object3D);

        // Align axes gizmo with model's root mounting orientation
        if (this.axesRootGroup) {
            this.axesRootGroup.quaternion.copy(this.GLOBAL_TRANSFORM).multiply(object3D.quaternion);
        }

        // Workspace poses are already expressed in the world frame. Do not
        // inherit the robot base mounting transform here: that would apply
        // the robot pose to every conveyor, container, and camera a second
        // time instead of keeping each object's pose world-relative.
        this.workspaceGroup.position.set(0, 0, 0);
        this.workspaceGroup.quaternion.identity();

        this.requestSingleFrame();
    }

    /** Add another robot to the same scene without replacing the primary robot bindings. */
    public addRobotVisuals(model: RobotModel, position: [number, number, number] = [0, 0, 0]): void {
        const object3D = model.getObject3D();
        object3D.position.set(...position);
        object3D.add(this.createFrameAxes(`robot_${this.additionalRobotRoots.length + 1}_base_axes`, 0.25));
        this.additionalRobotRoots.push(object3D);
        this.rootGroup.add(object3D);
        this.requestSingleFrame();
    }

    private additionalRobotRoots: Group[] = [];

    /** Apply group-specific feedback to an additional robot in the shared scene. */
    public updateAdditionalRobot(index: number, orientations: RobotPartOrientations): void {
        const root = this.additionalRobotRoots[index];
        if (!root) return;
        root.traverse((child) => {
            if (!(child instanceof Group) || !child.name) return;
            const orientation = (orientations as any)[child.name];
            if (orientation?.o && orientation?.R) {
                child.position.copy(orientation.o);
                child.quaternion.copy(orientation.R);
            }
        });
        this.requestSingleFrame();
    }

    public clearAdditionalRobots(): void {
        for (const root of this.additionalRobotRoots) this.rootGroup.remove(root);
        this.additionalRobotRoots = [];
    }

    /**
     * Immediate pose assignment without interpolation (used on initial seed / model load)
     */
    private applyOrientationsImmediately(orientations: RobotPartOrientations): void {
        for (let i = 0; i < this.partBindings.length; i++) {
            const b = this.partBindings[i];
            const orientation = (orientations as any)[b.name];
            if (orientation?.o && orientation?.R) {
                b.mesh.position.copy(orientation.o);
                b.mesh.quaternion.copy(orientation.R);
                b.startPos.copy(orientation.o);
                b.startQuat.copy(orientation.R);
                b.targetPos.copy(orientation.o);
                b.targetQuat.copy(orientation.R);
            }
        }
        this.syncEndEffectorFrameAxes();
    }

    private syncEndEffectorFrameAxes(): void {
        if (!this.endEffectorFrameAxes || !this.endEffectorFrameAxesParent || !this.endEffectorRotationOutput) return;

        this.endEffectorFrameAxes.quaternion
            .copy(this.endEffectorFrameAxesParent.quaternion)
            .invert()
            .multiply(this.endEffectorRotationOutput.quaternion);
    }

    // Change detection thresholds for idle-sleep gating (in scene units / meters and quaternion alignment)
    private static readonly EPSILON_POS_SQ = 1e-8; // (0.1 mm)^2
    private static readonly EPSILON_QUAT = 1e-6;   // ~0.08 degrees

    /**
     * Check if incoming part orientations differ from the current target pose.
     * In-place comparison with ZERO allocations in the hot path.
     */
    private hasOrientationsChanged(orientations: RobotPartOrientations): boolean {
        if (this.partBindings.length === 0) return false;

        for (let i = 0; i < this.partBindings.length; i++) {
            const b = this.partBindings[i];
            const orientation = (orientations as any)[b.name];
            if (!orientation?.o || !orientation?.R) continue;

            if (b.targetPos.distanceToSquared(orientation.o) > Viz3dRenderer.EPSILON_POS_SQ) {
                return true;
            }

            // Absolute dot product to handle antipodal quaternion equivalence (q == -q)
            const dot = b.targetQuat.dot(orientation.R);
            if (1 - Math.abs(dot) > Viz3dRenderer.EPSILON_QUAT) {
                return true;
            }
        }

        return false;
    }

    /**
     * Update target orientations for smooth interpolation.
     * In-place target updates with ZERO allocations in the hot path.
     * If the incoming orientations match the existing target pose, interpolation
     * timestamps are NOT reset, allowing in-flight interpolation to conclude and
     * the render loop to sleep (0 FPS / 0% CPU).
     */
    public updateOrientations(orientations: RobotPartOrientations, durationMs?: number): void {
        this.lastPulledOrientations = orientations;

        const changed = this.hasOrientationsChanged(orientations);

        // If interpolation is disabled, apply snapshot immediately and render a single frame on demand
        if (!this.config.enableInterpolation) {
            if (changed) {
                this.applyOrientationsImmediately(orientations);
                this.requestSingleFrame();
            }
            return;
        }

        // If targets are unchanged:
        // - If already idle, stay asleep (no-op).
        // - If actively interpolating, do NOT reset interpolation timestamps;
        //   allow in-flight interpolation to finish and transition to idle.
        if (!changed) {
            return;
        }

        const now = performance.now();

        // Measure or use explicit interval for interpolation duration.
        // If resuming from idle, default to 200ms rather than measuring from the stale snapshot time.
        if (durationMs && durationMs > 0) {
            this.interpolationDuration = durationMs;
        } else if (this.isInterpolating && this.lastSnapshotTime > 0) {
            const measured = now - this.lastSnapshotTime;
            // Clamp to sensible range [50ms, 1000ms] to avoid erratic speeds during hiccups
            this.interpolationDuration = Math.max(50, Math.min(measured, 1000));
        } else {
            this.interpolationDuration = 200;
        }
        this.lastSnapshotTime = now;
        this.interpolationStartTime = now;

        // Shift current mesh pose to start, set new target pose
        for (let i = 0; i < this.partBindings.length; i++) {
            const b = this.partBindings[i];
            const orientation = (orientations as any)[b.name];
            if (orientation?.o && orientation?.R) {
                b.startPos.copy(b.mesh.position);
                b.startQuat.copy(b.mesh.quaternion);
                b.targetPos.copy(orientation.o);
                b.targetQuat.copy(orientation.R);
            }
        }

        this.isInterpolating = true;
        this.wakeRenderLoop();
    }

    /**
     * Dynamically enable or disable interpolation at runtime
     */
    public setInterpolationEnabled(enabled: boolean): void {
        this.config.enableInterpolation = enabled;
        if (!enabled && this.isInterpolating) {
            // Instantly snap to target pose and put loop to sleep
            for (let i = 0; i < this.partBindings.length; i++) {
                const b = this.partBindings[i];
                b.mesh.position.copy(b.targetPos);
                b.mesh.quaternion.copy(b.targetQuat);
                b.startPos.copy(b.targetPos);
                b.startQuat.copy(b.targetQuat);
            }
            this.isInterpolating = false;
            this.requestSingleFrame();
        }
    }

    /**
     * Check whether interpolation is currently enabled
     */
    public isInterpolationEnabled(): boolean {
        return this.config.enableInterpolation;
    }

    /**
     * Backward-compatible alias for tests / legacy callers
     */
    public updateRobotVisuals(orientations: RobotPartOrientations): void {
        this.updateOrientations(orientations);
    }

    /**
     * Pull latest orientations from getter and start interpolating if changed
     */
    public notifyNewOrientations(): void {
        const latest = this.getLatestOrientations?.() ?? null;
        if (latest) {
            this.updateOrientations(latest);
        }
    }

    /**
     * Legacy internal helper maintained for compatibility
     */
    private applyOrientations(partOrientations: RobotPartOrientations): void {
        this.applyOrientationsImmediately(partOrientations);
    }

    /**
     * ✅ Helper method to map part names to their mesh groups and initialize PartBindings
     */
    private mapPartMeshes(object3D: Group): void {
        this.partMeshes.clear();
        this.partBindings = [];
        this.partBindingsMap.clear();
        this.endEffectorFrameAxes = null;
        this.endEffectorFrameAxesParent = null;
        this.endEffectorRotationOutput = null;

        object3D.traverse((child) => {
            if (child instanceof Group && child.name) {
                this.partMeshes.set(child.name, child);
                const binding: PartBinding = {
                    name: child.name,
                    mesh: child,
                    startPos: child.position.clone(),
                    startQuat: child.quaternion.clone(),
                    targetPos: child.position.clone(),
                    targetQuat: child.quaternion.clone()
                };
                this.partBindings.push(binding);
                this.partBindingsMap.set(child.name, binding);
            }
        });
    }

    /**
     * Setup workspace objects (conveyors and containers)
     */
    public setupWorkspaceObjects(conveyors: any[], containers: any[], cameras: any[] = [], fixedModels: WorkspaceModel[] = []): void {
        // Clear existing workspace objects
        this.clearWorkspaceObjects();

        // Create conveyor meshes
        conveyors.forEach((conveyor, idx) => {
            const conveyorGroup = this.createConveyorMesh(conveyor, idx);
            this.conveyorMeshes.set(conveyor.id || `${idx}`, conveyorGroup);
            this.workspaceGroup.add(conveyorGroup);
        });

        // Create container meshes
        containers.forEach((container, idx) => {
            const containerGroup = this.createContainerMesh(container, idx);
            this.containerMeshes.set(container.id || `${idx}`, containerGroup);
            this.workspaceGroup.add(containerGroup);
        });

        cameras.forEach((camera, idx) => {
            if (!camera.pos || camera.pos.length < 6) return;
            const cameraGroup = new Group();
            cameraGroup.name = `camera_${idx}`;
            const nearestConveyor = conveyors.reduce((nearest: number, conveyor: any) => {
                if (!conveyor.pos || conveyor.pos.length < 3) return nearest;
                const dx = camera.pos[0] - conveyor.pos[0];
                const dy = camera.pos[1] - conveyor.pos[1];
                const dz = camera.pos[2] - conveyor.pos[2];
                return Math.min(nearest, Math.sqrt(dx * dx + dy * dy + dz * dz));
            }, Infinity);
            const height = Number.isFinite(nearestConveyor) ? Math.max(nearestConveyor / 1000, 0.01) : 1;
            const radius = Math.tan(degreesToRadians(50)) * height;
            const cone = new Mesh(
                new ConeGeometry(radius, height, 48),
                new MeshStandardMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.02, depthWrite: false, side: 2 })
            );
            // ConeGeometry's tip is +Y. Rotate the tip toward camera-local -Z,
            // leaving the wide base 1 m forward along camera-local +Z.
            cone.rotation.x = -Math.PI / 2;
            cone.position.z = height / 2;
            cameraGroup.add(cone);
            cameraGroup.position.set(camera.pos[0] / 1000, camera.pos[1] / 1000, camera.pos[2] / 1000);
            // Config rotations are extrinsic world-frame XYZ (equivalent to
            // applying the Euler angles in ZYX order to the local object).
            cameraGroup.quaternion.setFromEuler(new Euler(degreesToRadians(camera.pos[3]), degreesToRadians(camera.pos[4]), degreesToRadians(camera.pos[5]), 'ZYX'));
            this.workspaceGroup.add(cameraGroup);
        });

        const modelGeneration = ++this.workspaceModelGeneration;
        void this.loadFixedWorkspaceModels(fixedModels, modelGeneration);

        this.requestSingleFrame();
    }

    private async loadFixedWorkspaceModels(models: WorkspaceModel[], generation: number): Promise<void> {
        if (!models.length) return;
        const loader = new GLTFLoader();
        if (uiConfig.visualization.useDraco) {
            const dracoLoader = new DRACOLoader();
            dracoLoader.setDecoderPath('/draco/');
            loader.setDRACOLoader(dracoLoader);
        }
        try {
            const loadedScenes = await Promise.all(models.map(async (model) => {
                const gltf = await loader.loadAsync(model.path);
                return { model, scene: gltf.scene };
            }));
            if (generation !== this.workspaceModelGeneration) {
                loadedScenes.forEach(({ scene }) => this.disposeObjectTree(scene));
                return;
            }
            for (const { model, scene } of loadedScenes) {
                scene.name = `workspace_model_${model.id}`;
                scene.position.set(model.pos[0] / 1000, model.pos[1] / 1000, model.pos[2] / 1000);
                scene.rotation.set(degreesToRadians(model.pos[3]), degreesToRadians(model.pos[4]), degreesToRadians(model.pos[5]), 'ZYX');
                if (model.scale) scene.scale.set(...model.scale);
                this.workspaceGroup.add(scene);
                this.fixedWorkspaceModels.push(scene);
            }
            this.requestSingleFrame();
        } catch (error) {
            logger.error('Failed to load fixed workspace GLB model:', error);
        }
    }

    private disposeObjectTree(root: Group): void {
        root.traverse((object: any) => {
            object.geometry?.dispose?.();
            if (Array.isArray(object.material)) object.material.forEach((material: any) => material?.dispose?.());
            else object.material?.dispose?.();
        });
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
        const rx = degreesToRadians(conveyor.pos[3]);
        const ry = degreesToRadians(conveyor.pos[4]);
        const rz = degreesToRadians(conveyor.pos[5]);
        const euler = new Euler(rx, ry, rz, 'ZYX');
        group.quaternion.setFromEuler(euler);

        // unfortunetly, BoxGeometry places the orgin of the part at the center, while Adeeb robotics places the origin at the corner
        // so a rotation of the part is done againts the center and not the corner, which requires that we not only apply a translation
        // vector from the center to the corner, but also it needs to be rotated
        const corner_to_center = new Vector3(length/2.0, width/2.0, height/2.0);
        corner_to_center.applyEuler(euler);

        const frameAxes = this.createFrameAxes(`conveyor_${index}_frame_axes`);
        frameAxes.position.set(-length / 2, -width / 2, -height / 2);
        group.add(frameAxes);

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
        const rx = degreesToRadians(container.pos[3]);
        const ry = degreesToRadians(container.pos[4]);
        const rz = degreesToRadians(container.pos[5]);
        const euler = new Euler(rx, ry, rz, 'ZYX');
        group.quaternion.setFromEuler(euler);

        // unfortunetly, BoxGeometry places the orgin of the part at the center, while Adeeb robotics places the origin at the corner
        // so a rotation of the part is done againts the center and not the corner, which requires that we not only apply a translation
        // vector from the center to the corner, but also it needs to be rotated
        const corner_to_center = new Vector3(length/2.0, width/2.0, -height/2.0); // use -height/2 bec container height extends in neg z dir of the container frame
        corner_to_center.applyEuler(euler);

        const frameAxes = this.createFrameAxes(`container_${index}_frame_axes`);
        frameAxes.position.set(-length / 2, -width / 2, height / 2);
        group.add(frameAxes);

        const x = container.pos[0] / 1000 + corner_to_center.x; // mm to meters
        const y = container.pos[1] / 1000 + corner_to_center.y;
        const z = container.pos[2] / 1000 + corner_to_center.z;
        group.position.set(x, y, z);

        return group;
    }

    /** Create RGB XYZ arrow markers (scene units are meters). */
    private createFrameAxes(name: string, length = 0.1): Group {
        const axes = new Group();
        axes.name = name;
        const headLength = length * 0.25;
        const headWidth = length * 0.12;
        const shaftRadius = length * 0.03;
        const directions = [
            { direction: new Vector3(1, 0, 0), color: 0xff0000 },
            { direction: new Vector3(0, 1, 0), color: 0x00aa00 },
            { direction: new Vector3(0, 0, 1), color: 0x0000ff }
        ];
        for (const { direction, color } of directions) {
            const arrow = new ArrowHelper(direction, new Vector3(), length, color, headLength, headWidth);
            // ArrowHelper's shaft is a Line (whose linewidth is ignored by WebGL),
            // so overlay a narrow cylinder to make the colored shaft visibly thicker.
            const shaft = new Mesh(
                new CylinderGeometry(shaftRadius, shaftRadius, length - headLength, 8),
                new MeshStandardMaterial({ color })
            );
            // ArrowHelper rotates its children to the selected axis, so keep the
            // cylinder on its local +Y axis and let the parent orient it once.
            shaft.position.y = (length - headLength) / 2;
            arrow.add(shaft);
            axes.add(arrow);
        }
        return axes;
    }

    /**
     * Clear all workspace objects (conveyors and containers)
     */
    private clearWorkspaceObjects(): void {
        this.workspaceModelGeneration += 1;
        this.fixedWorkspaceModels.forEach((model) => {
            this.workspaceGroup.remove(model);
            this.disposeObjectTree(model);
        });
        this.fixedWorkspaceModels = [];

        // Clear conveyors
        this.conveyorMeshes.forEach(mesh => {
            this.workspaceGroup.remove(mesh);
            mesh.traverse((obj: any) => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) obj.material.dispose();
            });
        });
        this.conveyorMeshes.clear();

        // Clear containers
        this.containerMeshes.forEach(mesh => {
            this.workspaceGroup.remove(mesh);
            mesh.traverse((obj: any) => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) obj.material.dispose();
            });
        });
        this.containerMeshes.clear();
    }

    /**
     * Render both the main scene and the axes helper overlay using a single WebGLRenderer.
     * WebGL autoClear is disabled on this renderer; we clear manually, render main scene,
     * clear depth buffer, and render axes helper into a corner scissor/viewport box.
     */
    private renderScene(): void {
        if (!this.isRenderingActive) return;

        this.renderer.getSize(this.viewSize);
        const width = this.viewSize.x;
        const height = this.viewSize.y;
        if (width <= 0 || height <= 0) return;

        // 1. Clear color and depth buffers
        this.renderer.clear();

        // 2. Main scene pass across full viewport
        this.renderer.setViewport(0, 0, width, height);
        this.renderer.setScissorTest(false);
        this.renderer.render(this.scene, this.camera);

        // 3. Axes helper overlay pass
        if (this.axesCamera && this.axesScene) {
            this.renderer.clearDepth();

            // Orient axes camera relative to OrbitControls target
            this.axesCameraDir.subVectors(this.camera.position, this.controls.target).normalize().multiplyScalar(200);
            this.axesCamera.position.copy(this.axesCameraDir);
            this.axesCamera.lookAt(0, 0, 0);
            this.axesCamera.up.copy(this.camera.up);

            const { left, top, size: helperSize } = this.config.axesHelperPosition;
            // WebGL viewport origin (0, 0) is bottom-left
            const bottom = height - top - helperSize;
            this.renderer.setViewport(left, bottom, helperSize, helperSize);
            this.renderer.setScissor(left, bottom, helperSize, helperSize);
            this.renderer.setScissorTest(true);
            this.renderer.render(this.axesScene, this.axesCamera);

            // Reset viewport and scissor for next frame
            this.renderer.setScissorTest(false);
            this.renderer.setViewport(0, 0, width, height);
        }
    }

    /**
     * Request a single-frame render on demand (e.g. for camera drag or static changes when idle)
     */
    public requestSingleFrame(): void {
        if (!this.isRenderingActive) return;
        if (this.animationFrameId !== null) return;
        if (this.singleFrameId !== null) return;

        this.singleFrameRequested = true;
        this.singleFrameId = requestAnimationFrame(() => {
            this.singleFrameId = null;
            this.singleFrameRequested = false;
            if (!this.isRenderingActive) return;
            if (this.animationFrameId === null) {
                this.renderScene();
            }
        });
    }

    /**
     * Wake the adaptive render loop when interpolation is active.
     * When interpolation finishes and grace window expires, the loop puts itself
     * to sleep (cancelling further rAF requests), achieving 0 FPS and 0% CPU at idle.
     */
    private wakeRenderLoop(): void {
        if (this.animationFrameId !== null) return;
        if (!this.isRenderingActive) return;

        const animate = (timestamp: number) => {
            if (!this.isRenderingActive) {
                this.animationFrameId = null;
                return;
            }

            if (this.isInterpolating) {
                const elapsed = timestamp - this.interpolationStartTime;
                const alpha = Math.min(1.0, elapsed / Math.max(1, this.interpolationDuration));

                // Hot-path interpolation: ZERO allocations, pure in-place lerp & slerp
                for (let i = 0; i < this.partBindings.length; i++) {
                    const b = this.partBindings[i];
                    b.mesh.position.lerpVectors(b.startPos, b.targetPos, alpha);
                    b.mesh.quaternion.slerpQuaternions(b.startQuat, b.targetQuat, alpha);
                }

                // Check if target reached
                if (alpha >= 1.0) {
                    // Snap exactly to target pose on completion
                    for (let i = 0; i < this.partBindings.length; i++) {
                        const b = this.partBindings[i];
                        b.mesh.position.copy(b.targetPos);
                        b.mesh.quaternion.copy(b.targetQuat);
                    }

                    // Grace period: allow 100ms beyond interval before sleeping
                    if (elapsed >= this.interpolationDuration + 100) {
                        this.isInterpolating = false;
                    }
                }
                this.syncEndEffectorFrameAxes();
            }

            this.renderScene();

            // Continue loop while interpolating; sleep when stationary
            if (this.isInterpolating) {
                this.animationFrameId = requestAnimationFrame(animate);
            } else {
                this.animationFrameId = null;
            }
        };

        this.animationFrameId = requestAnimationFrame(animate);
    }

    /**
     * Start the visualization renderer.
     * Renders initial frame and stands ready to interpolate or render on-demand.
     */
    public startRendering(): void {
        this.isRenderingActive = true;

        // Apply seeded pose if available
        const initial = this.getLatestOrientations?.() ?? null;
        if (initial) {
            this.lastPulledOrientations = initial;
            this.applyOrientationsImmediately(initial);
        }

        this.requestSingleFrame();
    }

    /**
     * Stop the render loop
     */
    public stopRendering(): void {
        this.isRenderingActive = false;
        this.isInterpolating = false;
        if (this.animationFrameId !== null) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
        if (this.singleFrameId !== null) {
            cancelAnimationFrame(this.singleFrameId);
            this.singleFrameId = null;
            this.singleFrameRequested = false;
        }
    }

    /**
     * Update the scene background color (e.g. for theme changes)
     * Accepts any color format that Three.js Color supports (rgb, hex, etc.)
     */
    public updateBackgroundColor(color: string): void {
        const backgroundColor = new Color(color);
        this.scene.background = backgroundColor;
        this.renderer.setClearColor?.(backgroundColor, 1);
        this.requestSingleFrame();
    }

    private readonly handleCameraViewRequest = (event: Event): void => {
        const detail = (event as CustomEvent<{ position?: number[]; target?: number[] }>).detail;
        if (!detail || detail.position?.length !== 3 || detail.target?.length !== 3 ||
            ![...detail.position, ...detail.target].every(Number.isFinite)) return;
        this.camera.position.set(...detail.position as [number, number, number]);
        this.controls.target.set(...detail.target as [number, number, number]);
        this.camera.lookAt(this.controls.target);
        this.controls.update();
        this.requestSingleFrame();
    };

    /**
     * Clean up resources
     */
    public dispose(): void {
        this.stopRendering();
        window.removeEventListener('simulator-camera-view-request', this.handleCameraViewRequest);

        // Clean up workspace objects
        this.clearWorkspaceObjects();

        // Clean up ResizeObserver
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }

        // Dispose of Three.js renderer
        this.renderer.dispose();

        // Clean up axes helper resources
        if (this.axesScene) {
            this.axesScene.traverse((object: any) => {
                if (object.geometry) object.geometry.dispose();
                if (object.material) {
                    if (Array.isArray(object.material)) {
                        object.material.forEach((mat: any) => mat.dispose());
                    } else {
                        object.material.dispose();
                    }
                }
            });
            this.axesScene = null;
            this.axesCamera = null;
            this.axesRootGroup = null;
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

        // Clear part meshes and binding caches
        this.partMeshes.clear();
        this.partBindings = [];
        this.partBindingsMap.clear();
    }
}
