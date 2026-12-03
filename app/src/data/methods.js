// The brewing methods. Brews store a method by its id, so names and pictures
// can change and new methods can be added without touching saved data.
// `start` is the grams used the first time a method is picked (after that,
// the last brew with the method is copied: see prefill in model.js).

import v60 from '../../../design/illustrations/v60.svg'
import frenchPress from '../../../design/illustrations/french-press.svg'
import mokaPot from '../../../design/illustrations/moka-pot.svg'
import aeropress from '../../../design/illustrations/aeropress.svg'

export const METHODS = [
  { id: 'v60', name: 'V60', img: v60, start: { coffeeG: 15, waterG: 250 } },
  { id: 'french-press', name: 'French Press', img: frenchPress, start: { coffeeG: 30, waterG: 500 } },
  { id: 'moka-pot', name: 'Moka Pot', img: mokaPot, start: { coffeeG: 18, waterG: 120 } },
  { id: 'aeropress', name: 'AeroPress', img: aeropress, start: { coffeeG: 15, waterG: 220 } },
]

export const METHOD_IDS = METHODS.map((m) => m.id)

export const methodById = (id) => METHODS.find((m) => m.id === id)
