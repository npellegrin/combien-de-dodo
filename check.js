// Smoke test, no dependencies: `node check.js` (exit 1 on failure), `node check.js --fix` to rewrite.
// Run after any change to website/index.html, website/app.js or an event folder.
//
// - An event is a folder website/<slug>/ with index.js, which calls dodo("<slug>", …).
// - website/index.html (the template) must carry view("/") and link every event in #events, by rank.
// - website/<slug>/index.html (served at /<slug>/) must be the template with view("/<slug>/")
//   (title, description, Open Graph, canonical, theme, heading), loading <slug>/index.js.
// - Every page needs its link preview image, og.png next to it (drawn by `node og.js`).
// - website/sitemap.xml must list / and every event, website/robots.txt must point to it.
// - website/llms.txt must describe the site and list every event, by rank.
// - website/.well-known/ard.json (and ai-catalog.json) must point AI agents to llms.txt and the sitemap.
// - Every event's next(today) must be today or later (at most 400 nights), for every day of two years.
// --fix rewrites these parts of index.html, regenerates the event pages, the sitemap, llms.txt and ard.json (never deletes files).

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const app = require("./website/app.js");
const { EVENTS, view, nights, day } = app;

const SITE = "https://combien-de-dodo.fr";
const DIR = path.join(__dirname, "website");
const fix = process.argv.includes("--fix");
const errors = [];
const read = (f) => fs.readFileSync(path.join(DIR, f), "utf8");

// Events: folders of website/. Runs each <slug>/index.js against app.js, as the browser does.
const slugs = fs.readdirSync(DIR, { withFileTypes: true }).filter((f) => f.isDirectory() && !f.name.startsWith(".")).map((f) => f.name).sort();
for (const slug of slugs) {
  const js = `${slug}/index.js`;
  if (!fs.existsSync(path.join(DIR, js))) { errors.push(`website/${js}: missing`); continue; }
  const before = Object.keys(EVENTS).length;
  vm.runInNewContext(read(js), { ...app }, { filename: `website/${js}` });
  if (!EVENTS[slug] || Object.keys(EVENTS).length !== before + 1) errors.push(`website/${js}: must call dodo("${slug}", …) once`);
}

// Compares a file with its expected content; with --fix, writes it.
function expectFile(file, expected) {
  const actual = fs.existsSync(path.join(DIR, file)) ? read(file) : null;
  if (actual === expected) return;
  if (fix) {
    fs.mkdirSync(path.dirname(path.join(DIR, file)), { recursive: true });
    fs.writeFileSync(path.join(DIR, file), expected);
    console.log(`fixed: website/${file}`);
    return;
  }
  if (actual === null) return errors.push(`website/${file}: missing`);
  const a = actual.split("\n"), e = expected.split("\n");
  const i = e.findIndex((line, i) => line !== a[i]);
  errors.push(`website/${file}:${i + 1}: out of date\n  expected: ${e[i]?.trim()}\n  actual:   ${a[i]?.trim()}`);
}

// The template with the view of `urlPath` and the page's own script. Each pattern must match once.
const template = read("index.html");
const ranks = slugs.filter((s) => EVENTS[s]).map((s) => EVENTS[s].rank);
if (!ranks.every(Number.isInteger) || new Set(ranks).size !== ranks.length) errors.push("events: each needs a distinct integer rank");
const list = slugs.filter((s) => EVENTS[s]).sort((a, b) => EVENTS[a].rank - EVENTS[b].rank).map((s) =>
  `\n          <li><a href="/${s}/"><span aria-hidden="true">${EVENTS[s].emoji}</span> /${s}</a></li>`).join("") + "\n        ";
