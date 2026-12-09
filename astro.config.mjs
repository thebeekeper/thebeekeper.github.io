import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// For a GitHub Pages project repo (user.github.io/repo/), set site and base: '/repo'.
export default defineConfig({
  site: 'https://example.com',
  integrations: [mdx()],
});
