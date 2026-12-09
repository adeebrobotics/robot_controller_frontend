import type { RobotApi } from './client';
import { TelemetryApi } from './telemetry.api';
import { MotionApi } from './motion.api';
import { ControlApi } from './control.api';
import { ConfigApi } from './config.api';
import { SystemApi } from './system.api';
import { WorkcellApi } from './workcell.api';
import { ScriptsApi } from './scripts.api';

/** Groups the controller's API clients by domain. */
export class ServerApi {
  public readonly telemetry: TelemetryApi;
  public readonly motion: MotionApi;
  public readonly control: ControlApi;
  public readonly config: ConfigApi;
  public readonly system: SystemApi;
  public readonly workcell: WorkcellApi;
  public readonly scripts: ScriptsApi;

  constructor(controller: RobotApi) {
    this.telemetry = new TelemetryApi(controller);
    this.motion = new MotionApi(controller);
    this.control = new ControlApi(controller);
    this.config = new ConfigApi(controller);
    this.system = new SystemApi(controller);
    this.workcell = new WorkcellApi(controller);
    this.scripts = new ScriptsApi(controller);
  }
}
