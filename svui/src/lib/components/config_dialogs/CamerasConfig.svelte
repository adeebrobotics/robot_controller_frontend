<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Separator } from "$lib/components/ui/separator";
  import { controller } from "$lib/stores/controller";
  import { createEventDispatcher } from 'svelte';
  import EditModeToggle from "./shared/EditModeToggle.svelte";
  
  // Setup event dispatcher for communicating with parent component
  const dispatch = createEventDispatcher<{
    selectItem: { id: string; name: string };
    returnToList: void;
  }>();
  
  // Optional prop to receive selected item ID from parent
  export let selectedItemId: string | null = null;
  
  // Get controller data from the store
  let controllerData: any;
  const unsubscribe = controller.subscribe(value => {
    controllerData = value;
  });
  
  // Cleanup subscription when component is destroyed
  import { onDestroy } from 'svelte';
  onDestroy(unsubscribe);
  
  // Edit mode state
  let editMode = false;
  
  // Confirmation dialog state
  let showRemoveConfirmation = false;
  let cameraToRemove: string | null = null;
  
  // Define interface for camera data
  interface CameraConfig {
    id: string;
    name: string;
    exposure_time: number;
    pixel_size: number;
    focal_length: number;
    pos: [number, number, number, number, number, number];
    fixed_image_path: string;
  }

  // Initialize cameras from controller data
  let cameras: CameraConfig[] = [];
  $: if (controllerData?.cameras) {
    cameras = controllerData.cameras.map((camera: any) => ({
      id: camera.id,
      name: `Camera ${camera.id}`,
      exposure_time: camera.exposure_time,
      pixel_size: camera.pixel_size,
      focal_length: camera.focal_length,
      pos: camera.pos,
      fixed_image_path: camera.fixed_image_path
    }));
  }

  // Get selected camera based on ID from parent
  $: selectedCamera = selectedItemId ? cameras.find(c => c.id === selectedItemId) || null : null;
  
  // Create a working copy for editing
  $: editingCamera = selectedCamera ? { ...selectedCamera } : null;
  
  // Store original values for detecting changes
  let originalCameraConfig: CameraConfig | null = null;
  
  // Check if form has been modified
  $: formChanged = editingCamera && originalCameraConfig ? 
                   JSON.stringify(editingCamera) !== JSON.stringify(originalCameraConfig) : 
                   false;

  // Reset component state when selectedItemId becomes null (dialog closed)
  $: if (selectedItemId === null) {
    resetComponentState();
  }

  // Function to reset component state
  function resetComponentState(): void {
    editMode = false;
    originalCameraConfig = null;
    editingCamera = null;
  }

  function showCameraConfig(camera: CameraConfig): void {
    dispatch('selectItem', { id: camera.id, name: camera.name });
    // Store original config for comparison
    originalCameraConfig = { ...camera };
    // Start in view mode
    editMode = false;
  }

  function returnToList(): void {
    // If in edit mode with changes, confirm before leaving
    if (editMode && formChanged) {
      if (confirm('You have unsaved changes. Discard changes?')) {
        dispatch('returnToList');
      }
    } else {
      dispatch('returnToList');
    }
  }

  function addNewCamera(): void {
    const newId = `Basler-${Math.floor(Math.random() * 100000000)}`;
    const newCamera: CameraConfig = { 
      id: newId,
      name: `Camera ${cameras.length + 1}`,
      exposure_time: 30000,
      pixel_size: 3.45,
      focal_length: 3.5,
      pos: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      fixed_image_path: "demo_stand_test_img.png"
    };
    
    // Add temporarily and select it
    cameras = [...cameras, newCamera];
    showCameraConfig(newCamera);
    // Start in edit mode for new cameras
    editMode = true;
  }

  function toggleEditMode(): void {
    if (editMode && formChanged) {
      // Save configuration if in edit mode with changes
      saveCameraConfig();
    } else {
      // Toggle edit mode
      editMode = !editMode;
    }
  }

  function saveCameraConfig(): void {
    if (!editingCamera) return;
    
    const index = cameras.findIndex(c => c.id === editingCamera.id);
    
    if (index >= 0) {
      // Update existing camera
      cameras[index] = { ...editingCamera };
      
      // Update controller store
      controller.update(current => {
        const newCameras = [...current.cameras];
        newCameras[index] = {
          id: editingCamera!.id,
          exposure_time: editingCamera!.exposure_time,
          pixel_size: editingCamera!.pixel_size,
          focal_length: editingCamera!.focal_length,
          pos: editingCamera!.pos,
          fixed_image_path: editingCamera!.fixed_image_path
        };
        return { ...current, cameras: newCameras };
      });
    }
    
    // Update original values after saving
    originalCameraConfig = { ...editingCamera };
    
    // Exit edit mode
    editMode = false;
  }

  function confirmRemoveCamera(id: string): void {
    cameraToRemove = id;
    showRemoveConfirmation = true;
  }
  
  function removeCamera(): void {
    if (cameraToRemove !== null) {
      const index = cameras.findIndex(c => c.id === cameraToRemove);
      cameras = cameras.filter(camera => camera.id !== cameraToRemove);
      
      // Update controller store
      controller.update(current => ({
        ...current,
        cameras: current.cameras.filter((_, i) => i !== index)
      }));
      
      showRemoveConfirmation = false;
      cameraToRemove = null;
      dispatch('returnToList');
    }
  }
  
  function cancelRemove(): void {
    showRemoveConfirmation = false;
    cameraToRemove = null;
  }
  
  function resetCameraConfig(): void {
    if (originalCameraConfig && editingCamera) {
      // Create a new object to trigger reactivity
      editingCamera = { ...originalCameraConfig };
    }
  }
