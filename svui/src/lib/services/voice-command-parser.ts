import { LINEAR_STEP_SIZES } from '$lib/config/jog-config';

export type WorkcellTarget = 'conveyor' | 'container';

export type VoiceCommand =
  | { kind: 'emergency-stop' }
  | { kind: 'start' }
  | { kind: 'group-servo'; on: boolean }
  | { kind: 'move-home' }
  | { kind: 'move-down'; distanceMm?: number }
  | { kind: 'move-axis'; axis: 'x' | 'y'; sign: 1 | -1; distanceMm?: number }
  | { kind: 'move-view-direction'; direction: 'right' | 'left' | 'up' | 'inward'; distanceMm?: number }
  | { kind: 'clear-alarms' }
  | { kind: 'increase-speed' }
  | { kind: 'zero-axis-question'; axis?: number }
  | { kind: 'axis-move-zero'; axis?: number }
  | { kind: 'select-axis'; axis: number }
  | { kind: 'calibrate-position-camera'; target?: WorkcellTarget }
  | { kind: 'calibrate-camera-robot'; target?: WorkcellTarget }
  | { kind: 'calibrate-camera-and-workcell'; target?: WorkcellTarget }
  | { kind: 'confirmation'; confirmed: boolean }
  | { kind: 'cancel' }
  | { kind: 'unknown'; text: string };

const NUMBER_WORDS: Record<string, string> = {
  zero: '0',
  first: '0',
  one: '1',
  second: '1',
  two: '2',
  third: '2',
  three: '3',
  fourth: '3',
  four: '4',
  fifth: '4',
  five: '5',
  sixth: '5',
  six: '6',
  seventh: '6',
  seven: '7',
  eighth: '7',
  eight: '8',
  ninth: '8',
  nine: '9',
  tenth: '9',
  ten: '10',
  fifty: '50',
  hundred: '100'
};

