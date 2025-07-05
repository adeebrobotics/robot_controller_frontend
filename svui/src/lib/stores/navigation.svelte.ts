// Possible values: 'models', 'api', 'documentation', 'settings', 'help', or null when collapsed
let _activePanel = $state<string | null>(null);

export function activePanel() { return _activePanel; }
export function setActivePanel(panel: string) { _activePanel = panel; }

