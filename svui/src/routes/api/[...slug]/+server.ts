import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getRandomPosition } from './sample-positions';
import { logger } from '$lib/utils/logger';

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
            logger.warn('Invalid server config cookie, using default:', error);
        }
    }
    
    return DEFAULT_SERVER_CONFIG;
}

// Polling configuration
const POLL_INTERVAL_MS = 100; // 100ms between polls
const MAX_POLL_TIMEOUT_MS = 30000; // 30 second timeout
const GET_REQUEST_TIMEOUT_MS = 250; // 250ms timeout for GET requests

// Queue system types
interface QueuedRequest {
    id: string;
    type: 'GET' | 'POST_INITIAL' | 'POST_POLL';
    url: string;
    options: RequestInit;
    resolve: (response: Response) => void;
    reject: (error: any) => void;
    timestamp: number;
    timeout?: number;
}

// Global queue and processing state
const requestQueue: QueuedRequest[] = [];
let isProcessingQueue = false;
let currentOperationId: string | null = null;

/**
 * Sleep utility for polling delays
 */
function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Add request to queue and return a promise that resolves when processed
 */
function queueRequest(
    type: QueuedRequest['type'],
    url: string,
    options: RequestInit,
    timeout?: number
): Promise<Response> {
    return new Promise((resolve, reject) => {
        const request: QueuedRequest = {
            id: `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type,
            url,
            options,
            resolve,
            reject,
            timestamp: Date.now(),
            timeout
        };

        requestQueue.push(request);
        logger.debug(`Queued ${type} request: ${request.id} (Queue length: ${requestQueue.length})`);
        
        // Start processing if not already running
        if (!isProcessingQueue) {
            processQueue();
        }
    });
}

/**
 * Process requests from the queue sequentially
 */
async function processQueue(): Promise<void> {
    if (isProcessingQueue) {
        return;
    }

    isProcessingQueue = true;
    logger.debug('Started processing request queue');

    while (requestQueue.length > 0) {
        const request = requestQueue.shift()!;
        
        // Check if GET request has timed out
        if (request.type === 'GET' && request.timeout) {
            const elapsed = Date.now() - request.timestamp;
            if (elapsed > request.timeout) {
                logger.warn(`GET request ${request.id} timed out after ${elapsed}ms`);
                request.reject(new Error(`Request timeout: ${elapsed}ms exceeded ${request.timeout}ms limit`));
                continue;
            }
        }

        try {
            logger.debug(`Processing ${request.type} request: ${request.id}`);
            const response = await fetch(request.url, request.options);
            request.resolve(response);
            logger.debug(`Completed ${request.type} request: ${request.id}`);
        } catch (error) {
            logger.error(`Failed ${request.type} request: ${request.id}`, error);
            request.reject(error);
        }

        // Small delay between requests to prevent overwhelming the server
        await sleep(10);
    }

    isProcessingQueue = false;
    logger.debug('Finished processing request queue');
}

/**
 * Handle POST-GET polling for robot server operations using the queue system
 */
async function handlePostWithPolling(
    targetUrl: string, 
    fetchOptions: RequestInit, 
    rustServerUrl: string,
    endpoint: string
): Promise<Response> {
    // Generate operation ID for tracking
    const operationId = `${endpoint}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    currentOperationId = operationId;
    logger.info(`Starting POST-GET polling for ${endpoint} (Operation ID: ${operationId})`);
    
    try {
        // Step 1: Queue the initial POST request
        const postResponse = await queueRequest('POST_INITIAL', targetUrl, fetchOptions);
        
        if (!postResponse.ok) {
            logger.error(`POST request failed for ${endpoint}: ${postResponse.status}`);
            return postResponse;
        }
        
        // Step 2: Parse response to get job/task information
        let postData;
        try {
            const responseText = await postResponse.text();
            postData = responseText ? JSON.parse(responseText) : {};
        } catch (error) {
            logger.error(`Failed to parse POST response for ${endpoint}:`, error);
            return json({ 
                error: 'Invalid response from robot server',
                details: 'Failed to parse POST response'
            }, { status: 500 });
        }
        
        // Step 3: Extract job ID or use endpoint for polling
        const jobId = postData.job_id || postData.task_id || postData.id || endpoint;
        const pollUrl = `${rustServerUrl}/${endpoint}`;
        
        logger.debug(`Polling ${pollUrl} for job completion...`);
        
        // Step 4: Poll until completion or timeout using the queue
        const startTime = Date.now();
        
        while (Date.now() - startTime < MAX_POLL_TIMEOUT_MS) {
            await sleep(POLL_INTERVAL_MS);
            
            try {
                // Queue the poll request
                const pollOptions = {
                    method: 'GET',
                    headers: fetchOptions.headers
                };
                
                const pollResponse = await queueRequest('POST_POLL', pollUrl, pollOptions);
                
                if (!pollResponse.ok) {
                    logger.warn(`Poll request failed for ${endpoint}: ${pollResponse.status}`);
                    continue;
                }
                
                const pollData = await pollResponse.json();
                logger.debug(`GET response from robot server for ${endpoint}:`, pollData);
                
                // Check if operation is complete
                const isComplete = pollData.done === true;
                const isFailed = pollData.rslt !== undefined && pollData.rslt !== 0;
                
                if (isComplete || isFailed) {
                    logger.info(`Operation ${isComplete ? 'completed' : 'failed'} for ${endpoint}`);
                    return json(pollData);
                }
                
                // Log progress if available
                if (pollData.progress !== undefined) {
                    logger.debug(`Operation ${endpoint} progress: ${pollData.progress}%`);
                }
                
            } catch (pollError) {
                logger.warn(`Poll error for ${endpoint}:`, pollError);
                // Continue polling on individual poll failures
            }
        }
        
        // Timeout reached
        logger.error(`Polling timeout reached for ${endpoint}`);
        return json({
            error: 'Operation timeout',
            details: `Operation did not complete within ${MAX_POLL_TIMEOUT_MS / 1000} seconds`,
            endpoint
        }, { status: 408 });
        
    } catch (error) {
        logger.error(`Error during POST-GET polling for ${endpoint}:`, error);
        return json({
            error: 'Internal server error',
            details: 'Failed to process robot server request',
            endpoint
        }, { status: 500 });
    } finally {
        // Clear operation ID when done
        currentOperationId = null;
        logger.debug(`Cleared operation ID for ${operationId}`);
    }
}

/**
 * Proxies requests from the SvelteKit frontend to the Rust backend API.
 * All requests now go through the queue system for proper sequencing.
 */
const handleRequest: RequestHandler = async ({ params, request, cookies }) => {
    const endpoint = params.slug;
    
    // Simple mock for group_get_curr_pos route
    // TODO: do something
    if (endpoint === 'NOTgroup_get_curr_pos' && request.method === 'POST') {
        logger.debug(`🎲 Returning random sample position for ${endpoint}`);
        return json(getRandomPosition());
    }
    
    // Get server configuration from session
    const serverConfig = getServerConfig(cookies);
    const RUST_SERVER_URL = `http://${serverConfig.address}:${serverConfig.port}`;
    const targetUrl = `${RUST_SERVER_URL}/${endpoint}`;
    
    logger.debug(`Proxying ${request.method} /${endpoint} to ${RUST_SERVER_URL}/${endpoint}`);
    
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
        
        // Handle POST requests with polling (these will manage their own queue operations)
        if (request.method === 'POST') {
            // Check if there's already a POST operation in progress
            if (currentOperationId) {
                logger.warn(`Server busy - rejecting POST /${endpoint} (current operation: ${currentOperationId})`);
                return json({
                    error: 'Server busy',
                    message: 'Robot server is currently processing another POST operation. Please wait and try again.',
                    currentOperation: currentOperationId,
                    retryAfter: 1 // Suggest retry after 1 second
                }, { 
                    status: 503, // Service Unavailable
                    headers: {
                        'Retry-After': '1'
                    }
                });
            }
            
            return await handlePostWithPolling(targetUrl, fetchOptions, RUST_SERVER_URL, endpoint);
        }
        
        // Handle GET requests through the queue with timeout
        if (request.method === 'GET') {
            try {
                const response = await queueRequest('GET', targetUrl, fetchOptions, GET_REQUEST_TIMEOUT_MS);
                
                logger.debug(`Proxy response from ${RUST_SERVER_URL}/${endpoint}: ${response.status}`);
                
                // Return the response directly to preserve the body stream
                return new Response(response.body, {
                    status: response.status,
                    statusText: response.statusText,
                    headers: response.headers
                });
            } catch (error) {
                if (error instanceof Error && error.message.includes('Request timeout')) {
                    logger.warn(`GET request timeout for ${endpoint}: ${error.message}`);
                    return json({
                        error: 'Request timeout',
                        message: `GET request timed out after ${GET_REQUEST_TIMEOUT_MS}ms`,
                        endpoint
                    }, { status: 408 });
                }
                throw error;
            }
        }
        
        // Handle other HTTP methods (PUT, DELETE, PATCH, OPTIONS) - these are rare but should be queued
        const response = await queueRequest('GET', targetUrl, fetchOptions); // Use 'GET' type for simplicity
        
        logger.debug(`Proxy response from ${RUST_SERVER_URL}/${endpoint}: ${response.status}`);
        
        return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers
        });
        
    } catch (error) {
        logger.error(`Proxy error for ${endpoint} to ${RUST_SERVER_URL}:`, error);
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
