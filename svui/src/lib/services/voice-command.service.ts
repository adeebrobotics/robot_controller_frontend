import { Euler, Matrix4, Vector3 } from 'three';
import { controllerStore } from '$lib/stores/controller/index.svelte';
import { roboVizStore } from '$lib/stores/roboViz/index.svelte';
import { getGroupWorldType } from '$lib/painters/axes';
import { toExternalWorldPosition } from '$lib/robo_models/interfaces/position-units';
import { motionService } from './motion.service';
import { systemService } from './system.service';
import { conveyorService } from './conveyor.service';
import { containerService } from './container.service';
import { scriptRuntimeService } from './script-runtime.service';
import {
  DEFAULT_VOICE_LINEAR_STEP_MM,
  normalizeVoiceText,
  parseVoiceCommand,
  type VoiceCommand,
  type WorkcellTarget
} from './voice-command-parser';

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string; confidence: number };
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: { [index: number]: SpeechRecognitionResultLike; length: number };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionLike;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export interface VoiceCommandState {
  enabled: boolean;
  listening: boolean;
  speaking: boolean;
  transcript: string;
  response: string;
  pendingPrompt: string | null;
  selectedAxis: number;
  error: string | null;
}

type PendingInteraction =
  | { kind: 'zero-axis'; axis: number }
  | { kind: 'choose-target'; workflow: 'position' | 'camera' | 'full' }
  | { kind: 'position-confirm'; target: WorkcellTarget; next: 'none' | 'camera-zero-tool' }
  | { kind: 'camera-first-confirm'; target: WorkcellTarget }
  | { kind: 'camera-zero-tool-confirm'; target: WorkcellTarget };

type VoiceListener = (state: VoiceCommandState) => void;

const CAMERA_VIEW_COOKIE = 'simulator-camera-view';

function validVector(value: unknown): value is [number, number, number] {
  return Array.isArray(value) && value.length === 3 && value.every((part) => typeof part === 'number' && Number.isFinite(part));
}

function normalizeVector(vector: [number, number, number]): [number, number, number] {
  const length = Math.hypot(...vector) || 1;
  return [vector[0] / length, vector[1] / length, vector[2] / length];
}

