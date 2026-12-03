// The ten preset colours for a roast's stripe. A roast stores the colour's id,
// not its hex, so a future light theme can tune the shades.

export const PALETTE = [
  { id: 'red', name: 'Red', hex: '#D64545' },
  { id: 'orange', name: 'Orange', hex: '#E8833A' },
  { id: 'mustard', name: 'Mustard', hex: '#E9C046' },
  { id: 'green', name: 'Green', hex: '#6FAE5A' },
  { id: 'teal', name: 'Teal', hex: '#2E9C8F' },
  { id: 'blue', name: 'Blue', hex: '#3D7DD8' },
  { id: 'violet', name: 'Violet', hex: '#7A5BD1' },
  { id: 'pink', name: 'Pink', hex: '#D45D9E' },
  { id: 'cream', name: 'Cream', hex: '#F2EEE6' },
  { id: 'ink', name: 'Ink', hex: '#2B2B2B' },
]

export const COLOR_IDS = PALETTE.map((c) => c.id)

/** The hex of a colour id; unknown ids get orange, so a roast always has a stripe. */
export const colorHex = (id) => (PALETTE.find((c) => c.id === id) ?? PALETTE[1]).hex
