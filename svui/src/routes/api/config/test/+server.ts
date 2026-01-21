import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// Simple test endpoint to verify the proxy configuration is working
export const GET: RequestHandler = async ({ cookies }) => {
    // Get server configuration from cookies (same logic as proxy)
    const configCookie = cookies.get('server-config');
    let config = { address: '127.0.0.1', port: '55000' }; // default
    
    if (configCookie) {
        try {
            const parsedConfig = JSON.parse(configCookie);
            if (parsedConfig && 
                typeof parsedConfig.address === 'string' && 
                typeof parsedConfig.port === 'string') {
                config = parsedConfig;
            }
        } catch (error) {
            // Use default config
        }
    }
    
    return json({
        success: true,
        message: 'Configuration test endpoint',
        currentConfig: config,
        proxyTarget: `http://${config.address}:${config.port}`,
        timestamp: new Date().toISOString()
    });
};
