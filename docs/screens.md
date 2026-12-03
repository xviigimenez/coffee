# Screens (v1)

Plan of the first version's screens. Design directions to choose from: the canvas "Coffeen design directions" (private artifact, linked in `docs/status.md` of the `startup` repository).

## Navigation

Three tabs at the bottom: **Log**, **Brews**, **Roasts**. The app opens on Log, because logging a cup is what it's for. No sign-in screen inside the app (the brews live on the device).

## 1. Log a brew (home)

One screen, top to bottom, so a cup is logged in under 15 seconds:

1. **When:** "now" by default, in a small button at the top; tapping it opens a date and time picker to log a cup afterwards.
2. **Method:** the four methods as tiles with their illustrations. Unselected illustrations are grey and faded; the selected one turns to full colour (and grows slightly). Later, only the methods the user owns are shown (settings).
3. **Roast:** the roasts as bag icons with their stripe, most recently used first, and a "+" tile that opens New roast. Only a few fit; the rest scroll sideways.
4. **Coffee and water:** two steppers in grams (coffee ±1 g, water ±10 g; both can be typed). The ratio (1:16.7) is shown between or below them and is never typed.
5. **Rating:** 1 to 5, required. (Skulls in the Coffeen directions, stars or numbers in the neutral ones.)
6. **Note:** one optional line.
7. **Save.** A short animation and, on Android, a vibration; then the screen resets for the next cup.

Pre-filling: choosing a method fills coffee and water from the last brew with that method (and the roast from that brew, if nothing was chosen yet). Without a previous brew, starting values per method: V60 15/250, French Press 30/500, Moka Pot 18/120, AeroPress 15/220.

## 2. Brews

The list of brews, newest first, grouped by day ("Today", "Yesterday", then the date). Each row: method illustration, method and time, roast (stripe colour and name), grams and ratio, rating, note if any. Tapping a brew opens it for editing or deleting (not drawn yet). No statistics in v1.

## 3. Roasts

The list of roasts as bags (not drawn yet: a grid of bags with name and roaster), and **New roast / Edit roast** (drawn):

- the bag preview, updating with the colour;
- name and roaster (company);
- tasting notes: tags shared across roasts; tap to toggle, "+" to create a new one;
- colour: the ten preset colours.

A roast is the roaster's product, not one bag at home. Separate bags come later.

## 4. Settings (later in v1, not drawn)

- My methods (which are shown on Log).
- Export and import JSON (the backup, and the way into Anytype later).

## Empty states (not drawn)

- No roasts yet: Log asks for the first roast before the first brew.
- No brews yet: Brews says so (in the Coffeen theme, with a joke).
