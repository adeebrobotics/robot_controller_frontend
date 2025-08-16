import { type RequestHandler } from '@sveltejs/kit';
import { dev } from '$app/environment';

// The base URL for the Rust API server
const RUST_API_BASE_URL = 'http://localhost:5000';

// In-memory session store for tracking client sessions
interface SessionData {
    id: string;
    created: Date;
    lastActivity: Date;
    requestCount: number;
    userAgent?: string;
    clientType: 'browser' | 'pyscript' | 'unknown';
}

const sessionStore = new Map<string, SessionData>();

/**
 * Generates a unique session ID
 */
function generateSessionId(): string {
    return crypto.randomUUID();
}

/**
 * Gets or creates a session for the client
 */
function getOrCreateSession(cookies: any, headers: Headers): SessionData {
    // Try to get session ID from cookie first (browser)
    let sessionId = cookies.get('robot-session-id');
    
    // Fallback to custom header (PyScript manual approach)
    if (!sessionId) {
        sessionId = headers.get('x-client-session-id');
    }
    
    const userAgent = headers.get('user-agent') || 'unknown';
    const clientType = determineClientType(userAgent, headers);
    
    if (!sessionId || !sessionStore.has(sessionId)) {
        sessionId = generateSessionId();
        
        // Set cookie for browser clients
        if (clientType === 'browser') {
            cookies.set('robot-session-id', sessionId, {
                path: '/',
                maxAge: 60 * 60 * 24 * 7, // 1 week
                httpOnly: true,
                secure: !dev,
                sameSite: 'strict'
            });
        }
        
        sessionStore.set(sessionId, {
            id: sessionId,
            created: new Date(),
            lastActivity: new Date(),
            requestCount: 0,
            userAgent,
            clientType
        });
        
        console.log(`[Session] New ${clientType} session created: ${sessionId}`);
    }
    
    // Update session activity
    const session = sessionStore.get(sessionId)!;
    session.lastActivity = new Date();
    session.requestCount++;
    
    return session;
}

/**
 * Determines the client type based on user agent and headers
 */
function determineClientType(userAgent: string, headers: Headers): 'browser' | 'pyscript' | 'unknown' {
    if (headers.get('x-client-type') === 'pyscript') {
        return 'pyscript';
    }
    
    if (userAgent.includes('Mozilla') || userAgent.includes('Chrome') || userAgent.includes('Safari')) {
        return 'browser';
    }
    
    return 'unknown';
}

/**
 * Proxies requests from the SvelteKit frontend to the Rust backend API with session tracking.
 */
async function proxyRequest(request: Request, slug: string, session: SessionData): Promise<Response> {
    const targetUrl = `${RUST_API_BASE_URL}/${slug}`;
    const timestamp = new Date().toISOString();
    
    console.log(`[${timestamp}] Session ${session.id} (${session.clientType}): ${request.method} /${slug} (Request #${session.requestCount})`);
    
    // Copy headers from the original request, excluding host
    const headers = new Headers(request.headers);
    headers.delete('host');
    
    // Add session ID to forwarded headers for potential Rust server use
    headers.set('x-session-id', session.id);
    headers.set('x-client-type', session.clientType);
    
    try {
        const response = await fetch(targetUrl, {
            method: request.method,
            headers: headers,
            body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : undefined,
        });
        
        console.log(`[${timestamp}] Session ${session.id}: Response ${response.status} for /${slug}`);
        
        // For PyScript clients, include session ID in response header
        if (session.clientType === 'pyscript') {
            const responseWithSession = new Response(response.body, {
                status: response.status,
                statusText: response.statusText,
                headers: new Headers(response.headers)
            });
            responseWithSession.headers.set('x-session-id', session.id);
            return responseWithSession;
        }
        
        return response;
    } catch (error) {
        console.error(`[${timestamp}] Session ${session.id}: Error for /${slug}:`, error);
        return new Response('API proxy error', { status: 502 });
    }
}

// Handle all HTTP methods with session tracking
export const GET: RequestHandler = async ({ request, params, cookies }) => {
    const session = getOrCreateSession(cookies, request.headers);
    return proxyRequest(request, params.slug || '', session);
};

export const POST: RequestHandler = async ({ request, params, cookies }) => {
    const session = getOrCreateSession(cookies, request.headers);
    return proxyRequest(request, params.slug || '', session);
};

export const PUT: RequestHandler = async ({ request, params, cookies }) => {
    const session = getOrCreateSession(cookies, request.headers);
    return proxyRequest(request, params.slug || '', session);
};

export const DELETE: RequestHandler = async ({ request, params, cookies }) => {
    const session = getOrCreateSession(cookies, request.headers);
    return proxyRequest(request, params.slug || '', session);
};

export const PATCH: RequestHandler = async ({ request, params, cookies }) => {
    const session = getOrCreateSession(cookies, request.headers);
    return proxyRequest(request, params.slug || '', session);
};

export const OPTIONS: RequestHandler = async ({ request, params, cookies }) => {
    const session = getOrCreateSession(cookies, request.headers);
    return proxyRequest(request, params.slug || '', session);
};
