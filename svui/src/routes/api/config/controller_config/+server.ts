import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import defaultConfig from '$lib/data/default_config.json';

export const GET: RequestHandler = async () => {
    return json(defaultConfig);
};
