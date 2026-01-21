import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

interface ServerConfig {
    address: string;
    port: string;
}

// Default server configuration
const DEFAULT_SERVER_CONFIG: ServerConfig = {
    address: '127.0.0.1',
    port: '55000'
};

// Validate server configuration
function validateServerConfig(config: any): config is ServerConfig {
    if (!config || typeof config !== 'object') {
        return false;
    }
    
    const { address, port } = config;
    
    // Validate address
    if (!address || typeof address !== 'string' || address.trim().length === 0) {
        return false;
    }
    
    // Validate port
    if (!port || typeof port !== 'string') {
        return false;
    }
    
    const portNum = parseInt(port);
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
        return false;
    }
    
    // Basic security: prevent obvious SSRF attempts
    const trimmedAddress = address.trim().toLowerCase();
    if (trimmedAddress.includes('://') || trimmedAddress.includes('@')) {
        return false;
    }
    
    return true;
}

// GET: Return current server configuration
export const GET: RequestHandler = async ({ cookies }) => {
    try {
        const configCookie = cookies.get('server-config');
        let config: ServerConfig;
        
        if (configCookie) {
            try {
                const parsedConfig = JSON.parse(configCookie);
                config = validateServerConfig(parsedConfig) ? parsedConfig : DEFAULT_SERVER_CONFIG;
            } catch {
                config = DEFAULT_SERVER_CONFIG;
            }
        } else {
            config = DEFAULT_SERVER_CONFIG;
        }
        
        return json({
            success: true,
            data: config
        });
    } catch (error) {
        console.error('Error getting server config:', error);
        return json({
            success: false,
            error: 'Failed to get server configuration'
        }, { status: 500 });
    }
};

// POST: Update server configuration
export const POST: RequestHandler = async ({ request, cookies }) => {
    try {
        const body = await request.json();
        
        if (!validateServerConfig(body)) {
            return json({
                success: false,
                error: 'Invalid server configuration. Address and port are required, port must be 1-65535.'
            }, { status: 400 });
        }
        
        const config: ServerConfig = {
            address: body.address.trim(),
            port: body.port.trim()
        };
        
        // Store configuration in cookie (7 days expiry)
        cookies.set('server-config', JSON.stringify(config), {
            path: '/',
            maxAge: 60 * 60 * 24 * 7, // 7 days
            httpOnly: true,
            secure: false, // Set to true in production with HTTPS
            sameSite: 'lax'
        });
        
        console.log('Server configuration updated:', config);
        
        return json({
            success: true,
            data: config,
            message: `Server configuration updated to ${config.address}:${config.port}`
        });
        
    } catch (error) {
        console.error('Error updating server config:', error);
        return json({
            success: false,
            error: 'Failed to update server configuration'
        }, { status: 500 });
    }
};
