# Coffeen: development plan (PWA, design A "Memento")

## Context

Coffeen is Gimenez's personal app for logging coffee brews: method, roast, grams of coffee and water (the ratio follows), a 1–5 rating and a note. The specification is in `startup/docs/decisions.md` (2026-12-03). The screen plan is in `coffee/docs/screens.md`, the illustrations are in `coffee/design/illustrations/`, and the chosen look is direction **A · Memento** on the canvas (https://claude.ai/artifact/Ya48nXp7bZwakvdCnyTVda, artboards A-Log, A-Brews, A-Roast).

The app is built on Nextodo's stack and in Nextodo's order: a React PWA first, an Expo app later. It will live at `coffeen.gimas.com.br` behind a login (Gimenez's choice). It reaches his phone early, as soon as the first slice works, and then grows.

## Stack, the same as Nextodo

These choices are copied from `startup/docs/decisions.md` (2026-11-11, 11-13, 11-14):

- Vite, React, plain JavaScript, Vitest; no TypeScript, no UI library.
- `localStorage` behind one `storage.js` file, with versioned data; data it can't read is copied aside and never overwritten; `navigator.storage.persist()` on launch.
- A hand-written service worker generated at build time, not a PWA plugin.
- Login through Vercel Routing Middleware (`server/proxy.js`): one password per person in an environment variable and a signed cookie. Only the manifest and the icons are reachable without signing in.
- Fonts stored with the app, not loaded from Google: IM Fell English and Work Sans, both under the SIL Open Font License. Their `OFL.txt` files go next to the font files.
- Headless-browser checks in `app/e2e/`.

At build time I'll attach `xviigimenez/nextodo` with read access and copy its proxy, its service-worker generator and its storage safeguards, renaming them. No new technology is involved.

## Repository layout (`coffee/`)

As built in M1/M2 (simpler than first planned: screens sit flat in `src/`, tests next to the code, the service worker generator inside `vite.config.js` as in Nextodo):

```
CLAUDE.md                 rules for sessions opened on this repo alone
docs/plan.md (this file), status.md, decisions.md, screens.md, design-research.md
design/illustrations/     source SVGs, imported by the app; design/icon.svg for the icons
app/
  index.html, vite.config.js (+ service worker plugin), vercel.json, package.json
  public/                 manifest, icons, fonts (with their OFL files)
  scripts/make-icons.mjs  icons from design/icon.svg (Playwright)
  server/proxy.js         login (from Nextodo; COFFEEN_USERS, COFFEEN_SECRET), login-page.js, proxy.test.js
  src/
    styles/tokens.css, styles/app.css
    data/methods.js, data/palette.js
    model.js, storage.js, backup.js (+ *.test.js)
    sw.template.js, platform.js
    App.jsx, LogScreen.jsx, BrewsScreen.jsx, RoastsScreen.jsx, RoastEditor.jsx, Notices.jsx, components.jsx
  e2e/run.mjs             browser checks at 390×844
```

## Data (version 1)

```
{ version: 1,
  roasts:   [{ id, name, roaster, tagIds: [], color: "orange", archived: false, createdAt }],
  tags:     [{ id, name }],
  brews:    [{ id, methodId: "v60", roastId, coffeeG, waterG, rating: 1-5, note, brewedAt, createdAt, updatedAt }],
  settings: { ownedMethods: ["v60", "french-press", "moka-pot", "aeropress"] } }
```

- The ratio is always calculated from the grams, never stored.
- Methods are stored by id, so new methods and "methods I own" need no migration.
- A roast that has brews is archived, not deleted: it disappears from Log and stays in the history.
- A roast's colour is stored by name, so a light theme can tune the shades later.

## Milestones

**M1 · Foundation**
- Scaffold `app/`: Vite, Vitest, `tokens.css`, the fonts, the illustrations imported as assets.
- `model.js`, `storage.js` and `backup.js`, with tests.
- `CLAUDE.md`, plus `docs/status.md` and `docs/decisions.md` for the coffee repository.

**M2 · First slice on the phone** (the "early" release)
- **Log**, as on A-Log:
  - "When" defaults to now and opens a date and time picker.
  - Four method tiles: grey when not selected, in colour when selected.
  - Roast bags sorted by most recent use, with "+" to add a roast.
  - Coffee ±1 g and water ±10 g, both also typeable, with the ratio in between.
  - Skull rating with A's verdicts, then the note.
  - Save shows a short animation (the skull logo raises its cup and "Logged." appears), vibrates on Android, and resets the form.
- **Pre-filling:** picking a method fills in the grams and roast from the last brew with that method. Without one, the method's starting grams are used.
- **New roast**, as on A-Roast:
  - name and roaster;
  - tags: tap to toggle, "+" to create one;
  - the ten colours, with the bag preview updating live.
- **Brews**, as on A-Brews: grouped by day; "The rest is silence." at the end.
- **Empty states:** with no roasts, Log asks for the first roast; with no brews, the Brews screen says so with a joke.
- **Offline and installable:** service worker, manifest and icon; the "Add to Home Screen" notice from Nextodo.
- **Deploy** to `coffeen.gimas.com.br` behind the login. Gimenez's steps:
  1. create the Vercel project from `xviigimenez/coffee` (root `app/`);
  2. add a CNAME at registro.br;
  3. set `COFFEEN_USERS` and `COFFEEN_SECRET`;
  4. choose the production branch.
  I push and check the deployment with `gh api repos/xviigimenez/coffee/commits/<sha>/status`.

**M3 · Complete v1**
- **Brews:** tap a brew to edit or delete it, with Undo for a deletion.
- **Roasts tab:** a grid of bags; edit and archive a roast; rename or delete a tag.
- **Settings:**
  - JSON export, as a file download or the share sheet;
  - import with validation and a confirmation before replacing;
  - a "Last backup" date;
  - "My methods" toggles, so Log shows only the methods you own.

**M4 · Review and polish**
- A review round with subagents, as in `nextodo/CLAUDE.md` ("Review rounds with subagents"); reports go to `docs/reviews/`. Fix what they find.
- Gimenez checks on a real phone: the keyboard over the steppers and the note, vibration, installing, offline use.

**Later, not in v1:**
- the Expo app;
- the Anytype integration (after Gimenez reviews his habit tracker);
- light mode based on B;
- separate bags of a roast;
- statistics;
- grind, temperature, time and milk;
- more methods.

## Records and pushing

- After each milestone: update `coffee/docs/status.md`, `coffee/docs/decisions.md`, and the Coffee section of `startup/docs/status.md`.
- Work on the branch `claude/determined-babbage-lbkpf4`. It is currently the coffee repository's default branch, so Vercel's production branch must be chosen at deploy time (or the branch renamed to `main` with Gimenez's OK).
- Ask first: the deploy itself, and any change to the stack.

## Verification

- **Tests:** `npm test` in `app/` (Vitest) covers the ratio and rounding, pre-filling, grouping by day, archive instead of delete, storage migration and quarantine, and the export/import round trip.
- **Build:** `npm run build`, then `npm run preview`.
- **Headless-browser checks** (`app/e2e/`, Playwright at 390×844):
  1. create the first roast and log a brew; after a reload, it appears in Brews with the right ratio;
  2. picking a method pre-fills its grams;
  3. a theme screenshot compared with A on the canvas by eye;
  4. offline: once loaded, the app opens with the network cut;
  5. the login refuses requests without the cookie (proxy test, as in Nextodo).
- **After deploy:** the GitHub commit status is `success`, and Gimenez opens `coffeen.gimas.com.br` on his phone, signs in, installs the app and logs a real cup.
