import { useEffect, useState } from 'react'
import { getCardsByIds, setIdOf } from '../api.js'
import { useOwned } from '../owned.js'
import DigitalBinder from '../components/DigitalBinder.jsx'
import { totalOwnedCopies } from '../ownedData.js'

export default function Collection() {
  const [owned] = useOwned()
  const [cards, setCards] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    if (!owned.size) {
      setCards([])
      return () => { active = false }
    }
    getCardsByIds([...owned.keys()])
      .then((result) => { if (active) setCards(result) })
      .catch(() => { if (active) setError('Could not load your collection right now. Try again later.') })
    return () => { active = false }
  }, [owned])

  const setCount = new Set([...owned.keys()].map(setIdOf)).size
  const copies = totalOwnedCopies(owned)

  return (
    <section className="collection">
      <h1>I Have It</h1>
      <p className="count">
        {owned.size} unique card{owned.size === 1 ? '' : 's'} · {copies} total cop{copies === 1 ? 'y' : 'ies'} across {setCount} set{setCount === 1 ? '' : 's'}
      </p>
      {error && <p className="message">{error}</p>}
      <DigitalBinder cards={cards} />
    </section>
  )
}
