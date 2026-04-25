<script lang="ts">
  import { onMount } from "svelte";
  import * as THREE from "three";
  import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

  let canvas: HTMLCanvasElement;

  onMount(() => {
    const width = window.innerWidth;
    const height = window.innerHeight;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111111);

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(1, 1, 2);

    // Lights
    const light = new THREE.DirectionalLight(0xffffff, 1.5);
    light.position.set(3, 3, 3);
    scene.add(light);

    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambient);

    // GLTF loader
    const loader = new GLTFLoader();

    const modelUrl = new URL(
      "../../lib/assets/glb_files/KUKA-LBR-iiwa-14-R820/link_0.glb",
      import.meta.url
    ).href;

    loader.load(
      modelUrl,
      (gltf) => {
        const root = gltf.scene;

        const baseNodeName = "LBR IIWA 14 R820.sldasm-Part-1.sldprt";

        const base =
          root.getObjectByName(baseNodeName) ||
          root;

        base.position.set(0, 0, 0);
        scene.add(base);

        animate();
      },
      undefined,
      (err) => {
        console.error("Error loading KUKA link_0.glb:", err);
      }
    );

    function animate() {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    }

    // Resize handler
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
    };
  });
</script>

<style>
  canvas {
    width: 100vw;
    height: 100vh;
    display: block;
  }
</style>

<canvas bind:this={canvas} />
