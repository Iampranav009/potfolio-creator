import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  build: {
    outDir: '.svelte-build',
    lib: { entry: 'ui/mount.ts', formats: ['es'], fileName: () => 'screens.js' }
  }
});
