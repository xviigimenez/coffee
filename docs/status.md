# Coffeen: status

Updated 2026-12-03.

## Where it stands

M1 (foundation) and M2 (first slice) are built and checked, but not deployed yet.

**Works, checked in the browser at 390×844 (`npm run e2e`, 19 checks):**
- **Log:** "When" (now, or a picked date and time). The four method tiles are grey until chosen. Roast bags sorted by last use, with "+" for a new roast. Coffee ±1 g and water ±10 g, both typeable, with the ratio between. Five skulls with the verdict word, a note, and "Log this cup", which shows "Logged." and resets the verdict, note and time.
- **Pre-filling:** picking a method fills in the grams and roast of its last brew, or its starting grams.
- **New or edit roast:** name, roaster, tasting notes (tap to toggle, "+ New note" to create one), the ten colours with a live bag preview.
- **Brews:** grouped by day (Today, Yesterday, "Tuesday 1 December"), with the method, roast, grams, ratio, skulls and note.
- **Roasts:** the shelf with a cup count; tap a roast to edit it.
- **Empty states:** "First, a roast." on Log, "The coffin is empty." on Brews.
- **Offline:** opens with the network cut once loaded. Installable (manifest, icons, the Add to Home Screen notice).
- **Data safety:** data is kept across reloads; unreadable data is copied aside; storage problems show a notice.

**Tests:** `npm test`, 37 passing (model, storage and backup, login).

**Not verified:** anything on a real phone (vibration, installing, the keyboard over the steppers, the iOS date picker), and the login on Vercel itself (only its unit tests).

## Next step

1. **Deploy (Gimenez):**
   - create the Vercel project from `xviigimenez/coffee`, root directory `app/`;
   - add a CNAME for `coffeen` at registro.br;
   - set `COFFEEN_USERS` and `COFFEEN_SECRET`;
   - choose the production branch: today the only branch is `claude/determined-babbage-lbkpf4`. Renaming it to `main` first is cleaner.
2. Gimenez logs real cups on the phone for a few days.
3. M3 (see `plan.md`):
   - edit or delete a brew, with Undo;
   - archive a roast;
   - rename or delete tags;
   - Settings: export and import, "Last backup", "My methods".

## Blockers

None, apart from the deploy steps above, which need Gimenez.
