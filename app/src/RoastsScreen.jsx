// Roasts: the shelf of bags. Tap one to edit it; + to add one.
// (Archiving and the tasting-note list come in milestone 3.)

import { RoastBag } from './components.jsx'
import { roastsByRecent } from './model.js'

export default function RoastsScreen({ data, onEdit, onNew }) {
  const roasts = roastsByRecent(data.roasts, data.brews)
  const cups = new Map()
  for (const b of data.brews) cups.set(b.roastId, (cups.get(b.roastId) ?? 0) + 1)

  return (
    <main className="screen">
      <h1 className="title">Roasts</h1>
      <div className="shelf">
        {roasts.map((r) => (
          <button key={r.id} type="button" className="tile" onClick={() => onEdit(r)}>
            <RoastBag color={r.color} size={56} />
            <span>{r.name}</span>
            <small>{[r.roaster, cups.get(r.id) ? `${cups.get(r.id)} ${cups.get(r.id) === 1 ? 'cup' : 'cups'}` : null].filter(Boolean).join(' · ')}</small>
          </button>
        ))}
        <button type="button" className="add-tile" style={{ minHeight: 132 }} onClick={onNew}>
          +<span className="sr-only">New roast</span>
        </button>
      </div>
      {roasts.length === 0 && <p className="the-end">An empty shelf. Add the coffee you're drinking.</p>}
    </main>
  )
}
