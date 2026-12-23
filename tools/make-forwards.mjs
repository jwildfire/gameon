// Writes the small pages that send old game addresses to each game's new home.
//   node tools/make-forwards.mjs
// Games used to live here, at games/<slug>/ and games/<slug>/<version>/.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOME = 'https://jwildfire.github.io/';

// slug: [name, the versions that had an address of their own]
const GAMES = {
  'angry-dudes': ['Angry Dudes', 'jeremy.v1'],
  'ant-farm-wars': ['Ant Farm Wars', 'jeremy.v2'],
  'big-weird-dig': ['Big Weird Dig', 'jeremy.v2'],
  'claw-of-cool': ['Claw of Cool', 'jeremy.v2', 'jeremy.v3'],
  'delve-squad': ['Delve Squad', 'jeremy.v2'],
  'devils-burger-station': ["Devil's Burger Station"],
  'fancy-food-fight': ['Fancy Food Fight', 'jeremy.v2'],
  'fidget-factory': ['Fidget Factory'],
  'magic-friends': ['Magic Friends, Up We Go!', 'jeremy.v1'],
  'mazeathon': ['MazeAThon'],
  'oops-were-late': ["Oops! We're Late!"],
  'pet-wash-payback': ['Pet Wash Payback', 'jeremy.v2', 'jeremy.v3', 'jeremy.v4', 'kiki.v1'],
  'princess-lady-drive': ['Princess Lady Drive', 'jeremy.v1', 'jeremy.v2', 'jeremy.v3'],
  'stretcher-bearer': ['Stretcher Bearer', 'jeremy.v1'],
  'super-sauce-boy': ['Super Sauce Boy'],
  'timedout': ['Timed Out', 'jeremy.v1'],
  'trampoline-battle': ['Trampoline Battle', 'jeremy.v1', 'jeremy.v2'],
};
// Versions whose new home is not simply /<slug>/.
const MOVED = { 'pet-wash-payback/kiki.v1': ["Pet Wash Payback: Kiki's version", 'pet-wash-payback/kiki/'] };

export const forwards = [];
for (const [slug, [name, ...versions]] of Object.entries(GAMES)) {
  forwards.push({ file: `games/${slug}/index.html`, name, url: `${HOME}${slug}/` });
  for (const v of versions) {
    const [title, to] = MOVED[`${slug}/${v}`] || [name, `${slug}/`];
    forwards.push({ file: `games/${slug}/${v}/index.html`, name: title, url: HOME + to });
  }
}
forwards.push({ file: 'new/index.html', name: 'GameOn', url: `${HOME}gameon/` });

const page = ({ name, url }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} has moved</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${url}">
<link rel="icon" href="data:,">
<script>location.replace('${url}' + location.search + location.hash);</script>
<noscript><meta http-equiv="refresh" content="0; url=${url}"></noscript>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#ffd23f;color:#1d1a2f;font:700 22px/1.4 system-ui,sans-serif;text-align:center}a{color:inherit}</style>
</head>
<body><p>${name} has a new home.<br><a href="${url}">Go there now</a></p></body>
</html>
`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const f of forwards) {
    const file = path.join(ROOT, f.file);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, page(f));
  }
  console.log(`${forwards.length} forwards written`);
}
