<template>
    <div class="sim-buttons">
        <button @click="playSim()">Play</button> 
    </div>
    <div ref="container" class="canvas-container">
        <div class="arrow-container"></div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from 'vue';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Import the GLB parts
import AR1000Gltf from '@/assets/GLB_Parts/AR1000.2.glb?url';
import LowerPlateGltf from '@/assets/GLB_Parts/Lower_Plate.glb?url';
import LowerRodGltf from '@/assets/GLB_Parts/Lower_rod.glb?url';
import RzPart1Gltf from '@/assets/GLB_Parts/Rz_Part_1.glb?url';
import RzPart2Gltf from '@/assets/GLB_Parts/Rz_Part_2.glb?url';
import UpperArmGltf from '@/assets/GLB_Parts/Upper_Arm.glb?url';
import UpperPlateGltf from '@/assets/GLB_Parts/Upper_Plate.glb?url';
import { routeLocationKey } from 'vue-router';
import { rotate } from 'three/webgpu';

const container = shallowRef<HTMLDivElement>();
const loadedParts = shallowRef<THREE.Group[]>([]);
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let arrowRenderer: THREE.WebGLRenderer;
let arrowScene: THREE.Scene;
let arrowCamera: THREE.PerspectiveCamera;
let mixer: THREE.AnimationMixer;
let model: THREE.Group;
let animations: THREE.AnimationClip[] = []; 
let currentAnimationIndex = 0;
let resizeObserver: ResizeObserver;
let controls: OrbitControls;

const ARROW_CANVAS_WIDTH = 150;
const ARROW_CANVAS_HEIGHT = 150;

onMounted(() => {
    if (!container.value) { return; }
    
    initScene();
    initArrowHelper();
    loadModelMultiPart();
    // Create a ResizeObserver to monitor the container's size
    resizeObserver = new ResizeObserver(() => {
        onContainerResize();
    });
    resizeObserver.observe(container.value); 
    // Add click event listener to the canvas
    container.value.addEventListener('click', onCanvasClick);
});

onUnmounted(() => {
    // Cleanup
    renderer.dispose();
    arrowRenderer.dispose();
    if (!container.value) { return; }

    if (resizeObserver) {
        resizeObserver.unobserve(container.value);
    }
    container.value.removeEventListener('click', onCanvasClick);
});

function initScene() {
    if (!container.value) { return; }

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe5e5e5);
    camera = new THREE.PerspectiveCamera(60, getContainerWidth() / getContainerHeight(), 0.1, 2000);
    camera.position.set(0, 0, 1);
    camera.lookAt(0, 0, 0); // Make the camera look at the center of the scene

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(700, 630);
    container.value.appendChild(renderer.domElement);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.update();

    const light = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(light);
    // Add directional light
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1); // Bright white light
    directionalLight.position.set(5, 10, 7.5); // Position the light
    scene.add(directionalLight);
}

function initArrowHelper() {
    if (!container.value) { return; }

    // Create arrow renderer
    arrowRenderer = new THREE.WebGLRenderer({ alpha: true });
    arrowRenderer.setClearColor(0x000000, 0);
    arrowRenderer.setSize(ARROW_CANVAS_WIDTH, ARROW_CANVAS_HEIGHT);

    // Style and position the arrow canvas
    const arrowCanvas = arrowRenderer.domElement;
    arrowCanvas.style.position = 'absolute';
    arrowCanvas.style.top = '20px';
    arrowCanvas.style.left = '20px';
    arrowCanvas.style.width = `${ARROW_CANVAS_WIDTH}px`;
    arrowCanvas.style.height = `${ARROW_CANVAS_HEIGHT}px`;
    arrowCanvas.style.pointerEvents = 'none'; // Allow click-through
    
    // Find the arrow container within the main container
    const arrowContainer = container.value.querySelector('.arrow-container');
    if (arrowContainer) {
        arrowContainer.appendChild(arrowCanvas);
    }

    // Create arrow scene and camera
    arrowScene = new THREE.Scene();
    arrowCamera = new THREE.PerspectiveCamera(50, ARROW_CANVAS_WIDTH / ARROW_CANVAS_HEIGHT, 1, 1000);
    arrowCamera.up = camera.up;

    // Add arrows with larger size and clearer positions
    const arrowPos = new THREE.Vector3(0, 0, 0);
    const arrowLength = 60;
    const headLength = 15;
    const headWidth = 10;

    // Add ambient light to arrow scene for better visibility
    const arrowLight = new THREE.AmbientLight(0xffffff, 1);
    arrowScene.add(arrowLight);

    arrowScene.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), arrowPos, arrowLength, 0xff0000, headLength, headWidth));
    arrowScene.add(new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), arrowPos, arrowLength, 0x00ff00, headLength, headWidth));
    arrowScene.add(new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), arrowPos, arrowLength, 0x0000ff, headLength, headWidth));

    // Set initial camera position
    arrowCamera.position.set(200, 200, 200);
    arrowCamera.lookAt(arrowPos);
}

