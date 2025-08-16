import { type RequestHandler } from '@sveltejs/kit';

// The base URL for the Rust API server
const RUST_API_BASE_URL = 'http://localhost:5000';

/**
 * Proxies requests from the SvelteKit frontend to the Rust backend API.
 * This allows both browser and PyScript clients to access the API through SvelteKit.
 */
async function proxyRequest(request: Request, slug: string): Promise<Response> {
    const targetUrl = `${RUST_API_BASE_URL}/${slug}`;
    
    // Copy headers from the original request, excluding host
    const headers = new Headers(request.headers);
    headers.delete('host');
    
    try {
        const response = await fetch(targetUrl, {
            method: request.method,
            headers: headers,
            body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : undefined,
        });
        
        return response;
    } catch (error) {
        console.error(`[API Proxy] Error forwarding request to ${targetUrl}:`, error);
        return new Response('API proxy error', { status: 502 });
    }
}

// Handle all HTTP methods
export const GET: RequestHandler = async ({ request, params }) => {
    return proxyRequest(request, params.slug || '');
};

export const POST: RequestHandler = async ({ request, params }) => {
    return proxyRequest(request, params.slug || '');
};

export const PUT: RequestHandler = async ({ request, params }) => {
    return proxyRequest(request, params.slug || '');
};

export const DELETE: RequestHandler = async ({ request, params }) => {
    return proxyRequest(request, params.slug || '');
};

export const PATCH: RequestHandler = async ({ request, params }) => {
    return proxyRequest(request, params.slug || '');
};

export const OPTIONS: RequestHandler = async ({ request, params }) => {
    return proxyRequest(request, params.slug || '');
};
