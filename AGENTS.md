# AGENTS.md

Static French site counting nights ("dodos") before a date. `website/` is deployed as-is on Cloudflare Pages. Domain: `https://combien-de-dodo.fr`. See README.md for the layout.

## Rules

- Vanilla HTML/CSS/JS only: no dependencies, npm, frameworks, build or external resources.
- Code, comments, docs in English; user-facing text in French.
- `website/app.js`: shared code only (helpers, `dodo()` hook, years and dates, rendering). Anything specific to an event goes in `website/<slug>/index.js`.
- Generated, never edit by hand: `website/<slug>/index.html`, `website/sitemap.xml`, `website/llms.txt`, `website/.well-known/ard.json` and `ai-catalog.json`, the event list in `website/index.html`. After changing `index.html` or an event, run `node check.js --fix`.
- `website/og.png`, `website/<slug>/og.png` (link previews) are drawn by `node og.js` (headless Firefox): rerun it after adding an event or changing a label, emoji or theme.
- No `404.html`: unknown paths fall back to `index.html`.
- Never commit or push. After each change, run `node check.js` (must pass), then propose a one-line sarcastic commit message overselling the change as high tech. Make it a real joke (mock-heroic, absurd comparison, punchline on how trivial the change is), not just a pile of buzzwords.
