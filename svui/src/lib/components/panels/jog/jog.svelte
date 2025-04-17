<script lang="ts">
    import { Badge } from "$lib/components/ui/badge/index.js";
    import { Button } from "$lib/components/ui/button";
    import { onMount, onDestroy } from "svelte";
    import { AxisFactory, AxesManager, type HandleConfig, type AxisChangeEvent, type LinearAxisParams, type TiltedCircleAxisParams } from "$lib/painters/axes";
  
    // Canvas dimensions
    let canvasWidth = 500;
    let canvasHeight = 500;
    let tiltAngle = 15; // perspective tilt angle in degrees
    
    // Canvas element reference
    let canvas: HTMLCanvasElement;
    let axesManager: AxesManager;
    
    // Current axis values (using -1 to 1 range with 0 as center)
    let axisValues = {
      x: 0,
      y: 0,
      z: 0
    };
  
    // Handle axis change events
    function handleAxisChange(event: AxisChangeEvent) {
      axisValues[event.axisName] = event.value;
    }
  
    // Reset all axes to center position
    function resetAxes() {
      if (!axesManager) return;
      
      axesManager.axes.forEach(axis => {
        axis.setValue(0);
      });
      
      axisValues = { x: 0, y: 0, z: 0 };
    }

    interface AxesCoords {
      x: [[number, number], [number, number]];
      y: [[number, number], [number, number]];
      z: [[number, number], [number, number]];
    }


    function getAxesCoords(hAngle: number, center: [number, number], axisLength: number):
     AxesCoords {
      /**
       * Returns the coordinates of the axes
       * @param hAngle - The angle of the horizontal axis
       * @param center - The center point of the canvas
       * @param axisLength - The length of the axes
       * @returns An object containing the coordinates of the x, y, and z axes
       *    x: [ [x1, y1], [x2, y2] ] // start and end points
       *    y: [ [x1, y1], [x2, y2] ]
       *    z: [ [x1, y1], [x2, y2] ]
       */
      const l = axisLength;
      const ct = Math.cos(hAngle);
      const st = Math.sin(hAngle);
      const xAx = [ [ center[0] - l * ct, center[1] - l * st ],
                    [ center[0] + l * ct, center[1] + l * st ] ];
      const yAx = [ [ center[0] + l * ct, center[1] - l * st ],
                    [ center[0] - l * ct, center[1] + l * st ] ];
      const zAx = [ [ center[0], center[1] - l ],
                    [ center[0], center[1] + l ] ];
      return {x: xAx, y: yAx, z: zAx};
    }
 
    onMount(() => {
      if (!canvas) return;
      
      // Create axes manager
      axesManager = new AxesManager(canvas, handleAxisChange);
      
      // Center point of the canvas
      const centerX = canvasWidth / 2;
      const centerY = canvasHeight / 2;
      
      // Axis length
      const axisLength = 150;
      
      // Default handle configuration
      const defaultHandleConfig: HandleConfig = {
        radius: 8,
        strokeWidth: 4,
        color: '#dc2626',
        relPosition: 0,  // Center position (0) as default
        animationDuration: 400  // Animation duration in milliseconds
      };
      
      const hAngle = tiltAngle*Math.PI/180;
      const axCoords = getAxesCoords(hAngle, [centerX, centerY], axisLength);
      
      // Create X axis (horizontal)
      const xAxisParams: LinearAxisParams = {
        type: 'linear',
        start: axCoords.x[0],
        end: axCoords.x[1]
      };
      const xAxis = AxisFactory.createAxis(
        'x',
        'X',
        '#dc2626', // Red
        xAxisParams,
        { ...defaultHandleConfig, color: '#dc2626' },
        handleAxisChange
      );
      // Create Y axis (vertical)
      const yAxisParams: LinearAxisParams = {
        type: 'linear',
        start: axCoords.y[0],
        end: axCoords.y[1]
      };
      const yAxis = AxisFactory.createAxis(
        'y',
        'Y',
        '#16a34a', // Green
        yAxisParams,
        { ...defaultHandleConfig, color: '#16a34a' },
        handleAxisChange
      );
      
      // Create Z axis (diagonal)
      const zAxisParams: LinearAxisParams = {
        type: 'linear',
        start: axCoords.z[0],
        end: axCoords.z[1]
      };
      const zAxis = AxisFactory.createAxis(
        'z',
        'Z',
        '#2563eb', // Blue
        zAxisParams,
        { ...defaultHandleConfig, color: '#2563eb' },
        handleAxisChange
      );
      
      // Create tilted circle axis for RX
      // const tiltedAxisRxParams: TiltedCircleAxisParams = {
      //   type: 'tiltedCircle',
      //   center: [centerX, centerY + 80],
      //   radius: 120,
      //   tiltAngle: 60,
      //   startAngle: 30,
      //   endAngle: 150
      // };
      // const tiltedAxisRx = AxisFactory.createAxis(
      //   'rx',
      //   'RX',
      //   '#9333ea', // Purple
      //   tiltedAxisRxParams,
      //   { ...defaultHandleConfig, color: '#9333ea' },
      //   handleAxisChange
      // );

      // // Create tilted circle axis for RY
      // const tiltedAxisRyParams: TiltedCircleAxisParams = {
      //   type: 'tiltedCircle',
      //   center: [centerX + 60, centerY - 80],
      //   radius: 120,
      //   tiltAngle: 45,
      //   startAngle: 30,
      //   endAngle: 150
      // };
      // const tiltedAxisRy = AxisFactory.createAxis(
      //   'ry',
      //   'RY',
      //   '#9333ea', // Purple
      //   tiltedAxisRyParams,
      //   { ...defaultHandleConfig, color: '#9333ea' },
      //   handleAxisChange
      // );

      // Create tilted circle axis for RZ
      const tiltedAxisRzParams: TiltedCircleAxisParams = {
        type: 'tiltedCircle',
        center: [centerX, centerY],
        radius: 150,
        tiltAngle: tiltAngle + 30 - 90,
        startAngle: 235,
        endAngle: 305
      };
      const tiltedAxisRz = AxisFactory.createAxis(
        'rz',
        'RZ',
        '#9333ea', // Purple
        tiltedAxisRzParams,
        { ...defaultHandleConfig, color: '#9333ea' },
        handleAxisChange
      );
      
      // Add axes to manager
      axesManager.addAxis(xAxis);
      axesManager.addAxis(yAxis);
      axesManager.addAxis(zAxis);
      // axesManager.addAxis(tiltedAxisRx);
      // axesManager.addAxis(tiltedAxisRy);
      axesManager.addAxis(tiltedAxisRz);
      
      
      // Initialize manager
      axesManager.initialize();
    });
    
    onDestroy(() => {
      if (axesManager) {
        axesManager.destroy();
      }
    });
  </script>
  
  <div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl p-4 gap-4">
    <Badge variant="outline" class="absolute right-3 top-3">Arbitrary Axes Control</Badge>
    
    <div class="flex-1 flex flex-col items-center justify-center gap-4">
      <div class="w-full flex justify-center">
        <canvas
          bind:this={canvas}
          width={canvasWidth}
          height={canvasHeight}
          class="border border-muted-foreground/20 rounded-lg bg-white"
        ></canvas>
      </div>
      
      <div class="w-full max-w-md">
        <h3 class="text-lg font-medium mb-2">Current Values</h3>
        <div class="grid grid-cols-3 gap-4">
          <div class="bg-background rounded-md p-3 shadow-sm">
            <div class="text-sm font-medium text-red-600">Axis X</div>
            <div class="text-2xl font-bold">{axisValues.x.toFixed(2)}</div>
          </div>
          <div class="bg-background rounded-md p-3 shadow-sm">
            <div class="text-sm font-medium text-green-600">Axis Y</div>
            <div class="text-2xl font-bold">{axisValues.y.toFixed(2)}</div>
          </div>
          <div class="bg-background rounded-md p-3 shadow-sm">
            <div class="text-sm font-medium text-blue-600">Axis Z</div>
            <div class="text-2xl font-bold">{axisValues.z.toFixed(2)}</div>
          </div>
        </div>
      </div>
      
      <div class="flex gap-4 mt-4">
        <Button variant="outline" on:click={resetAxes}>Reset to Center</Button>
      </div>
      
      <div class="text-sm text-muted-foreground mt-2">
        <p>Drag the handles to control axis values. Handles will return to their default positions when released.</p>
      </div>
    </div>
  </div>
  