# Anas Tamer — portfolio (v1)

Astro + MDX, plain TypeScript islands, no animation libraries.

```
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm test           # resistor band parser tests
```

## Where things live
- `src/content/projects/*.mdx` — one file per project (frontmatter = title, fields, specs…; body = §Problem, §What I did, §What broke).
- `src/lib/site.ts` — fields, teams, lab log, links. **Placeholders:** `LINKS.cv`, `LINKS.email`, the RA row.
- `src/scripts/terminal.ts` — terminal commands. `src/scripts/scope.ts` — Fig. 1.
- `public/v0.1/` — the archived first draft.

Hyperion boards: photos or renders only. Never add schematics or design files.

## Deploy
**Vercel:** import the repo, accept the detected Astro preset. Nothing else.

**GitHub Pages:** `.github/workflows/deploy.yml` is ready.
1. Push to `main` on GitHub (commit `package-lock.json`).
2. Repo Settings → Pages → Source: **GitHub Actions**.
3. In `astro.config.mjs` set `site` to `https://<user>.github.io`. If the repo is not named `<user>.github.io`, also set `base: '/<repo>'`.