</script>

{#if !selectedItemId}
  <!-- List View -->
  <div class="grid gap-4 py-4">
    <div class="grid gap-2">
      <div class="flex justify-between items-center">
        <h3 class="text-lg font-medium">Configured Cameras</h3>
        <Button size="sm" variant="outline" on:click={addNewCamera}>Add Camera</Button>
      </div>
      
      {#each cameras as camera}
        <div 
          class="border rounded-md p-3 grid gap-2 cursor-pointer hover:bg-muted/50" 
          on:click={() => showCameraConfig(camera)}
          on:keydown={(e) => { if (e.key === 'Enter' || e.key === ' ') showCameraConfig(camera); }}
          tabindex="0"
          role="button"
          aria-label="Configure {camera.name}"
        >
          <div class="flex justify-between items-center">
            <h4 class="font-medium">{camera.name}</h4>
            <div class="flex gap-2">
              <Button size="sm" variant="outline" on:click={(e) => { e.stopPropagation(); showCameraConfig(camera); }}>Edit</Button>
              <Button size="sm" variant="destructive" on:click={(e) => { e.stopPropagation(); confirmRemoveCamera(camera.id); }}>Remove</Button>
            </div>
          </div>
          <div class="text-sm text-muted-foreground line-clamp-2">
            <span>
              ID: {camera.id} • Exposure: {camera.exposure_time} μs • 
              Focal Length: {camera.focal_length} mm • 
              Position: [{camera.pos.slice(0, 3).map(v => v.toFixed(1)).join(', ')}]
            </span>
          </div>
        </div>
      {/each}
    </div>
  </div>
{:else}
  <!-- Edit View -->
  <div class="grid gap-4 py-4">
    <!-- Back Button -->
    <div class="flex justify-between items-center">
      <Button size="sm" variant="outline" on:click={returnToList}>← Back to List</Button>
      <div class="flex gap-2">
        <Button size="sm" variant={editMode ? 'outline' : 'default'} on:click={toggleEditMode}>
          {editMode ? 'Save' : 'Edit'}
        </Button>
        {#if editMode}
          <Button size="sm" variant="outline" on:click={resetCameraConfig}>Reset</Button>
        {/if}
      </div>
    </div>

    {#if editingCamera}
      <div class="grid gap-6">
        <!-- Camera ID -->
        <div class="grid gap-2">
          <Label>Camera ID:</Label>
          <Input 
            type="text" 
            bind:value={editingCamera.id}
            disabled={!editMode}
          />
        </div>

        <!-- Exposure Time -->
        <div class="grid gap-2">
          <Label>Exposure Time (μs):</Label>
          <Input 
            type="number" 
            bind:value={editingCamera.exposure_time}
            disabled={!editMode}
          />
        </div>

        <!-- Pixel Size -->
        <div class="grid gap-2">
          <Label>Pixel Size (μm):</Label>
          <Input 
            type="number" 
            bind:value={editingCamera.pixel_size}
            disabled={!editMode}
          />
        </div>

        <!-- Focal Length -->
        <div class="grid gap-2">
          <Label>Focal Length (mm):</Label>
          <Input 
            type="number" 
            bind:value={editingCamera.focal_length}
            disabled={!editMode}
          />
        </div>

        <!-- Position -->
        <div class="grid gap-2">
          <Label>Position [x, y, z, rx, ry, rz]:</Label>
          <div class="grid grid-cols-3 gap-2">
            {#each editingCamera.pos as value, i}
              <div class="grid gap-1">
                <Label class="text-xs">{['X', 'Y', 'Z', 'RX', 'RY', 'RZ'][i]}:</Label>
                <Input 
                  type="number" 
                  bind:value={editingCamera.pos[i]}
                  disabled={!editMode}
                />
              </div>
            {/each}
          </div>
        </div>

        <!-- Fixed Image Path -->
        <div class="grid gap-2">
          <Label>Test Image Path:</Label>
          <Input 
            type="text" 
            bind:value={editingCamera.fixed_image_path}
            disabled={!editMode}
          />
        </div>
      </div>
    {/if}
  </div>
{/if}

<!-- Remove Confirmation Dialog -->
{#if showRemoveConfirmation}
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center">
    <div class="bg-card p-6 rounded-lg max-w-md w-full mx-4">
      <h3 class="text-lg font-medium mb-4">Remove Camera</h3>
      <p class="text-muted-foreground mb-6">Are you sure you want to remove this camera? This action cannot be undone.</p>
      <div class="flex justify-end gap-2">
        <Button size="sm" variant="outline" on:click={cancelRemove}>Cancel</Button>
        <Button size="sm" variant="destructive" on:click={removeCamera}>Remove</Button>
      </div>
    </div>
  </div>
{/if}
