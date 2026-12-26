<script lang="ts">
  import type { WorldAxisName } from '../types/jog-panel.types';
  import type { WorldType } from '$lib/painters/axes';
  import type { MarkerClickEvent } from '$lib/painters/axes';
  import { onMount } from 'svelte';

  let { worldType, isZUp, onMarkerClick }: {
    worldType: WorldType;
    isZUp: boolean;
    onMarkerClick: (event: MarkerClickEvent) => void;
  } = $props();

  const width = 480;
  const height = 300;
  const center: [number, number] = [width / 2, height / 2];
  const axes: WorldAxisName[] = ['x', 'y', 'z'];
  const colors: Record<string, string> = { x: '#ef4444', y: '#22c55e', z: '#3b82f6', rx: '#ef4444', ry: '#22c55e', rz: '#3b82f6' };
  let canvas = $state<HTMLCanvasElement>();
  let view = $state<{ position: number[]; target: number[] }>({ position: [0, 0, 2], target: [0, 0, 0] });
  let endpoints = $state<Record<string, [number, number]>>({});
  let dragStart: { x: number; y: number; position: number[] } | null = null;
  let dragMoved = false;

  function readView() {
    const entry = document.cookie.split('; ').find((part) => part.startsWith('simulator-camera-view='));
    if (!entry) return;
    try {
      const parsed = JSON.parse(decodeURIComponent(entry.slice('simulator-camera-view='.length)));
      if ([parsed.position, parsed.target].every((vector) => Array.isArray(vector) && vector.length === 3 && vector.every(Number.isFinite))) {
        view = parsed;
      }
    } catch {
      // Keep the default simulator view when the cookie is missing or invalid.
    }
  }

  function render() {
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    const p = view.position;
    const t = view.target;
    let fx = t[0] - p[0], fy = t[1] - p[1], fz = t[2] - p[2];
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz, ry = 0, rz = fx;
    let rl = Math.hypot(rx, ry, rz);
    if (rl < 1e-6) {
      rx = fy;
      ry = -fx;
      rz = 0;
      rl = Math.hypot(rx, ry, rz) || 1;
    }
    rx /= rl; rz /= rl;
    const ux = ry * fz - rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy - ry * fx;
    const project = (x: number, y: number, z: number): [number, number] => [
      center[0] + (x * rx + y * ry + z * rz) * 125,
      center[1] - (x * ux + y * uy + z * uz) * 125
    ];
    // Keep the jog frame aligned with the renderer's robot-type-specific
    // robotics-to-Three transform. SerialDH uses -90° X for world +Z up;
    // Delta retains its existing +90° X-compatible mapping.
    const toScene = (vector: [number, number, number]): [number, number, number] =>
      isZUp
        ? [vector[0], vector[2], -vector[1]]
        : [vector[0], vector[2], vector[1]];
    const toRobotScene = (vector: [number, number, number]): [number, number, number] =>
      toScene([vector[0], vector[1], vector[2] * (isZUp ? 1 : -1)]);
    const directions: Record<string, [number, number, number]> = {
      x: toRobotScene([1, 0, 0]), y: toRobotScene([0, 1, 0]), z: toRobotScene([0, 0, 1])
    };
    const nextEndpoints: Record<string, [number, number]> = {};
    for (const axis of axes) {
      const [dx, dy, dz] = directions[axis];
      const start = project(-dx, -dy, -dz);
      const end = project(dx, dy, dz);
      const mid: [number, number] = [center[0], center[1]];
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = colors[axis];
      ctx.beginPath(); ctx.moveTo(...start); ctx.lineTo(...mid); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(...mid); ctx.lineTo(...end); ctx.stroke();
      const drawArrowHead = (tip: [number, number], direction: [number, number]) => {
        const angle = Math.atan2(direction[1], direction[0]);
        ctx.beginPath(); ctx.moveTo(...tip);
        ctx.lineTo(tip[0] - 10 * Math.cos(angle - 0.48), tip[1] - 10 * Math.sin(angle - 0.48));
        ctx.lineTo(tip[0] - 10 * Math.cos(angle + 0.48), tip[1] - 10 * Math.sin(angle + 0.48));
        ctx.closePath(); ctx.fillStyle = colors[axis]; ctx.fill();
      };
      drawArrowHead(end, [end[0] - mid[0], end[1] - mid[1]]);
      drawArrowHead(start, [start[0] - mid[0], start[1] - mid[1]]);
      nextEndpoints[axis] = end;
      nextEndpoints[`-${axis}`] = start;
    }
    const rotaryAxes: WorldAxisName[] = worldType === 'XYZRz' ? ['rz'] : worldType === 'XYZRxyz' ? ['rx', 'ry', 'rz'] : [];
    const ringBasis: Record<string, [[number, number, number], [number, number, number]]> = {
      rx: [[0, 1, 0], [0, 0, 1]], ry: [[0, 0, 1], [1, 0, 0]], rz: [[1, 0, 0], [0, 1, 0]]
    };
    const drawArcArrow = (points: [number, number][], color: string) => {
      const tip = points[points.length - 1];
      const previous = points[points.length - 2];
      const angle = Math.atan2(tip[1] - previous[1], tip[0] - previous[0]);
      ctx.beginPath();
      ctx.moveTo(...tip);
      ctx.lineTo(tip[0] - 10 * Math.cos(angle - 0.5), tip[1] - 10 * Math.sin(angle - 0.5));
      ctx.lineTo(tip[0] - 10 * Math.cos(angle + 0.5), tip[1] - 10 * Math.sin(angle + 0.5));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    rotaryAxes.forEach((axis) => {
      const [rawA, rawB] = ringBasis[axis];
      const a = toRobotScene(rawA);
      const b = toRobotScene(rawB);
      const pointAt = (angle: number): [number, number] => {
        return project(a[0] * Math.cos(angle) + b[0] * Math.sin(angle), a[1] * Math.cos(angle) + b[1] * Math.sin(angle), a[2] * Math.cos(angle) + b[2] * Math.sin(angle));
      };
      // Float each short arc symmetrically between its neighboring XYZ spokes.
      // The 15-degree gap at each end keeps it from appearing attached to a
      // straight axis while preserving positive/negative rotation directions.
      const arcSpan = Math.PI / 3; // 60 degrees
      const axisGap = Math.PI / 12; // 15 degrees
      const positivePoints = Array.from({ length: 15 }, (_, i) => pointAt(axisGap + arcSpan * i / 14));
      const negativePoints = Array.from({ length: 15 }, (_, i) => pointAt(Math.PI + arcSpan + axisGap - arcSpan * i / 14));
      // Delta's end-effector Rz axis points down, so right-hand-positive
      // rotation is reversed relative to the vanilla Z-up frame. Swap both
      // direction meaning and solid/dotted styling for its Rz guide only.
      const reverseRz = axis === 'rz' && !isZUp;
      for (const [points, negative] of [[positivePoints, false], [negativePoints, true]] as const) {
        const representsNegativeJog = negative !== reverseRz;
        ctx.beginPath();
        points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.strokeStyle = colors[axis];
        ctx.lineWidth = 2;
        ctx.setLineDash(representsNegativeJog ? [4, 3] : []);
        ctx.stroke();
        ctx.setLineDash([]);
        drawArcArrow(points, colors[axis]);
      }
      const positiveEnd = positivePoints[positivePoints.length - 1];
      const negativeEnd = negativePoints[negativePoints.length - 1];
      nextEndpoints[axis] = reverseRz ? negativeEnd : positiveEnd;
      nextEndpoints[`-${axis}`] = reverseRz ? positiveEnd : negativeEnd;
    });
    ctx.beginPath(); ctx.arc(...center, 2, 0, Math.PI * 2); ctx.fillStyle = '#334155'; ctx.fill();
    endpoints = nextEndpoints;
  }

  function handlePointer(event: PointerEvent) {
    if (dragMoved) {
      dragMoved = false;
      return;
    }
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * width / rect.width;
    const y = (event.clientY - rect.top) * height / rect.height;
    let closest: { key: string; distance: number; rotary: boolean } | undefined;
    for (const [key, point] of Object.entries(endpoints)) {
      const distance = Math.hypot(x - point[0], y - point[1]);
      const rotary = key.replace('-', '').startsWith('r');
      if (distance <= 18 && (!closest || (rotary && !closest.rotary) || (rotary === closest.rotary && distance < closest.distance))) {
        closest = { key, distance, rotary };
      }
    }
    if (!closest) return;
    const negative = closest.key.startsWith('-');
    const axis = (negative ? closest.key.slice(1) : closest.key) as WorldAxisName;
    onMarkerClick({ axisName: axis, markerId: `${axis}_${negative ? 'neg' : 'pos'}_3d`, stepValue: 0.75, direction: negative ? 'negative' : 'positive', stepLevel: 2 });
  }

  function handlePointerMove(event: PointerEvent) {
    if (!canvas) return;
    if (dragStart) {
      const dx = event.clientX - dragStart.x;
      const dy = event.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 4) dragMoved = true;
      if (dragMoved) {
        const target = view.target;
        const offset = dragStart.position.map((value, i) => value - target[i]);
        const radius = Math.hypot(...offset) || 1;
        let yaw = Math.atan2(offset[0], offset[2]) - dx * 0.008;
        let pitch = Math.asin(Math.max(-1, Math.min(1, offset[1] / radius))) + dy * 0.008;
        pitch = Math.max(-1.45, Math.min(1.45, pitch));
        const nextPosition = [
          target[0] + radius * Math.cos(pitch) * Math.sin(yaw),
          target[1] + radius * Math.sin(pitch),
          target[2] + radius * Math.cos(pitch) * Math.cos(yaw)
        ];
        view = { position: nextPosition, target };
        window.dispatchEvent(new CustomEvent('simulator-camera-view-request', { detail: view }));
        render();
      }
      canvas.style.cursor = dragMoved ? 'grabbing' : 'grab';
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * width / rect.width;
    const y = (event.clientY - rect.top) * height / rect.height;
    const overEndpoint = Object.values(endpoints).some((point) => Math.hypot(x - point[0], y - point[1]) <= 18);
    canvas.style.cursor = overEndpoint ? 'pointer' : 'default';
  }

  function handlePointerDown(event: PointerEvent) {
    if (!canvas || event.button !== 0) return;
    dragStart = { x: event.clientX, y: event.clientY, position: [...view.position] };
    dragMoved = false;
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grab';
  }

  function handlePointerUp(event: PointerEvent) {
    dragStart = null;
    if (canvas?.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    if (canvas) canvas.style.cursor = 'default';
  }

  function handlePointerLeave() {
    if (canvas) canvas.style.cursor = 'default';
  }

  $effect(() => { worldType; isZUp; render(); });
  onMount(() => {
    readView();
    const update = () => { readView(); render(); };
    window.addEventListener('simulator-camera-view-change', update);
    return () => window.removeEventListener('simulator-camera-view-change', update);
  });

</script>

<canvas bind:this={canvas} width={width} height={height} onclick={handlePointer} onpointerdown={handlePointerDown} onpointermove={handlePointerMove} onpointerup={handlePointerUp} onpointercancel={handlePointerUp} onpointerleave={handlePointerLeave}
  class="max-w-full border border-border rounded-lg bg-background touch-manipulation"
  style="width: min(100%, 480px); height: auto; aspect-ratio: 8 / 5;"
  aria-label="3D world jog axes. Click an axis endpoint to jog in that direction." role="img"></canvas>
