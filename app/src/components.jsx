// Small pieces shared by the screens.

import { useState } from 'react'
import { colorHex } from './data/palette.js'
import { parseGrams } from './model.js'

/** The roast's icon: a brown coffee bag with a stripe in the roast's colour. */
export function RoastBag({ color, size = 44, detailed = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" stroke="#2B201A" strokeWidth={detailed ? 2.5 : 3} strokeLinejoin="round" aria-hidden="true">
      <path d="M30 30 H90 L94 107 Q94 112 89 112 H31 Q26 112 26 107 Z" fill="#A87B51" />
      <path d="M28.3 63 H91.7 L92.6 81 H27.4 Z" fill={colorHex(color)} style={{ transition: 'fill .2s' }} />
      {detailed && <path d="M38 34 L36 108" stroke="#8C6240" strokeWidth="1.6" />}
      {detailed && <circle cx="64" cy="46" r="4.5" fill="#8C6240" strokeWidth="2" />}
      <path d="M29 16 H91 V31 H29 Z" fill="#96693F" />
      {detailed && <path d="M37 16 V31 M45 16 V31 M53 16 V31 M61 16 V31 M69 16 V31 M77 16 V31 M85 16 V31" stroke="#7E5634" strokeWidth="1.4" />}
      <path d="M22 24 H98" stroke="#C4C9CD" strokeWidth={detailed ? 4 : 5} />
    </svg>
  )
}

/** A small skull, full (bone) or empty (outline). */
export function Skull({ full, size = 30 }) {
  const ink = full ? 'var(--ground)' : 'var(--off)'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
      <path
        d="M12 2.5C7 2.5 4 5.8 4 10c0 2.6 1.3 4.3 3 5.2V18a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 18v-2.8c1.7-.9 3-2.6 3-5.2 0-4.2-3-7.5-8-7.5Z"
        fill={full ? 'var(--bone)' : 'none'}
        stroke={full ? 'var(--bone)' : 'var(--off)'}
      />
      <circle cx="9" cy="10.5" r="2" fill={ink} />
      <circle cx="15" cy="10.5" r="2" fill={ink} />
      {size > 20 && <path d="M10 16.5v3M12 16.5v3M14 16.5v3" stroke={ink} />}
    </svg>
  )
}

/** Five skulls to tap; `value` 0 means no verdict yet. */
export function SkullRating({ value, onChange }) {
  return (
    <div className="skulls" role="group" aria-label="Verdict">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${n} of 5`} aria-pressed={n === value} onClick={() => onChange(n)}>
          <Skull full={n <= value} />
        </button>
      ))}
    </div>
  )
}

/** Five small skulls showing a rating. */
export function SkullScore({ value }) {
  return (
    <span style={{ display: 'flex', gap: 1 }} role="img" aria-label={`${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Skull key={n} full={n <= value} size={15} />)}
    </span>
  )
}

/**
 * Grams with − and + on each side. The number can also be typed; what is
 * typed counts once the field is left (or Enter is pressed).
 */
export function Stepper({ label, value, step, onChange }) {
  // What is being typed, or null when the field shows the current value.
  const [draft, setDraft] = useState(null)
  const commit = () => {
    const grams = parseGrams(draft ?? '')
    setDraft(null)
    if (grams !== null) onChange(grams)
  }
  const nudge = (by) => onChange(Math.max(step, Math.round((value + by) * 10) / 10))
  return (
    <div className="stepper">
      <button type="button" aria-label={`Less ${label}`} onClick={() => nudge(-step)}>−</button>
      <label>
        <input
          inputMode="decimal"
          value={draft ?? String(value)}
          aria-label={`${label}, grams`}
          onChange={(e) => setDraft(e.target.value.replace(/[^\d.,]/g, ''))}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onFocus={(e) => e.currentTarget.select()}
          size={4}
        />
        <small>g {label}</small>
      </label>
      <button type="button" aria-label={`More ${label}`} onClick={() => nudge(step)}>+</button>
    </div>
  )
}

const icons = {
  log: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  brews: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  roasts: <><path d="M7 7h10l1 13H6Z" /><path d="M7 3h10v4H7Z" /><path d="M6.6 12.5h10.8" /></>,
}

export function TabBar({ tab, onTab }) {
  return (
    <div className="tabbar">
      <nav aria-label="Main">
        {[['log', 'Log'], ['brews', 'Brews'], ['roasts', 'Roasts']].map(([id, name]) => (
          <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => onTab(id)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {icons[id]}
            </svg>
            {name}
          </button>
        ))}
      </nav>
    </div>
  )
}
