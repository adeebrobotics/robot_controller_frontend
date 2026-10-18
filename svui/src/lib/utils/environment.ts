import { dev } from '$app/environment';

export interface EnvironmentInfo {
  mode: 'dev' | 'test' | 'build' | 'release';
  isDev: boolean;
  isProduction: boolean;
  nodeEnv: string;
}

/**
 * Returns environment information based on build and runtime flags.
 * Pure utility with no dependencies on services or API runtime.
 */
export function getEnvironmentInfo(): EnvironmentInfo {
  const nodeEnv = import.meta.env.NODE_ENV || 'development';
  const isRelease = typeof process !== 'undefined' ? process.env.RELEASE_MODE === 'true' : false;
  const isDev = dev;
  const isTest = nodeEnv === 'test';

  let mode: 'dev' | 'test' | 'build' | 'release';
  if (isRelease) {
    mode = 'release';
  } else if (isTest) {
    mode = 'test';
  } else if (isDev) {
    mode = 'dev';
  } else {
    mode = 'build';
  }

  return {
    mode,
    isDev: isDev || isTest, // Test mode behaves like dev for most purposes
    isProduction: !isDev && !isTest,
    nodeEnv
  };
}
