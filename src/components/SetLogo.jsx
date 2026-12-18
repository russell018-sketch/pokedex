import { useState } from 'react'
import { assetUrl } from '../api.js'
import { isPlaceholder } from './CardImage.jsx'

// Set logo: TCGdex first, then pokemontcg.io, otherwise null (caller shows the name instead)
const ptcgLogo = (id) => `https://images.pokemontcg.io/${id.replace('12.5', '12pt5').replace('.', '')}/logo.png`

export default function SetLogo({ set, className, fallback = null }) {
  const sources = [set.logo && assetUrl(set.logo), ptcgLogo(set.id)].filter(Boolean)
  const [i, setI] = useState(0)
  if (i >= sources.length) return fallback
  return (
    <img
      src={sources[i]}
      alt={set.name}
      className={className}
      loading="lazy"
      onError={() => setI(i + 1)}
      onLoad={(e) => { if (isPlaceholder(e.currentTarget)) setI(i + 1) }}
    />
  )
}
