import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
import { getSet, getSetCardVariants, getSetRarities, SET_GROUPS } from '../api.js'
import CardImage from '../components/CardImage.jsx'
import SetLogo from '../components/SetLogo.jsx'
import { useOwned } from '../owned.js'
import CardViewer from '../components/CardViewer.jsx'
import OwnedButton from '../components/OwnedButton.jsx'
import WishlistButton from '../components/WishlistButton.jsx'
import useListParams from '../hooks/useListParams.js'
import RetryMessage from '../components/RetryMessage.jsx'

const variantText = (value) => String(value ?? '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())

function variantLabel(variant) {
  const type = String(variant.type ?? 'normal').toLowerCase()
  const stamps = (Array.isArray(variant.stamp) ? variant.stamp : variant.stamp ? [variant.stamp] : [])
  const foil = String(variant.foil ?? '').toLowerCase()
  const patternNames = {
    masterball: 'Master Ball', pokeball: 'Poké Ball', greatball: 'Great Ball', ultraball: 'Ultra Ball',
    cosmos: 'Cosmos', galaxy: 'Galaxy', starlight: 'Starlight', mirror: 'Mirror', 'cracked-ice': 'Cracked Ice',
  }
  if (stamps.some((stamp) => /symbol|set[- ]?(logo|icon)/i.test(stamp)) || String(variant.subtype ?? '').toLowerCase() === 'symbol') return 'Symbol Holo'
  const finish = ({
    reverse: 'Reverse Holo', holo: 'Holo Foil', normal: 'Normal', firstedition: 'First Edition',
    wpromo: 'W Promo', prerelease: 'Pre-release', jumbo: 'Jumbo',
  })[type] ?? variantText(variant.type)
  const pattern = patternNames[foil] ?? (foil ? variantText(foil) : '')
  const stamp = stamps.map(variantText).join(' ')
  if (pattern === 'Master Ball') return `Master Ball ${finish}`
  if (pattern === 'Poké Ball' || pattern === 'Great Ball' || pattern === 'Ultra Ball') return `${pattern} ${finish}`
  if (pattern) return `${finish} · ${pattern}`
  if (stamp) return `${stamp} · ${finish}`
  return finish
}

function variantKey(variant) {
  return [variant.type ?? 'normal', variant.subtype ?? '', ...(Array.isArray(variant.stamp) ? [...variant.stamp].sort() : [variant.stamp ?? '']), variant.foil ?? '', variant.size ?? '']
    .join('|').toLowerCase().replace(/[^a-z0-9|]+/g, '-')
}

// Every card in one set, in number order, with rarity badges and your progress
export default function SetDetail() {
  const { setId } = useParams()
  // key: a fresh page (and fresh scroll memory) for every set
  return <SetPage key={setId} setId={setId} />
}

function SetPage({ setId }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [set, setSet] = useState(null)
  const [variantMap, setVariantMap] = useState(null)
  const [variantsLoading, setVariantsLoading] = useState(true)
  const [rarities, setRarities] = useState(null)
  const [error, setError] = useState('')
  const [owned, , addOwned, removeOwned] = useOwned()
  const [zoomed, setZoomed] = useState(null)
  const closeViewer = useCallback(() => setZoomed(null), [])

  // Filter, search and scroll position are remembered, so a refresh or coming back keeps your place
  const [params, update] = useListParams(`set-scroll:${setId}`, !!set && !!rarities)
  const filter = params.get('r') ?? 'ALL' // 'ALL' or a rarity group key
  const typeFilter = params.get('type') ?? 'ALL'
  const search = params.get('q') ?? ''
  const setFilter = (f) => update({ r: f === 'ALL' ? '' : f })
  const setTypeFilter = (type) => update({ type: type === 'ALL' ? '' : type })
  const setSearch = (q) => update({ q })

  useEffect(() => {
    let active = true
    setVariantsLoading(true)
    getSet(setId)
      .then((result) => { if (active) setSet(result) })
      .catch(() => { if (active) setError('Could not load this set. Try again later.') })
    getSetCardVariants(setId, (progress) => { if (active) setVariantMap(progress) })
      .then((result) => { if (active) setVariantMap(result) })
      .catch(() => { if (active) setVariantMap(new Map()) })
      .finally(() => { if (active) setVariantsLoading(false) })
    getSetRarities(setId).then((result) => { if (active) setRarities(result) }).catch(() => { if (active) setRarities(new Map()) })
    return () => { active = false }
  }, [setId])

  const cards = useMemo(
    () => (set?.cards ?? []).flatMap((c) => {
      const details = variantMap?.get(c.id)
      const variants = details?.variants ?? [{ type: 'normal' }]
      const unique = [...new Map(variants.map((variant) => [variantKey(variant), variant])).values()]
      return unique.map((variant) => {
        const key = variantKey(variant)
        const isNormal = String(variant.type ?? 'normal').toLowerCase() === 'normal' && !variant.foil && !variant.stamp
        return {
          ...c,
          entryId: isNormal ? c.id : `${c.id}::variant:${key}`,
          variantLabel: variantLabel(variant),
          group: rarities?.get(c.id) ?? 'OTHER',
          category: details?.category ?? null,
          searchText: details?.searchText ?? c.name.toLowerCase(),
        }
      })
    }),
    [set, rarities, variantMap]
  )
  const groups = SET_GROUPS.map((g) => ({ ...g, count: cards.filter((c) => c.group === g.key).length }))

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    const numericQuery = q.replace(/^#/, '')
    const normalizedNumber = /^\d+$/.test(numericQuery) ? String(Number(numericQuery)) : null
    return cards.filter((c) => {
      const numberMatches = normalizedNumber !== null
        ? /^\d+$/.test(c.number) && String(Number(c.number)) === normalizedNumber
        : c.number.toLowerCase().includes(q)
      const searchMatches = !q || (normalizedNumber !== null ? numberMatches : c.searchText.includes(q) || numberMatches)
      return searchMatches &&
      (filter === 'ALL' || c.group === filter) &&
      (typeFilter === 'ALL' || c.category === typeFilter)
    })
  }, [cards, search, filter, typeFilter])

  if (error) return <><RetryMessage>{error}</RetryMessage><p className="message"><Link to="/sets">Back to sets</Link></p></>
  if (!set) return <p className="message">Loading set…</p>

  const have = cards.filter((c) => owned.has(c.id)).length
  const pct = cards.length ? Math.round((have / cards.length) * 100) : 0
  const official = set.cardCount?.official
  const groupShort = (key) => (key === 'OTHER' ? 'Rarity not listed yet' : SET_GROUPS.find((g) => g.key === key)?.short)

  return (
    <article className="detail set-detail">
      <Link
        to="/sets"
        className="back"
        onClick={(e) => { if (location.key !== 'default') { e.preventDefault(); navigate(-1) } }}
      >
        ← Back to sets
      </Link>

      <div className="set-head">
        <SetLogo set={set} className="set-head-logo" />
        <div>
          <h1>{set.name}</h1>
          <p className="set-meta">
            {set.serie?.name}{set.releaseDate ? ` · Released ${set.releaseDate}` : ''} · {set.cards.length} cards · {cards.length} collectible versions
            {official && set.cards.length > official ? ` (${official} + ${set.cards.length - official} secret)` : ''}
          </p>
        </div>
      </div>

      <div className="progress">
        <div className="progress-bar"><div style={{ width: `${pct}%` }} /></div>
        <span>You have <strong>{have}</strong> / {cards.length} ({pct}%){have === cards.length && cards.length > 0 ? ' — master set complete! 🎉' : ''}</span>
      </div>

      <div className="controls">
        <input type="search" placeholder="Search name, number, attack, or ability…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="tcg-badges">
        <button className={`badge all ${filter === 'ALL' ? 'active' : ''}`} onClick={() => setFilter('ALL')}>All ({cards.length})</button>
        {rarities && groups.filter((g) => g.count).map((g) => (
          <button key={g.key} className={`badge yes ${filter === g.key ? 'active' : ''}`} title={g.title}
            onClick={() => setFilter(filter === g.key ? 'ALL' : g.key)}>
            {g.short} ({g.count})
          </button>
        ))}
      </div>
      <div className="tcg-filter-row" role="group" aria-label="Filter set cards by type">
        <span>Card type</span>
        {[
          { key: 'ALL', label: 'All types' },
          { key: 'Pokemon', label: 'Pokémon' },
          { key: 'Trainer', label: 'Trainer' },
          { key: 'Energy', label: 'Energy' },
        ].map((type) => {
          const count = type.key === 'ALL' ? cards.length : cards.filter((card) => card.category === type.key).length
          return <button key={type.key} type="button" className={`badge ${typeFilter === type.key ? 'active' : ''}`} onClick={() => setTypeFilter(type.key)} disabled={type.key !== 'ALL' && !variantsLoading && count === 0}>{type.label} ({count})</button>
        })}
      </div>
      {!rarities && <p className="tcg-hint">Loading rarities…</p>}
      {variantsLoading && <p className="tcg-hint">Loading card types, attacks, abilities, and foil variants…</p>}

      <div className="tcg-grid">
        {shown.map((c) => (
          <div key={c.entryId} className={`tcg-card ${owned.has(c.entryId) ? 'is-owned' : ''}`}>
            <CardImage card={c} onClick={() => setZoomed(c)} />
            <button type="button" className="tcg-name name-btn" onClick={() => setZoomed(c)} title="Show card details">{c.name}</button>
            <span className="tcg-variant">{c.variantLabel}</span>
            <span className="tcg-set">
              #{c.number}{official ? `/${official}` : ''}{groupShort(c.group) ? ` · ${groupShort(c.group)}` : ''}
            </span>
            <OwnedButton count={owned.get(c.entryId) ?? 0} onAdd={() => addOwned(c.entryId)} onRemove={() => removeOwned(c.entryId)} />
            <WishlistButton card={c} />
          </div>
        ))}
      </div>
      {!shown.length && <p className="message">No cards match.</p>}

      <CardViewer card={zoomed} onClose={closeViewer} />
    </article>
  )
}
