import { useState } from 'react'
import { backupImage } from '../api.js'

// pokemontcg.io answers unknown pictures with a 640x892 "card back" placeholder
// instead of an error, so we treat that size as "no picture".
const isPlaceholder = (img) => img.src.includes('images.pokemontcg.io') && img.naturalWidth === 640 && img.naturalHeight === 892

// Links to see a card somewhere else when we have no picture of it
function lookupLinks(card) {
  const q = [card.name, card.setName, card.number].filter(Boolean).join(' ')
  return [
    { label: 'See it on TCGplayer', url: `https://www.tcgplayer.com/search/pokemon/product?q=${encodeURIComponent(q)}` },
    { label: 'Google Images', url: `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${q} pokemon card`)}` },
  ]
}

// Card picture: TCGdex first, then the pokemontcg.io backup, then a "No picture yet" box
// with links to see the card elsewhere. Pass links={false} when the box sits inside another link.
export default function CardImage({ card, onClick, className = 'zoomable', onResult, links = true, fallbacks = [] }) {
  const [sourceIndex, setSourceIndex] = useState(0)
  const [missing, setMissing] = useState(false)
  const [retryToken, setRetryToken] = useState(0)
  const sources = [...new Set([card.image, ...fallbacks, backupImage(card.id)].filter(Boolean))]
  const source = sources[sourceIndex] ?? sources[0]
  const src = retryToken ? `${source}${source.includes('?') ? '&' : '?'}image-retry=${retryToken}` : source

  if (missing) {
    return (
      <div className="tcg-noimg">
        <span>Card image unavailable</span>
        <button
          type="button"
          className="image-retry"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            setSourceIndex(0)
            setRetryToken(Date.now())
            setMissing(false)
          }}
        >
          Retry image
        </button>
        {links && lookupLinks(card).map((l) => (
          <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer" className="lookup-link">
            {l.label} ↗
          </a>
        ))}
        {/* card ID for adding your own picture: only shown on your computer, not on the live site */}
        {import.meta.env.DEV && (
          <code title="To add your own picture, save it in src/card-pictures/ with this name">{card.id}</code>
        )}
      </div>
    )
  }

  const giveUp = () => { setMissing(true); onResult?.(card.id, false) }
  const tryNext = () => {
    if (sourceIndex + 1 < sources.length) setSourceIndex((index) => index + 1)
    else giveUp()
  }

  return (
    <img
      src={src}
      alt={`${card.name} ${card.setName ?? ''} ${card.number ?? ''}`}
      loading={onClick ? 'lazy' : 'eager'}
      className={className}
      title={onClick ? 'Click to enlarge' : undefined}
      onClick={onClick}
      onError={tryNext}
      onLoad={(e) => { if (isPlaceholder(e.currentTarget)) giveUp(); else onResult?.(card.id, true) }}
    />
  )
}

export { isPlaceholder }
