import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getRandomPosition } from './sample-positions';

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

// Polling configuration
const POLL_INTERVAL_MS = 500; // 500ms between polls
const MAX_POLL_TIMEOUT_MS = 30000; // 30 second timeout

// Global busy state tracker
let isServerBusy = false;
let currentOperationId: string | null = null;

/**
 * Sleep utility for polling delays
 */
function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Handle POST-GET polling for robot server operations
 */
async function handlePostWithPolling(
    targetUrl: string, 
    fetchOptions: RequestInit, 
    rustServerUrl: string,
    endpoint: string
): Promise<Response> {
    // Generate operation ID for tracking
    const operationId = `${endpoint}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Set busy state
    isServerBusy = true;
    currentOperationId = operationId;
    
    console.log(`Starting POST-GET polling for ${endpoint} (Operation ID: ${operationId})`);
    
    try {
        // Step 1: Send POST request to initiate operation
    const postResponse = await fetch(targetUrl, fetchOptions);
    
    if (!postResponse.ok) {
        console.error(`POST request failed for ${endpoint}: ${postResponse.status}`);
        return postResponse;
    }
    
    // Step 2: Parse response to get job/task information
    let postData;
    try {
        const responseText = await postResponse.text();
        postData = responseText ? JSON.parse(responseText) : {};
    } catch (error) {
        console.error(`Failed to parse POST response for ${endpoint}:`, error);
        return json({ 
            error: 'Invalid response from robot server',
            details: 'Failed to parse POST response'
        }, { status: 500 });
    }
    
    // Step 3: Extract job ID or use endpoint for polling
    // The job ID might be in different fields depending on the robot server implementation
    const jobId = postData.job_id || postData.task_id || postData.id || endpoint;
    const pollUrl = `${rustServerUrl}/${endpoint}`;
    
    console.log(`Polling ${pollUrl} for job completion...`);
    
    // Step 4: Poll until completion or timeout
    const startTime = Date.now();
    
    while (Date.now() - startTime < MAX_POLL_TIMEOUT_MS) {
        await sleep(POLL_INTERVAL_MS);
        
        try {
            // Poll with GET request
            const pollResponse = await fetch(pollUrl, {
                method: 'GET',
                headers: fetchOptions.headers
            });
            
            if (!pollResponse.ok) {
                console.warn(`Poll request failed for ${endpoint}: ${pollResponse.status}`);
                continue;
            }
            
            const pollData = await pollResponse.json();
            console.log(`GET response from robot server for ${endpoint}:`, pollData);
            
            // Check if operation is complete
            // According to API documentation, all responses have 'done' as Boolean
            const isComplete = pollData.done === true;
            
            // According to API documentation, rslt=0 means success, non-zero means error
            const isFailed = pollData.rslt !== undefined && pollData.rslt !== 0;
            
            if (isComplete || isFailed) {
                console.log(`Operation ${isComplete ? 'completed' : 'failed'} for ${endpoint}`);
                // Clear busy state before returning
                isServerBusy = false;
                currentOperationId = null;
                return json(pollData);
            }
            
            // Log progress if available
            if (pollData.progress !== undefined) {
                console.log(`Operation ${endpoint} progress: ${pollData.progress}%`);
            }
            
        } catch (pollError) {
            console.warn(`Poll error for ${endpoint}:`, pollError);
            // Continue polling on individual poll failures
        }
    }
    
        // Timeout reached
        console.error(`Polling timeout reached for ${endpoint}`);
        return json({
            error: 'Operation timeout',
            details: `Operation did not complete within ${MAX_POLL_TIMEOUT_MS / 1000} seconds`,
            endpoint
        }, { status: 408 });
        
    } catch (error) {
        console.error(`Error during POST-GET polling for ${endpoint}:`, error);
        return json({
            error: 'Internal server error',
            details: 'Failed to process robot server request',
            endpoint
        }, { status: 500 });
    } finally {
        // Always clear busy state when operation completes
        isServerBusy = false;
        currentOperationId = null;
        console.log(`Cleared busy state for operation ${operationId}`);
    }
}

/**
 * Proxies requests from the SvelteKit frontend to the Rust backend API.
 * POST requests use POST-GET polling, other requests return immediately.
 */
const handleRequest: RequestHandler = async ({ params, request, cookies }) => {
    const endpoint = params.slug;
    console.log(request, params, isServerBusy)
    // Check if server is busy with another operation
    if (isServerBusy) {
        console.warn(`Server busy - rejecting ${request.method} /${endpoint} (current operation: ${currentOperationId})`);
        return json({
            error: 'Server busy',
            message: 'Robot server is currently processing another operation. Please wait and try again.',
            currentOperation: currentOperationId,
            retryAfter: 1 // Suggest retry after 1 second
        }, { 
            status: 503, // Service Unavailable
            headers: {
                'Retry-After': '1'
            }
        });
    }
    
    // Simple mock for group_get_curr_pos route
    // TODO: do something
    if (endpoint === 'NOTgroup_get_curr_pos' && request.method === 'POST') {
        console.log(`🎲 Returning random sample position for ${endpoint}`);
        return json(getRandomPosition());
    }
    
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
        
        // Handle POST requests with polling
        if (request.method === 'POST') {
            return await handlePostWithPolling(targetUrl, fetchOptions, RUST_SERVER_URL, endpoint);
        }
        
        // Handle GET and other requests immediately (existing behavior)
        const response = await fetch(targetUrl, fetchOptions);
        
        console.log(`Proxy response from ${RUST_SERVER_URL}/${endpoint}: ${response.status}`);
        
        // Return the response directly to preserve the body stream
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
