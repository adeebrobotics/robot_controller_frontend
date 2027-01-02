// stores/system/ui.svelte.ts
//
// Centralized UI state for the app shell. Holds flags and preferences
// that are not tied to the robot controller or the system runtime —
// things like which sidebar panel is visible and whether the viz toolbar
// is shown.
//
// Theme state is kept separate via `mode-watcher`; we don't wrap it here
// because mode-watcher already has its own reactive state and persistence.

// --- Sidebar panel ---
// Possible values: 'scripting' | 'settings' | 'jog' | 'server_state' |
//                  'ethercat' | null (sidebar collapsed).
let _activePanel = $state<string | null>(null);

// --- Undocked panels & Dialog state ---
let _undockedPanels = $state<Record<string, boolean>>({
  jog: false,
  scripting: false,
  settings: false,
  server_state: false,
  ethercat: false,
});

let _dialogOpen = $state<Record<string, boolean>>({
  jog: false,
  scripting: false,
  settings: false,
  server_state: false,
  ethercat: false,
});

// --- Viz3d dialog toolbar ---
let _vizToolbarVisible = $state<boolean>(true);

// --- Responsive shell ---
let _compactMode = $state<boolean>(false);
let _phoneMode = $state<boolean>(false);

// --- Controller connection setup ---
let _setupRequested = $state<boolean>(false);

export const ui = {
  // --- Sidebar ---
  activePanel(): string | null { return _activePanel; },
  isPanel(name: string): boolean { return _activePanel === name; },
  setPanel(name: string | null): void { _activePanel = name; },
  togglePanel(name: string): void {
    _activePanel = _activePanel === name ? null : name;
  },

  // --- Responsive shell ---
  compactMode(): boolean { return _compactMode; },
  setCompactMode(value: boolean): void { _compactMode = value; },
  phoneMode(): boolean { return _phoneMode; },
  setPhoneMode(value: boolean): void { _phoneMode = value; },

  // --- Undocked / Dialogs ---
  isUndocked(name: string): boolean {
    return !!_undockedPanels[name];
  },
  isDialogOpen(name: string): boolean {
    return !!_dialogOpen[name];
  },
  setDialogOpen(name: string, open: boolean): void {
    _dialogOpen[name] = open;
  },
  toggleDialog(name: string): void {
    _dialogOpen[name] = !_dialogOpen[name];
  },
  undock(name: string): void {
    _undockedPanels[name] = true;
    _dialogOpen[name] = true;
    if (_activePanel === name) {
      _activePanel = null;
    }
  },
  dock(name: string): void {
    _undockedPanels[name] = false;
    _dialogOpen[name] = false;
    _activePanel = name;
  },

  // --- Viz toolbar ---
  vizToolbarVisible(): boolean { return _vizToolbarVisible; },
  setVizToolbarVisible(v: boolean): void { _vizToolbarVisible = v; },
  toggleVizToolbar(): void { _vizToolbarVisible = !_vizToolbarVisible; },

  // --- Controller setup dialog ---
  setupRequested(): boolean { return _setupRequested; },
  openSetup(): void { _setupRequested = true; },
  closeSetup(): void { _setupRequested = false; },
};

