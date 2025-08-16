import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

interface ServerConfig {
    address: string;
    port: string;
}

// Default server configuration
const DEFAULT_SERVER_CONFIG: ServerConfig = {
    address: 'localhost',
    port: '5000'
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
            console.warn('Invalid server config cookie, using default:', error);
        }
    }
    
    return DEFAULT_SERVER_CONFIG;
}

/**
 * Proxies requests from the SvelteKit frontend to the Rust backend API.
 * This allows both browser and PyScript clients to access the API through SvelteKit.
 */
const handleRequest: RequestHandler = async ({ params, request, cookies }) => {
    const endpoint = params.slug;
    
    // Get server configuration from session
    const serverConfig = getServerConfig(cookies);
    const RUST_SERVER_URL = `http://${serverConfig.address}:${serverConfig.port}`;
    const targetUrl = `${RUST_SERVER_URL}/${endpoint}`;
    
    console.log(`Proxying ${request.method} /${endpoint} to ${RUST_SERVER_URL}/${endpoint}`);
    
    // Copy headers from the original request, excluding host
    const headers = new Headers(request.headers);
    headers.delete('host');
    
    try {
        // Prepare fetch options
        const fetchOptions: RequestInit = {
            method: request.method,
            headers,
        };
        
        // Add body and duplex option for requests that can have bodies
        if (request.method !== 'GET' && request.method !== 'HEAD' && request.body) {
            fetchOptions.body = request.body;
            // Required for Node.js fetch when streaming request bodies
            (fetchOptions as any).duplex = 'half';
        }
        
        const response = await fetch(targetUrl, fetchOptions);
        
        console.log(`Proxy response from ${RUST_SERVER_URL}/${endpoint}: ${response.status}`);
        
        // Return the response directly to preserve the body stream
        // This avoids consuming the response body and losing data
        return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers
        });
        
    } catch (error) {
        console.error(`Proxy error for ${endpoint} to ${RUST_SERVER_URL}:`, error);
        return json({ 
            error: 'Proxy request failed',
            details: error instanceof Error ? error.message : 'Unknown error',
            target: `${RUST_SERVER_URL}/${endpoint}`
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
