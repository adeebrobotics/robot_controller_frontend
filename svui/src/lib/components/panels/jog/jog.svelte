<script lang="ts">
    import { Badge } from "$lib/components/ui/badge/index.js";
    import { onMount } from "svelte";
    import { spring } from "svelte/motion";

    // Types
    type Point = { x: number; y: number };
    type Marker = {
        id: string;
        position: Point;
        neutralPosition: Point;
        color: string;
        path: (t: number) => Point;
        minT: number;
        maxT: number;
        currentT: number;
        isDragging: boolean;
        value: number;
    };

    // Constants
    const CANVAS_SIZE = 300;
    const ORIGIN: Point = { x: CANVAS_SIZE / 2, y: CANVAS_SIZE / 2 };
    const AXIS_LENGTH = 100;
    const MARKER_RADIUS = 5;
    const CENTRAL_MARKER_SIZE = 5;
    const ROTATION_RADIUS = 70;

    // Canvas and context
    let canvas: HTMLCanvasElement;
    let ctx: CanvasRenderingContext2D;

    // State
    let activeMarker: Marker | null = null;
    let markers: Marker[] = [];

    // Spring animations for each marker
    const markerSprings = new Map<string, { x: any; y: any }>();

    // Utility functions
    function drawArrowhead(x: number, y: number, angle: number, color: string) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-10, -5);
        ctx.lineTo(-10, 5);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
    }

    function drawLine(start: Point, end: Point, color: string, width = 2) {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
    }

    function drawArc(center: Point, radius: number, startAngle: number, endAngle: number, color: string) {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.arc(center.x, center.y, radius, startAngle, endAngle);
        ctx.stroke();
    }

    // Initialize markers
    function initializeMarkers() {
        // Translation markers (X, Y, Z)
        markers = [
            {
                id: 'x',
                position: { ...ORIGIN },
                neutralPosition: { ...ORIGIN },
                color: 'red',
                path: (t) => ({ x: ORIGIN.x - t * AXIS_LENGTH, y: ORIGIN.y }), // Left direction
                minT: -1,
                maxT: 1,
                currentT: 0,
                isDragging: false,
                value: 0
            },
            {
                id: 'y',
                position: { ...ORIGIN },
                neutralPosition: { ...ORIGIN },
                color: 'green',
                path: (t) => ({ x: ORIGIN.x + t * AXIS_LENGTH, y: ORIGIN.y }), // Right direction
                minT: -1,
                maxT: 1,
                currentT: 0,
                isDragging: false,
                value: 0
            },
            {
                id: 'z',
                position: { ...ORIGIN },
                neutralPosition: { ...ORIGIN },
                color: 'blue',
                path: (t) => ({ x: ORIGIN.x, y: ORIGIN.y - t * AXIS_LENGTH }), // Up direction
                minT: -1,
                maxT: 1,
                currentT: 0,
                isDragging: false,
                value: 0
            },
            // Rotation markers (Rx, Ry, Rz)
            {
                id: 'rx',
                position: { x: ORIGIN.x, y: ORIGIN.y + ROTATION_RADIUS }, // Bottom
                neutralPosition: { x: ORIGIN.x, y: ORIGIN.y + ROTATION_RADIUS },
                color: 'blue',
                path: (t) => ({
                    x: ORIGIN.x + ROTATION_RADIUS * Math.sin(t * Math.PI),
                    y: ORIGIN.y + ROTATION_RADIUS * Math.cos(t * Math.PI)
                }),
                minT: -1,
                maxT: 1,
                currentT: 0,
                isDragging: false,
                value: 0
            },
            {
                id: 'ry',
                position: { x: ORIGIN.x + ROTATION_RADIUS, y: ORIGIN.y }, // Right
                neutralPosition: { x: ORIGIN.x + ROTATION_RADIUS, y: ORIGIN.y },
                color: 'blue',
                path: (t) => ({
                    x: ORIGIN.x + ROTATION_RADIUS * Math.cos(t * Math.PI),
                    y: ORIGIN.y + ROTATION_RADIUS * Math.sin(t * Math.PI)
                }),
                minT: -1,
                maxT: 1,
                currentT: 0,
                isDragging: false,
                value: 0
            },
            {
                id: 'rz',
                position: { x: ORIGIN.x - ROTATION_RADIUS, y: ORIGIN.y }, // Left
                neutralPosition: { x: ORIGIN.x - ROTATION_RADIUS, y: ORIGIN.y },
                color: 'blue',
                path: (t) => ({
                    x: ORIGIN.x - ROTATION_RADIUS * Math.cos(t * Math.PI),
                    y: ORIGIN.y + ROTATION_RADIUS * Math.sin(t * Math.PI)
                }),
                minT: -1,
                maxT: 1,
                currentT: 0,
                isDragging: false,
                value: 0
            }
        ];

        // Initialize springs for each marker
        markers.forEach(marker => {
            markerSprings.set(marker.id, {
                x: spring(marker.neutralPosition.x, { stiffness: 0.1, damping: 0.7 }),
                y: spring(marker.neutralPosition.y, { stiffness: 0.1, damping: 0.7 })
            });
        });
    }

    function draw() {
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw central marker (pink triangle)
        ctx.beginPath();
        ctx.fillStyle = 'pink';
        ctx.moveTo(ORIGIN.x, ORIGIN.y - CENTRAL_MARKER_SIZE);
        ctx.lineTo(ORIGIN.x + CENTRAL_MARKER_SIZE, ORIGIN.y + CENTRAL_MARKER_SIZE);
        ctx.lineTo(ORIGIN.x - CENTRAL_MARKER_SIZE, ORIGIN.y + CENTRAL_MARKER_SIZE);
        ctx.closePath();
        ctx.fill();

        // Draw translation axes
        // X-axis (red)
        drawLine(
            { x: ORIGIN.x, y: ORIGIN.y },
            { x: ORIGIN.x - AXIS_LENGTH, y: ORIGIN.y },
            'red'
        );
        // Y-axis (green)
        drawLine(
            { x: ORIGIN.x, y: ORIGIN.y },
            { x: ORIGIN.x + AXIS_LENGTH, y: ORIGIN.y },
            'green'
        );
        // Z-axis (blue)
        drawLine(
            { x: ORIGIN.x, y: ORIGIN.y },
            { x: ORIGIN.x, y: ORIGIN.y - AXIS_LENGTH },
            'blue'
        );

        // Draw rotation arcs
        // Rz (left)
        drawArc(ORIGIN, ROTATION_RADIUS, Math.PI/2, 3*Math.PI/2, 'black');
        // Ry (right)
        drawArc(ORIGIN, ROTATION_RADIUS, -Math.PI/2, Math.PI/2, 'black');
        // Rx (bottom)
        drawArc(ORIGIN, ROTATION_RADIUS, 0, Math.PI, 'black');

        // Draw markers and tethers
        markers.forEach(marker => {
            if (marker.isDragging) {
                drawLine(ORIGIN, marker.position, 'rgba(128, 128, 128, 0.5)', 1);
            }

            ctx.beginPath();
            ctx.fillStyle = marker.color;
            ctx.arc(marker.position.x, marker.position.y, 
                   marker === activeMarker ? MARKER_RADIUS + 2 : MARKER_RADIUS, 
                   0, 2 * Math.PI);
            ctx.fill();

            // Draw tooltip if dragging
            if (marker.isDragging) {
                ctx.fillStyle = 'black';
                ctx.font = '12px sans-serif';
                ctx.fillText(
                    `${marker.id.toUpperCase()}: ${marker.value.toFixed(2)}`,
                    marker.position.x + 15,
                    marker.position.y - 15
                );
            }
        });

        requestAnimationFrame(draw);
    }

    function handleMouseDown(event: MouseEvent) {
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        // Find closest marker
        let closestMarker = null;
        let minDistance = Infinity;

        markers.forEach(marker => {
            const dx = x - marker.position.x;
            const dy = y - marker.position.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < MARKER_RADIUS * 2 && distance < minDistance) {
                closestMarker = marker;
                minDistance = distance;
            }
        });

        if (closestMarker) {
            activeMarker = closestMarker;
            activeMarker.isDragging = true;
        }
    }

    function handleMouseMove(event: MouseEvent) {
        if (!activeMarker) return;

        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        // Find closest point on marker's path
        let minDist = Infinity;
        let bestT = activeMarker.currentT;

        for (let t = activeMarker.minT; t <= activeMarker.maxT; t += 0.01) {
            const point = activeMarker.path(t);
            const dx = x - point.x;
            const dy = y - point.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < minDist) {
                minDist = dist;
                bestT = t;
            }
        }

        activeMarker.currentT = bestT;
        const newPos = activeMarker.path(bestT);
        activeMarker.position = newPos;
        activeMarker.value = bestT;

        // Update spring target
        const springs = markerSprings.get(activeMarker.id);
        if (springs) {
            springs.x.set(newPos.x);
            springs.y.set(newPos.y);
        }
    }

    function handleMouseUp() {
        if (activeMarker) {
            activeMarker.isDragging = false;
            const springs = markerSprings.get(activeMarker.id);
            if (springs) {
                springs.x.set(activeMarker.neutralPosition.x);
                springs.y.set(activeMarker.neutralPosition.y);
            }
            activeMarker.value = 0;
            activeMarker = null;
        }
    }

    onMount(() => {
        ctx = canvas.getContext('2d')!;
        canvas.width = CANVAS_SIZE;
        canvas.height = CANVAS_SIZE;

        initializeMarkers();

        // Subscribe to spring updates
        markers.forEach(marker => {
            const springs = markerSprings.get(marker.id);
            if (springs) {
                springs.x.subscribe(x => { marker.position.x = x; });
                springs.y.subscribe(y => { marker.position.y = y; });
            }
        });

        draw();
    });
</script>

<div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl p-4">
    <Badge variant="outline" class="absolute right-3 top-3">Jog Control</Badge>
    
    <div class="flex-1 flex items-center justify-center">
        <canvas
            bind:this={canvas}
            on:mousedown={handleMouseDown}
            on:mousemove={handleMouseMove}
            on:mouseup={handleMouseUp}
            on:mouseleave={handleMouseUp}
            class="touch-none"
        />
    </div>
</div>
