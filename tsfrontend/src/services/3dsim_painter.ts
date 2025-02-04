import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Import the GLB parts
// import AR1000Gltf from '@/assets/GLB_Parts/AR1000.2.glb?url';
// import LowerPlateGltf from '@/assets/GLB_Parts/Lower_Plate.glb?url';
// import LowerRodGltf from '@/assets/GLB_Parts/Lower_rod.glb?url';
// import RzPart1Gltf from '@/assets/GLB_Parts/Rz_Part_1.glb?url';
// import RzPart2Gltf from '@/assets/GLB_Parts/Rz_Part_2.glb?url';
// import UpperArmGltf from '@/assets/GLB_Parts/Upper_Arm.glb?url';
// import UpperPlateGltf from '@/assets/GLB_Parts/Upper_Plate.glb?url';
import UpperPlateGltf from '@/assets/GLB_Parts/Upper_Plate.glb?url';
import UpperArmGltf from '@/assets/GLB_Parts/Upper_Arm.glb?url';
import LowerRodGltf from '@/assets/GLB_Parts/Lower_Rod.glb?url';
import LowerPlateGltf from '@/assets/GLB_Parts/Lower_Plate.glb?url';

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
    private controls: OrbitControls;
    private container: HTMLDivElement;
    private clock: THREE.Clock;
    private resizeObserver: ResizeObserver;
    private rootGroup: THREE.Group;

    private readonly DEFAULT_CANVAS_WIDTH = 700;
    private readonly DEFAULT_CANVAS_HEIGHT = 630;
    private readonly ARROW_CANVAS_WIDTH = 150;
    private readonly ARROW_CANVAS_HEIGHT = 150;
    private BG_COLOR = 0xe5e5e5;

    // TODO: This seem to be wrong, threejs is right-handed heer?
    // Quaternion for converting from left-handed Y-up to right-handed Z-down
    // This represents a 90-degree rotation around X followed by Y-axis flip
    private GLOBAL_TRANSFORM = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(Math.PI/2, 0, 0, 'XYZ')
        // new THREE.Euler(Math.PI/2, Math.PI, 0, 'XYZ') // ai code
    );

    private DEFAULT_BASE_RADIUS = -0.255;
    private DEFAULT_BASE_HEIGHT = 0.06;
    private DEFAULT_PLTF_RADIUS = 0.076;
    private DEFAULT_PLTF_OFFSET = 0.065;
    private DEFAULT_BASE_POS = [0, 0, 0];
    private DEFAULT_BASE_ROT = [0, 0, 0];
    private DEFAULT_PLTF_ROT = [0, 0, 0];

    private DEFAULT_MOTOR_ANGLES = [0, 120, 240];
    private DEFAULT_UPPARM_LEN = 0.41692325433;
    private DEFAULT_LOWARM_LEN = 0.808;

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
        antialias: true,
        alpha: true
    }

    private LIGHTS_SETTINGS = [
        {
            type: 'ambient',
            color: 0xffffff,
            intensity: 0.8,
        },
        {
            type: 'directional',
            color: 0xffffff,
            intensity: 1,
            position: [5, 10, 7.5] 
        }
    ]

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

    private setup_vars(): void{
        // TODO: implement setting up config (rots, pos, dims etc)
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

    private loadModelMultiPart(): void {
        const loader = new GLTFLoader();

        // Create rotation matrices
        const rot120 = new THREE.Matrix4();
        rot120.makeRotationY(THREE.MathUtils.degToRad(-120));
        const rot240 = new THREE.Matrix4();
        rot240.makeRotationY(THREE.MathUtils.degToRad(-240));

        // Original position vector
        const originalPos = new THREE.Vector3(-0.255, 0.06, 0);

        let upparm_pos = this.get_default_upparm_origins();
        let motor_rots = this.get_default_motor_rotations_y();
        let pltf_pos =  new THREE.Vector3(); // this.get_default_endeff_pos();
        let lowarm_pos = new THREE.Vector3(); // this.get_default_lowarm_pos();


        console.log(motor_rots);

        const parts = [
            {
                name: 'upperplate',
                url: UpperPlateGltf,
                position: new THREE.Vector3(...this.DEFAULT_BASE_POS),
                rotation: new THREE.Vector3(...this.DEFAULT_BASE_ROT.map(
                    angle => THREE.MathUtils.degToRad(angle)))
            },
            {
                name: 'upperarm0',
                url: UpperArmGltf,
                position:  new THREE.Vector3(0, 0, 0), //upparm_pos[0],
                rotation: new THREE.Vector3(0, 0, 0)
            },
            // {
            //     name: 'lowerrod0a',
            //     url: LowerRodGltf,
            //     position: new THREE.Vector3(-0.255-.417, 0.06-0.7, 0),
            //     rotation: new THREE.Vector3(0, 0, 0)
            // },
            // {
            //     name: 'lowerrod0b',
            //     url: LowerRodGltf,
            //     position: new THREE.Vector3(0, 0, -0.06733),
            //     rotation: new THREE.Vector3(0, 0, 0)
            // },
            // {
            //     name: 'upperarm1',
            //     url: UpperArmGltf,
            //     position: upparm_pos[1], // originalPos.clone().applyMatrix4(rot120),
            //     rotation: new THREE.Vector3(0, motor_rots[1], 0)
            // },
            // {
            //     name: 'upperarm2',
            //     url: UpperArmGltf,
            //     position: upparm_pos[2], // originalPos.clone().applyMatrix4(rot240),
            //     rotation: new THREE.Vector3(0, motor_rots[2], 0)
            // },
            // {
            //     name: 'lowerplate',
            //     url: LowerPlateGltf,
            //     position: pltf_pos,
            //     rotation: new THREE.Vector3(...this.DEFAULT_PLTF_ROT.map(
            //         angle => THREE.MathUtils.degToRad(angle)))
            // }
        ];

        // const full_body = {
        //     name: 'AR1000',
        //     url: AR1000Gltf,
        //     position: new THREE.Vector3(1, 0, 0),
        //     rotation: new THREE.Vector3(0, 0, 0)
        // };
        // parts.push(full_body);

        parts.forEach((part) => {
            loader.load(
                part.url,
                (gltf) => {
                    const model = gltf.scene;
                    model.position.copy(part.position);

                    if (part.rotation) {
                        model.rotation.x = part.rotation.x;
                        model.rotation.y = part.rotation.y;
                        model.rotation.z = part.rotation.z;
                    }

                    this.rootGroup.add(model);
                    this.loadedParts.push(model);
                },
                (progress) => {
                    console.log(`Loading ${part.url}: ${(progress.loaded / progress.total * 100).toFixed(2)}%`);
                },
                (error) => {
                    console.error('An error occurred loading the model:', error);
                }
            );
        });
    }

    /**
     * 
     * @param joint_pos 
     * @param endeff_pos 
     * 
     * @returns translations, --positions and rotations for the six arms (upper and lower)
     */
    public arm_translations(joint_pos: number[], endeff_pos: number[]): 
         { translations: number[][], positions: number[][], rotations: number[][] } {

        const translations = [[], [], [], [], [], []];
        const positions = [[], [], [], [], [], []];
        const rotations = [[], [], [], [], [], []];

        return { translations, positions, rotations };
    }

    public get_arm_translation(){
        // we need: point a, b, c,
        // return: the arm rotations?
    }

    public get_default_endeff_pos() {
        const hb = this.DEFAULT_BASE_HEIGHT;
        const hp = this.DEFAULT_PLTF_OFFSET;
        const rb = this.DEFAULT_BASE_RADIUS;
        const rp = this.DEFAULT_PLTF_RADIUS;
        const lb = this.DEFAULT_LOWARM_LEN;
        const lp = this.DEFAULT_LOWARM_LEN;
        
        // Calculate the verticle displacement due to the lower arm, 
        //  assuming the upper arm is horizontal.
        let hq = Math.sqrt(lp**2 - (rb - rp + lb)**2);

        // The verticlly down axis is +y
        let y = -(hb + hp + hq);
        return new THREE.Vector3(0, y, 0);
    }

    public get_default_upparm_origins() {
        const hb = this.DEFAULT_BASE_HEIGHT;
        const x0 = this.DEFAULT_BASE_RADIUS;
        const rot_angles = this.DEFAULT_MOTOR_ANGLES.map(angle => THREE.MathUtils.degToRad(angle));

        const def_pos = new THREE.Vector3(x0, hb, 0);
        const def_rot = new THREE.Vector3(0, 1, 0);

        return rot_angles.map(angle => this.rotate_point(def_pos, def_rot, angle));
    }

    public get_default_lowarm_pos() {
        const pvec = this.get_default_endeff_pos();
        const rp = this.DEFAULT_PLTF_RADIUS;
        const rot_angles = this.DEFAULT_MOTOR_ANGLES.map(angle => THREE.MathUtils.degToRad(angle));

        const def_pos = new THREE.Vector3(rp + pvec.x, pvec.y, pvec.z);
        const def_rot = new THREE.Vector3(0, 1, 0);

        return rot_angles.map(angle => this.rotate_point(def_pos, def_rot, angle));
    }

    public get_default_motor_rotations_y() {
        // TODO: make this work for arbitrary base rotations. probably need to think more about 
        //  making it work for all other parts too
        // let rots = this.DEFAULT_BASE_ROT;
        return this.DEFAULT_MOTOR_ANGLES.map(angle => {
            return THREE.MathUtils.degToRad(angle)
        });
    }

    private rotate_point(point: THREE.Vector3, axis: THREE.Vector3, angle: number): THREE.Vector3 {
        const quaternion = new THREE.Quaternion();
        quaternion.setFromAxisAngle(axis, angle);
        return point.clone().applyQuaternion(quaternion);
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
