<template>
  <div class="simple-gltf-viewer">
    <div ref="canvas" class="canvas-container"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as THREE from 'three'
import { AxesHelper, GridHelper } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader'

// Import test file path
import testFile from '@/assets/Box.gltf?url'

const canvas = ref<HTMLElement | null>(null)

// Three.js variables
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let controls: OrbitControls
let currentModel: THREE.Object3D | null = null
let animationFrameId: number

const initThreeJs = () => {
  if (!canvas.value) return

  // Scene setup
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0xf0f0f0)

  // Camera setup
  const aspect = canvas.value.clientWidth / canvas.value.clientHeight
  camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000)
  camera.position.z = 5

  // Renderer setup
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(canvas.value.clientWidth, canvas.value.clientHeight)
  renderer.setPixelRatio(window.devicePixelRatio)
  canvas.value.appendChild(renderer.domElement)

  // Controls setup
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.05

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5)
  scene.add(ambientLight)
  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5)
  directionalLight.position.set(0, 1, 0)
  scene.add(directionalLight)

  // Add axes helper
  const axesHelper = new AxesHelper(10) // Increased size for visibility
  axesHelper.material.linewidth = 2 // Make lines thicker
  scene.add(axesHelper)

  // Add grid helper
  const gridHelper = new GridHelper(20, 20)
  gridHelper.material.opacity = 0.25
  gridHelper.material.transparent = true
  scene.add(gridHelper)

  // Handle window resize
  window.addEventListener('resize', handleResize)

  animate()
}

const animate = () => {
  animationFrameId = requestAnimationFrame(animate)
  controls?.update()
  renderer?.render(scene, camera)
}

const handleResize = () => {
  if (!canvas.value || !camera || !renderer) return

  const width = canvas.value.clientWidth
  const height = canvas.value.clientHeight

  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}

const loadModel = () => {
  const loader = new GLTFLoader()

  loader.load(
    testFile,
    (gltf) => {
      // Remove previous model if it exists
      if (currentModel) {
        scene.remove(currentModel)
      }

      currentModel = gltf.scene
      scene.add(currentModel)

      // Center and scale the model
      const box = new THREE.Box3().setFromObject(currentModel)
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())

      const maxDim = Math.max(size.x, size.y, size.z)
      const scale = 3 / maxDim
      currentModel.scale.setScalar(scale)

      currentModel.position.sub(center.multiplyScalar(scale))

      // Reset camera position
      camera.position.set(0, 2, 5)
      controls.reset()
    },
    (progress) => {
      console.log('Loading progress:', (progress.loaded / progress.total * 100) + '%')
    },
    (error) => {
      console.error('Error loading GLTF model:', error)
    }
  )
}

onMounted(() => {
  initThreeJs()
  loadModel()
})

onBeforeUnmount(() => {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
  }
  window.removeEventListener('resize', handleResize)
  renderer?.dispose()
  controls?.dispose()
})
</script>

<style scoped>
.simple-gltf-viewer {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.canvas-container {
  width: 100%;
  height: 100%;
  min-height: 400px;
  background-color: #f0f0f0;
}
</style>
