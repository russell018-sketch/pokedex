import { useEffect, useMemo, useState } from 'react'
import useListParams from '../hooks/useListParams.js'
import { getAllPokemon, getTypes, getPokemonOfType } from '../api.js'
import PokemonCard from '../components/PokemonCard.jsx'
import RetryMessage from '../components/RetryMessage.jsx'

const PAGE_SIZE = 60
const SORTS = {
  'num-asc': { label: 'Lowest number first (#0001 →)', fn: (a, b) => a.id - b.id },
  'num-desc': { label: 'Highest number first (#1025 →)', fn: (a, b) => b.id - a.id },
  'name-asc': { label: 'Name A → Z', fn: (a, b) => a.name.localeCompare(b.name) },
  'name-desc': { label: 'Name Z → A', fn: (a, b) => b.name.localeCompare(a.name) },
}

export default function Pokedex() {
  const [all, setAll] = useState([])
  const [types, setTypes] = useState([])
  const [typeSet, setTypeSet] = useState(null)
  const [error, setError] = useState('')
  const [params, update] = useListParams('pokedex-scroll', all.length > 0)
  const search = params.get('q') ?? ''
  const type = params.get('type') ?? ''
  const shown = Number(params.get('n')) || PAGE_SIZE
  const sort = SORTS[params.get('sort')] ? params.get('sort') : 'num-asc'

  useEffect(() => {
    Promise.all([getAllPokemon(), getTypes()])
      .then(([list, t]) => { setAll(list); setTypes(t) })
      .catch(() => setError('Could not load Pokémon. Check your internet and try again.'))
  }, [])

  useEffect(() => {
    if (!type) { setTypeSet(null); return }
    getPokemonOfType(type).then(setTypeSet)
  }, [type])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return all.filter((p) =>
      (!q || p.name.includes(q) || String(p.id) === q) &&
      (!typeSet || typeSet.has(p.name))
    ).sort(SORTS[sort].fn)
  }, [all, search, typeSet, sort])

  if (error) return <RetryMessage>{error}</RetryMessage>
  if (!all.length) return <p className="message">Loading Pokémon…</p>

  return (
    <>
      <div className="controls">
        <input
          type="search"
          placeholder="Search by name or number…"
          value={search}
          onChange={(e) => update({ q: e.target.value, n: '' })}
        />
        <select value={type} onChange={(e) => update({ type: e.target.value, n: '' })}>
          <option value="">All types</option>
          {types.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={sort} onChange={(e) => update({ sort: e.target.value === 'num-asc' ? '' : e.target.value, n: '' })} className="sort-select">
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      <p className="count">{filtered.length} Pokémon</p>

      <div className="grid">
        {filtered.slice(0, shown).map((p) => <PokemonCard key={p.id} pokemon={p} />)}
      </div>

      {shown < filtered.length && (
        <button className="more" onClick={() => update({ n: shown + PAGE_SIZE })}>
          Load more
        </button>
      )}
    </>
  )
}
