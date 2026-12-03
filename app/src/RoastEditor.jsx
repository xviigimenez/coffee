// New roast / Edit roast: opens over everything. Nothing is saved until Save,
// so tasting notes created here and then cancelled leave no trace.

import { useState } from 'react'
import { RoastBag } from './components.jsx'
import { PALETTE } from './data/palette.js'
import { roastProblems } from './model.js'

export default function RoastEditor({ roast, tags, onSave, onCancel }) {
  const [name, setName] = useState(roast?.name ?? '')
  const [roaster, setRoaster] = useState(roast?.roaster ?? '')
  const [color, setColor] = useState(roast?.color ?? 'orange')
  // Chosen notes: ids of existing tags, and names of ones created here.
  const [chosen, setChosen] = useState(() => new Set(roast?.tagIds ?? []))
  const [created, setCreated] = useState([])
  const [typing, setTyping] = useState(null) // the new note being typed, or null
  const [problems, setProblems] = useState([])

  const all = [...tags.map((t) => ({ key: t.id, name: t.name })), ...created.map((n) => ({ key: `new:${n}`, name: n }))]
  const toggle = (key) =>
    setChosen((s) => {
      const next = new Set(s)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })

  const finishNote = () => {
    const clean = (typing ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
    setTyping(null)
    if (!clean) return
    const existing = all.find((t) => t.name.toLowerCase() === clean)
    if (existing) return setChosen((s) => new Set(s).add(existing.key))
    setCreated((c) => [...c, clean])
    setChosen((s) => new Set(s).add(`new:${clean}`))
  }

  const save = () => {
    const found = roastProblems({ name })
    if (found.length) return setProblems(found)
    onSave({
      name,
      roaster,
      color,
      tagIds: [...chosen].filter((k) => !k.startsWith('new:')),
      newTagNames: [...chosen].filter((k) => k.startsWith('new:')).map((k) => k.slice(4)),
    })
  }

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="roast-title">
      <div className="sheet-inner">
        <div className="sheet-bar">
          <button type="button" onClick={onCancel}>Cancel</button>
          <h1 id="roast-title">{roast ? 'Edit roast' : 'New roast'}</h1>
          <button type="button" className="save" onClick={save}>Save</button>
        </div>

        <div className="bag-preview">
          <RoastBag color={color} size={132} detailed />
          <strong>{name.trim() || 'Unnamed'}</strong>
          <small>{roaster.trim()}</small>
        </div>

        <label className="field-label">
          <span className="label">Name</span>
          <input className="field" value={name} onChange={(e) => { setName(e.target.value); setProblems([]) }} placeholder="Guji Natural" autoFocus={!roast} maxLength={60} />
        </label>
        <label className="field-label">
          <span className="label">Roaster</span>
          <input className="field" value={roaster} onChange={(e) => setRoaster(e.target.value)} placeholder="Who roasted it" maxLength={60} />
        </label>

        <fieldset>
          <legend className="label">Tasting notes</legend>
          <div className="chips">
            {all.map((t) => (
              <button key={t.key} type="button" className="chip" aria-pressed={chosen.has(t.key)} onClick={() => toggle(t.key)}>
                {t.name}
              </button>
            ))}
            {typing === null ? (
              <button type="button" className="chip new" onClick={() => setTyping('')}>+ New note</button>
            ) : (
              <input
                className="field chip-input"
                autoFocus
                value={typing}
                placeholder="e.g. caramel"
                aria-label="New tasting note"
                maxLength={30}
                onChange={(e) => setTyping(e.target.value)}
                onBlur={finishNote}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur()
                  if (e.key === 'Escape') setTyping(null)
                }}
              />
            )}
          </div>
        </fieldset>

        <fieldset>
          <legend className="label">Colour</legend>
          <div className="colours">
            {PALETTE.map((c) => (
              <button
                key={c.id}
                type="button"
                className={c.id === 'ink' ? 'ink' : undefined}
                style={{ background: c.hex }}
                aria-label={c.name}
                aria-pressed={color === c.id}
                onClick={() => setColor(c.id)}
              />
            ))}
          </div>
        </fieldset>

        <button type="button" className="primary" onClick={save}>{roast ? 'Save roast' : 'Add roast'}</button>
        {problems.length > 0 && <p className="problems" role="alert">{problems.join(' ')}</p>}
      </div>
    </div>
  )
}
