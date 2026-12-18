import { Link } from 'react-router-dom'
import { spriteUrl } from '../api.js'

export default function PokemonCard({ pokemon }) {
  const { id, name } = pokemon
  return (
    <Link to={`/pokemon/${name}`} className="card">
      <img src={spriteUrl(id)} alt={name} loading="lazy" width="120" height="120" />
      <span className="number">#{String(id).padStart(4, '0')}</span>
      <h3 className="name">{name.replace('-', ' ')}</h3>
    </Link>
  )
}
