// Log: the home screen. One screen, top to bottom, so a cup is logged in
// seconds: when, method, roast, grams, verdict, note, save.

import { useMemo, useState } from 'react'
import logo from '../../design/illustrations/coffeen-skull.svg'
import { RoastBag, SkullRating, Stepper } from './components.jsx'
import { METHODS } from './data/methods.js'
import { VERDICTS, brewProblems, formatRatio, lastMethod, prefill, roastsByRecent } from './model.js'

export default function LogScreen({ data, onSave, onNewRoast, notices }) {
  const owned = METHODS.filter((m) => data.settings.ownedMethods.includes(m.id))
  const roasts = useMemo(() => roastsByRecent(data.roasts, data.brews), [data.roasts, data.brews])

  // The form starts from the last method used, filled in from its last brew.
  const [form, setForm] = useState(() => {
    const methodId = lastMethod(data.brews, data.settings.ownedMethods) ?? owned[0]?.id
    const filled = prefill(methodId, data.brews, data.roasts)
    return { methodId, ...filled, rating: 0, note: '', brewedAt: null }
  })
  const [problems, setProblems] = useState([])
  const [logged, setLogged] = useState(0) // changes on every save, to replay the animation

  // The chosen roast, or the first on the shelf when there is none (or it was
  // archived meanwhile, or the first roast was just added from Roasts).
  const roastId = roasts.some((r) => r.id === form.roastId) ? form.roastId : roasts[0]?.id ?? null

  const set = (fields) => {
    setForm((f) => ({ ...f, ...fields }))
    setProblems([])
  }

  const pickMethod = (methodId) => {
    const filled = prefill(methodId, data.brews, data.roasts)
    set({ methodId, coffeeG: filled.coffeeG, waterG: filled.waterG, ...(filled.roastId && { roastId: filled.roastId }) })
  }

  const save = () => {
    const brew = { ...form, roastId, brewedAt: form.brewedAt ?? new Date().toISOString() }
    const found = brewProblems(brew, data.roasts)
    if (found.length) return setProblems(found)
    onSave(brew)
    navigator.vibrate?.(35)
    setLogged((n) => n + 1)
    // Ready for the next cup: same method, roast and grams; a fresh verdict.
    setForm((f) => ({ ...f, rating: 0, note: '', brewedAt: null }))
  }

  const newRoast = () => onNewRoast((roastId) => set({ roastId }))

  return (
    <main className="screen">
      <header className="log-header">
        <div className="brand">
          <img src={logo} alt="" />
          <span>Coffeen</span>
        </div>
        <When value={form.brewedAt} onChange={(brewedAt) => set({ brewedAt })} />
      </header>
      {notices}
      <h1 className="title">What's in the cup?</h1>

      <section className="section">
        <h2 className="label">Method</h2>
        <div className={owned.length < 4 ? 'methods few' : 'methods'}>
          {owned.map((m) => (
            <button key={m.id} type="button" className="tile" aria-pressed={form.methodId === m.id} onClick={() => pickMethod(m.id)}>
              <img src={m.img} alt="" />
              <span>{m.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="label">Roast</h2>
        {roasts.length === 0 ? (
          <button type="button" className="first-roast" onClick={newRoast}>
            <RoastBag color="orange" size={52} />
            <span>
              <strong>First, a roast.</strong>
              <small>Add the coffee you're drinking: its name, roaster and colour.</small>
            </span>
          </button>
        ) : (
          <div className="roasts">
            {roasts.map((r) => (
              <button key={r.id} type="button" className="tile" aria-pressed={roastId === r.id} onClick={() => set({ roastId: r.id })}>
                <RoastBag color={r.color} />
                <span>{r.name}</span>
              </button>
            ))}
            <button type="button" className="add-tile" aria-label="New roast" onClick={newRoast}>+</button>
          </div>
        )}
      </section>

      <section className="section">
        <h2 className="label">Coffee and water</h2>
        <div className="dose">
          <Stepper label="coffee" value={form.coffeeG} step={1} onChange={(coffeeG) => set({ coffeeG })} />
          <span className="ratio" aria-label={`Ratio ${formatRatio(form.coffeeG, form.waterG)}`}>
            {formatRatio(form.coffeeG, form.waterG).replace(':', ' : ')}
          </span>
          <Stepper label="water" value={form.waterG} step={10} onChange={(waterG) => set({ waterG })} />
        </div>
      </section>

      <section className="section">
        <h2 className="label">Verdict</h2>
        <div className="verdict">
          <SkullRating value={form.rating} onChange={(rating) => set({ rating })} />
          <span className="verdict-word" aria-live="polite">{VERDICTS[form.rating]}</span>
        </div>
        <label>
          <span className="sr-only">Note</span>
          <input
            className="field note"
            type="text"
            placeholder="A line about it (optional)"
            value={form.note}
            maxLength={200}
            onChange={(e) => set({ note: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </label>
      </section>

      <button type="button" className="primary" onClick={save}>Log this cup</button>
      {problems.length > 0 && <p className="problems" role="alert">{problems.join(' ')}</p>}

      {logged > 0 && (
        <div className="logged" key={logged} role="status">
          <div>
            <img src={logo} alt="" />
            <p>Logged.</p>
          </div>
        </div>
      )}
    </main>
  )
}

// "When": now, unless another time is picked to log a cup afterwards. The
// browser's own date and time picker opens over the button.
function When({ value, onChange }) {
  const now = new Date()
  const shown = value ? describeTime(new Date(value), now) : 'Now'
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {value && (
        <button type="button" className="when-reset" onClick={() => onChange(null)} aria-label="Back to now">Now</button>
      )}
      <label className={value ? 'when set' : 'when'}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
        {shown}
        <input
          type="datetime-local"
          aria-label="When was it brewed?"
          value={toLocalInput(value ? new Date(value) : now)}
          max={toLocalInput(now)}
          onChange={(e) => {
            const picked = e.target.value ? new Date(e.target.value) : null
            onChange(picked && picked < new Date() ? picked.toISOString() : null)
          }}
        />
      </label>
    </div>
  )
}

const pad = (n) => String(n).padStart(2, '0')
const toLocalInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Today 08:12", "Yesterday 15:40", "Tue 1 Dec 08:30". */
export function describeTime(d, now = new Date()) {
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diff = Math.round((today - day) / 86400000)
  if (diff === 0) return `Today ${time}`
  if (diff === 1) return `Yesterday ${time}`
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${time}`
}
