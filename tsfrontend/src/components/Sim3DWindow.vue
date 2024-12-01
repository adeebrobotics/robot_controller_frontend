<template>
    <div ref="container" class="canvas-container"></div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from 'vue';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Import the GLB file from the assets folder
// TODO: build doesn't work without the `?url`, is there a better way?
import AR1000Gltf from '@/assets/AR1000.glb?url';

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
    loader.load(
        AR1000Gltf, // Use the imported GLB file
        (gltf) => {
            model = gltf.scene;
            scene.add(model);

            // Rotate the model 90 degrees around the Y-axis
            // model.rotation.x = Math.PI / 2; // 90 degrees in radians
            model.position.set(-100, 0, -200);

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