function cross(a: [number, number, number], b: [number, number, number]): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function subtract(a: [number, number, number], b: [number, number, number]): [number, number, number] {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function negate(vector: [number, number, number]): [number, number, number] {
  return [-vector[0], -vector[1], -vector[2]];
}

function readCameraView(): { position: [number, number, number]; target: [number, number, number] } {
  const fallback = { position: [0, 0, 2] as [number, number, number], target: [0, 0, 0] as [number, number, number] };
  if (typeof document === 'undefined') return fallback;
  const entry = document.cookie.split('; ').find((part) => part.startsWith(`${CAMERA_VIEW_COOKIE}=`));
  if (!entry) return fallback;
  try {
    const parsed = JSON.parse(decodeURIComponent(entry.slice(CAMERA_VIEW_COOKIE.length + 1))) as { position?: unknown; target?: unknown };
    if (validVector(parsed.position) && validVector(parsed.target)) return { position: parsed.position, target: parsed.target };
  } catch {
    // Keep the renderer's default camera when the saved cookie is invalid.
  }
  return fallback;
}

/**
 * Returns the robot-frame direction represented by a simulator-view direction.
 * The view contract is [right, inward, up] = [camera right, camera forward, camera up].
 * The inverse global and robot-base rotations map that visible direction into the
 * controller's group frame, including the Delta/SerialDH Z polarity difference.
 */
export function simulatorDirection(
  direction: 'right' | 'left' | 'up' | 'inward',
  groupRotationDegrees: [number, number, number],
  robotType: 'Delta' | 'SerialDH'
): [number, number, number] {
  const view = readCameraView();
  const forward = normalizeVector(subtract(view.target, view.position));
  const worldUp: [number, number, number] = [0, 1, 0];
  let right = normalizeVector(cross(forward, worldUp));
  if (Math.hypot(...right) < 1e-6) right = normalizeVector(cross(forward, [0, 0, 1]));
  const up = normalizeVector(cross(right, forward));
  const sceneDirection = direction === 'right'
    ? right
    : direction === 'left'
      ? negate(right)
      : direction === 'up'
        ? up
        : forward;

  // Viz3dRenderer applies +90° X to Delta and -90° X to SerialDH before the
  // configured robot-base rotation. Applying both inverses recovers the command frame.
  const globalRotation = new Matrix4().makeRotationX(robotType === 'SerialDH' ? -Math.PI / 2 : Math.PI / 2);
  const baseRotation = new Matrix4().makeRotationFromEuler(new Euler(
    groupRotationDegrees[0] * Math.PI / 180,
    groupRotationDegrees[1] * Math.PI / 180,
    groupRotationDegrees[2] * Math.PI / 180,
    'ZYX'
  ));
  const result = new Vector3(...sceneDirection)
    .applyMatrix4(globalRotation.invert())
    .applyMatrix4(baseRotation.invert())
    .normalize();
  return [result.x, result.y, result.z];
}

class VoiceCommandService {
  private recognition: SpeechRecognitionLike | null = null;
  private permissionStream: MediaStream | null = null;
  private pending: PendingInteraction | null = null;
  private commandQueue: Promise<void> = Promise.resolve();
  private readonly listeners = new Set<VoiceListener>();
  private state: VoiceCommandState = {
    enabled: false,
    listening: false,
    speaking: false,
    transcript: '',
    response: '',
    pendingPrompt: null,
    selectedAxis: 0,
    error: null
  };

  getState(): VoiceCommandState {
    return { ...this.state };
  }

  subscribe(listener: VoiceListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  private update(partial: Partial<VoiceCommandState>): void {
    this.state = { ...this.state, ...partial };
    const state = this.getState();
    this.listeners.forEach((listener) => listener(state));
  }

  async enable(): Promise<boolean> {
    if (this.state.enabled) return true;
    if (typeof window === 'undefined') return false;
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      this.update({ error: 'This browser does not provide SpeechRecognition. Use a Chromium-based browser or add a Whisper adapter.' });
      return false;
    }

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        this.permissionStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
    } catch (error) {
      this.update({ error: `Microphone permission was not granted: ${error instanceof Error ? error.message : String(error)}` });
      return false;
    }

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onstart = () => this.update({ listening: true, error: null });
    recognition.onend = () => {
      this.update({ listening: false });
      if (this.state.enabled && !this.state.speaking) {
        window.setTimeout(() => this.startRecognition(), 100);
      }
    };
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        this.update({ error: 'Microphone access was denied by the browser.', enabled: false, listening: false });
        return;
      }
      if (event.error !== 'no-speech' && event.error !== 'aborted') this.update({ error: `Voice recognition error: ${event.error}` });
    };
    recognition.onresult = (event) => {
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal && result[0]?.transcript) void this.handleTranscript(result[0].transcript);
      }
    };
    this.recognition = recognition;
    this.update({ enabled: true, error: null });
    this.startRecognition();
    return true;
  }

  disable(): void {
    this.update({ enabled: false, listening: false, speaking: false, pendingPrompt: null });
    this.pending = null;
    this.recognition?.abort();
    this.recognition = null;
    this.permissionStream?.getTracks().forEach((track) => track.stop());
    this.permissionStream = null;
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
  }

  toggle(): Promise<boolean> {
    if (this.state.enabled) {
      this.disable();
      return Promise.resolve(false);
    }
    return this.enable();
  }

  private startRecognition(): void {
    if (!this.recognition || !this.state.enabled || this.state.speaking) return;
    try {
      this.recognition.start();
    } catch {
      // Calling start while a browser recognition session is already starting is harmless.
    }
  }

  private async speak(message: string): Promise<void> {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    this.update({ speaking: true });
    this.recognition?.stop();
    await new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(message);
      const finish = () => {
        this.update({ speaking: false });
        if (this.state.enabled) this.startRecognition();
        resolve();
      };
      utterance.onend = finish;
      utterance.onerror = finish;
      window.speechSynthesis.speak(utterance);
    });
  }

  private async announce(message: string, pendingPrompt: string | null = null): Promise<void> {
    this.update({ response: message, pendingPrompt, error: null });
    await this.speak(message);
  }

  async handleTranscript(transcript: string): Promise<void> {
    // Emergency stop must not wait behind a long-running autorun script or calibration.
    if (parseVoiceCommand(transcript).kind === 'emergency-stop') {
      await this.executeCommand({ kind: 'emergency-stop' }).catch((error) => {
        const message = error instanceof Error ? error.message : String(error);
        return this.announce(`Voice command failed: ${message}`);
      });
      return;
    }
    this.commandQueue = this.commandQueue.then(() => this.processTranscript(transcript)).catch((error) => {
      const message = error instanceof Error ? error.message : String(error);
      return this.announce(`Voice command failed: ${message}`);
    });
    return this.commandQueue;
  }

  private async processTranscript(transcript: string): Promise<void> {
    const text = normalizeVoiceText(transcript);
    if (!text) return;
    this.update({ transcript, error: null });
    const parsed = parseVoiceCommand(text);
    if (parsed.kind === 'emergency-stop') {
      await this.executeCommand(parsed);
      return;
    }
    if (this.pending && await this.processPending(text)) return;
    await this.executeCommand(parsed);
  }

  private async processPending(text: string): Promise<boolean> {
    const pending = this.pending;
    if (!pending) return false;
    const command = parseVoiceCommand(text);
    if (command.kind === 'cancel' || (command.kind === 'confirmation' && !command.confirmed)) {
      this.pending = null;
      await this.announce('Cancelled.');
      return true;
    }

    if (pending.kind === 'zero-axis') {
      if (/\b(move|position)\b/.test(text)) {
        this.pending = null;
        await this.runAction(
          () => motionService.axisMoveToPosition(pending.axis, 0, 100),
          `Moving axis ${pending.axis} to position zero.`
        );
        return true;
      }
      if (/\b(set|current|offset|encoder)\b/.test(text)) {
        this.pending = null;
        await this.runAction(() => motionService.axisZero(pending.axis), `Setting the current position of axis ${pending.axis} as zero.`);
        return true;
      }
      await this.announce('Please say move to zero, or set the current position to zero.', this.state.pendingPrompt);
      return true;
    }

    if (pending.kind === 'choose-target') {
      const target = /\bcontainer\b/.test(text) ? 'container' : /\bconveyor\b/.test(text) ? 'conveyor' : undefined;
      if (!target) {
        await this.announce('Please say conveyor or container.', this.state.pendingPrompt);
        return true;
      }
      const workflow = pending.workflow;
      this.pending = null;
      if (workflow === 'position') this.beginPositionCalibration(target);
      else if (workflow === 'camera') this.beginCameraCalibration(target);
      else this.beginFullCalibration(target);
      return true;
    }

    if (command.kind !== 'confirmation') {
      await this.announce('Please answer yes or no to continue, or say cancel.', this.state.pendingPrompt);
      return true;
    }
    if (!command.confirmed) return true;

    if (pending.kind === 'position-confirm') {
      await this.executePositionCalibration(pending.target);
      if (pending.next === 'camera-zero-tool') {
        this.pending = { kind: 'camera-zero-tool-confirm', target: pending.target };
        await this.announce('The workcell position is calibrated. Have you installed the zeroing tool and jogged the robot to the center of the calibration pattern?', this.state.pendingPrompt);
      } else {
        this.pending = null;
        await this.announce('Workcell position calibration completed. Restart the controller if requested by the controller logs.');
      }
      return true;
    }
    if (pending.kind === 'camera-first-confirm') {
      this.pending = { kind: 'camera-zero-tool-confirm', target: pending.target };
      await this.announce('Have you installed the zeroing tool and jogged the robot to the center of the calibration pattern?', this.state.pendingPrompt);
      return true;
    }
    if (pending.kind === 'camera-zero-tool-confirm') {
      await this.executeCameraCalibration(pending.target);
      this.pending = null;
      await this.announce('Camera-to-robot calibration completed. Restart the controller if requested by the controller logs.');
      return true;
    }
    return false;
  }

  private beginPositionCalibration(target?: WorkcellTarget): void {
    if (!target) {
      this.pending = { kind: 'choose-target', workflow: 'position' };
      void this.announce('Do you want to calibrate a conveyor or a container?', this.state.pendingPrompt);
      return;
    }
    this.pending = { kind: 'position-confirm', target, next: 'none' };
    void this.announce(`Have you installed the printed calibration pattern at the center of the ${target}?`, this.state.pendingPrompt);
  }

  private beginCameraCalibration(target?: WorkcellTarget): void {
    if (!target) {
      this.pending = { kind: 'choose-target', workflow: 'camera' };
      void this.announce('Do you want to calibrate a conveyor camera or a container camera?', this.state.pendingPrompt);
      return;
    }
    this.pending = { kind: 'camera-first-confirm', target };
    void this.announce(`Have you already calibrated the ${target} position relative to the camera?`, this.state.pendingPrompt);
  }

  private beginFullCalibration(target?: WorkcellTarget): void {
    if (!target) {
      this.pending = { kind: 'choose-target', workflow: 'full' };
      void this.announce('Do you want to calibrate a conveyor or a container?', this.state.pendingPrompt);
      return;
    }
    this.pending = { kind: 'position-confirm', target, next: 'camera-zero-tool' };
    void this.announce(`First, have you installed the printed calibration pattern at the center of the ${target}?`, this.state.pendingPrompt);
  }

  private groupContext(): { index: number; group: NonNullable<ReturnType<typeof controllerStore.getGroup>> } {
    const index = roboVizStore.selectedGroupIndex();
    const group = controllerStore.getGroup(index);
    if (!group) throw new Error(`No robot group is configured at index ${index}.`);
    return { index, group };
  }

  private async runAction(action: () => Promise<{ success: boolean; error?: string }>, message: string): Promise<void> {
    const result = await action();
    if (!result.success) throw new Error(result.error ?? 'The controller rejected the command.');
    await this.announce(message);
  }

  private async moveGroupRelative(canonical: [number, number, number, number, number, number]): Promise<void> {
    const { index, group } = this.groupContext();
    const external = toExternalWorldPosition({ worldPos: canonical, jointAngles: [], timestamp: Date.now() }, getGroupWorldType(group));
    const result = await motionService.groupMoveRelative(index, external, 'World', 8);
    if (!result.success) throw new Error(result.error ?? 'The controller rejected the relative move.');
  }

  private async executePositionCalibration(target: WorkcellTarget): Promise<void> {
    const list = target === 'conveyor' ? controllerStore.getConveyors() : controllerStore.getContainers();
    if (!list.length) throw new Error(`No ${target} is configured.`);
    const cameraIndex = list[0].cam_idx_vec?.[0] ?? 0;
    const result = target === 'conveyor'
      ? await conveyorService.calibratePos(0, cameraIndex)
      : await containerService.calibratePos(0, cameraIndex);
    if (!result.success) throw new Error(result.error ?? `${target} calibration failed.`);
  }

  private async executeCameraCalibration(target: WorkcellTarget): Promise<void> {
    const list = target === 'conveyor' ? controllerStore.getConveyors() : controllerStore.getContainers();
    if (!list.length) throw new Error(`No ${target} is configured.`);
    const cameraIndex = list[0].cam_idx_vec?.[0] ?? 0;
    const { index } = this.groupContext();
    const result = target === 'conveyor'
      ? await conveyorService.convCamCalibratePos(index, 0, cameraIndex)
      : await containerService.contCamCalibratePos(index, 0, cameraIndex);
    if (!result.success) throw new Error(result.error ?? `${target} camera calibration failed.`);
  }

  private async executeCommand(command: VoiceCommand): Promise<void> {
    switch (command.kind) {
      case 'unknown':
        await this.announce(`I did not recognize “${command.text}”.`);
        return;
      case 'cancel':
        this.pending = null;
        await this.announce('Cancelled.');
        return;
      case 'confirmation':
        await this.announce('There is no pending yes-or-no question.');
        return;
      case 'emergency-stop': {
        scriptRuntimeService.stop();
        const result = await systemService.emergencyStop();
        if (!result.success) throw new Error(result.error ?? 'Emergency stop failed.');
        await this.announce('Emergency stop sent. The autorun script was stopped.');
        return;
      }
      case 'start':
        await this.runAction(() => motionService.clearAlarms(), 'Alarms cleared. Starting the open Python script.');
        {
          const result = await scriptRuntimeService.runCurrentScript();
          if (!result.success) throw new Error(result.error ?? 'The Python script could not be started.');
        }
        await this.announce('The open Python script has finished or stopped.');
        return;
      case 'group-servo': {
        const { index } = this.groupContext();
        await this.runAction(() => motionService.groupServo(index, command.on), `Group servo ${command.on ? 'on' : 'off'}.`);
        return;
      }
      case 'move-home': {
        const { index } = this.groupContext();
        await this.runAction(() => motionService.groupMoveHome(index), 'Moving the group to home.');
        return;
      }
      case 'clear-alarms':
        await this.runAction(() => motionService.clearAlarms(), 'Alarms cleared.');
        return;
      case 'increase-speed': {
        const { index } = this.groupContext();
        const current = await motionService.groupGetSpeedPercent(index);
        if (!current.success || current.data === undefined) throw new Error(current.error ?? 'Could not read group speed.');
        const next = Math.min(255, Math.max(1, Math.round(current.data * 1.2)));
        await this.runAction(() => motionService.groupSetSpeedPercent(index, next), `Group speed increased from ${current.data} to ${next} percent.`);
        return;
      }
      case 'zero-axis-question': {
        const axis = command.axis ?? this.state.selectedAxis;
        this.pending = { kind: 'zero-axis', axis };
        await this.announce(`For axis ${axis}, should I move it to position zero, or set its current position as zero?`, this.state.pendingPrompt);
        return;
      }
      case 'axis-move-zero': {
        const axis = command.axis ?? this.state.selectedAxis;
        this.update({ selectedAxis: axis });
        await this.runAction(() => motionService.axisMoveToPosition(axis, 0, 100), `Moving axis ${axis} to position zero.`);
        return;
      }
      case 'select-axis':
        this.update({ selectedAxis: command.axis });
        await this.announce(`Axis ${command.axis} selected.`);
        return;
      case 'move-down': {
        const { group } = this.groupContext();
        const distance = Math.abs(command.distanceMm ?? DEFAULT_VOICE_LINEAR_STEP_MM);
        const z = 'Delta' in group.group_type ? distance : -distance;
        await this.moveGroupRelative([0, 0, z, 0, 0, 0]);
        await this.announce(`Moved down ${distance} millimeters.`);
        return;
      }
      case 'move-axis': {
        const distance = Math.abs(command.distanceMm ?? DEFAULT_VOICE_LINEAR_STEP_MM) * command.sign;
        const canonical: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
        canonical[command.axis === 'x' ? 0 : 1] = distance;
        await this.moveGroupRelative(canonical);
        await this.announce(`Moved along ${command.sign > 0 ? 'positive' : 'negative'} ${command.axis} by ${Math.abs(distance)} millimeters.`);
        return;
      }
      case 'move-view-direction': {
        const { group } = this.groupContext();
        const distance = Math.abs(command.distanceMm ?? DEFAULT_VOICE_LINEAR_STEP_MM);
        const robotType = 'SerialDH' in group.group_type ? 'SerialDH' : 'Delta';
        const direction = simulatorDirection(command.direction, [group.pos[3], group.pos[4], group.pos[5]], robotType);
        await this.moveGroupRelative([direction[0] * distance, direction[1] * distance, direction[2] * distance, 0, 0, 0]);
        await this.announce(`Moved ${command.direction} by ${distance} millimeters using the simulator view direction.`);
        return;
      }
      case 'calibrate-position-camera':
        this.beginPositionCalibration(command.target);
        return;
      case 'calibrate-camera-robot':
        this.beginCameraCalibration(command.target);
        return;
      case 'calibrate-camera-and-workcell':
        this.beginFullCalibration(command.target);
        return;
    }
  }
}

export const voiceCommandService = new VoiceCommandService();
