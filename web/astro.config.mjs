// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';

// The Keystatic admin (/keystatic) needs a server, so it only runs with
// `npm run dev`. The built site is fully static and can be hosted for free.
const isDev = process.argv.includes('dev');

export default defineConfig({
  integrations: [svelte(), ...(isDev ? [react(), markdoc(), keystatic()] : [])],
  image: { layout: 'constrained' },
});
