import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
import { getPokemon, getSpecies, spriteUrl, getAllPokemon } from '../api.js'
import ArtRares from '../components/ArtRares.jsx'
import Lightbox from '../components/Lightbox.jsx'
import RetryMessage from '../components/RetryMessage.jsx'

export default function PokemonDetail() {
  const { name } = useParams()
  const [poke, setPoke] = useState(null)
  const [flavor, setFlavor] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [name])
  const [zoom, setZoom] = useState(false)
  const [all, setAll] = useState([])

  useEffect(() => { getAllPokemon().then(setAll).catch(() => {}) }, [])

  useEffect(() => {
    setPoke(null); setError('')
    getPokemon(name)
      .then((p) => {
        setPoke(p)
        return getSpecies(p.species.name)
      })
      .then((s) => {
        const entry = s.flavor_text_entries.find((e) => e.language.name === 'en')
        setFlavor(entry ? entry.flavor_text.replace(/[\n\f]/g, ' ') : '')
      })
      .catch(() => setError('Pokémon not found.'))
  }, [name])

  // Previous / next Pokémon by National Pokédex number
  const dex = poke ? Number(poke.species.url.split('/').filter(Boolean).pop()) : null
  const prev = all.find((p) => p.id === dex - 1)
  const next = all.find((p) => p.id === dex + 1)
  // replace: going through Pokémon doesn't fill the Back button, so "Back to list" still returns to the list
  const go = (p) => p && navigate(`/pokemon/${p.name}`, { replace: true, state: location.state })

  // Left / right arrow keys also move between Pokémon
  useEffect(() => {
    const onKey = (e) => {
      if (zoom || e.target.closest?.('input, textarea, select') || document.querySelector('.lightbox')) return
      if (e.key === 'ArrowLeft' && prev) go(prev)
      if (e.key === 'ArrowRight' && next) go(next)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (error) return <><RetryMessage>{error}</RetryMessage><p className="message"><Link to="/">Back to Pokédex</Link></p></>
  if (!poke) return <p className="message">Loading…</p>

  return (
    <article className="detail">
      <Link
        to="/"
        className="back"
        onClick={(e) => {
          // Came from the list? Go back in history so the list keeps its place.
          if (location.key !== 'default') { e.preventDefault(); navigate(-1) }
        }}
      >
        ← Back to list
      </Link>

      <nav className="dex-nav" aria-label="Previous and next Pokémon">
        {prev ? (
          <button type="button" className="dex-step" onClick={() => go(prev)} title="Previous (← key)">
            <span aria-hidden="true">←</span>
            <img src={spriteUrl(prev.id)} alt="" width="40" height="40" />
            <span><small>#{String(prev.id).padStart(4, '0')}</small> {prev.name.replace('-', ' ')}</span>
          </button>
        ) : <span />}
        {next && (
          <button type="button" className="dex-step next" onClick={() => go(next)} title="Next (→ key)">
            <span><small>#{String(next.id).padStart(4, '0')}</small> {next.name.replace('-', ' ')}</span>
            <img src={spriteUrl(next.id)} alt="" width="40" height="40" />
            <span aria-hidden="true">→</span>
          </button>
        )}
      </nav>
      <div className="detail-top">
        <img src={spriteUrl(poke.id)} alt={poke.name} width="240" height="240" className="zoomable" onClick={() => setZoom(true)} title="Click to enlarge" />
        <div>
          <span className="number">#{String(poke.id).padStart(4, '0')}</span>
          <h1 className="name">{poke.name}</h1>
          <div className="types">
            {poke.types.map((t) => (
              <span key={t.type.name} className={`type type-${t.type.name}`}>{t.type.name}</span>
            ))}
          </div>
          {flavor && <p className="flavor">{flavor}</p>}
          <p>Height: {poke.height / 10} m · Weight: {poke.weight / 10} kg</p>
          <p>Abilities: {poke.abilities.map((a) => a.ability.name).join(', ')}</p>
        </div>
      </div>

      <h2>Base stats</h2>
      <div className="stats">
        {poke.stats.map((s) => (
          <div key={s.stat.name} className="stat">
            <span className="stat-name">{s.stat.name}</span>
            <span className="stat-value">{s.base_stat}</span>
            <div className="bar"><div style={{ width: `${Math.min(100, s.base_stat / 2)}%` }} /></div>
          </div>
        ))}
      </div>

      <ArtRares dexNumber={poke.species.url.split('/').filter(Boolean).pop()} />

      <Lightbox src={zoom ? spriteUrl(poke.id) : null} alt={poke.name} onClose={() => setZoom(false)} />
    </article>
  )
}
