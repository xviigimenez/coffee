# Coffeen

For those who'd take coffee to the coffin.

A personal app to log coffee brews: the method, the roast, coffee and water (the ratio follows), and how much it was liked. A PWA first, then an Expo app.

## Run it

In `app/`:

```bash
npm install
```

```bash
npm run dev
```

Checks:

```bash
npm test
```

```bash
npm run build && npm run e2e
```

`npm run e2e` uses Playwright's Chromium. In Claude's cloud sessions it is pre-installed; elsewhere run `npx playwright install chromium` once.

The login only runs on Vercel. `npm run dev` and `npm run preview` open the app directly.

## Deploy (Vercel)

1. Create a Vercel project from this repository, with **Root Directory** `app`. The framework preset is Vite.
2. Set two environment variables:
   - `COFFEEN_USERS`: JSON of name → password, for example `{"name": "a password of 12+ characters"}`;
   - `COFFEEN_SECRET`: a random string of 32 or more characters.
   Without both, every request is refused.
3. Add the domain `coffeen.gimas.com.br` in the project, and a CNAME for `coffeen` at the DNS provider pointing where Vercel says.
4. Choose the production branch.

## Layout

- `app/`: the web app (Vite, React, Vitest). The login is in `app/server/`.
- `design/`: the illustrations, the logo and the app icon (`design/icon.svg`).
- `docs/`: the plan, status, decisions, the screen plan and the design research.

See `CLAUDE.md` for how the project is run.
