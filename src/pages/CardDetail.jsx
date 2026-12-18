import { useEffect } from 'react'
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
import { CARD_KINDS, TRAINER_GROUPS, getPrintings } from '../api.js'
import ArtRares from '../components/ArtRares.jsx'

// All printings of one Supporter / Item / Tool / Stadium / Energy card
export default function CardDetail() {
  const { kind, name } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [name])

  if (!CARD_KINDS[kind]) return <p className="message">Unknown card type. <Link to="/cards">Back</Link></p>

  return (
    <article className="detail">
      <Link
        to={`/cards?kind=${kind}`}
        className="back"
        onClick={(e) => {
          if (location.key !== 'default') { e.preventDefault(); navigate(-1) }
        }}
      >
        ← Back to {CARD_KINDS[kind].label.toLowerCase()}
      </Link>
      <h1>{name}</h1>
      <p className="kind-label">{CARD_KINDS[kind].one}</p>

      <ArtRares
        loadKey={`${kind}/${name}`}
        loader={() => getPrintings(kind, name)}
        groups={TRAINER_GROUPS}
        title="All printings"
        emptyText="No printings found for this card."
      />
    </article>
  )
}
