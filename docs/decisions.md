# Coffeen: decisions

The product decisions (what a brew and a roast are, what is left out of v1, the name) are in `startup/docs/decisions.md`, 2026-12-03. This file records the choices made while building.

## 2026-12-03: design A · Memento, for now

Gimenez picked A from the canvas: dark espresso, bone text, IM Fell English and Work Sans, an ember accent, skulls for the verdict. A light theme based on B may come later, so every colour, font and radius lives in `app/src/styles/tokens.css`.

## 2026-12-03: Nextodo's stack and safeguards, copied

The app uses Vite, React, plain JavaScript and Vitest, with `localStorage` behind `storage.js`, a hand-written service worker and the login through Vercel Routing Middleware. The proxy, the service worker and the install notice are copied from Nextodo and renamed (`COFFEEN_USERS`, `COFFEEN_SECRET`, cookie `coffeen_session`). There is no new technology to learn, and Nextodo's fixes come with it.

## 2026-12-03: hosting at coffeen.gimas.com.br, behind a login, early

The app goes on Vercel as soon as the first slice works (M2), then grows. Gimenez does the Vercel and DNS steps.

## 2026-12-03: data shape (version 1)

```
{ version: 1, roasts: [...], tags: [...], brews: [...], settings: { ownedMethods: [...] } }
```

- **Ratio:** calculated from the grams, never stored.
- **Grams:** typed with a dot or a comma, rounded to one decimal, between 0 and 5000.
- **Methods:** stored by id (`v60`, `french-press`, `moka-pot`, `aeropress`), so "My methods" and new methods need no migration.
- **Roast colours:** stored by name (`violet`, not `#7A5BD1`), so a light theme can retune the shades.
- **Removing a roast:** a roast that has brews is archived (hidden from Log and the shelf, kept in history); one without brews is deleted.
- **Tags:** lowercased and de-duplicated. Created only when the roast is saved, so cancelling leaves no stray tags.

## 2026-12-03: pre-filling

Log opens on the last method used. Picking a method fills in the grams and roast of the last brew with that method (never an archived roast), or the method's starting grams:

| Method | Coffee | Water |
|---|---|---|
| V60 | 15 g | 250 g |
| French Press | 30 g | 500 g |
| Moka Pot | 18 g | 120 g |
| AeroPress | 15 g | 220 g |

After a save, the method, roast and grams stay, and the verdict, note and time reset.

## 2026-12-03: the service worker ignores `Vary` when answering from its cache

The browser asks for the app's scripts and preloaded fonts with an `Origin` header, which the stored copies were saved without. When the server answers with `Vary: Origin` (as Vite's preview does), a normal cache lookup misses, and the app opened offline without its scripts. `ignoreVary: true` fixes it. Since the cache only holds this app's own files, nothing is lost.

Nextodo's service worker has the same lookup. Its offline use was verified on Vercel, which probably does not send `Vary: Origin` for static files. It is worth adding the same option there in its next round.
