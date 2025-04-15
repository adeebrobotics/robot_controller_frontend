import { Vector3, Quaternion } from 'three';
import * as THREE from 'three';
import { BoxGeometry, MeshBasicMaterial, Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ModelConfigARC1000, ModelARC1000, ARC1000 } from '@/services/kinematic_models/ARC1000';
import { useApiStore } from '@/stores/useApiStore';

// Import the GLB parts
import UpperPlateGltf from '@/assets/glb_files/upper_plate.glb?url';
import UpperArmGltf from '@/assets/glb_files/upper_arm.glb?url';
import LowerRodGltf from '@/assets/glb_files/lower_rod.glb?url';
import LowerPlateGltf from '@/assets/glb_files/lower_plate.glb?url';
import UpperRzGltf from '@/assets/glb_files/upper_rz.glb?url';
import LowerRzGltf from '@/assets/glb_files/lower_rz.glb?url';

export class Sim3DPainter {
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private renderer: THREE.WebGLRenderer;
    private arrowRenderer: THREE.WebGLRenderer;
    private arrowScene: THREE.Scene;
    private lights: THREE.Light[] = [];
    private arrowCamera: THREE.PerspectiveCamera;
    private mixer: THREE.AnimationMixer;
    private loadedParts: THREE.Group[] = [];
    private loadedHelpers: THREE.Group[] = [];
    private controls: OrbitControls;
    private container: HTMLDivElement;
    private clock: THREE.Clock;
    private resizeObserver: ResizeObserver;
    private rootGroup: THREE.Group;

    private roboModel: ARC1000 | null= null;
    private markers: any[] = []; // marker objects

    private readonly DEFAULT_CANVAS_WIDTH = 700;
    private readonly DEFAULT_CANVAS_HEIGHT = 630;
    private readonly ARROW_CANVAS_WIDTH = 150;
    private readonly ARROW_CANVAS_HEIGHT = 150;
    private BG_COLOR = 0xe5e5e5;