function loadModelMultiPart() {
    const loader = new GLTFLoader();

    // Create rotation matrix for 120 degrees around Z axis
    const rot120 = new THREE.Matrix4();
    rot120.makeRotationY(THREE.MathUtils.degToRad(-120));
    const rot240 =  new THREE.Matrix4();
    rot240.makeRotationY(THREE.MathUtils.degToRad(-240));

    // Original position vector
    const originalPos = new THREE.Vector3(-0.255, 0.06, 0);

    const parts = [
        { 
            name: 'upperplate', 
            url: UpperPlateGltf, 
            position: new THREE.Vector3(0, 0, 0),
            rotation: new THREE.Vector3(0, 0, 0)
        },
        // { 
        //     name: 'lplate', 
        //     url: LowerPlateGltf, 
        //     position: new THREE.Vector3(0, 0, 0),
        //     rotation: new THREE.Vector3(0, 0, 0)
        // },
        { 
            name: 'upperarm0', 
            url: UpperArmGltf, 
            position: originalPos.clone(),
            rotation: new THREE.Vector3(0, 0, 0)
        },
        { 
            name: 'lowerrod0a', 
            url: LowerRodGltf, 
            position: new THREE.Vector3(0, 0, 0.06733),
            rotation: new THREE.Vector3(0, 0, 0)
        },
        { 
            name: 'lowerrod0b', 
            url: LowerRodGltf, 
            position: new THREE.Vector3(0, 0, -0.06733),
            rotation: new THREE.Vector3(0, 0, 0)
        },
        { 
            name: 'upperarm1', 
            url: UpperArmGltf, 
            position: originalPos.clone().applyMatrix4(rot120),
            rotation: new THREE.Vector3(0, -120, 0)
        },
        { 
            name: 'upperarm2', 
            url: UpperArmGltf, 
            position: originalPos.clone().applyMatrix4(rot240),
            rotation: new THREE.Vector3(0, -240, 0)
        },
        // { 
        //     name: 'upperarm1', 
        //     url: UpperArmGltf, 
        //     position: new THREE.Vector3(0, 0.06, 0.255),
        //     rotation: new THREE.Vector3(0, 120, 0)
        // },
        // { 
        //     name: 'rzpart1', 
        //     url: RzPart1Gltf, 
        //     position: new THREE.Vector3(0, 0, 0),
        //     rotation: new THREE.Vector3(0, 0, 0)
        // },
        // { 
        //     name: 'rzpart2', 
        //     url: RzPart2Gltf, 
        //     position: new THREE.Vector3(0, 0, 0),
        //     rotation: new THREE.Vector3(0, 0, 0)
        // }
    ];
    // const full_body = {
    //     name: 'AR1000',
    //     url: AR1000Gltf,
    //     position: new THREE.Vector3(1, 0, 0),
    //     rotation: new THREE.Vector3(0, 0, 0)
    // }
    // parts.push(full_body);
    const clock = new THREE.Clock();
    function animate() {
        requestAnimationFrame(animate);
        if (mixer) {
            mixer.update(clock.getDelta());
        }

        // Update arrow camera to match main camera orientation
        if (arrowCamera && controls) {
            const radius = 200;
            const cameraDir = camera.position.clone().normalize();
            arrowCamera.position.copy(cameraDir.multiplyScalar(radius));
            arrowCamera.lookAt(new THREE.Vector3(0, 0, 0));
            arrowCamera.up.copy(camera.up);
        }

        // Render both scenes
        renderer.render(scene, camera);
        if (arrowRenderer && arrowScene && arrowCamera) {
            arrowRenderer.render(arrowScene, arrowCamera);
        }
    }
    animate();

    parts.forEach((part) => {
        loader.load(part.url, (gltf) => {
            const model = gltf.scene;
            model.position.copy(part.position);
            
            // Apply rotation in radians (THREE.js uses radians)
            if(part.rotation) {
                model.rotation.x = THREE.MathUtils.degToRad(part.rotation.x);
                model.rotation.y = THREE.MathUtils.degToRad(part.rotation.y);
                model.rotation.z = THREE.MathUtils.degToRad(part.rotation.z);
            }
            
            scene.add(model);
            loadedParts.value.push(model);
        },
        // TODO: show this as an animation spinner on the UI
        (progress) => {
            console.log(`Loading ${part.url}: ${(progress.loaded / progress.total * 100).toFixed(2)}%`);
        },
        (error) => {
            console.error('An error occurred loading the model:', error);
        }
        );
    });
}

function onContainerResize() {
    if (container.value) {
        // Update camera aspect ratio and renderer size based on container size
        camera.aspect = getContainerWidth() / getContainerHeight();
        camera.updateProjectionMatrix();
        renderer.setSize(getContainerWidth(), getContainerHeight());
    }
}

function onCanvasClick() {
    // Cycle to the next animation
    if (animations.length > 0) {
        currentAnimationIndex = (currentAnimationIndex + 1) % animations.length;
        playAnimation(currentAnimationIndex);
    }
}

function playAnimation(index: number) {
    if (animations.length > 0) {
    // Stop all animations
        mixer.stopAllAction();

        console.log(index);
        const action = mixer.clipAction(animations[index]);
        action.play();
    }
}

function getContainerWidth() {
    return container.value ? container.value.clientWidth : window.innerWidth;
}

function getContainerHeight() {
    return container.value ? container.value.clientHeight : window.innerHeight;
}

function playSim() {
    if (loadedParts.value.length === 0) return;
    
    const part = loadedParts.value[0]; // Get the first part
    const startPosition = part.position.x;
    const targetPosition = startPosition + 100;
    const duration = 1000; // 1 second
    const startTime = Date.now();

    function animate() {
        const currentTime = Date.now();
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Linear interpolation between start and target position
        part.position.x = startPosition + (targetPosition - startPosition) * progress;

        if (progress < 1) {
            requestAnimationFrame(animate);
        }
    }

    animate();
}
</script>

<style scoped>
.canvas-container {
    width: 100%;
    height: 100%;
    position: relative;
    min-height: 400px;
    max-height: 100%;
}

.arrow-container {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
    pointer-events: none;
}
</style>