// Link preview images, no dependencies: `node og.js` writes website/og.png and website/<slug>/og.png
// (1200×630, the size WhatsApp, Facebook, X… expect). Each card is an HTML page themed by
// website/style.css, screenshotted by headless Firefox (needs `firefox` on the PATH).
// Run it after adding an event or changing a label, emoji or theme; check.js fails while one is missing.
// Static images: no live count, it would be stale the next day.

const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");
const app = require("./website/app.js");
const { EVENTS } = app;

const DIR = path.join(__dirname, "website");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dodo-og-"));
const css = fs.readFileSync(path.join(DIR, "style.css"), "utf8");

// Events, as check.js loads them.
const slugs = fs.readdirSync(DIR, { withFileTypes: true })
  .filter((f) => f.isDirectory() && fs.existsSync(path.join(DIR, f.name, "index.js"))).map((f) => f.name);
for (const slug of slugs) vm.runInNewContext(fs.readFileSync(path.join(DIR, slug, "index.js"), "utf8"), { ...app });
const byRank = slugs.filter((s) => EVENTS[s]).sort((a, b) => EVENTS[a].rank - EVENTS[b].rank);

// One card: the site's background and theme, a big emoji, the question, the domain.
const card = (theme, emoji, title, footer) => `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><style>${css}
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body { min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 24px; padding: 0 80px; }
  .emoji { font-size: 180px; line-height: 1; }
  h1 { font-size: 76px; line-height: 1.1; margin: 0; color: var(--accent); text-wrap: balance; }
  p { margin: 0; font-size: 40px; }
  .site { position: absolute; bottom: 32px; font-size: 30px; color: var(--muted); }
</style></head>
<body data-dodo="${theme}">
  <div class="emoji">${emoji}</div>
  <h1>${title}</h1>
  <p>${footer}</p>
  <div class="site">combien-de-dodo.fr</div>
</body></html>`;

const cards = [
  ["og.png", card("home", "🌙", "Combien de dodo ?", byRank.slice(0, 8).map((s) => EVENTS[s].emoji).join(" "))],
  ...byRank.map((s) => [`${s}/og.png`, card(s, EVENTS[s].emoji, `Combien de dodos avant ${EVENTS[s].label} ?`, "🌙 🌙 🌙")]),
];

// Headless Firefox sometimes crashes on exit: a fresh profile per shot, and up to 3 tries.
function shoot(page, out) {
  for (let i = 1; ; i++) {
    const profile = fs.mkdtempSync(path.join(tmp, "profile-"));
    try {
      return execFileSync("firefox", ["--headless", "--no-remote", "--profile", profile, "--window-size=1200,630",
        "--screenshot", out, "file://" + page], { stdio: "ignore", timeout: 60000 });
    } catch (e) {
      if (i === 3) throw e;
    }
  }
}

for (const [file, html] of cards) {
  const page = path.join(tmp, file.replace(/\//g, "-") + ".html");
  fs.writeFileSync(page, html);
  shoot(page, path.join(DIR, file));
  console.log(`wrote: website/${file}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
