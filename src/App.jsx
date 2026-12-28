import { useEffect, useLayoutEffect, useState } from 'react'
import { Routes, Route, Link, NavLink, useLocation } from 'react-router-dom'
import Pokedex from './pages/Pokedex.jsx'
import Legendary from './pages/Legendary.jsx'
import PokemonDetail from './pages/PokemonDetail.jsx'
import Cards from './pages/Cards.jsx'
import CardDetail from './pages/CardDetail.jsx'
import BackToTop from './components/BackToTop.jsx'
import Collection from './pages/Collection.jsx'
import Sets from './pages/Sets.jsx'
import SetDetail from './pages/SetDetail.jsx'
import Missing from './pages/Missing.jsx'
import NotFound from './pages/NotFound.jsx'
import DeckBuilder from './pages/DeckBuilder.jsx'
import Wishlist from './pages/Wishlist.jsx'
import { useOwned } from './owned.js'
import RefreshCardDataButton from './components/RefreshCardDataButton.jsx'

const THEME_KEY = 'master-set-theme'

function savedTheme() {
  try {
    const theme = localStorage.getItem(THEME_KEY)
    if (theme === 'light' || theme === 'dark') return theme
  } catch { /* storage may be unavailable */ }
  return null
}

function preferredTheme() {
  return savedTheme() ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
}

export default function App() {
  const [owned] = useOwned()
  const [theme, setTheme] = useState(preferredTheme)
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => { setMenuOpen(false) }, [pathname])

  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try { localStorage.setItem(THEME_KEY, next) } catch { /* storage may be unavailable */ }
  }

  return (
    <>
      <header className="header">
        <Link to="/" className="logo">Master Set Tracker</Link>
        <div className="header-actions">
          <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
          </button>
          <button type="button" className="menu-toggle" aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
        <nav id="main-navigation" className={`nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation" onClick={(event) => { if (event.target.closest('a')) setMenuOpen(false) }}>
          <NavLink to="/" end>Pokémon</NavLink>
          <NavLink to="/legendary">Legendary</NavLink>
          <NavLink to="/cards">Trainers &amp; Energy</NavLink>
          <NavLink to="/sets">Sets</NavLink>
          <NavLink to="/decks">Deck Builder</NavLink>
          <NavLink to="/wishlist">Wishlist</NavLink>
          <NavLink to="/collection">
            I Have It {owned.size > 0 && <span className="nav-count">{owned.size}</span>}
          </NavLink>
        </nav>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<Pokedex />} />
          <Route path="/legendary" element={<Legendary />} />
          <Route path="/pokemon/:name" element={<PokemonDetail />} />
          <Route path="/cards" element={<Cards />} />
          <Route path="/cards/:kind/:name" element={<CardDetail />} />
          <Route path="/collection" element={<Collection />} />
          <Route path="/sets" element={<Sets />} />
          <Route path="/sets/:setId" element={<SetDetail />} />
          <Route path="/decks" element={<DeckBuilder />} />
          <Route path="/wishlist" element={<Wishlist />} />
          {import.meta.env.DEV && <Route path="/missing" element={<Missing />} />}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <BackToTop />

      <footer className="footer">
        <p>
          Pokémon data from <a href="https://pokeapi.co" target="_blank" rel="noopener noreferrer">PokéAPI</a> ·
          Card data from <a href="https://tcgdex.dev" target="_blank" rel="noopener noreferrer">TCGdex</a> ·
          Some card photos are from my own collection.
        </p>
        <p>Card data looks out of date? <RefreshCardDataButton /></p>
        <p>
          A fan project. Not affiliated with, endorsed or sponsored by Nintendo, Game Freak, Creatures or
          The Pokémon Company. Pokémon and all card images are © their respective owners.
        </p>
      </footer>
    </>
  )
}
