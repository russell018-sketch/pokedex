import { useEffect, useMemo, useState } from 'react'
import { getAllPokemon } from '../api.js'
import PokemonCard from '../components/PokemonCard.jsx'
import RetryMessage from '../components/RetryMessage.jsx'

const LEGENDARY_IDS = [
  144, 145, 146, 150,
  243, 244, 245, 249, 250,
  377, 378, 379, 380, 381, 382, 383, 384,
  480, 481, 482, 483, 484, 485, 486, 487, 488,
  638, 639, 640, 641, 642, 643, 644, 645, 646,
  716, 717, 718,
  772, 773, 785, 786, 787, 788, 789, 790, 791, 792,
  800,
  888, 889, 890, 891, 892, 894, 895, 896, 897, 898,
  905,
  1001, 1002, 1003, 1004, 1007, 1008, 1014, 1015, 1016, 1017, 1024
]

export default function Legendary() {
  const [all, setAll] = useState([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    getAllPokemon()
      .then(setAll)
      .catch(() => {
        setError('Could not load Legendary Pokémon. Please try again.')
      })
  }, [])

  const legendary = useMemo(() => {
    const q = search.trim().toLowerCase()

    return all
      .filter(p => LEGENDARY_IDS.includes(p.id))
      .filter(p => !q || p.name.toLowerCase().includes(q) || String(p.id) === q)
  }, [all, search])

  if (error) {
    return <RetryMessage>{error}</RetryMessage>
  }

  if (!all.length) {
    return <p className="message">Loading Legendary Pokémon...</p>
  }

  return (
    <section>
      <h1>Legendary Pokémon</h1>

      <p className="count">
        Explore {legendary.length} Legendary Pokémon.
      </p>

      <div className="controls">
        <input
          type="search"
          placeholder="Search Legendary Pokémon..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="grid">
        {legendary.map(p => (
          <PokemonCard key={p.id} pokemon={p} />
        ))}
      </div>

      {!legendary.length && (
        <p className="message">
          No Legendary Pokémon found.
        </p>
      )}
    </section>
  )
}