/** Normalize common speech-recognition variations without changing command meaning. */
export function normalizeVoiceText(input: string): string {
  return input
    .toLowerCase()
    .replace(/\+/g, ' positive ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^a-z0-9.\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b(?:please|could you|can you|would you|i would like to|i want to|id like to)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function replaceNumberWords(text: string): string {
  return text.replace(/\b(zero|first|one|second|two|third|three|fourth|four|fifth|five|sixth|six|seventh|seven|eighth|eight|ninth|nine|tenth|ten|fifty|hundred)\b/g, (word) => NUMBER_WORDS[word]);
}

function parseNumber(value: string): number | undefined {
  const normalized = replaceNumberWords(value).trim();
  const negative = /^negative\s+/.test(normalized);
  const match = normalized.match(/-?\d+(?:\.\d+)?/);
  if (!match) return undefined;
  const number = Number(match[0]);
  return Number.isFinite(number) ? (negative ? -Math.abs(number) : number) : undefined;
}

/** Parse a spoken linear distance and normalize it to millimeters. */
export function parseDistanceMm(text: string): number | undefined {
  const normalized = replaceNumberWords(text);
  const match = normalized.match(/(negative\s+)?(-?\d+(?:\.\d+)?)\s*(millimeters?|millimetres?|mm|centimeters?|centimetres?|cm|meters?|metres?|m)\b/);
  if (match) {
    const value = Number(match[2]);
    if (!Number.isFinite(value)) return undefined;
    const signedValue = match[1] ? -Math.abs(value) : value;
    const unit = match[3];
    if (unit.startsWith('cm') || unit.startsWith('cent')) return signedValue * 10;
    if (unit === 'm' || unit.startsWith('meter') || unit.startsWith('metre')) return signedValue * 1000;
    return signedValue;
  }

  const byValue = normalized.match(/\bby\s+(negative\s+)?(-?\d+(?:\.\d+)?)(?:\s|$)/);
  if (byValue) {
    const value = Number(byValue[2]);
    if (!Number.isFinite(value)) return undefined;
    return byValue[1] ? -Math.abs(value) : value;
  }
  return undefined;
}

function targetFor(text: string): WorkcellTarget | undefined {
  if (/\bcontainer\b/.test(text)) return 'container';
  if (/\bconveyor\b|\bconveyer\b/.test(text)) return 'conveyor';
  return undefined;
}

function axisIndexFor(text: string): number | undefined {
  if (/^zero\s+(?:the\s+)?axis$/.test(text)) return undefined;
  const numberPattern = '(?:\\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)';
  const explicit = text.match(new RegExp(`\\baxis\\s*(?:index\\s*)?(${numberPattern})\\b`));
  if (explicit) return parseNumber(explicit[1]);
  const leadingNumber = text.match(/\b(\d+)\s+axis\b/);
  if (leadingNumber) return Number(leadingNumber[1]);
  const first = text.match(new RegExp(`\\b(${numberPattern})\\s+axis\\b`));
  if (first) return parseNumber(first[1]);
  return undefined;
}

function axisDirectionFor(text: string): { axis: 'x' | 'y'; sign: 1 | -1 } | undefined {
  const match = text.match(/\b(positive|negative|plus|minus)\s+([xy])\b|\b([xy])\s+(positive|negative|plus|minus)\b/);
  if (!match) return undefined;
  const word = match[1] ?? match[4];
  const axis = (match[2] ?? match[3]) as 'x' | 'y';
  return { axis, sign: word === 'negative' || word === 'minus' ? -1 : 1 };
}

/** Convert recognized English voice text into a deterministic command. */
export function parseVoiceCommand(input: string): VoiceCommand {
  const text = normalizeVoiceText(input);
  const withNumbers = replaceNumberWords(text);
  if (!text) return { kind: 'unknown', text };

  if (/^(?:emergency\s+)?stop(?:\s+the)?(?:\s+autorun)?(?:\s+script)?$/.test(text) || /\bemergency\s+stop\b/.test(text)) {
    return { kind: 'emergency-stop' };
  }
  if (/^(?:start|run)(?:\s+the)?(?:\s+script)?$/.test(text)) return { kind: 'start' };
  if (/\bservo\s+(?:is\s+)?on\b|\bturn\s+(?:the\s+)?servo\s+on\b/.test(text)) return { kind: 'group-servo', on: true };
  if (/\bservo\s+(?:is\s+)?off\b|\bturn\s+(?:the\s+)?servo\s+off\b/.test(text)) return { kind: 'group-servo', on: false };
  if (/\b(?:move|go)\s+(?:the\s+robot\s+)?(?:to\s+)?home\b/.test(text)) return { kind: 'move-home' };
  if (/\b(?:clear|reset)\s+(?:the\s+)?alarms?\b|\balarm\s+clear\b/.test(text)) return { kind: 'clear-alarms' };
  if (/\b(?:increase|raise|boost)\s+(?:the\s+)?speed\b|\bspeed\s+up\b/.test(text)) return { kind: 'increase-speed' };
  if (/^(?:yes|yeah|yep|okay|ok|confirm|confirmed|correct|affirmative)$/.test(text)) return { kind: 'confirmation', confirmed: true };
  if (/^(?:no|nope|cancel|stop|never mind|nevermind)$/.test(text)) return { kind: text === 'cancel' || text === 'never mind' || text === 'nevermind' ? 'cancel' : 'confirmation', confirmed: false };

  const target = targetFor(text);
  const mentionsCalibration = /\bcalibrat(?:e|ion|ing)\b/.test(text);
  const mentionsCamera = /\bcamera\b/.test(text);
  const mentionsRobot = /\brobot\b/.test(text);
  const mentionsWorkcell = /\bconveyor\b|\bcontainer\b/.test(text);
  if (mentionsCalibration && mentionsCamera && mentionsWorkcell && mentionsRobot && /\brelative\s+to\s+(?:the\s+)?robot\b/.test(text)) {
    return { kind: 'calibrate-camera-robot', target };
  }
  if (mentionsCalibration && mentionsCamera && mentionsWorkcell && /\brelative\s+to\s+(?:the\s+)?camera\b/.test(text)) {
    return { kind: 'calibrate-position-camera', target };
  }
  if (mentionsCalibration && mentionsCamera && mentionsWorkcell) {
    return { kind: 'calibrate-camera-and-workcell', target };
  }

  const axisIndex = axisIndexFor(text);
  if (/\bzero\s+(?:the\s+)?axis\b/.test(text) && !/\bmove\b/.test(text)) {
    return { kind: 'zero-axis-question', axis: axisIndex };
  }
  if (/\b(?:move|set)\s+(?:the\s+)?axis(?:\s+index)?\s+to\s+(?:the\s+)?zero\b|\bmove\s+(?:the\s+)?axis\s+zero\b/.test(text)) {
    return { kind: 'axis-move-zero', axis: axisIndex };
  }
  if (/\b(?:move|select|choose)\s+(?:the\s+)?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\s+axis\b/.test(text) || /\b(?:move|select|choose)\s+(?:the\s+)?axis\b/.test(text)) {
    if (axisIndex !== undefined) return { kind: 'select-axis', axis: axisIndex };
  }

  if (/\bmove\s+(?:the\s+robot\s+)?down\b/.test(text)) {
    return { kind: 'move-down', distanceMm: parseDistanceMm(withNumbers) };
  }

  const direction = axisDirectionFor(withNumbers);
  if (direction && /\bmove\b/.test(text)) {
    return { kind: 'move-axis', ...direction, distanceMm: parseDistanceMm(withNumbers) };
  }

  const viewDirection = text.match(/\b(?:move|go)\s+(?:the\s+robot\s+)?(?:to\s+)?(?:the\s+)?(right|left|up|inward)\b/);
  if (viewDirection) {
    return { kind: 'move-view-direction', direction: viewDirection[1] as 'right' | 'left' | 'up' | 'inward', distanceMm: parseDistanceMm(withNumbers) };
  }

  if (/\bmove\b/.test(text) && /\b(?:positive|negative|plus|minus)\s+[xy]\b/.test(text)) {
    const fallbackDirection = axisDirectionFor(withNumbers);
    if (fallbackDirection) return { kind: 'move-axis', ...fallbackDirection, distanceMm: parseDistanceMm(withNumbers) };
  }

  return { kind: 'unknown', text };
}

export const DEFAULT_VOICE_LINEAR_STEP_MM = LINEAR_STEP_SIZES.medium;
