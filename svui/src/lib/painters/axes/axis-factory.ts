import type { AxisParams, LinearAxisParams, ArcAxisParams, TiltedCircleAxisParams } from './axis-params';
import type { HandleConfig, AxisChangeEvent } from './axis-types';
import { BaseAxis } from './base-axis';
import { LinearAxis } from './linear-axis';
import { ArcAxis } from './arc-axis';
import { TiltedCircleAxis } from './tilted-circle-axis';

/**
 * Factory class for creating axis instances
 */
export class AxisFactory {
    /**
     * Create an appropriate axis instance based on the provided parameters
     */
    static createAxis(
        name: string,
        label: string,
        color: string,
        params: AxisParams,
        handleConfig: HandleConfig,
        onChange?: (event: AxisChangeEvent) => void
    ): BaseAxis {
        switch (params.type) {
            case 'linear':
                return new LinearAxis(
                    name, 
                    label, 
                    color, 
                    params as LinearAxisParams, 
                    handleConfig, 
                    onChange
                );
            case 'arc':
                return new ArcAxis(
                    name, 
                    label, 
                    color, 
                    params as ArcAxisParams, 
                    handleConfig, 
                    onChange
                );
            case 'tiltedCircle':
                return new TiltedCircleAxis(
                    name, 
                    label, 
                    color, 
                    params as TiltedCircleAxisParams, 
                    handleConfig, 
                    onChange
                );
            default:
                throw new Error(`Unknown axis type: ${(params as any).type}`);
        }
    }
}
