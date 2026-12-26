import { describe, expect, it } from 'vitest';
import { parseDistanceMm, parseVoiceCommand } from './voice-command-parser';

describe('voice command parser', () => {
  it('normalizes spoken metric distances to millimeters', () => {
    expect(parseDistanceMm('move down 5 cm')).toBe(50);
    expect(parseDistanceMm('move by 50 millimeters')).toBe(50);
    expect(parseDistanceMm('move by negative 2 cm')).toBe(-20);
  });

  it('recognizes safety, script, servo, home, alarm, and speed commands', () => {
    expect(parseVoiceCommand('please emergency stop')).toEqual({ kind: 'emergency-stop' });
    expect(parseVoiceCommand('could you stop the autorun script')).toEqual({ kind: 'emergency-stop' });
    expect(parseVoiceCommand('stop the autorun script')).toEqual({ kind: 'emergency-stop' });
    expect(parseVoiceCommand('start')).toEqual({ kind: 'start' });
    expect(parseVoiceCommand('servo on')).toEqual({ kind: 'group-servo', on: true });
    expect(parseVoiceCommand('move to home')).toEqual({ kind: 'move-home' });
    expect(parseVoiceCommand('clear alarms')).toEqual({ kind: 'clear-alarms' });
    expect(parseVoiceCommand('increase speed')).toEqual({ kind: 'increase-speed' });
  });

  it('recognizes robot-frame relative moves and simulator view moves', () => {
    expect(parseVoiceCommand('move down 5 cm')).toEqual({ kind: 'move-down', distanceMm: 50 });
    expect(parseVoiceCommand('move along positive x by 25 mm')).toEqual({ kind: 'move-axis', axis: 'x', sign: 1, distanceMm: 25 });
    expect(parseVoiceCommand('move along negative y')).toEqual({ kind: 'move-axis', axis: 'y', sign: -1, distanceMm: undefined });
    expect(parseVoiceCommand('move the robot to the right by 10 mm')).toEqual({ kind: 'move-view-direction', direction: 'right', distanceMm: 10 });
    expect(parseVoiceCommand('move inward by 2 cm')).toEqual({ kind: 'move-view-direction', direction: 'inward', distanceMm: 20 });
  });

  it('recognizes axis selection and zeroing questions', () => {
    expect(parseVoiceCommand('zero axis')).toEqual({ kind: 'zero-axis-question', axis: undefined });
    expect(parseVoiceCommand('move axis to the zero')).toEqual({ kind: 'axis-move-zero', axis: undefined });
    expect(parseVoiceCommand('move the first axis')).toEqual({ kind: 'select-axis', axis: 0 });
    expect(parseVoiceCommand('move axis index 3')).toEqual({ kind: 'select-axis', axis: 3 });
    expect(parseVoiceCommand('move axis index three')).toEqual({ kind: 'select-axis', axis: 3 });
  });

  it('recognizes the two calibration stages and the combined workflow', () => {
    expect(parseVoiceCommand('calibrate conveyor position relative to the camera')).toEqual({ kind: 'calibrate-position-camera', target: 'conveyor' });
    expect(parseVoiceCommand('calibrate container camera position relative to the robot')).toEqual({ kind: 'calibrate-camera-robot', target: 'container' });
    expect(parseVoiceCommand('I would like to calibrate the camera and conveyor position')).toEqual({ kind: 'calibrate-camera-and-workcell', target: 'conveyor' });
    expect(parseVoiceCommand('yes')).toEqual({ kind: 'confirmation', confirmed: true });
    expect(parseVoiceCommand('no')).toEqual({ kind: 'confirmation', confirmed: false });
  });
});
