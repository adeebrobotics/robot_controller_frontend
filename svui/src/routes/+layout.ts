import type { LayoutLoad } from './$types';
import { loadUiConfig } from '$lib/stores/system/ui-config.svelte';

export const prerender = true;
export const ssr = false;

export const load: LayoutLoad = async ({ fetch }) => {
  await loadUiConfig(fetch);
  return {};
};