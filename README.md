# Anas Tamer — portfolio (v1)

Astro + MDX, plain TypeScript islands, no animation libraries.

```
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm test           # timeline date tests
```

## Where things live
- `src/content/projects/*.mdx` — one file per project (all in the frontmatter: `summary`, `why`, `did`, and `broke` once you have it; anything in the body shows as Results).
- `timeline.yaml` — everything in the Timeline section. [Edit it on GitHub](https://github.com/thebeekeper/thebeekeper.github.io/edit/main/timeline.yaml), press "Commit changes", and the site updates. **Placeholder:** the RA role.
- `src/lib/site.ts` — fields and links. **Placeholders:** `LINKS.cv`, `LINKS.email`.
- `src/assets/art/<project>.png` — the 3D picture for each project; every project needs one. The models are in `art/scenes/`: run `npm install` once in `art/`, then `node render.mjs <project>`, and copy the result from `art/out/`.
- `src/scripts/terminal.ts` — terminal commands. `src/scripts/scope.ts` — the screen inside the chip.
- `src/components/Foc.astro` — motor-control demo, not on any page yet. Saved for a motor or inverter project page.
- `artefacts/<project>/` — raw photos, videos and files, on this computer only (ignored by git). Cleaned copies go in `src/assets/<project>/` (images) or `public/media/` (video), then get listed in the project's frontmatter.
- `archive/v0.1.html` — the first draft, kept for reference and not published.

Hyperion boards: photos or renders only. Never add schematics or design files.

## Deploy
Every push to `main` publishes to https://thebeekeper.github.io through `.github/workflows/deploy.yml`.

Custom domain: add it in the repo's Settings → Pages, then set `site` in `astro.config.mjs` to match.
