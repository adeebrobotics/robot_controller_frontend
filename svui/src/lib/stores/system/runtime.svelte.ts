// stores/system/runtime.ts
let _isRunning = $state(false);

export const isRunning = { get current() { return _isRunning; } };
export const start = () => { _isRunning = true; };
export const stop = () => { _isRunning = false; };