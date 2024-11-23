<template>
    <div ref="container" class="canvas-container"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Import the GLB file from the assets folder
import FoxGltf from '@/assets/Fox.glb'; // Ensure this path is correct

const container = ref<HTMLDivElement | null>(null);
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let mixer: THREE.AnimationMixer;
let model: THREE.Group;
let animations: THREE.AnimationClip[] = []; // Store animations
let currentAnimationIndex = 0; // Track the current animation index
let resizeObserver: ResizeObserver;

onMounted(() => {
    initScene();
    loadModel();
    // Create a ResizeObserver to monitor the container's size
    resizeObserver = new ResizeObserver(() => {
        onContainerResize();
    });
    if (container.value) {
        resizeObserver.observe(container.value); // Start observing the container
    }
    // Add click event listener to the canvas
    container.value?.addEventListener('click', onCanvasClick);
});

onUnmounted(() => {
    // Cleanup
    renderer.dispose();
    if (resizeObserver && container.value) {
        resizeObserver.unobserve(container.value); // Stop observing
    }
    container.value?.removeEventListener('click', onCanvasClick); // Remove click event listener
});

function initScene() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, getContainerWidth() / getContainerHeight(), 0.1, 900);
    camera.position.z = 5;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(700, 630);
    container.value.appendChild(renderer.domElement);


    const controls = new OrbitControls(camera, renderer.domElement);
    controls.update();

    const light = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(light);
}

function loadModel() {
    const loader = new GLTFLoader();
    loader.load(
        FoxGltf, // Use the imported GLB file
        (gltf) => {
            model = gltf.scene;
            scene.add(model);

            // Setup animation mixer
            mixer = new THREE.AnimationMixer(model);
            animations = gltf.animations; // Store animations

            // Play the first animation if available
            if (animations.length > 0) {
                playAnimation(currentAnimationIndex);
            }

            // Animation render loop
            const clock = new THREE.Clock();
            function animate() {
                requestAnimationFrame(animate);
                const delta = clock.getDelta();
                mixer?.update(delta);
                renderer.render(scene, camera);
            }
            animate();
        },
        (progress) => {
            console.log('Loading progress:', (progress.loaded / progress.total) * 100 + '%');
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