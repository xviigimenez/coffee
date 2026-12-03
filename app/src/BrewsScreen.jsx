// Brews: every cup, newest first, grouped by day.

import logo from '../../design/illustrations/coffeen-skull.svg'
import { SkullScore } from './components.jsx'
import { methodById } from './data/methods.js'
import { colorHex } from './data/palette.js'
import { brewsThisWeek, formatRatio, groupByDay } from './model.js'

const pad = (n) => String(n).padStart(2, '0')
const clock = (iso) => {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function BrewsScreen({ data }) {
  const roasts = new Map(data.roasts.map((r) => [r.id, r]))
  const week = brewsThisWeek(data.brews)

  if (data.brews.length === 0) {
    return (
      <main className="screen">
        <h1 className="title">Brews</h1>
        <div className="empty">
          <img src={logo} alt="" />
          <strong>The coffin is empty.</strong>
          <p>Log a cup and it will rest here.</p>
        </div>
      </main>
    )
  }

  return (
    <main className="screen">
      <div className="brews-head">
        <h1 className="title">Brews</h1>
        <span>{week === 1 ? '1 cup this week' : `${week} cups this week`}</span>
      </div>
      {groupByDay(data.brews).map((day) => (
        <section className="day" key={day.key}>
          <h2>{day.label}</h2>
          {day.brews.map((b) => {
            const method = methodById(b.methodId)
            const roast = roasts.get(b.roastId)
            return (
              <article className="brew" key={b.id}>
                <div className="brew-pic"><img src={method.img} alt="" /></div>
                <div className="brew-body">
                  <div className="brew-line">
                    <span className="brew-method">{method.name}</span>
                    <span className="brew-time">{clock(b.brewedAt)}</span>
                  </div>
                  <div className="brew-roast">
                    <span className="swatch" style={{ background: colorHex(roast?.color) }} />
                    <span>{roast ? [roast.name, roast.roaster].filter(Boolean).join(' · ') : 'Unknown roast'}</span>
                  </div>
                  <div className="brew-line">
                    <span className="brew-dose">{b.coffeeG} g → {b.waterG} g · <em>{formatRatio(b.coffeeG, b.waterG)}</em></span>
                    <SkullScore value={b.rating} />
                  </div>
                  {b.note && <p className="brew-note">“{b.note}”</p>}
                </div>
              </article>
            )
          })}
        </section>
      ))}
      <p className="the-end">Nothing older. The rest is silence.</p>
    </main>
  )
}
