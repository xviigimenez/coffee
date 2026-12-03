# Coffeen: instructions for Claude

This repository is one part of a larger project. The full instructions and the project's history live in `xviigimenez/startup` (`CLAUDE.md`, `docs/status.md`, `docs/decisions.md`). When that repository is not in the session, this file carries the essentials. If both are available, `startup` wins.

## Who I am and how I work

I'm Gimenez. I run this alone, alongside a full-time job, with about 12 hours a week shared with other projects. Coffeen is a personal project: it does not compete with Nextodo for priority, so keep it small.

- Challenge my ideas. If a decision of mine seems bad, say so and explain why before carrying it out.
- Prefer the smallest thing that tests an idea over a full feature.
- Write in English, directly and without fluff.
- I want to understand what is built. Explain new technology before using it.
- Plain JavaScript, not TypeScript, with comments in plain words. Same stack as Nextodo.

## What Coffeen is

A personal app to log coffee brews. Slogan: "for those who'd take coffee to the coffin". Logo: a skull sipping coffee.

A brew is: method, roast, grams of coffee and water (the ratio is shown, never typed or stored), a verdict of 1 to 5 skulls, an optional one-line note, and a time that is "now" unless changed.

- **Methods:** V60, French Press, Moka Pot, AeroPress. Stored by id. Later the user picks the methods they own and only those show (`settings.ownedMethods` already exists).
- **Roasts:** the roaster's product, not a bag. Name, roaster, tasting-note tags the user creates, and a colour from a preset palette shown as a stripe on a brown bag. Bags of a roast come later.
- **Left out of v1 on purpose:** grind, temperature, brew time, milk or iced, statistics, more methods, the Expo app, the Anytype integration (after Gimenez reviews his habit tracker).

## Where things are

- `design/illustrations/`: the method illustrations, the roast bag, the logo. The app imports them directly.
- `design/icon.svg`: the app icon. `app/scripts/make-icons.mjs` turns it into the PNGs and the `.ico`.
- `docs/screens.md`: the screen plan. `docs/design-research.md`: the trends looked at.
- `docs/plan.md`: the development plan and its milestones. `docs/status.md`: where it stands. `docs/decisions.md`: choices made here.
- The design canvas (directions A to E): https://claude.ai/artifact/Ya48nXp7bZwakvdCnyTVda. The app follows **A · Memento**.
- `app/`: the PWA (Vite, React, Vitest).
  - `src/model.js`: the rules (ratio, pre-filling, grouping by day, validation, changes to the data). Pure functions, tested.
  - `src/storage.js`, `src/backup.js`: `localStorage` under `coffeen.v1`, versioned; unreadable data is copied aside, never overwritten.
  - `src/styles/tokens.css`: A's colours, fonts and radii. A light theme later swaps only this file.
  - `src/sw.template.js`: the service worker, filled in at build time by the plugin in `vite.config.js`.
  - `server/proxy.js`: the login (Vercel Routing Middleware), from Nextodo.

## Look (A · Memento)

Dark espresso ground `#14100D`, surfaces `#201915` / `#2A211B`, bone text `#EDE3D1`, ember accent `#E0703A`. Titles in IM Fell English, the rest in Work Sans (both stored in `app/public/fonts/`, SIL Open Font License). The verdict is five skulls with words: Bury it, Drinkable, Fine, Worth waking for, Take it to the grave. Method illustrations are grey until chosen.

## What you may decide, and what to ask first

**Decide on your own:** implementation details, file organisation, internal names, refactorings, tests, anything easy to undo. Record relevant choices in `docs/decisions.md`.

**Ask first:** changing or adding core technology, any spending, anything public (publishing, sending, announcing), creating accounts, contacting anyone on my behalf, and decisions that are hard to reverse.

## Cautions

- `COFFEEN_USERS` (JSON of name → password, 12+ characters each) and `COFFEEN_SECRET` (32+ characters) live only in Vercel's environment variables. Never put them in code, files or chats.
- Keep my e-mail address and personal details out of requests to outside services.

## Before saying something is done

In `app/`:

```bash
npm test
```

```bash
npm run build && npm run e2e
```

`npm run e2e` drives the built app in Chromium at phone size, including offline. Say plainly what was verified and what was not: vibration, installing and the keyboard on a real phone can't be checked here.

## Pushing

Claude may push this repository. A plain `git push` stops at the Git Credential Manager's sign-in window on Gimenez's computer, so push through the GitHub CLI's login:

```bash
git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin <branch>
```

Once Vercel is set up, a push to the production branch deploys coffeen.gimas.com.br. Check it with `gh api repos/xviigimenez/coffee/commits/<sha>/status --jq '.state'`.

## Commits

Describe what changed and why, in plain words.
