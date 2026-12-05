import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type ViteDevServer } from 'vite';
import { readFileSync } from 'fs';

const packageJson = JSON.parse(readFileSync('./package.json', 'utf-8'));


const staticHeadersPlugin = () => ({
	name: "static-headers",
	configureServer(server: ViteDevServer) {
		// This middleware will run after the static file middleware
		server.middlewares.use((req, res, next) => {
			res.setHeader("Access-Control-Allow-Origin", "*");
			res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
			res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
			res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
		next();
		});
	},
});
export default defineConfig({
	define: {
		'import.meta.env.VITE_VERSION': JSON.stringify(packageJson.version),
		'import.meta.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development')
	},
	plugins: [staticHeadersPlugin(), tailwindcss(), sveltekit(),
		
	],
    server: {
        host: '0.0.0.0', // using this ip address allows brodcast, and the port selected by vite is automatically set to 5173, 
	}
});
