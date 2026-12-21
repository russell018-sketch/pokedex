import { useEffect, useState } from 'react'
import { getCardsByIds, setIdOf } from '../api.js'
import { useOwned } from '../owned.js'
import DigitalBinder from '../components/DigitalBinder.jsx'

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
    getCardsByIds([...owned])
      .then((result) => { if (active) setCards(result) })
      .catch(() => { if (active) setError('Could not load your collection right now. Try again later.') })
    return () => { active = false }
  }, [owned])

  const setCount = new Set([...owned].map(setIdOf)).size

  return (
    <section className="collection">
      <h1>I Have It</h1>
      <p className="count">
        {owned.size} card{owned.size === 1 ? '' : 's'} across {setCount} set{setCount === 1 ? '' : 's'}
      </p>
      {error && <p className="message">{error}</p>}
      <DigitalBinder cards={cards} />
    </section>
  )
}