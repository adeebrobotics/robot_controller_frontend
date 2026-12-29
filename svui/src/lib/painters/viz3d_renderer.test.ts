import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Group, Vector3, Quaternion, Mesh, BoxGeometry, MeshBasicMaterial } from 'three';

// Mock WebGLRenderer and OrbitControls since Node.js lacks WebGL
vi.mock('three', async () => {
  const actual = await vi.importActual<typeof import('three')>('three');
  class MockWebGLRenderer {
    domElement = {
      clientWidth: 800,
      clientHeight: 600,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      remove: vi.fn(),
    };
    shadowMap = { enabled: false };
    autoClear = false;
    setSize = vi.fn();
    setPixelRatio = vi.fn();
    getSize = vi.fn((target: any) => {
      target.set(800, 600);
      return target;
    });
    render = vi.fn();
    clear = vi.fn();
    clearDepth = vi.fn();
    setViewport = vi.fn();
    setScissor = vi.fn();
    setScissorTest = vi.fn();
    dispose = vi.fn();
  }

  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
  };
});

vi.mock('three/examples/jsm/controls/OrbitControls.js', () => {
  class MockOrbitControls {
    enableDamping = false;
    target = new Vector3();
    addEventListener = vi.fn();
    removeEventListener = vi.fn();
    dispose = vi.fn();
    update = vi.fn();
  }
  return { OrbitControls: MockOrbitControls };
});