function page(urlPath, script) {
  const v = view(urlPath, day(2026, 1, 1)); // the static parts don't depend on the date
  const url = SITE + urlPath;
  for (const s of [v.title, v.description]) if (/[<>"&]/.test(s)) errors.push(`${url}: text must not contain < > " &`);
  const home = !!v.home;
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${v.title}</title>`],
    [/<meta name="description" content="[^"]*">/, `<meta name="description" content="${v.description}">`],
    [/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${v.title}">`],
    [/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${v.description}">`],
    [/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`],
    [/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${url}og.png">`],
    [/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${v.title}">`],
    [/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`],
    [/<body[^>]*>/, `<body data-dodo="${v.slug}">`],
    [/<section id="countdown"( hidden)?>/, `<section id="countdown"${home ? " hidden" : ""}>`],
    [/<section id="home"( hidden)?>/, `<section id="home"${home ? "" : " hidden"}>`],
    [/<h1 id="title">[^\n]*<\/h1>/, `<h1 id="title">${v.heading || ""}</h1>`],
    [/<ul id="events" class="events">[\s\S]*?<\/ul>/, `<ul id="events" class="events">${list}</ul>`],
    [/  <script src="\/app.js"><\/script>\n(  <script src="[^"]*"><\/script>\n)*/,
      `  <script src="/app.js"></script>\n` + (script ? `  <script src="${script}"></script>\n` : "")],
  ];
  const og = path.join(DIR, urlPath, "og.png");
  if (!fs.existsSync(og)) errors.push(`website${urlPath}og.png: missing, run \`node og.js\``);
  let html = template;
  for (const [re, to] of swaps) {
    const n = (template.match(new RegExp(re.source, "g")) || []).length;
    if (n !== 1) errors.push(`website/index.html: expected 1 match of ${re}, found ${n}`);
    html = html.replace(re, () => to);
  }
  return html;
}

// Home page, then each event's page.
expectFile("index.html", page("/"));
for (const slug of slugs) expectFile(`${slug}/index.html`, page(`/${slug}/`, `/${slug}/index.js`));

// Sitemap and robots.txt.
expectFile("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generated by check.js (fix mode): / plus one <url> per event folder. No <lastmod>: counts change every day. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", ...slugs].map((s) => `  <url><loc>${SITE}/${s && s + "/"}</loc></url>`).join("\n")}
</urlset>
`);
if (!read("robots.txt").includes(`Sitemap: ${SITE}/sitemap.xml`)) errors.push("website/robots.txt: missing Sitemap line");

// llms.txt (llmstxt.org): what the site does for AI agents, and the events by rank. The count is
// computed in the browser, so the file explains how instead of giving numbers that go stale.
const ranked = slugs.filter((s) => EVENTS[s]).sort((a, b) => EVENTS[a].rank - EVENTS[b].rank);
expectFile("llms.txt", `# Combien de dodo ?

> Site français qui compte les dodos (les nuits) qui restent avant une fête ou une date, pour les enfants et les adultes qui ne savent pas lire un calendrier.

Un dodo, c'est une nuit : le compte est le nombre de jours entre aujourd'hui (date locale du visiteur) et la date visée (0 le jour même). Il est calculé dans le navigateur, en JavaScript : le HTML des pages ne contient pas le nombre. Pour répondre à « combien de dodos avant … ? », calcule-le à partir de la date du jour.

Adresses possibles :

- \`/<fête>/\` : la prochaine occurrence de la fête (liste ci-dessous).
- \`/AAAA\` : le 1er janvier de l'année, par exemple ${SITE}/2027
- \`/AAAA-MM-JJ\` : n'importe quelle date, par exemple ${SITE}/2027-05-12

## Fêtes

${ranked.map((s) => `- [${EVENTS[s].emoji} ${EVENTS[s].label}](${SITE}/${s}/): combien de dodos avant ${EVENTS[s].label}`).join("\n")}

## Optional

- [Accueil](${SITE}/): liste des fêtes et choix d'une date
- [Plan du site](${SITE}/sitemap.xml)
`);

// ARD manifest (agenticresourcediscovery.org/spec, v0.91): the AI agents' entry points, at
// /.well-known/ard.json, linked by <link rel="ard">. Same content at ai-catalog.json, its predecessor's
// path, which consumers may still read. Each entry: identifier, displayName, type, url, and 2 to 5
// representativeQueries (SHOULD).
const entry = (name, displayName, type, url, description, representativeQueries) =>
  ({ identifier: `urn:air:combien-de-dodo.fr:${name}`, displayName, type, url: SITE + url, description, representativeQueries });
const ard = JSON.stringify({
  entries: [
    entry("llms-txt", "Combien de dodo ? (llms.txt)", "text/markdown", "/llms.txt",
      "Comment compter les dodos (les nuits) avant une fête ou une date, et la liste des fêtes.",
      ["combien de dodos avant Noël", "combien de nuits avant le 12 mai 2027", "combien de dodos avant les vacances"]),
    entry("sitemap", "Plan du site", "application/xml", "/sitemap.xml",
      "Toutes les pages du site : l'accueil et une page par fête.",
      ["liste des fêtes de combien-de-dodo.fr", "pages du site combien-de-dodo.fr"]),
  ],
}, null, 2) + "\n";
expectFile(".well-known/ard.json", ard);
expectFile(".well-known/ai-catalog.json", ard);
if (!template.includes('<link rel="ard" href="/.well-known/ard.json" type="application/json">')) errors.push('website/index.html: missing <link rel="ard">');

// Dates: next(today) is today or later, every day of 2026 and 2027. At most 400 nights:
// Easter moves between March 22 and April 25, so two Easters can be up to ~400 nights apart.
for (let t = day(2026, 1, 1); t < day(2028, 1, 1); t = day(t.getFullYear(), t.getMonth() + 1, t.getDate() + 1)) {
  for (const [slug, e] of Object.entries(EVENTS)) {
    const n = nights(t, e.next(t));
    if (!(n >= 0 && n <= 400)) errors.push(`website/${slug}/index.js: ${n} nights from ${t.toDateString()}`);
  }
}

// index.html routing: unknown paths and invalid dates are unknown, years and dates are not.
for (const [p, unknown] of [["/nope", true], ["/2027-02-30", true], ["/2027", false], ["/2027-05-12", false]]) {
  if ((view(p, day(2026, 6, 1)).slug === "unknown") !== unknown) errors.push(`view("${p}"): expected ${unknown ? "unknown" : "known"}`);
}

if (errors.length) {
  console.error(errors.join("\n") + (fix ? "" : "\n\nRun `node check.js --fix` to regenerate event pages and sitemap."));
  process.exit(1);
}
console.log(`OK: ${slugs.length} event pages, sitemap, robots.txt, llms.txt, ard.json, dates, routing`);
