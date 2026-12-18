<script lang="ts">
    import { Cable, Sun, Moon, OctagonAlert, PanelTop, SlidersHorizontal, Mic, MicOff, X, RotateCcw } from '@lucide/svelte';
    import { goto } from '$app/navigation';
    import { toggleMode } from "mode-watcher";
    import { systemService } from '$lib/services/system.service';
    import { ui } from '$lib/stores/system/ui.svelte';
    import AdeebLogo from '$lib/assets/Adeeb.png';
    import { Button } from "$lib/components/ui/button/index.js";
    import AlarmStatusIndicator from "$lib/components/ui/alarm-status/AlarmStatusIndicator.svelte";
    import UiSettingsDialog from "$lib/components/panels/header/ui-settings-dialog.svelte";
    import { getServerInstance } from '$lib/services/api-runtime';
    import { preloadVoiceTranscriber, transcribeVoiceCommand } from '$lib/services/voice-transcription.service';
    import { config } from '$lib/stores/controller/config.svelte';
    import { runOpenedScript, stopOpenedScript } from '$lib/services/voice-script-controls';
    import { invokeVoiceAppControl } from '$lib/services/voice-app-controls';
    import { apiStore } from '$lib/stores/system/api.svelte';
    import { startPositionTracking, stopPositionTracking } from '$lib/stores/system/runtime.svelte';
    import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';
    import { toast } from 'svelte-sonner';

    let uiSettingsOpen = $state(false);
    let voiceEnabled = $state(false);
    let mediaRecorder: MediaRecorder | null = null;
    let liveRecognition: any = null;
    let recordedChunks: Blob[] = [];
    let voiceCommandInFlight = false;
    let stopRequested = false;
    let voiceSessionGeneration = 0;
    let voiceTranscript = $state('');
    let liveTranscript = '';
    let voiceStatus = $state<'idle' | 'recording' | 'transcribing' | 'awaiting_confirmation' | 'ready' | 'error'>('idle');
    let pendingVoiceCommand = $state<string | null>(null);
    let voiceElapsedSeconds = $state(0);
    let voiceTimer: number | null = null;
    let livePreviewAvailable = $state(false);
    let voicePanelPosition = $state({ x: 0, y: 72 });
    let voicePanelPlaced = false;
    let voicePanelDrag: { pointerId: number; offsetX: number; offsetY: number } | null = null;

    function placeVoicePanel() {
        if (voicePanelPlaced) return;
        voicePanelPosition.x = Math.max(8, window.innerWidth - 304);
        voicePanelPlaced = true;
    }

    function startVoicePanelDrag(event: PointerEvent) {
        const element = event.currentTarget as HTMLElement;
        const rect = element.parentElement?.getBoundingClientRect();
        if (!rect) return;
        voicePanelDrag = {
            pointerId: event.pointerId,
            offsetX: event.clientX - rect.left,
            offsetY: event.clientY - rect.top,
        };
        element.setPointerCapture(event.pointerId);
    }

    function dragVoicePanel(event: PointerEvent) {
        if (!voicePanelDrag || event.pointerId !== voicePanelDrag.pointerId) return;
        const panelWidth = 288;
        voicePanelPosition.x = Math.max(8, Math.min(window.innerWidth - panelWidth - 8, event.clientX - voicePanelDrag.offsetX));
        voicePanelPosition.y = Math.max(8, Math.min(window.innerHeight - 80, event.clientY - voicePanelDrag.offsetY));
    }

    function stopVoicePanelDrag(event: PointerEvent) {
        if (voicePanelDrag?.pointerId === event.pointerId) voicePanelDrag = null;
    }

    function startLiveTranscriptPreview() {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        livePreviewAvailable = Boolean(SpeechRecognition);
        if (!SpeechRecognition) return;
        liveRecognition = new SpeechRecognition();
        liveRecognition.continuous = true;
        liveRecognition.interimResults = true;
        liveRecognition.lang = 'en-US';
        liveRecognition.onresult = (event: any) => {
            const phrases: string[] = [];
            let latestResult: any = null;
            for (let index = 0; index < event.results.length; index += 1) {
                const result = event.results[index];
                latestResult = result;
                if (result?.[0]?.transcript) phrases.push(result[0].transcript);
            }
            if (phrases.length > 0 && voiceStatus === 'recording') {
                liveTranscript = phrases.join(' ').trim();
                voiceTranscript = liveTranscript;
                const latest = normalizeVoiceText(latestResult?.[0]?.transcript ?? '');
                if (latestResult?.isFinal && /\b(?:stop|start)(?: api| position)? tracking\b/.test(latest)) {
                    void triggerImmediateUiCommand(latest);
                    return;
                }
                if (latestResult?.isFinal
                    && /\b(emergency stop|stop motion|stop autorun|stop script|halt|stop)\b/.test(latest)
                    && !/\bstop(?: api| position)? tracking\b/.test(latest)
                    && !/\bstop (?:ethercat )?live\b/.test(latest)) {
                    void triggerImmediateStop();
                }
            }
        };
        liveRecognition.onerror = () => { livePreviewAvailable = false; };
        liveRecognition.onend = () => {
            if (voiceStatus === 'recording' && liveRecognition) {
                try { liveRecognition.start(); } catch { /* already restarting */ }
            }
        };
        try { liveRecognition.start(); } catch { liveRecognition = null; }
    }

    function stopLiveTranscriptPreview() {
        liveRecognition?.stop();
        liveRecognition = null;
        livePreviewAvailable = false;
    }

    function startVoiceTimer() {
        if (voiceTimer !== null) window.clearInterval(voiceTimer);
        voiceElapsedSeconds = 0;
        voiceTimer = window.setInterval(() => { voiceElapsedSeconds += 1; }, 1000);
    }

    function stopVoiceTimer() {
        if (voiceTimer !== null) window.clearInterval(voiceTimer);
        voiceTimer = null;
    }

    function resetVoiceSession() {
        voiceSessionGeneration += 1;
        stopRequested = true;
        voiceEnabled = false;
        stopLiveTranscriptPreview();
        stopVoiceTimer();
        stopVoiceTimer();
        if (mediaRecorder?.state === 'recording') mediaRecorder.stop();
        recordedChunks = [];
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        voiceCommandInFlight = false;
        voiceTranscript = '';
        liveTranscript = '';
        pendingVoiceCommand = null;
        voiceStatus = 'idle';
    }

    async function confirmVoiceCommand() {
        const command = pendingVoiceCommand;
        if (!command || voiceCommandInFlight) return;
        pendingVoiceCommand = null;
        voiceCommandInFlight = true;
        voiceStatus = 'transcribing';
        try {
            await executeVoiceCommand(command);
            voiceStatus = 'ready';
        } catch (error) {
            voiceStatus = 'error';
            toast.error(error instanceof Error ? error.message : String(error));
        } finally {
            voiceCommandInFlight = false;
        }
    }
    const voiceSpeedCommandOptions = { waitTime: 50, maxAttempts: 40 };

    const numberWords: Record<string, string> = {
        zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
        six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
    };

    function normalizeVoiceText(phrase: string): string {
        return phrase.toLowerCase()
            .replace(/\bplease\b/g, '')
            .replace(/\b(centimeters?|centimetres?)\b/g, 'cm')
            .replace(/\b(millimeters?|millimetres?)\b/g, 'mm')
            .replace(/\b(positive|plus|\+ve)\b/g, 'positive')
            .replace(/\b(negative|minus|-ve)\b/g, 'negative')
            .replace(/\b(upwards?|upward)\b/g, 'up')
            .replace(/\b(downwards?|downward)\b/g, 'down')
            .replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten)\b/g, (word) => numberWords[word])
            .replace(/[^a-z0-9.+-]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function isRecognizedVoiceCommand(phrase: string): boolean {
        const text = normalizeVoiceText(phrase);
        return /\b(emergency stop|stop|stop motion|stop autorun|stop script|halt|start|run|execute|begin|clear alarms?|servo on|servos on|servo off|servos off|move to home|go home|move home|increase speed|stop tracking|start tracking|go to website|open website|open info|go to info|back to controller|controller|connection setup|system health|server state|ethercat|jog control|settings|scripting|script|console|api reference|error codes|about|dark mode|light mode|dark theme|light theme|filter logs|clear logs?|clear apis?|clear script output|read alarms?|refresh values|next slave|previous slave)\b/.test(text)
            || /\bservo\s+\d+\s+(?:on|off)\b/.test(text)
            || /\b(?:move|go|jog)\s+(?:up|down)\s+(?:by\s+)?\d+(?:\.\d+)?\s*(?:cm|mm)\b/.test(text)
            || /\b(?:move|go|jog)(?:\s+along)?\s+(?:positive|negative)\s+[xyz]\b/.test(text)
            || /\b(?:move|go|jog)\s+[xyz]\s+(?:positive|negative)\b/.test(text);
    }

    function speak(message: string) {
        if ('speechSynthesis' in window) window.speechSynthesis.speak(new SpeechSynthesisUtterance(message));
    }

    async function executeVoiceCommand(phrase: string) {
        const text = normalizeVoiceText(phrase);
        const api = getServerInstance();
        if (/\b(go to website|open website|company website)\b/.test(text)) {
            window.open('https://adeebrobotics.com/', '_blank', 'noopener,noreferrer');
            speak('Opening company website'); return;
        }
        if (/\b(open|go to) info\b/.test(text)) { await goto('/info_page'); return; }
        if (/\bback to controller\b/.test(text)) { await goto('/'); return; }
        const infoSection = text.match(/\b(api reference|error codes|about)\b/);
        if (infoSection) {
            const section = infoSection[1].replaceAll(' ', '-');
            await goto(`/info_page#${section}`); return;
        }
        if (/\b(dark mode|dark theme)\b/.test(text)) {
            if (!document.documentElement.classList.contains('dark')) toggleMode();
            return;
        }
        if (/\b(light mode|light theme)\b/.test(text)) {
            if (!document.documentElement.classList.contains('light')) toggleMode();
            return;
        }
        const settingsDialog = text.match(/\b(open|close|show|hide|toggle)\s+(?:the\s+)?ui settings\b/);
        if (settingsDialog) {
            uiSettingsOpen = ['close', 'hide'].includes(settingsDialog[1]) ? false
                : settingsDialog[1] === 'toggle' ? !uiSettingsOpen : true;
            return;
        }
        if (/\b(connection setup|connection dialog)\b/.test(text)) {
            if (window.location.pathname !== '/') await goto('/');
            if (ui.setupRequested()) ui.closeSetup(); else ui.openSetup();
            return;
        }
        const dockingMatch = text.match(/\b(dock|undock|float)\s+(settings|scripting|script editor|jog control|jog|server state|system health|ethercat)\b/);
        if (dockingMatch) {
            const requestedPanel = dockingMatch[2];
            const panelName = requestedPanel === 'jog control' || requestedPanel === 'jog' ? 'jog'
                : requestedPanel === 'script editor' ? 'scripting'
                : requestedPanel === 'system health' ? 'server_state'
                : requestedPanel;
            if (dockingMatch[1] === 'dock') ui.dock(panelName);
            else ui.undock(panelName);
            return;
        }
        if (/\bclear\s+(logs?|system logs?)\b/.test(text)) {
            if (!await invokeVoiceAppControl('logs_clear')) throw new Error('Open the System Logs panel first.');
            return;
        }
        if (/\bclear\s+(api|apis|api logs?)\b/.test(text)) { apiStore.clearLog(); return; }
        if (/\bclear\s+(script(?: output)?|output)\b/.test(text)) {
            if (!await invokeVoiceAppControl('script_clear_output')) throw new Error('Open the script editor first.');
            return;
        }
        const panelMatch = text.match(/\b(settings|scripting|script editor|jog control|jog|server state|system health|ethercat|controller)\b/);
        if (panelMatch) {
            const panel = panelMatch[1];
            const panelName = panel === 'jog control' || panel === 'jog' ? 'jog'
                : panel === 'script editor' || panel === 'scripting' ? 'scripting'
                : panel === 'system health' || panel === 'server state' ? 'server_state'
                : panel === 'controller' ? null : panel;
            if (panelName === null) {
                await goto('/'); ui.setPanel(null); ui.closeSetup(); return;
            }
            const closing = /\b(close|hide)\b/.test(text);
            if (closing) {
                if (ui.isUndocked(panelName)) ui.setDialogOpen(panelName, false);
                else if (ui.isPanel(panelName)) ui.setPanel(null);
            } else ui.setPanel(panelName);
            return;
        }
        if (/\b(go to console|open console)\b/.test(text)) {
            if (!await invokeVoiceAppControl('console_open')) throw new Error('The system tray is not available.');
            return;
        }
        if (/\b(open system logs|show logs)\b/.test(text)) {
            if (!await invokeVoiceAppControl('logs_open')) throw new Error('The system tray is not available.');
            return;
        }
        if (/\b(open|close|show|hide)\s+filter logs\b/.test(text)) {
            await invokeVoiceAppControl('logs_open');
            if (!await invokeVoiceAppControl('logs_filter')) throw new Error('Open the System Logs panel first.');
            return;
        }
        const filterToggle = text.match(/\b(check|uncheck|enable|disable)\s+(info|warning|error|success|system|api|controller|ui|pyscript|3dsim)(?:\s+(?:log\s+)?filter)?(?:\s+in\s+(?:the\s+)?filter logs?)?\b/);
        if (filterToggle) {
            await invokeVoiceAppControl('logs_open');
            if (!await invokeVoiceAppControl('logs_filter_toggle', filterToggle[2])) throw new Error('Open the System Logs panel first.');
            return;
        }
        if (/\b(start|stop|toggle)\s+(?:ethercat\s+)?live\b/.test(text)) {
            if (!await invokeVoiceAppControl('ethercat_live')) throw new Error('Open the EtherCAT panel first.');
            return;
        }
        if (/\b(refresh|reload)\s+(?:(?:visible|visibles)\s+)?(?:ethercat\s+)?(?:values|in ethercat)\b/.test(text)
            || /\brefresh visibles in (?:the )?ethercat\b/.test(text)) {
            if (!await invokeVoiceAppControl('ethercat_refresh')) throw new Error('Open the EtherCAT panel first.');
            return;
        }
        if (/\b(?:next|previous|last)\s+slave\b/.test(text) || /\bswitch\s+(?:between )?slaves?\b/.test(text)) {
            const direction = /\b(previous|last)\b/.test(text) ? 'previous' : 'next';
            if (!await invokeVoiceAppControl('ethercat_slave', direction)) throw new Error('Open the EtherCAT panel first.');
            return;
        }
        if (/\b(read|what are|show)\s+(?:the\s+)?alarms?\b/.test(text)) {
            const status = controllerStatus.currentStatus();
            const alarms = [
                ...(status?.axes_status ?? []).flatMap((axis, index) => axis.alarms.map((code) => `Axis ${index + 1}: ${code}`)),
                ...(status?.groups_status ?? []).flatMap((group, index) => group.alarms.map((code) => `Group ${index + 1}: ${code}`)),
            ];
            speak(alarms.length ? alarms.join('. ') : 'No active alarms'); return;
        }
        if (/\b(stop|disable)\s+(?:api\s+)?tracking\b/.test(text) || /\bstop position tracking\b/.test(text)) {
            if (/\bapi\b/.test(text)) apiStore.setTracking(false);
            else stopPositionTracking();
            speak('Tracking stopped'); return;
        }
        if (/\b(start|enable)\s+(?:api\s+)?tracking\b/.test(text) || /\bstart position tracking\b/.test(text)) {
            if (/\bapi\b/.test(text)) apiStore.setTracking(true);
            else startPositionTracking();
            speak('Tracking started'); return;
        }
        if (/\b(emergency stop|stop|stop motion|stop autorun|stop script|halt)\b/.test(text)) {
            const result = await api.system.emergencyStop();
            if (!result.success) throw new Error('Emergency stop failed');
            stopOpenedScript();
            speak('Emergency stop sent'); return;
        }
        if (/\b(start|run|execute|begin)(?:\s+(?:the\s+)?(?:script|program|autorun))?\b/.test(text)) {
            const alarms = await api.motion.clearAlarms();
            if (!alarms.success) throw new Error('Could not clear alarms before starting the script');
            await runOpenedScript();
            speak('Script started'); return;
        }
        if (/\b(clear alarms?|clear alarm)\b/.test(text)) {
            const result = await api.motion.clearAlarms();
            if (!result.success) throw new Error('Could not clear alarms');
            speak('Alarms cleared'); return;
        }
        if (/\b(servo on|servos on)\b/.test(text)) {
            const result = await api.control.groupServoOn(0);
            if (!result.success) throw new Error('Group servo on failed');
            speak('Servo on'); return;
        }
        if (/\b(servo off|servos off)\b/.test(text)) {
            const result = await api.control.groupServoOff(0);
            if (!result.success) throw new Error('Group servo off failed');
            speak('Servo off'); return;
        }
        const axisServo = text.match(/\bservo\s+(\d+)\s+(on|off)\b/);
        if (axisServo) {
            const axisIndex = Number(axisServo[1]) - 1;
            if (axisIndex < 0) throw new Error('Servo numbers start at 1.');
            const result = axisServo[2] === 'on'
                ? await api.control.axisServoOn(axisIndex)
                : await api.control.axisServoOff(axisIndex);
            if (!result.success) throw new Error(`Servo ${axisServo[2]} failed for axis ${axisIndex + 1}`);
            speak(`Servo ${axisServo[2]} for axis ${axisIndex + 1}`); return;
        }
        if (/\b(move to home|go home|move home)\b/.test(text)) {
            const result = await api.motion.groupMoveHome(0);
            if (!result.success) throw new Error('Move home failed');
            speak('Moving home'); return;
        }
        if (/\bincrease speed\b/.test(text)) {
            const current = await api.motion.groupGetSpdPrcn(0, voiceSpeedCommandOptions);
            const value = Number((current.data as any)?.prcn);
            if (!current.success || !Number.isFinite(value)) {
                throw new Error(`Unable to read current speed: ${current.error?.message ?? 'controller returned no speed value'}`);
            }
            const nextValue = Math.min(100, Math.round(value * 1.1));
            const result = await api.motion.groupSetSpdPrcn(0, nextValue, voiceSpeedCommandOptions);
            if (!result.success) throw new Error(`Could not increase speed: ${result.error?.message ?? 'controller rejected the value'}`);
            speak('Speed increased'); return;
        }
        const distance = text.match(/\b(?:move|go|jog)\s+(up|down)\s+(?:by\s+)?(\d+(?:\.\d+)?)\s*(cm|mm)\b/)
            ?? text.match(/\b(?:move|go|jog)\s+(\d+(?:\.\d+)?)\s*(cm|mm)\s+(up|down)\b/);
        if (distance) {
            const reversed = distance[3] === 'up' || distance[3] === 'down';
            const direction = (reversed ? distance[3] : distance[1]) as 'up' | 'down';
            const amount = Number(reversed ? distance[1] : distance[2]);
            const unit = reversed ? distance[2] : distance[3];
            const distanceMm = unit === 'cm' ? amount * 10 : amount;
            const group = config.configuration()?.groups?.[0];
            const isDelta = !!group?.group_type && 'Delta' in group.group_type;
            const isSerial = !!group?.group_type && 'SerialDH' in group.group_type;
            if (!isDelta && !isSerial) {
                toast.warning('Voice Z motion requires a configured Delta or robotic-arm group.'); return;
            }
            const downSign = isDelta ? 1 : -1;
            const zDelta = (direction === 'down' ? downSign : -downSign) * distanceMm;
            const result = await api.motion.groupMoveRel(0, [0, 0, zDelta, 0], 'World');
            if (!result.success) throw new Error('Relative Z move failed');
            speak(`Moving ${direction} ${amount} ${unit}`); return;
        }
        const axis = text.match(/\b(?:move|go|jog)(?:\s+along|\s+in\s+the\s+direction\s+of)?\s+(positive|negative)\s+([xyz])(?:\s+direction)?\b/)
            ?? text.match(/\b(?:move|go|jog)(?:\s+along)?\s+([xyz])\s+(positive|negative)(?:\s+direction)?\b/);
        if (axis) {
            const axisName = axis[2] === 'x' || axis[2] === 'y' || axis[2] === 'z' ? axis[2] : axis[1];
            const polarity = axis[2] === 'x' || axis[2] === 'y' || axis[2] === 'z' ? axis[1] : axis[2];
            const result = await api.motion.groupMoveRel(0, [axisName === 'x' ? (polarity === 'positive' ? 1 : -1) : 0, axisName === 'y' ? (polarity === 'positive' ? 1 : -1) : 0, axisName === 'z' ? (polarity === 'positive' ? 1 : -1) : 0, 0], 'World');
            if (!result.success) throw new Error('Relative move failed');
            speak(`Moving along ${polarity} ${axisName}`); return;
        }
        toast.info(`Voice command not recognized: “${phrase}”`);
    }

    async function triggerImmediateUiCommand(command: string) {
        if (voiceCommandInFlight) return;
        stopRequested = true;
        voiceEnabled = false;
        stopLiveTranscriptPreview();
        stopVoiceTimer();
        if (mediaRecorder?.state === 'recording') mediaRecorder.stop();
        voiceCommandInFlight = true;
        try {
            voiceTranscript = command;
            voiceStatus = 'ready';
            await executeVoiceCommand(command);
        } catch (error) {
            voiceStatus = 'error';
            toast.error(error instanceof Error ? error.message : String(error));
        } finally {
            voiceCommandInFlight = false;
        }
    }

    async function triggerImmediateStop() {
        if (voiceCommandInFlight) return;
        stopRequested = true;
        voiceEnabled = false;
        stopLiveTranscriptPreview();
        if (mediaRecorder?.state === 'recording') mediaRecorder.stop();
        voiceCommandInFlight = true;
        try {
            const response = await getServerInstance().system.emergencyStop();
            if (!response.success) throw new Error(response.error?.message || 'Emergency stop failed');
            stopOpenedScript();
            voiceStatus = 'ready';
            voiceTranscript = 'Emergency stop';
            speak('Emergency stop sent');
        } catch (error) {
            voiceStatus = 'error';
            toast.error(error instanceof Error ? error.message : String(error));
        } finally {
            voiceCommandInFlight = false;
        }
    }

    async function toggleVoice() {
        if (voiceCommandInFlight) {
            toast.info('Please wait for the current voice command to finish.');
            return;
        }
        if (voiceEnabled) {
            voiceEnabled = false;
            mediaRecorder?.stop();
            return;
        }
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
            toast.error('Audio recording is not supported by this browser.');
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const sessionGeneration = ++voiceSessionGeneration;
            recordedChunks = [];
            stopRequested = false;
            voiceTranscript = '';
            liveTranscript = '';
            voiceStatus = 'recording';
            placeVoicePanel();
            startVoiceTimer();
            startLiveTranscriptPreview();
            void preloadVoiceTranscriber().catch((error) => {
                console.warn('Whisper preload failed; transcription will retry after recording:', error);
            });
            mediaRecorder = new MediaRecorder(stream);
            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) recordedChunks.push(event.data);
            };
            mediaRecorder.onstop = () => {
                stopLiveTranscriptPreview();
                stopVoiceTimer();
                stream.getTracks().forEach((track) => track.stop());
                const blob = new Blob(recordedChunks, { type: mediaRecorder?.mimeType || 'audio/webm' });
                mediaRecorder = null;
                if (stopRequested) {
                    stopRequested = false;
                    return;
                }
                if (blob.size === 0) return;
                voiceCommandInFlight = true;
                voiceStatus = 'transcribing';
                toast.info('Transcribing voice command locally...');
                const liveCommand = liveTranscript;
                void transcribeVoiceCommand(blob)
                    .then(({ text }) => {
                        if (sessionGeneration !== voiceSessionGeneration) return;
                        // Whisper Tiny can hallucinate short phrases. If it returns
                        // an unrecognized sentence but the live preview contains a
                        // valid command, use the live command for this utterance.
                        const commandText = isRecognizedVoiceCommand(text)
                            ? text
                            : isRecognizedVoiceCommand(liveCommand) ? liveCommand : text;
                        voiceTranscript = commandText;
                        pendingVoiceCommand = commandText;
                        voiceStatus = 'awaiting_confirmation';
                    })
                    .catch((error) => {
                        if (sessionGeneration !== voiceSessionGeneration) return;
                        voiceStatus = 'error';
                        toast.error(error instanceof Error ? error.message : String(error));
                    })
                    .finally(() => {
                        if (sessionGeneration === voiceSessionGeneration) voiceCommandInFlight = false;
                    });
            };
            mediaRecorder.start();
            voiceEnabled = true;
            toast.info('Listening. Click the microphone again when you finish speaking.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Microphone permission was denied.');
        }
    }

    // Handle emergency stop
    async function handleEmergencyStop() {
        try {
            console.log('Emergency stop triggered');
            const response = await systemService.emergencyStop();
            if (!response.success) {
                throw new Error(response.error || 'Emergency stop command failed');
            }
            console.log('Emergency stop command sent successfully');
        } catch (error) {
            console.error('Failed to send emergency stop command:', error);
        }
    }

    // Handle toolbar toggle
    function handleToolbarToggle() {
        ui.toggleVizToolbar();
    }

    function openConnectionSetup() {
        ui.openSetup();
        if (window.location.pathname !== '/') {
            goto('/');
        }
    }
