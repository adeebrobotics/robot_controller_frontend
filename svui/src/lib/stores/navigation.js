import { writable } from 'svelte/store';

// Possible values: 'models', 'api', 'documentation', 'settings', 'help'
export const activePanel = writable('settings');
