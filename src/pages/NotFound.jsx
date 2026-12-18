import { Link } from 'react-router-dom'

// Shown for any address that doesn't exist
export default function NotFound() {
  return (
    <section className="not-found">
      <h1>Page not found</h1>
      <p>This page doesn't exist. It may have moved, or the link has a typo.</p>
      <p className="not-found-links">
        <Link to="/">Browse Pokémon</Link>
        <Link to="/sets">Browse sets</Link>
      </p>
    </section>
  )
}
