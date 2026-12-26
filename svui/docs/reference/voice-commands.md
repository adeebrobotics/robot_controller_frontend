# Voice commands

The header microphone button enables browser speech recognition and speech synthesis. Voice commands are sent through the same typed services used by the jog panel and script editor.

## Motion and scripts

- “stop” or “emergency stop” sends an emergency stop and terminates the autorun worker.
- “start” clears alarms and runs the Python script currently open in the ARC Script Editor, including unsaved editor changes.
- “servo on” enables the selected group servo.
- “move to home” moves the selected group home.
- “clear alarms” clears controller alarms.
- “increase speed” reads the selected group speed and applies `current × 1.2`, capped at 255 percent.
- “move down 5 cm” or “move down 50 mm” sends a Z-relative move. Delta uses positive Z; SerialDH uses negative Z.
- “move along positive X by 10 mm” and “move along negative Y” send group-relative moves. If no distance is spoken, the medium jog step is used.
- “move the robot to the right by 20 mm”, “left”, “up”, and “inward” use the saved simulator camera view. The visible direction is transformed through the inverse robot base rotation and the Delta/SerialDH global frame transform.

## Axis commands

- “zero axis” asks whether to move the selected axis to position zero or set its current offset to zero.
- “move axis to zero” calls the axis position command with zero.
- “move the first axis” selects axis 0; “move axis index 3” selects axis 3 for subsequent axis commands.

## Calibration commands

Calibration commands are conversational and require a spoken “yes” before a controller request is sent:

- “calibrate the conveyor position relative to the camera” asks about the printed pattern, then calls `conv_calibrate_pos`.
- “calibrate the container camera position relative to the robot” verifies the first calibration and the zeroing tool, then calls `cont_cam_calibrate_pos`.
- “I would like to calibrate the camera and conveyor position” walks through both stages.

When a workcell has multiple entries, voice calibration uses the first configured conveyor/container and its first configured camera. The selected robot group is used for camera-to-robot calibration.

## Browser support

The first implementation uses the browser Web Speech API so no API key or audio upload is required. Chromium-based browsers generally provide `SpeechRecognition`; microphone permission and a speech synthesis voice are required. A Whisper-backed recognition adapter can be added later for browsers without the Web Speech API.
