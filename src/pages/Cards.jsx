import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CARD_KINDS, getCardNames, getSeriesWithSets } from '../api.js'
import useListParams from '../hooks/useListParams.js'
import CardImage from '../components/CardImage.jsx'
import RetryMessage from '../components/RetryMessage.jsx'

const PAGE_SIZE = 60

// List of Supporter / Item / Tool / Stadium / Energy cards (one tile per card name)
export default function Cards() {
  const [names, setNames] = useState(null)
  const [error, setError] = useState('')
  const [params, update] = useListParams('cards-scroll', !!names)
  const kind = CARD_KINDS[params.get('kind')] ? params.get('kind') : 'supporter'
  const search = params.get('q') ?? ''
  const shown = Number(params.get('n')) || PAGE_SIZE
  const set = params.get('set') ?? ''
  const [series, setSeries] = useState([])

  useEffect(() => {
    getSeriesWithSets().then(setSeries).catch(() => setSeries([]))
  }, [])

  useEffect(() => {
    setNames(null); setError('')
    getCardNames(kind)
      .then(setNames)
      .catch(() => setError('Could not load cards right now. Try again later.'))
  }, [kind])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (names ?? [])
      .filter((n) => !q || n.name.toLowerCase().includes(q))
      .map((n) => {
        const printings = set ? n.printings.filter((p) => p.set === set) : n.printings
        // show a picture from the chosen set if there is one
        const pick = printings.at(-1) ?? n.printings.at(-1) // picture from the chosen set
        const image = pick.image
        const imageId = pick.id
        return { ...n, count: printings.length, image, imageId }
      })
      .filter((n) => n.count > 0)
  }, [names, search, set])

  // Only offer sets that have at least one card of this type
  const setOptions = useMemo(() => {
    const used = new Set((names ?? []).flatMap((n) => n.printings.map((p) => p.set)))
    return series
      .map((s) => ({ ...s, sets: s.sets.filter((x) => used.has(x.id)) }))
      .filter((s) => s.sets.length)
  }, [names, series])
  const setName = setOptions.flatMap((s) => s.sets).find((x) => x.id === set)?.name

  return (
    <>
      <div className="tabs">
        {Object.entries(CARD_KINDS).map(([k, v]) => (
          <button key={k} className={`tab ${k === kind ? 'active' : ''}`} onClick={() => update({ kind: k, q: '', n: '', set: '' })}>
            {v.label}
          </button>
        ))}
      </div>

      <div className="controls">
        <input
          type="search"
          placeholder={`Search ${CARD_KINDS[kind].label.toLowerCase()}…`}
          value={search}
          onChange={(e) => update({ q: e.target.value, n: '' })}
        />
        <select value={set} onChange={(e) => update({ set: e.target.value, n: '' })} className="set-select">
          <option value="">All sets</option>
          {setOptions.map((s) => (
            <optgroup key={s.id} label={s.name}>
              {s.sets.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </optgroup>
          ))}
        </select>
      </div>

      {error && <RetryMessage>{error}</RetryMessage>}
      {!names && !error && <p className="message">Loading {CARD_KINDS[kind].label.toLowerCase()}…</p>}

      {names && (
        <>
          <p className="count">
            {filtered.length} {(filtered.length === 1 ? CARD_KINDS[kind].one : CARD_KINDS[kind].label).toLowerCase()}
            {set && <> in <Link to={`/sets/${set}`} className="set-link"><strong>{setName ?? set}</strong></Link> · <button className="link-btn" onClick={() => update({ set: '', n: '' })}>All sets</button></>}
          </p>
          <div className="grid tgrid">
            {filtered.slice(0, shown).map((n) => (
              <Link key={n.name} to={`/cards/${kind}/${encodeURIComponent(n.name)}`} className="card tcard">
                <CardImage key={n.imageId} card={{ id: n.imageId, name: n.name, image: n.image }} className="" links={false} />
                <h3 className="name">{n.name}</h3>
                <span className="number">{n.count} printing{n.count > 1 ? 's' : ''}{set ? ' in this set' : ''}</span>
              </Link>
            ))}
          </div>
          {shown < filtered.length && (
            <button className="more" onClick={() => update({ n: shown + PAGE_SIZE })}>Load more</button>
          )}
        </>
      )}
    </>
  )
}