    private MODEL_ORIGIN = new THREE.Vector3(0, 0, 0);
    private GROUP_IDX = 0; // we should initialize the part displayed with the group index.
    // TODO: This seem to be wrong, threejs is right-handed heer?
    // Quaternion for converting from left-handed Y-up to right-handed Z-down
    // This represents a 90-degree rotation around X followed by Y-axis flip
    private GLOBAL_TRANSFORM = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(Math.PI/2, 0, 0, 'XYZ')
        // new THREE.Euler(Math.PI/2, Math.PI, 0, 'XYZ') // ai code
    );

    private CAM_SETTINGS = {
        perspective: {
            fov: 60,
            aspect: 1.5, // We use canvas dimensions to calculate aspect ratio instead of this number anyway
            near: 0.1,
            far: 2000
        },
        position: [0, 0, 2],
        lookAt: [0, 0, 0]
    }

    private WEBGL_SETTINGS = {
        antialias: false,
        alpha: false,
        powerPreference: "low-power",
        precision: "lowp"
    }

    private LIGHTS_SETTINGS = [
        // {
        //     type: 'ambient',
        //     color: 0xffffff,
        //     intensity: 0.5,
        // },
        // {
        //     type: 'directional',
        //     color: 0xffffff,
        //     intensity: 0.1,
        //     position: [5, 10, 7.5] 
        // }
    ]

    private UPDATE_INTERVAL = 5000

    constructor(container: HTMLDivElement) {
        this.container = container;
        this.clock = new THREE.Clock();
        this.scene = new THREE.Scene();
        this.rootGroup = new THREE.Group();
        this.rootGroup.quaternion.copy(this.GLOBAL_TRANSFORM); // Apply the global transformation
        this.scene.add(this.rootGroup);
    }

    public init(container: HTMLDivElement): void {
        this.container = container;
        this.initScene();
        this.initArrowHelper();
        this.loadModelMultiPart();
        
        // Setup resize observer
        this.resizeObserver = new ResizeObserver(() => {
            this.onContainerResize();
        });
        this.resizeObserver.observe(container);
        
        // Start animation loop
        this.animate();
        
        // Add click event listener
        container.addEventListener('click', this.onCanvasClick.bind(this));
    }

    public dispose(): void {
        // Stop observing container resizes
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
        }

        // Dispose of THREE.js resources
        this.scene.clear();
        this.renderer.dispose();
        this.arrowRenderer.dispose();
        
        // Remove event listeners
        if (this.container) {
            this.container.removeEventListener('click', this.onCanvasClick.bind(this));
        }
    }

    private initScene(): void {
        this.scene.background = new THREE.Color(this.BG_COLOR);
        
        // Create origin marker (cube)
        const originGeometry = new THREE.BoxGeometry(0.02, 0.02, 0.02); // 2cm cube
        const originMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 }); // black color
        const originCube = new THREE.Mesh(originGeometry, originMaterial);
        this.rootGroup.add(originCube);

        this.camera = new THREE.PerspectiveCamera(
            this.CAM_SETTINGS.perspective.fov,
            this.getContainerWidth() / this.getContainerHeight(),
            this.CAM_SETTINGS.perspective.near,
            this.CAM_SETTINGS.perspective.far
        );
        this.camera.position.copy(new THREE.Vector3(...this.CAM_SETTINGS.position));
        this.camera.lookAt(new THREE.Vector3(...this.CAM_SETTINGS.lookAt));

        this.renderer = new THREE.WebGLRenderer(this.WEBGL_SETTINGS);
        this.renderer.setSize(this.DEFAULT_CANVAS_WIDTH, this.DEFAULT_CANVAS_HEIGHT);
        this.renderer.setPixelRatio(0.75); // Lower pixel ratio for better performance
        this.renderer.shadowMap.enabled = false; // Disable shadows for better performance
        this.container.appendChild(this.renderer.domElement);

        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.update();

        // Add lights
        this.LIGHTS_SETTINGS.forEach((lightsett) => {
            if(lightsett.type?.toLowerCase() === 'ambient'){
                let light = new THREE.AmbientLight(lightsett.color, lightsett.intensity)
                if (lightsett.position && lightsett.position.length == 3){
                    light.position.set(...(lightsett.position as [number, number, number]));
                }
                this.scene.add(light);
                this.lights.push(light);
            } 
            else if(lightsett.type?.toLowerCase() === 'directional'){
                const lightObject = new THREE.DirectionalLight(lightsett.color, lightsett.intensity);
                if (lightsett.position && lightsett.position.length == 3){
                    lightObject.position.set(...(lightsett.position as [number, number, number]));
                }
                this.scene.add(lightObject);
                this.lights.push(lightObject);
            }
        });

    }

    private initArrowHelper(): void {
        // TODO: move some of the parameters to defaults
        // Create arrow renderer
        this.arrowRenderer = new THREE.WebGLRenderer({ alpha: true });
        this.arrowRenderer.setClearColor(0x000000, 0);
        this.arrowRenderer.setSize(this.ARROW_CANVAS_WIDTH, this.ARROW_CANVAS_HEIGHT);

        // Style and position the arrow canvas
        const arrowCanvas = this.arrowRenderer.domElement;
        arrowCanvas.style.position = 'absolute';
        arrowCanvas.style.top = '20px';
        arrowCanvas.style.left = '20px';
        arrowCanvas.style.width = `${this.ARROW_CANVAS_WIDTH}px`;
        arrowCanvas.style.height = `${this.ARROW_CANVAS_HEIGHT}px`;
        arrowCanvas.style.pointerEvents = 'none';

        // Find or create arrow container
        let arrowContainer = this.container.querySelector('.arrow-container');
        if (!arrowContainer) {
            arrowContainer = document.createElement('div');
            arrowContainer.className = 'arrow-container';
            this.container.appendChild(arrowContainer);
        }
        arrowContainer.appendChild(arrowCanvas);

        // Create arrow scene and camera
        this.arrowScene = new THREE.Scene();
        
        // Create root group for arrow scene and apply global transform
        const arrowRootGroup = new THREE.Group();
        arrowRootGroup.quaternion.copy(this.GLOBAL_TRANSFORM);
        this.arrowScene.add(arrowRootGroup);
        
        this.arrowCamera = new THREE.PerspectiveCamera(
            50,
            this.ARROW_CANVAS_WIDTH / this.ARROW_CANVAS_HEIGHT,
            1,
            1000
        );
        this.arrowCamera.up = this.camera.up;

        // Add arrows with larger size and clearer positions
        const arrowPos = new THREE.Vector3(0, 0, 0);
        const arrowLength = 60;
        const headLength = 15;
        const headWidth = 10;

        // Add ambient light to arrow scene
        const arrowLight = new THREE.AmbientLight(0xffffff, 1);
        arrowRootGroup.add(arrowLight);

        arrowRootGroup.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), arrowPos, arrowLength, 0xff0000, headLength, headWidth));
        arrowRootGroup.add(new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), arrowPos, arrowLength, 0x00ff00, headLength, headWidth));
        arrowRootGroup.add(new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), arrowPos, arrowLength, 0x0000ff, headLength, headWidth));

        // Set initial camera position
        this.arrowCamera.position.set(200, 200, 200);
        this.arrowCamera.lookAt(arrowPos);
    }
    
    // Function to create an arrow marker
    private createArrowMarker(start: Vector3, end: Vector3, color: number = 0x0000ff): THREE.ArrowHelper {
        const direction = end.clone().sub(start);
        const length = direction.length();
        direction.normalize();
        
        // Create arrow helper with custom dimensions
        const arrowHelper = new THREE.ArrowHelper(
            direction,
            start,
            length,
            color,
            length * 0.2,  // headLength (20% of total length)
            length * 0.1   // headWidth (10% of total length)
        );
        return arrowHelper;
    };

    private loadModelMultiPart(): void {
        const loader = new GLTFLoader();

        const modelcfg = new ModelConfigARC1000();
        this.roboModel = new ARC1000(modelcfg, {
            upperPlate: UpperPlateGltf,
            upperArm: UpperArmGltf,
            lowerArm: LowerRodGltf,
            lowerPlate: LowerPlateGltf,
            lowerRz: LowerRzGltf,
            upperRz: UpperRzGltf
        });
        
        this.roboModel.setDefaultOrientations();

        // Create a simple cube geometry for markers
        const markerGeometry = new BoxGeometry(0.04, 0.04, 0.04);
        const markerMaterial = new MeshBasicMaterial({ color: 0xff0000 });
        const markerMaterial2 = new MeshBasicMaterial({ color: 0x00ff00 });
        const markerMesh = new Mesh(markerGeometry, markerMaterial);
        const markerMesh2 = new Mesh(markerGeometry, markerMaterial2);
        const markerGltf = { scene: markerMesh };
        const markerGltf2 = { scene: markerMesh2 };



        this.markers = [            // Add markers for key points
            // {
            //     name: 'marker_base0',
            //     mesh: markerMesh.clone(),
            //     position: orientations.lowerArms[2].o
            // },
            // {
            //     name: 'marker_platform0',
            //     mesh: markerMesh2.clone(),
            //     position: eeJP[1]
            // },
            // {
            //     name: 'vector_marker',
            //     mesh: createArrowMarker(eeJP[1], defJP[1], 0x0000ff),
            //     position: eeJP[1]  // Position is handled by ArrowHelper
            // }
            // {
            //     name: 'arm_joint',
            //     start: new Vector3(0,0,0),
            //     end: new Vector3(0.1,0,0),
            //     position: new Vector3(0,0,0)  // Position is handled by ArrowHelper
            // }
        ]

        this.roboModel.getParts().forEach((part) => {
            loader.load(
                part.path,
                (gltf) => {
                    const model = gltf.scene;
                    model.name = part.name;
                    model.position.copy(part.orientation.o);
                    model.rotation.setFromQuaternion(part.orientation.R);

                    this.rootGroup.add(model);
                    this.loadedParts.push(model);
                },
                (progress) => {
                    //console.log(`Loading ${part.path}: ${(progress.loaded / progress.total * 100).toFixed(2)}%`);
                },
                (error) => {
                    console.error('An error occurred loading the model:', error);
                }
            );
        });

        this.markers.forEach((marker) => this.drawMarker(marker));
    }

    private redrawRoboModel(): void {
        if (this.roboModel && this.loadedParts.length > 0) {
            this.loadedParts.forEach((part) => {
                if (!part.name) return;
                
                const partName = part.name;
                const partData = this.roboModel?.getParts().find(p => p.name === partName);
                
                if (partData) {
                    // Update position and rotation
                    part.position.copy(partData.orientation.o);
                    part.rotation.setFromQuaternion(partData.orientation.R);
                }
            });
            
            console.log('Robot position updated successfully');
        }
    }

    private drawMarker(marker: any): void {
        const markerGroup = new THREE.Group();
        const mesh = this.createArrowMarker(marker.start, marker.end, 0x0000ff)
        mesh.position.copy(marker.position);
        markerGroup.add(mesh);
        this.rootGroup.add(markerGroup);
        this.loadedHelpers.push(markerGroup);
    }

    private updateMarker(markerName: string, position: Vector3, props: any = {}): void {
        const marker = this.markers.find(h => h.name === markerName);
        console.log(markerName, position, props, marker)
        if (marker) {
            marker.position.copy(position);
            Object.keys(props).forEach(key => {
                if (marker[key]) {
                    marker[key] = props[key];
                }
            });
            this.drawMarker(marker);
        }
    }

    private animate(): void {
        requestAnimationFrame(this.animate.bind(this));
        
        if (this.mixer) {
            this.mixer.update(this.clock.getDelta());
        }

        // Update arrow camera to match main camera orientation
        if (this.arrowCamera && this.controls) {
            const radius = 200;
            const cameraDir = this.camera.position.clone().normalize();
            this.arrowCamera.position.copy(cameraDir.multiplyScalar(radius));
            this.arrowCamera.lookAt(new THREE.Vector3(0, 0, 0));
            this.arrowCamera.up.copy(this.camera.up);
        }

        // Render both scenes
        this.renderer.render(this.scene, this.camera);
        if (this.arrowRenderer && this.arrowScene && this.arrowCamera) {
            this.arrowRenderer.render(this.arrowScene, this.arrowCamera);
        }
    }

    private onContainerResize(): void {
        if (!this.container) return;

        const width = this.getContainerWidth();
        const height = this.getContainerHeight();

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    private onCanvasClick(): void {
        // Handle canvas click events
        console.log('Canvas clicked');
    }

    public playSim(): void {
        if (this.loadedParts.length === 0) return;
        // Add simulation playback logic here
    }

    private updateInterval: number | null = null;

    public async connect(): Promise<void> {
        if (!this.roboModel) {
            throw new Error('Robot model not initialized');
        }

        const apiStore = useApiStore();
        
        try {
            // Check if already connected, if not, connect to localhost:5000
            if (!apiStore.connected) {
                const connected = await apiStore.connect('localhost', 5000);
                if (!connected) {
                    console.error('Failed to connect to API');
                    return;
                }
            }
            
            // TODO: refactor this api connecting bs!
            // Get API instance from store
            const api = apiStore.getApiConnection();
            
            // Initialize the network
            const initialized = await api.initNetwork();

            // Get initial position data
            // TODO: why do we need this?
            await this.updateRobotPosition();
            
            // Set up interval to update position regularly
            if (this.updateInterval === null) {
                this.updateInterval = window.setInterval(() => {
                    if (!this.roboModel) return;
                    this.updateRobotPosition();
                    const jA = this.roboModel.getArmJointPositions();
                    const jP = this.roboModel.getPlatformJointPositions();
                    // this.updateMarker('arm_joint', jA[1], {start: jA[1], end: jA[2]});
                    this.updateMarker('arm_joint', jP[1], {start: jP[1], end: jA[1]});
                }, this.UPDATE_INTERVAL);
            }
        } catch (error) {
            console.error('Error connecting to robot controller:', error);
        }
    }

    public disconnect() {
        if (this.updateInterval !== null) {
            window.clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }
    
    private async updateRobotPosition(): Promise<void> {
        if (!this.roboModel) {
            throw new Error('Robot model not initialized');
        }
        try {
            const apiStore = useApiStore();
            let samplePos: {jpAngles: number[], wp: Vector3, rzAngle: number};
            // If simulation mode, use sample positions 
            if (apiStore.simulationMode) {
                samplePos = this.roboModel.getNextSamplePosition()
            }
            else {
                // Get current robot positions using the GROUP_IDX field
                const [jointPos, worldPos] = await apiStore.getRobotPos(this.GROUP_IDX);
                // The worldPos is a 4-vector [x, y, z, rz] representing the end effector position
                samplePos = {
                    jpAngles: jointPos.slice(0, 3),
                    wp: new THREE.Vector3(...worldPos.slice(0, 3)),
                    rzAngle: worldPos[3]
                }
            }
            
            // Update 3D model position based on the retrieved data
            this.roboModel.updatePositions(samplePos.jpAngles, samplePos.wp, samplePos.rzAngle)
            this.redrawRoboModel();
            
        } catch (error) {
            console.error('Error updating robot position:', error);
        }
    }

    public playAnimation(): void {
        if (this.mixer && this.loadedParts.length > 0) {
            // Get all animations from loaded parts
            const animations: THREE.AnimationClip[] = [];
            this.loadedParts.forEach(part => {
                if (part.animations) {
                    animations.push(...part.animations);
                }
            });

            if (animations.length > 0) {
                const action = this.mixer.clipAction(animations[0]);
                action.reset();
                action.play();
            }
        }
    }

    public setGlobalRotation(x: number, y: number, z: number): void {
        this.rootGroup.rotation.set(x, y, z);
    }

    public rotateGlobal(x: number, y: number, z: number): void {
        this.rootGroup.rotateX(x);
        this.rootGroup.rotateY(y);
        this.rootGroup.rotateZ(z);
    }

    public setGlobalPosition(x: number, y: number, z: number): void {
        this.rootGroup.position.set(x, y, z);
    }

    public translateGlobal(x: number, y: number, z: number): void {
        this.rootGroup.translateX(x);
        this.rootGroup.translateY(y);
        this.rootGroup.translateZ(z);
    }

    private getContainerWidth(): number {
        return this.container ? this.container.clientWidth : window.innerWidth;
    }

    private getContainerHeight(): number {
        return this.container ? this.container.clientHeight : window.innerHeight;
    }
}
