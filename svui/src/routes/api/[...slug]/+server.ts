import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { logger } from '$lib/utils/logger';

interface ServerConfig {
    address: string;
    port: string;
}

// Default server configuration
const DEFAULT_SERVER_CONFIG: ServerConfig = {
    address: '127.0.0.1',
    port: '55000'
};

// Get server configuration from cookies
function getServerConfig(cookies: any): ServerConfig {
    const configCookie = cookies.get('server-config');
    
    if (configCookie) {
        try {
            const parsedConfig = JSON.parse(configCookie);
            // Validate the parsed config
            if (parsedConfig && 
                typeof parsedConfig.address === 'string' && 
                typeof parsedConfig.port === 'string') {
                return parsedConfig;
            }
        } catch (error) {
            logger.warn('Invalid server config cookie, using default:', error);
        }
    }
    
    return DEFAULT_SERVER_CONFIG;
}

/**
 * Simple HTTP proxy that forwards requests from the SvelteKit frontend to the Rust backend API.
 * No queue system, no polling logic - pure pass-through proxy.
 */
const handleRequest: RequestHandler = async ({ params, request, cookies }) => {
    const endpoint = params.slug;
    
    // Get server configuration from cookies
    const serverConfig = getServerConfig(cookies);
    // NOTE: We add the /api prefix to the endpoint to match the backend API routing architecture
    const targetUrl = `http://${serverConfig.address}:${serverConfig.port}/api/${endpoint}`;
    
    logger.debug(`Proxying ${request.method} /${endpoint} to ${targetUrl}`);
    
    try {
        // Copy headers from the original request, excluding host
        const headers = new Headers(request.headers);
        headers.delete('host');
        
        // Prepare fetch options
        const fetchOptions: RequestInit = {
            method: request.method,
            headers,
        };
        
        // Add body for requests that can have bodies
        if (request.method !== 'GET' && request.method !== 'HEAD' && request.body) {
            fetchOptions.body = request.body;
            // Required for Node.js fetch when streaming request bodies
            (fetchOptions as any).duplex = 'half';
        }
        
        // Forward request to Rust server
        const response = await fetch(targetUrl, fetchOptions);
        
        logger.debug(`Proxy response from ${targetUrl}: ${response.status}`);
        
        // Return the response directly to preserve the body stream
        return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers
        });
        
    } catch (error) {
        logger.error(`Proxy error for ${endpoint} to ${targetUrl}:`, error);
        return json({ 
            error: 'Proxy request failed',
            details: error instanceof Error ? error.message : 'Unknown error',
            target: targetUrl
        }, { status: 500 });
    }
};

// Handle all HTTP methods using the handleRequest function
export const GET: RequestHandler = handleRequest;
export const POST: RequestHandler = handleRequest;
export const PUT: RequestHandler = handleRequest;
export const DELETE: RequestHandler = handleRequest;
export const PATCH: RequestHandler = handleRequest;
export const OPTIONS: RequestHandler = handleRequest;