</script>

<header
  class="bg-background sticky top-0 z-10 flex h-14.25 items-center gap-1 border-b px-4"
>
   <a href="https://adeebrobotics.com/" target="_blank" rel="noopener noreferrer" aria-label="Visit Adeeb Robotics website">
     <img src={AdeebLogo} alt="Adeeb Robotics" class="h-10 w-auto" />
   </a>
  <div class="ml-auto flex items-center gap-2">
    <AlarmStatusIndicator />
    <Button onclick={toggleVoice} variant={voiceEnabled ? 'default' : 'outline'} size="icon" title={voiceEnabled ? 'Stop recording and transcribe' : 'Start Whisper voice recording'} aria-label="Whisper voice commands">
      {#if voiceEnabled}<Mic class="h-[1.2rem] w-[1.2rem]" />{:else}<MicOff class="h-[1.2rem] w-[1.2rem]" />{/if}
    </Button>
    <Button onclick={openConnectionSetup} variant="outline" size="icon" title="Connection setup" aria-label="Connection setup">
      <Cable class="h-[1.2rem] w-[1.2rem]" />
    </Button>
    <Button onclick={() => uiSettingsOpen = true} variant="outline" size="icon" title="UI Settings" aria-label="UI Settings">
      <SlidersHorizontal class="h-[1.2rem] w-[1.2rem]" />
      <span class="sr-only">UI Settings</span>
    </Button>
    <Button onclick={handleToolbarToggle} variant="outline" size="icon" title={ui.vizToolbarVisible() ? 'Hide Controls' : 'Show Controls'}>
      <PanelTop class="h-[1.2rem] w-[1.2rem]" />
      <span class="sr-only">{ui.vizToolbarVisible() ? 'Hide Controls' : 'Show Controls'}</span>
    </Button>
    <Button onclick={toggleMode} variant="outline" size="icon">
    <Sun
      class="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0"
    />
    <Moon
      class="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100"
    />
    <span class="sr-only">Toggle theme</span>
    </Button>
  </div>
</header>

{#if voiceStatus !== 'idle' || voiceTranscript}
  <section
    class="bg-card text-card-foreground fixed z-50 w-72 rounded-lg border shadow-lg"
    style={`left: ${voicePanelPosition.x}px; top: ${voicePanelPosition.y}px;`}
    aria-live="polite"
    aria-label="Voice command transcript"
  >
    <div
      class="flex cursor-move select-none items-center justify-between rounded-t-lg border-b px-3 py-2"
      onpointerdown={startVoicePanelDrag}
      onpointermove={dragVoicePanel}
      onpointerup={stopVoicePanelDrag}
      onpointercancel={stopVoicePanelDrag}
    >
      <h2 class="text-sm font-semibold">Voice command</h2>
      <button
        type="button"
        class="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        onpointerdown={(event) => event.stopPropagation()}
        onclick={resetVoiceSession}
        aria-label="Close voice command transcript"
        title="Close"
      >
        <X class="size-4" />
      </button>
    </div>
    <div class="p-3">
      <p class="mb-1 text-xs text-muted-foreground">
      {voiceStatus === 'recording' ? 'Listening (live preview)…' : voiceStatus === 'transcribing' ? 'Processing…' : voiceStatus === 'awaiting_confirmation' ? 'Review before executing' : voiceStatus === 'error' ? 'Could not process command' : 'Heard'}
      </p>
      {#if voiceStatus === 'recording'}
        <p class="mb-1 text-xs text-muted-foreground">
          Recording {Math.floor(voiceElapsedSeconds / 60)}:{String(voiceElapsedSeconds % 60).padStart(2, '0')}
          {livePreviewAvailable ? ' · live words enabled' : ' · live words unavailable in this browser'}
        </p>
      {/if}
      <p class="wrap-break-word text-sm">{voiceTranscript || 'Speak a command, then stop recording.'}</p>
      {#if voiceStatus === 'awaiting_confirmation' && pendingVoiceCommand}
        <div class="mt-3 flex gap-2">
          <button
            type="button"
            class="rounded bg-primary px-2 py-1 text-xs text-primary-foreground hover:bg-primary/90"
            onclick={confirmVoiceCommand}
          >
            Execute
          </button>
          <button
            type="button"
            class="rounded border px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            onclick={resetVoiceSession}
          >
            Reset
          </button>
        </div>
      {/if}
      <button
        type="button"
        class="mt-3 inline-flex items-center gap-1 rounded border px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
        onclick={resetVoiceSession}
        title="Reset voice input"
        aria-label="Reset voice input"
      >
        <RotateCcw class="size-3" />
        Reset voice input
      </button>
    </div>
  </section>
{/if}

<UiSettingsDialog bind:open={uiSettingsOpen} />
