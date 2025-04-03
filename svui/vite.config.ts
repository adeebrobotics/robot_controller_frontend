import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit(),
		// TODO: Do we need this?
		// {
		// 	name: "isolation",
		// 	configureServer(server) {
		// 	  server.middlewares.use((_req, res, next) => {
		// 		res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
		// 		res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
		// 		next();
		// 	  });
		// 	},
		// },

	],
	server: {
		host: '127.0.0.1', // Specifically set the host to 127.0.0.1 to work with no localhost resolving systems.
	  },
	  // TODO: is this needed?
	  // This is needed to allow importing gltf and glb files.
	//   assetsInclude: ['**/*.gltf', '**/*.glb'],
});
