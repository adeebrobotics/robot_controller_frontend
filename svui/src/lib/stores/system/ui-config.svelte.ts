import { base } from '$app/paths';
import { logger } from '$lib/utils/logger';
import { DEFAULT_UI_CONFIG } from '$lib/config/ui-config.defaults';
import type { UiConfig, DeepPartial } from '$lib/config/ui-config.types';

export const UI_CONFIG_STORAGE_KEY = 'adeeb.ui-config.overrides.v1';

export function deepMerge<T extends Record<string, any>>(target: T, source: Record<string, any>): T {
  const output = { ...target };
  for (const key of Object.keys(source)) {
    const sourceVal = source[key];
    const targetVal = target[key];

    if (sourceVal === undefined || sourceVal === null) {
      continue;
    }

    if (
      typeof sourceVal === 'object' &&
      !Array.isArray(sourceVal) &&
      typeof targetVal === 'object' &&
      !Array.isArray(targetVal)
    ) {
      output[key as keyof T] = deepMerge(targetVal, sourceVal);
    } else {
      output[key as keyof T] = sourceVal;
    }
  }
  return output;
}

let _config = $state<UiConfig>(structuredClone(DEFAULT_UI_CONFIG));
let _isLoaded = $state<boolean>(false);

export const uiConfig = {
  get current(): UiConfig {
    return _config;
  },
  get isLoaded(): boolean {
    return _isLoaded;
  },
  get server() {
    return _config.server;
  },
  get polling() {
    return _config.polling;
  },
  get commandTimeouts() {
    return _config.commandTimeouts;
  },
  get jog() {
    return _config.jog;
  },
  get units() {
    return _config.units;
  },
  get visualization() {
    return _config.visualization;
  }
};

/**
 * Resets or directly updates configuration state (useful for tests or runtime adjustments).
 */
export function setUiConfig(newConfig: UiConfig): void {
  _config = structuredClone(newConfig);
}

/**
 * Loads the static UI configuration from /ui-config.json.
 * Falls back safely to DEFAULT_UI_CONFIG on any failure.
 */
export async function loadUiConfig(fetchFn: typeof fetch = fetch): Promise<UiConfig> {
  const basePath = base || '';
  const url = `${basePath}/ui-config.json?v=${Date.now()}`;
  let nextConfig = structuredClone(DEFAULT_UI_CONFIG);
  let loadedStaticConfig = false;

  try {
    const response = await fetchFn(url, {
      headers: {
        Accept: 'application/json'
      },
      cache: 'no-cache'
    });

    if (!response.ok) {
      logger.warn(`Failed to fetch ${url} (status ${response.status}). Using default UI config.`);
    } else {
      const json = (await response.json()) as DeepPartial<UiConfig>;
      if (!json || typeof json !== 'object' || Array.isArray(json)) {
        throw new Error('UI config must be a JSON object');
      }
      nextConfig = deepMerge(DEFAULT_UI_CONFIG, json as Record<string, any>);
      loadedStaticConfig = true;
    }
  } catch (error) {
    logger.warn('Error loading static UI config, falling back to defaults:', error);
  }

  // Browser preferences override the deploy-time static config. Guard this for
  // build/prerender environments where localStorage is not available.
  if (typeof localStorage !== 'undefined') {
    try {
      const savedConfig = localStorage.getItem(UI_CONFIG_STORAGE_KEY);
      if (savedConfig) {
        const parsed = JSON.parse(savedConfig);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          nextConfig = deepMerge(nextConfig, parsed as Record<string, any>);
        } else {
          logger.warn('Saved UI config is not an object and was ignored.');
        }
      }
    } catch (error) {
      logger.warn('Could not load saved UI config preferences:', error);
    }
  }

  _config = nextConfig;
  _isLoaded = loadedStaticConfig;
  if (loadedStaticConfig) {
    logger.info('UI configuration loaded successfully from static config file.');
  }

  return _config;
}
