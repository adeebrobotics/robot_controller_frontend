<template>
    <div class="sim-buttons">
        <button @click="playSim()">Play</button> 
    </div>
    <div ref="container" class="canvas-container"></div>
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

const container = shallowRef<HTMLDivElement>();
const loadedParts = shallowRef<THREE.Group[]>([]);
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let mixer: THREE.AnimationMixer;
let model: THREE.Group;
let animations: THREE.AnimationClip[] = []; 
let currentAnimationIndex = 0;
let resizeObserver: ResizeObserver;

onMounted(() => {
    if (!container.value) { return; }
    
    initScene();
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
    if (!container.value) { return; }

    if (resizeObserver) {
        resizeObserver.unobserve(container.value); // Stop observing
    }
    container.value.removeEventListener('click', onCanvasClick); // Remove click event listener
});

function initScene() {
    if (!container.value) { return; }

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe5e5e5);
    camera = new THREE.PerspectiveCamera(60, getContainerWidth() / getContainerHeight(), 0.1, 2000);
    camera.position.set(250, 0, 0);
    camera.lookAt(0, 0, 0); // Make the camera look at the center of the scene

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(700, 630);
    container.value.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.update();

    const light = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(light);
    // Add directional light
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1); // Bright white light
    directionalLight.position.set(5, 10, 7.5); // Position the light
    scene.add(directionalLight);
}

function loadModelMultiPart() {
    const loader = new GLTFLoader();
    const parts = [
        { url: LowerPlateGltf, position: new THREE.Vector3(0, -50, 0) },
        { url: LowerRodGltf, position: new THREE.Vector3(0, 0, 0) },
        { url: RzPart1Gltf, position: new THREE.Vector3(0, 0, 0) },
        { url: RzPart2Gltf, position: new THREE.Vector3(0, 0, 0) },
        { url: UpperArmGltf, position: new THREE.Vector3(0, 0, 0) },
        { url: UpperPlateGltf, position: new THREE.Vector3(0, 0, 0) }
    ];

    const clock = new THREE.Clock();
    function animate() {
        requestAnimationFrame(animate);
        renderer.render(scene, camera);
    }
    animate();

    parts.forEach((part) => {
        loader.load(
            part.url,
            (gltf) => {
                const partModel = gltf.scene;
                partModel.position.copy(part.position);
                partModel.scale.set(100, 100, 100);
                scene.add(partModel);
                loadedParts.value.push(partModel); // Store reference to the loaded part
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

// function movePart(toTStamp: number, part: THREE.Group, x: number, y: number, z: number, ) {
//     const startTime = Date.now();
//     part.position.set(x, y, z);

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
    display: flex;
    min-width: 400px;
    max-width: 100%;
    min-height: 400px;
    max-height: 100%;
}
</style>