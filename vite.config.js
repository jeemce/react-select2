import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
	plugins: [react()],
	root: '.',
	server: {
		port: 5173,
		open: false,
	},
	build: {
		outDir: 'dist',
		emptyOutDir: true,
		lib: {
			entry: resolve(__dirname, 'widgets/Select2Widget.tsx'),
			name: 'Select2Widget',
			fileName: (format) => `select2-widget.${format}.js`,
			formats: ['es', 'umd'],
		},
		rollupOptions: {
			external: ['react', 'react-dom', 'jquery', 'select2'],
			output: {
				globals: {
					react: 'React',
					'react-dom': 'ReactDOM',
					jquery: '$',
					select2: 'select2',
				},
			},
		},
	},
});