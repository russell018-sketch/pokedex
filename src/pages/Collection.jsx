import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCardsByIds, setIdOf } from '../api.js'
import { useOwned, exportOwned, importOwned, loadOwned } from '../owned.js'
import CardViewer from '../components/CardViewer.jsx'
import CardImage from '../components/CardImage.jsx'

// Where to send you when you click a card's name
function cardLink(c) {
  if (c.category === 'Pokemon' && c.dexId) return `/pokemon/${c.dexId}`
  const kind =
    c.category === 'Energy' ? 'energy'
      : { Supporter: 'supporter', Item: 'item', Tool: 'tool', Stadium: 'stadium' }[c.trainerType] ?? 'other'
  return `/cards/${kind}/${encodeURIComponent(c.name)}`
}

const SORTS = {
  set: 'Group by set',
  name: 'Name A → Z',
  rarity: 'Group by rarity',
}

// "I Have It": every card you ticked, in one place
export default function Collection() {
  const [owned, toggle] = useOwned()
  const [cards, setCards] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('set')
  const [zoomed, setZoomed] = useState(null)
  const closeViewer = useCallback(() => setZoomed(null), [])

  // Load the cards that were owned when you opened the page.
  // Removing a card hides it right away; an "Undo" bar lets you bring it back.
  const [ids, setIds] = useState(() => [...owned])
  const [lastRemoved, setLastRemoved] = useState(null)
  useEffect(() => {
    if (!lastRemoved) return
    const t = setTimeout(() => setLastRemoved(null), 6000)
    return () => clearTimeout(t)
  }, [lastRemoved])
  const remove = (c) => { toggle(c.id); setLastRemoved(c); setNotice('') }

  // Backup file: download / load
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 6000)
    return () => clearTimeout(t)
  }, [notice])
  const fileInput = useRef(null)
  const download = () => {
    const n = exportOwned()
    setLastRemoved(null)
    setNotice(`Downloaded a backup of ${n} card${n === 1 ? '' : 's'}. Keep the file somewhere safe.`)
  }
  const load = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // lets you pick the same file again
    if (!file) return
    setLastRemoved(null)
    try {
      const { added, total } = await importOwned(file)
      setNotice(added ? `Added ${added} card${added === 1 ? '' : 's'} from the backup. You now have ${total}.` : 'Every card in that backup is already in your collection.')
      setCards(null)
      setIds([...loadOwned()])
    } catch (err) {
      setNotice(err.message)
    }
  }
  const undo = () => { if (lastRemoved && !owned.has(lastRemoved.id)) toggle(lastRemoved.id); setLastRemoved(null) }
  useEffect(() => {
    if (!ids.length) { setCards([]); return }
    getCardsByIds(ids)
      .then(setCards)
      .catch(() => setError('Could not load your cards right now. Try again later.'))
  }, [ids])

  const sections = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = (cards ?? [])
      .filter((c) => owned.has(c.id))
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.setName.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'name') return [{ title: '', list }]
    const key = sort === 'set' ? (c) => c.setName || 'Unknown set' : (c) => c.rarity || 'Unknown rarity'
    const map = new Map()
    for (const c of list) map.set(key(c), [...(map.get(key(c)) ?? []), c])
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([title, list]) => ({ title, list }))
  }, [cards, search, sort, owned])

  const count = (cards ?? []).filter((c) => owned.has(c.id)).length

  return (
    <section className="collection">
      <h1>I Have It</h1>
      <p className="count">
        {cards ? `${count} card${count === 1 ? '' : 's'} in your collection` : 'Loading your cards…'}
      </p>

      <div className="backup">
        <div>
          <strong>Back up your collection</strong>
          <p>Your cards are saved in this browser only. Download a backup to keep them safe or move them to another phone or computer.</p>
        </div>
        <div className="backup-actions">
          <button type="button" className="backup-btn" onClick={download} disabled={!owned.size}>Download backup</button>
          <button type="button" className="backup-btn secondary" onClick={() => fileInput.current?.click()}>Load backup</button>
          <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={load} />
        </div>
      </div>

      {error && <p className="message">{error}</p>}

      {cards && count === 0 && (
        <p className="message">
          No cards yet. Open a <Link to="/">Pokémon</Link> or a <Link to="/cards">Trainer / Energy card</Link> and
          tick <strong>"I have it"</strong>.
        </p>
      )}

      {cards && count > 0 && (
        <>
          <div className="controls">
            <input type="search" placeholder="Search your cards or sets…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="sort-select">
              {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>

          {sections.map((s) => (
            <div key={s.title || 'all'} className="tcg">
              {s.title && <h3>{s.title} ({s.list.length})</h3>}
              <div className="tcg-grid">
                {s.list.map((c) => (
                  <div key={c.id} className="tcg-card is-owned">
                    <CardImage card={c} onClick={() => setZoomed(c)} />
                    <Link to={cardLink(c)} className="tcg-name">{c.name}</Link>
                    <span className="tcg-set"><Link to={`/sets/${setIdOf(c.id)}`} className="set-link">{c.setName}</Link> · {c.number}{c.setTotal ? `/${c.setTotal}` : ''}</span>
                    <span className="tcg-set">{c.rarity}</span>
                    <button type="button" className="own-btn remove-btn" onClick={() => remove(c)} aria-label={`Remove ${c.name} from your collection`}>Remove</button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </>
      )}

      <CardViewer card={zoomed} onClose={closeViewer} />
      {notice && !lastRemoved && <div className="toast" role="status">{notice}</div>}
      {lastRemoved && (
        <div className="toast" role="status">
          Removed <strong>{lastRemoved.name}</strong> from your collection.
          <button type="button" onClick={undo}>Undo</button>
        </div>
      )}
    </section>
  )
}
