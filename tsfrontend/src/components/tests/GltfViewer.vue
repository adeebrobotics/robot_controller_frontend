<template>
  <div class="gltf-viewer">
    <div class="content-wrapper" :class="{ 'show-viewer': selectedFile }">
      <div 
        class="drop-zone"
        :class="{ 'drag-over': isDragging }"
        @dragover.prevent="handleDragOver"
        @dragleave.prevent="handleDragLeave"
        @drop.prevent="handleDrop"
      >
        <div class="drop-zone-content">
          <div class="icon">📦</div>
          <p>Drag and drop your GLTF file here</p>
          <p class="or-text">- or -</p>
          <label class="file-input-label">
            <input 
              type="file" 
              accept=".gltf,.glb"
              @change="handleFileSelect" 
              class="file-input"
            >
            Choose File
          </label>
        </div>
      </div>

      <div ref="container" class="viewer-container">
        <div class="file-details" v-if="selectedFile">
          <div class="file-info">
            <div class="file-info-main">
              <h3>{{ selectedFile?.name }}</h3>
              <div class="file-metadata">
                <span>Size: {{ formatFileSize(selectedFile?.size || 0) }}</span>
                <span>Last Modified: {{ formatDate(selectedFile?.lastModified || 0) }}</span>
                <span>Type: {{ selectedFile?.type || 'GLTF/GLB' }}</span>
              </div>
            </div>
            <button class="reset-button" @click="resetViewer">Load New Model</button>
          </div>
        </div>
        <div ref="canvas" class="canvas-container"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as THREE from 'three'
import { AxesHelper } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader'

// Import test file path
import testFile from '@/assets/Box.gltf?url'

const isDragging = ref(false)
const selectedFile = ref<File | null>(null)
const container = ref<HTMLElement | null>(null)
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

const loadModel = (file: File | string) => {
  const loader = new GLTFLoader()

  const onLoad = (gltf: any) => {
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

    // Add axes helper after model is centered
    const axesHelper = new AxesHelper(10) // Increased size for visibility
    axesHelper.material.linewidth = 2 // Make lines thicker
    scene.add(axesHelper)

    // Add grid helper
    const gsize = 20
    const divisions = 20
    const gridHelper = new THREE.GridHelper(gsize, divisions)
    gridHelper.material.opacity = 0.25
    gridHelper.material.transparent = true
    scene.add(gridHelper)

    // Reset camera position
    camera.position.set(10, 10, 10) // Move camera further out
    camera.lookAt(0, 0, 0)
    controls.reset()
  }

  const onProgress = (progress: ProgressEvent) => {
    console.log('Loading progress:', (progress.loaded / progress.total * 100) + '%')
  }

  const onError = (error: ErrorEvent) => {
    console.error('Error loading GLTF model:', error)
    alert('Error loading the model. Please try another file.')
  }

  if (typeof file === 'string') {
    console.log('Loading model from:', file)
    loader.load(testFile, onLoad, onProgress, onError)
  } else {
    const url = URL.createObjectURL(file)
    loader.load(url, 
      (gltf) => {
        onLoad(gltf)
        URL.revokeObjectURL(url)
      }, 
      onProgress, 
      (error) => {
        onError(error)
        URL.revokeObjectURL(url)
      }
    )
  }
}

const handleDragOver = (event: DragEvent) => {
  isDragging.value = true
  event.dataTransfer!.dropEffect = 'copy'
}

const handleDragLeave = () => {
  isDragging.value = false
}

const handleDrop = (event: DragEvent) => {
  isDragging.value = false
  const files = event.dataTransfer?.files
  if (files && files.length > 0) {
    handleFile(files[0])
  }
}

const handleFileSelect = (event: Event) => {
  const input = event.target as HTMLInputElement
  if (input.files && input.files.length > 0) {
    handleFile(input.files[0])
  }
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const formatDate = (timestamp: number): string => {
  return new Date(timestamp).toLocaleString()
}

const handleFile = (file: File) => {
  if (file.name.toLowerCase().endsWith('.gltf') || file.name.toLowerCase().endsWith('.glb')) {
    selectedFile.value = file
    loadModel(file)
  } else {
    alert('Please select a GLTF or GLB file')
  }
}

onMounted(() => {
  initThreeJs()
  // Load initial model
  selectedFile.value = { name: 'Box.gltf', type: 'model/gltf+json' } as File
  loadModel(testFile)
})

const resetViewer = () => {
  if (currentModel) {
    scene.remove(currentModel)
    currentModel = null
  }
  selectedFile.value = null
}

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
.gltf-viewer {
  width: 100%;
  height: 600px;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
}

.content-wrapper {
  width: 100%;
  height: 100%;
  position: relative;
}

.content-wrapper.show-viewer .drop-zone {
  transform: translateX(-100%);
}

.content-wrapper.show-viewer .viewer-container {
  transform: translateX(0);
}

.drop-zone {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border: 2px dashed #ccc;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.3s ease;
  background: #f8f9fa;
  z-index: 1;
}

.drag-over {
  border-color: #2196f3;
  background: #e3f2fd;
}

.drop-zone-content {
  text-align: center;
  color: #666;
}

.icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.or-text {
  margin: 16px 0;
  color: #999;
}

.file-input {
  display: none;
}

.file-input-label {
  display: inline-block;
  padding: 10px 20px;
  background-color: #2196f3;
  color: white;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.file-input-label:hover {
  background-color: #1976d2;
}

.viewer-container {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  transform: translateX(100%);
  transition: transform 0.3s ease;
}

.canvas-container {
  flex: 1;
  width: 100%;
  position: relative;
  background: #f0f0f0;
  border-radius: 8px;
  overflow: hidden;
}

.file-details {
  margin-bottom: 16px;
}

.file-info {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 16px;
  background: #e3f2fd;
  border-radius: 4px;
  color: #1976d2;
}

.file-info-main h3 {
  margin: 0 0 8px 0;
  font-size: 1.2rem;
}

.file-metadata {
  display: flex;
  gap: 16px;
  color: #666;
  font-size: 0.9rem;
}

.file-preview {
  margin-top: 16px;
  padding: 16px;
  background: #f5f5f5;
  border-radius: 4px;
  overflow: auto;
}

.file-preview h4 {
  margin: 0 0 8px 0;
  color: #666;
}

.file-preview pre {
  margin: 0;
  font-size: 0.9rem;
  white-space: pre-wrap;
  word-wrap: break-word;
  color: #333;
}

.reset-button {
  padding: 8px 16px;
  background-color: #2196f3;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.reset-button:hover {
  background-color: #1976d2;
}
</style>