import { Viz3dRenderer } from './viz3d_renderer';
import type { RobotModel, RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';

function createMockModel(partNames: string[]): RobotModel {
  const root = new Group();
  partNames.forEach((name) => {
    const part = new Group();
    part.name = name;
    const mesh = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
    part.add(mesh);
    root.add(part);
  });

  return {
    modelId: 'test-robot',
    config: {} as any,
    loadAssets: async () => {},
    getObject3D: () => root,
    getPartOrientations: () => ({}),
    getDefaultPosition: () => ({ worldPos: [0, 0, 0], jointAngles: [0, 0, 0], timestamp: 0 }),
    dispose: () => {},
  };
}

describe('Viz3dRenderer idle sleep and delta gating', () => {
  let container: HTMLDivElement;
  let renderer: Viz3dRenderer;
  let rAFCallbacks: Array<(timestamp: number) => void> = [];
  let rafIdCounter = 0;

  let cancelAnimationFrameSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    rAFCallbacks = [];
    rafIdCounter = 0;
    cancelAnimationFrameSpy = vi.fn();

    vi.stubGlobal('requestAnimationFrame', (cb: (timestamp: number) => void) => {
      rAFCallbacks.push(cb);
      return ++rafIdCounter;
    });

    vi.stubGlobal('cancelAnimationFrame', cancelAnimationFrameSpy);

    // Mock container
    container = {
      clientWidth: 800,
      clientHeight: 600,
      appendChild: vi.fn(),
      removeChild: vi.fn(),
    } as unknown as HTMLDivElement;

    // Mock ResizeObserver
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });

    renderer = new Viz3dRenderer(container);
  });

  afterEach(() => {
    renderer.dispose();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('wakes render loop when orientations change, and sleeps when stationary', () => {
    const model = createMockModel(['link1', 'link2']);
    renderer.setupRobotVisuals(model);
    renderer.startRendering();

    // Initial state after startRendering (single frame requested, loop idle)
    expect((renderer as any).isInterpolating).toBe(false);

    // Provide first orientation (moved to x=1)
    const pose1: RobotPartOrientations = {
      link1: { o: new Vector3(1, 0, 0), R: new Quaternion() },
      link2: { o: new Vector3(1, 1, 0), R: new Quaternion() },
    };

    renderer.updateOrientations(pose1, 200);

    // Loop must be awake and interpolating
    expect((renderer as any).isInterpolating).toBe(true);
    expect(rAFCallbacks.length).toBeGreaterThan(0);

    // Simulate frames advancing over time
    const startTime = (renderer as any).interpolationStartTime;

    // Frame at t=100ms (halfway)
    const cb1 = rAFCallbacks.pop()!;
    cb1(startTime + 100);
    expect((renderer as any).isInterpolating).toBe(true);

    // New snapshot arrives at t=200ms with UNCHANGED pose1
    renderer.updateOrientations(pose1, 200);

    // Frame at t=350ms (beyond 200ms duration + 100ms grace window = 300ms)
    const cb2 = rAFCallbacks.pop()!;
    cb2(startTime + 350);

    // Loop must have transitioned to idle sleep!
    expect((renderer as any).isInterpolating).toBe(false);
    expect((renderer as any).animationFrameId).toBeNull();

    // Subsequent unchanged telemetry snapshot arrives while idle
    renderer.updateOrientations(pose1, 200);

    // Must remain asleep at 0 FPS
    expect((renderer as any).isInterpolating).toBe(false);
    expect((renderer as any).animationFrameId).toBeNull();
  });

  it('rotates the end-effector frame axes in place without rotating the platform', () => {
    const model = createMockModel(['platform', 'lowerRz']);
    renderer.setInterpolationEnabled(false);
    renderer.setupRobotVisuals(model);

    const platformPosition = new Vector3(1, 2, 3);
    const rotationOutputPosition = new Vector3(1, 2, 2.9);
    const rotationOutput = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2);
    renderer.updateOrientations({
      platform: { o: platformPosition, R: new Quaternion() },
      lowerRz: { o: rotationOutputPosition, R: rotationOutput }
    });

    const root = model.getObject3D();
    const platform = root.getObjectByName('platform') as Group;
    const axes = root.getObjectByName('end_effector_frame_axes') as Group;
    const platformWorldPosition = platform.getWorldPosition(new Vector3());
    const axesWorldPosition = axes.getWorldPosition(new Vector3());
    const axesWorldRotation = axes.getWorldQuaternion(new Quaternion());
    const outputWorldRotation = (root.getObjectByName('lowerRz') as Group).getWorldQuaternion(new Quaternion());

    expect(platform.quaternion.angleTo(new Quaternion())).toBeCloseTo(0);
    expect(axesWorldPosition.distanceTo(platformWorldPosition)).toBeLessThan(1e-9);
    expect(axesWorldRotation.angleTo(outputWorldRotation)).toBeCloseTo(0);
  });

  it('wakes immediately when pose moves after being idle', () => {
    const model = createMockModel(['link1']);
    renderer.setupRobotVisuals(model);
    renderer.startRendering();

    const pose1: RobotPartOrientations = {
      link1: { o: new Vector3(1, 0, 0), R: new Quaternion() },
    };
    renderer.updateOrientations(pose1, 200);

    // Settle to sleep
    const startTime = (renderer as any).interpolationStartTime;
    const cb = rAFCallbacks.pop()!;
    cb(startTime + 350);
    expect((renderer as any).isInterpolating).toBe(false);
    expect((renderer as any).animationFrameId).toBeNull();

    // Robot moves to a new pose
    const pose2: RobotPartOrientations = {
      link1: { o: new Vector3(2, 0, 0), R: new Quaternion() },
    };
    renderer.updateOrientations(pose2, 200);

    // Must wake up immediately
    expect((renderer as any).isInterpolating).toBe(true);
    expect((renderer as any).animationFrameId).not.toBeNull();
  });

  it('cancels queued single-frame render callback upon disposal and prevents post-disposal render', () => {
    renderer.startRendering();

    // Trigger on-demand single frame (e.g. from camera drag or background color update)
    renderer.requestSingleFrame();

    const singleFrameId = (renderer as any).singleFrameId;
    expect(singleFrameId).not.toBeNull();

    // Inspect underlying WebGLRenderer mock
    const threeRenderer = (renderer as any).renderer;
    threeRenderer.render.mockClear();

    // Dispose renderer before RAF callback runs
    renderer.dispose();

    expect(cancelAnimationFrameSpy).toHaveBeenCalledWith(singleFrameId);
    expect((renderer as any).singleFrameId).toBeNull();
    expect((renderer as any).isRenderingActive).toBe(false);

    // If orphaned callback were to fire anyway after disposal
    const cb = rAFCallbacks[rAFCallbacks.length - 1];
    if (cb) {
      cb(performance.now());
    }

    // render() must NOT have been called on disposed renderer
    expect(threeRenderer.render).not.toHaveBeenCalled();
  });
});
