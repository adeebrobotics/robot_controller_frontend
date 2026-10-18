import type { LayoutLoad } from './$types';
import { loadUiConfig } from '$lib/config/ui-config';

export const prerender = true;
export const ssr = false;

export const load: LayoutLoad = async ({ fetch }) => {
  await loadUiConfig(fetch);
  return {};
};