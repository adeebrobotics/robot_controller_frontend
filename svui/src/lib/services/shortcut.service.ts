export type ShortcutEditor = 'arc' | 'gcode';

export interface ShortcutDefinition {
  keys: string;
  description: string;
}

export const SHORTCUTS: ShortcutDefinition[] = [
  { keys: 'Ctrl+S', description: 'Save the current script' },
  { keys: 'Ctrl+1', description: 'Show 3D visualization' },
  { keys: 'Ctrl+2', description: 'Open Settings' },
  { keys: 'Ctrl+3', description: 'Open ARC Script Editor' },
  { keys: 'Ctrl+4', description: 'Open Jog Control' },
  { keys: 'Ctrl+5', description: 'Open Server State' },
  { keys: 'Ctrl+6', description: 'Open EtherCAT' },
  { keys: 'Ctrl+7', description: 'Open Information' },
  { keys: 'Ctrl+/', description: 'Open shortcut help' },
  { keys: 'F1', description: 'Open shortcut help' },
];

export const SHORTCUT_ACTION_EVENT = 'adeeb-shortcut-action';

export interface ShortcutActionDetail {
  action: 'save';
  editor: ShortcutEditor;
}

let activeEditor: ShortcutEditor = 'arc';

export function setShortcutEditor(editor: ShortcutEditor): void {
  activeEditor = editor;
}

export function getShortcutEditor(): ShortcutEditor {
  return activeEditor;
}

export function dispatchShortcutAction(action: 'save'): void {
  window.dispatchEvent(new CustomEvent<ShortcutActionDetail>(SHORTCUT_ACTION_EVENT, {
    detail: { action, editor: activeEditor },
  }));
}
