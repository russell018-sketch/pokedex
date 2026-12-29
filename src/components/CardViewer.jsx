import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCardDetails, setIdOf } from '../api.js'
import CardImage from './CardImage.jsx'

// Energy symbols (like the [W] on the card) as small colored circles
const ENERGY = {
  Grass: ['G', '#3fa34d'], Fire: ['R', '#e0442b'], Water: ['W', '#2f8de4'], Lightning: ['L', '#f2c21b'],
  Psychic: ['P', '#9b4fc2'], Fighting: ['F', '#b8662f'], Darkness: ['D', '#2f3a40'], Metal: ['M', '#8a99a6'],
  Fairy: ['Y', '#e573b0'], Dragon: ['N', '#b19a3a'], Colorless: ['C', '#cfd3d6'],
}
function Energy({ type }) {
  const [letter, color] = ENERGY[type] ?? ['?', '#999']
  return (
    <span className="energy" style={{ background: color, color: type === 'Colorless' || type === 'Lightning' ? '#222' : '#fff' }} title={type}>
      {letter}
    </span>
  )
}

function Row({ label, children }) {
  if (children == null || children === '' || children === false) return null
  return (
    <div className="cv-row">
      <span className="cv-label">{label}</span>
      <span>{children}</span>
    </div>
  )
}

const listOf = (arr) => (arr?.length ? arr.map((w) => <span key={w.type}><Energy type={w.type} />{w.value}</span>) : '—')

// Big card picture with its details beside it (like a shop's product page).
// Close with ×, Esc or by clicking the dark background.
export default function CardViewer({ card, onClose }) {
  const [info, setInfo] = useState(null)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!card) return
    setInfo(null); setError(false)
    let active = true
    getCardDetails(card.id).then((result) => { if (active) setInfo(result) }).catch(() => { if (active) setError(true) })
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      active = false
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [card, onClose, retry])

  if (!card) return null
  const c = info ?? {}
  const set = c.set ?? {}
  const total = set.cardCount?.official

  return (
    <div className="lightbox card-viewer" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="cv-title">
      <div className="cv-box" onClick={(e) => e.stopPropagation()}>
        <header className="cv-header">
          <span>Card details</span>
          <button className="lightbox-close cv-close" onClick={onClose} aria-label="Close card details">×</button>
        </header>
        <div className="cv-content">
          <div className="cv-image">
            <CardImage key={card.id} card={{ ...card, image: card.imageLarge || card.image }} fallbacks={[card.image]} className="" />
          </div>

          <div className="cv-info">
          <h2 id="cv-title">{card.name}</h2>
          <p className="cv-sub">
            <Link to={`/sets/${setIdOf(card.id)}`} onClick={onClose} className="set-link">{set.name ?? card.setName}</Link>
            {' · '}#{c.localId ?? card.number}{total ? `/${total}` : ''}
          </p>

          {error && <div className="retry-inline" role="alert"><p>Could not load this card&apos;s details.</p><button type="button" className="retry-button" onClick={() => setRetry((value) => value + 1)}>Try again</button></div>}
          {!info && !error && <p className="tcg-hint">Loading card details…</p>}

          {info && (
            <>
              <h3>Product details</h3>
              <Row label="Card number / Rarity">{c.localId}{total ? `/${total}` : ''} / {c.rarity ?? 'Not listed yet'}</Row>
              {c.category === 'Pokemon' && (
                <Row label="Type / HP / Stage">
                  {c.types?.map((t) => <Energy key={t} type={t} />)} {c.types?.join(', ')} / {c.hp ?? '—'} / {c.stage ?? '—'}
                  {c.evolveFrom ? ` (evolves from ${c.evolveFrom})` : ''}
                </Row>
              )}
              {c.category === 'Trainer' && <Row label="Card type">Trainer{c.trainerType ? ` – ${c.trainerType}` : ''}</Row>}
              {c.category === 'Energy' && <Row label="Card type">{c.energyType ? `${c.energyType} ` : ''}Energy</Row>}

              {c.abilities?.map((a) => (
                <div key={a.name} className="cv-attack">
                  <div className="cv-attack-head"><span className="cv-ability">{a.type ?? 'Ability'}</span> <strong>{a.name}</strong></div>
                  {a.effect && <p>{a.effect}</p>}
                </div>
              ))}

              {c.attacks?.map((a, i) => (
                <div key={`${a.name}-${i}`} className="cv-attack">
                  <div className="cv-attack-head">
                    <span className="cv-label">Attack {i + 1}:</span>
                    {a.cost?.map((t, j) => <Energy key={j} type={t} />)}
                    <strong>{a.name}</strong>
                    {a.damage != null && a.damage !== '' && <span className="cv-damage">{a.damage}</span>}
                  </div>
                  {a.effect && <p>{a.effect}</p>}
                </div>
              ))}

              {c.effect && <div className="cv-attack"><p>{c.effect}</p></div>}

              {c.category === 'Pokemon' && (
                <Row label="Weakness / Resistance / Retreat">
                  {listOf(c.weaknesses)} / {listOf(c.resistances)} / {c.retreat ?? 0}
                </Row>
              )}
              <Row label="Regulation mark">{c.regulationMark}</Row>
              <Row label="Artist">{c.illustrator}</Row>
              {c.description && <p className="cv-flavor">{c.description}</p>}
            </>
          )}
          </div>
        </div>
      </div>
    </div>
  )
}
