import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// Served from the root of thebeekeper.github.io. When a custom domain is added, change site to it.
export default defineConfig({
  site: 'https://thebeekeper.github.io',
  integrations: [mdx()],
});
