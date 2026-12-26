import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

const isBuild = process.argv.includes('build');
const enableKeystaticInBuild = process.env.ENABLE_KEYSTATIC_SSR === 'true';

export default defineConfig({
  site: process.env.SITE_URL || 'https://ikbal-hand.github.io',
  output: 'static',
  integrations: [
    react(),
    sitemap(),
    ...(!isBuild || enableKeystaticInBuild ? [keystatic()] : []),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
