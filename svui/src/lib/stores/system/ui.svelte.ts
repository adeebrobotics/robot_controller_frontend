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

// --- Viz3d dialog toolbar ---
let _vizToolbarVisible = $state<boolean>(true);

export const ui = {
  // --- Sidebar ---
  activePanel(): string | null { return _activePanel; },
  isPanel(name: string): boolean { return _activePanel === name; },
  setPanel(name: string | null): void { _activePanel = name; },
  togglePanel(name: string): void {
    _activePanel = _activePanel === name ? null : name;
  },

  // --- Viz toolbar ---
  vizToolbarVisible(): boolean { return _vizToolbarVisible; },
  setVizToolbarVisible(v: boolean): void { _vizToolbarVisible = v; },
  toggleVizToolbar(): void { _vizToolbarVisible = !_vizToolbarVisible; },
};
