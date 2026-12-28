import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSeriesWithSets } from '../api.js'
import SetLogo from '../components/SetLogo.jsx'
import { useOwned } from '../owned.js'
import useListParams from '../hooks/useListParams.js'

// All sets, grouped by series (newest first)
export default function Sets() {
  const [series, setSeries] = useState(null)
  const [error, setError] = useState('')
  const [owned] = useOwned()
  const [params, update] = useListParams('sets-scroll', !!series)
  const search = params.get('q') ?? ''

  useEffect(() => {
    getSeriesWithSets().then(setSeries).catch(() => setError('Could not load sets right now. Try again later.'))
  }, [])

  // how many of your cards are in each set ("sv08-167" -> "sv08")
  const ownedPerSet = useMemo(() => {
    const m = new Map()
    for (const id of owned.keys()) {
      const set = id.slice(0, id.lastIndexOf('-'))
      m.set(set, (m.get(set) ?? 0) + 1)
    }
    return m
  }, [owned])

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (series ?? [])
      .map((s) => ({ ...s, sets: s.sets.filter((x) => !q || x.name.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)) }))
      .filter((s) => s.sets.length)
  }, [series, search])

  if (error) return <p className="message">{error}</p>
  if (!series) return <p className="message">Loading sets…</p>

  return (
    <>
      {import.meta.env.DEV && (
        <p className="tcg-hint"><Link to="/missing">🖼 See all cards without a picture</Link> (only you see this)</p>
      )}
      <div className="controls">
        <input type="search" placeholder="Search sets…" value={search} onChange={(e) => update({ q: e.target.value })} />
      </div>
      {shown.map((s) => (
        <section key={s.id} className="series">
          <h2>{s.name}</h2>
          <div className="set-grid">
            {s.sets.map((x) => {
              const have = ownedPerSet.get(x.id) ?? 0
              return (
                <Link key={x.id} to={`/sets/${x.id}`} className="set-tile">
                  <div className="set-logo">
                    <SetLogo set={x} fallback={<span className="set-logo-text">{s.name}</span>} />
                  </div>
                  <span className="set-name">{x.name}</span>
                  <span className="set-meta">
                    {x.total ? `${x.total} cards` : ''}{have ? ` · you have ${have}` : ''}
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
      {!shown.length && <p className="message">No sets match "{search}".</p>}
    </>
  )
}
