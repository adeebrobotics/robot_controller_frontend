import TestsView from '@/views/TestsView.vue'
import HelloWorld from '@/components/tests/HelloWorld.vue'
import GltfViewer from '@/components/tests/GltfViewer.vue'
import SimpleGltfViewer from '@/components/tests/SimpleGltfViewer.vue'

export const testRoutes = {
  path: '/tests',
  name: 'tests',
  component: TestsView,
  children: [
    {
      path: 'hello-world',
      name: 'HelloWorld',
      component: HelloWorld
    },
    {
      path: 'gltf-viewer',
      name: 'GLTF Viewer',
      component: GltfViewer
    },
    {
      path: 'simple-gltf-viewer',
      name: 'Simple GLTF Viewer',
      component: SimpleGltfViewer
    }
  ]
}
