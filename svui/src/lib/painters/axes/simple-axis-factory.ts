import type { AxisParams, LinearAxisParams, TiltedCircleAxisParams, Projected3DArcAxisParams } from './axis-params';
import type { AxisChangeEvent, MarkerClickEvent } from './axis-types';
import { BaseAxis } from './base-axis';
import { SimpleLinearAxis } from './simple-linear-axis';
import { SimpleTiltedCircleAxis } from './simple-tilted-circle-axis';
import { Simple3DArcAxis } from './simple-3d-arc-axis';

/**
 * Factory class for creating simple axis instances (just arrows and clicks)
 */
export class SimpleAxisFactory {
    /**
     * Create a simple axis instance
     */
    static createAxis(
        name: string,
        label: string,
        color: string,
        params: AxisParams,
        onChange?: (event: AxisChangeEvent) => void,
        onMarkerClick?: (event: MarkerClickEvent) => void
    ): BaseAxis {
        switch (params.type) {
            case 'linear':
                return new SimpleLinearAxis(
                    name, 
                    label, 
                    color, 
                    params as LinearAxisParams, 
                    onChange,
                    onMarkerClick
                );
            case 'tiltedCircle':
                return new SimpleTiltedCircleAxis(
                    name, 
                    label, 
                    color, 
                    params as TiltedCircleAxisParams, 
                    onChange,
                    onMarkerClick
                );
            case 'projected3DArc':
                return new Simple3DArcAxis(
                    name,
                    label,
                    color,
                    params as Projected3DArcAxisParams,
                    onChange,
                    onMarkerClick
                );
            default:
                throw new Error(`Simple axis type not supported: ${(params as any).type}`);
        }
    }
}
