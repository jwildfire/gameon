# GameOn

- GameOn is a family arcade: one plain page of tiles at https://jwildfire.github.io/gameon/. HTML, CSS and JS, no build.
- Each game lives in its own repo and at its own address. GameOn only links to it. Fix or change a game in its repo, not here.
- Add a game: put a cover in `covers/` (jpg, named after the slug: 800x450, or 1170x780 for the first and eighth games, the two big tiles) and add one entry to `games.json`. The first entry is the big tile. Covers show play, not a menu, and no quoted lines.
- `games/` and `new/` hold only small pages that send old links on. `node tools/make-forwards.mjs` writes them.
- Before pushing: `PLAYWRIGHT_DIR=<folder with node_modules> node tools/check.mjs`. After: `node tools/check.mjs --live`.
- Push straight to `main` when Jeremy says ship it. That puts it live. No pull request needed.
- Weird mode is a pinned copy in `vendor/`. To update it, add the new release file and change the script line in `index.html`.
- This repo is public: no secrets, no kids' real names, and never quote the kids' own words. Credit by nickname.
- Delete nothing (files, branches, issues, releases) without Jeremy's word.
