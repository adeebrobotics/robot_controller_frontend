import type { AxisParams, LinearAxisParams, TiltedCircleAxisParams } from './axis-params';
import type { HandleConfig, AxisChangeEvent, MarkerClickEvent } from './axis-types';
import { BaseAxis } from './base-axis';
import { MarkerLinearAxis } from './marker-linear-axis';
import { MarkerTiltedCircleAxis } from './marker-tilted-circle-axis';

/**
 * Factory class for creating marker-based axis instances
 */
export class MarkerAxisFactory {
    /**
     * Create a marker-based axis instance
     */
    static createAxis(
        name: string,
        label: string,
        color: string,
        params: AxisParams,
        handleConfig: HandleConfig,
        onChange?: (event: AxisChangeEvent) => void,
        onMarkerClick?: (event: MarkerClickEvent) => void
    ): BaseAxis {
        switch (params.type) {
            case 'linear':
                return new MarkerLinearAxis(
                    name, 
                    label, 
                    color, 
                    params as LinearAxisParams, 
                    handleConfig, 
                    onChange,
                    onMarkerClick
                );
            case 'tiltedCircle':
                return new MarkerTiltedCircleAxis(
                    name, 
                    label, 
                    color, 
                    params as TiltedCircleAxisParams, 
                    handleConfig, 
                    onChange,
                    onMarkerClick
                );
            default:
                throw new Error(`Marker axis type not supported: ${(params as any).type}`);
        }
    }
} 