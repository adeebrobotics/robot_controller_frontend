<template>
    <div ref="container" class="canvas-container"></div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from 'vue';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// For GLB files (self-contained), we can use ?url
import modelUrl from '@/assets/Fox.glb?url';

// For development debugging
const DEBUG = true;

const container = shallowRef<HTMLDivElement>();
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
    loadModel();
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
    camera.position.z = 100;
    camera.position.y = 1200;

    // Rotate the camera to look at the origin (0, 0, 0)
    // camera.lookAt(0, 0, -1000); // Make the camera look at the center of the scene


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

function loadModel() {
    const loader = new GLTFLoader();
    
    if (DEBUG) console.log('Loading model from:', modelUrl);

    // Load the GLB file (self-contained format)
    loader.load(
        modelUrl,
        (gltf) => {
            if (DEBUG) console.log('Model loaded successfully:', gltf);
            
            model = gltf.scene;
            scene.add(model);

            // Center the model
            const box = new THREE.Box3().setFromObject(model);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());

            // Calculate scale to make the model a reasonable size
            const maxDim = Math.max(size.x, size.y, size.z);
            const scale = 50 / maxDim; // Adjust this value to change model size
            model.scale.setScalar(scale);

            // Center the model
            model.position.sub(center.multiplyScalar(scale));

            // Setup animation mixer
            mixer = new THREE.AnimationMixer(model);
            animations = gltf.animations;
            
            if (DEBUG) console.log('Available animations:', animations);

            // Play the first animation if available
            if (animations.length > 0) {
                playAnimation(currentAnimationIndex);
            }
        },
        (progress) => {
            if (DEBUG) {
                console.log('Loading progress:', Math.round((progress.loaded / progress.total) * 100) + '%');
            }
        },
        (error) => {
            console.error('Error loading model:', error);
        }
    );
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