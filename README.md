# Anas Tamer — portfolio (v1)

Astro + MDX, plain TypeScript islands, no animation libraries.

```
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm test           # resistor band parser tests
```

## Where things live
- `src/content/projects/*.mdx` — one file per project (all in the frontmatter: `summary`, `why`, `did`, and `broke` once you have it; anything in the body shows as Results).
- `src/lib/site.ts` — fields, timeline lanes and events, links. **Placeholders:** `LINKS.cv`, `LINKS.email`, the RA lane.
- `src/components/Art.astro` — the drawing for each project, by file name. A new project needs one here.
- `src/scripts/terminal.ts` — terminal commands. `src/scripts/scope.ts` — the screen inside the chip.
- `archive/v0.1.html` — the first draft, kept for reference and not published.

Hyperion boards: photos or renders only. Never add schematics or design files.

## Deploy
Every push to `main` publishes to https://thebeekeper.github.io through `.github/workflows/deploy.yml`.

Custom domain: add it in the repo's Settings → Pages, then set `site` in `astro.config.mjs` to match.
