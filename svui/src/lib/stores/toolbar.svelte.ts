// Store for managing viz3d toolbar visibility state
let _toolbarVisible = $state<boolean>(true);

export function toolbarVisible() { return _toolbarVisible; }
export function setToolbarVisible(visible: boolean) { _toolbarVisible = visible; }

