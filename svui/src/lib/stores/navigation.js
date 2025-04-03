import { writable } from 'svelte/store';

// Possible values: 'models', 'api', 'documentation', 'settings', 'help', or null when collapsed
export const activePanel = writable(null);
