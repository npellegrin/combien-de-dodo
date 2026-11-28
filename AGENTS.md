# AGENTS.md

Static French site counting nights ("dodos") before a date. `website/` is deployed as-is on Cloudflare Pages (no build). Domain: `https://combien-de-dodo.fr`.

## Rules

- Vanilla HTML/CSS/JS only: no dependencies, npm, frameworks, build or external resources.
- Code, comments, docs in English; user-facing text in French.
- No `404.html`: unknown paths fall back to `index.html`.
- Never commit or push. After each change, run `node check.js` (must pass), then propose a one-line sarcastic commit message overselling the change as high tech.

## Files

- `website/app.js`: all logic. `EVENTS` (`slug: { label, emoji, next(today) -> Date }`, `next` includes today), `view(path, today)` → page content, `render()` fills the page. Exports to Node.
- `website/index.html`: home page, and fallback for `/2027`, `/2027-05-12`, unknown paths.
- `website/<slug>.html`, `website/sitemap.xml`: **generated** by `node check.js --fix` from `index.html` and `EVENTS`. Never edit by hand.
- `website/style.css`: theme per page via `[data-dodo="<slug>"]` (`home`, `unknown`, or the slug).
- `website/robots.txt`: allows all, points to the sitemap.
- `check.js`: smoke test (generated files in sync, event dates, routing); `--fix` regenerates.

## Tasks

- Add an event: entry in `EVENTS`, optional theme in `style.css`, then `node check.js --fix`.
- Change `index.html`: then `node check.js --fix`.
- Run locally: `npx wrangler pages dev website`.
