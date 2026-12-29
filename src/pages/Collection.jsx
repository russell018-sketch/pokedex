import { useEffect, useState } from 'react'
import { getCardsByIds, setIdOf } from '../api.js'
import { useOwned } from '../owned.js'
import DigitalBinder from '../components/DigitalBinder.jsx'
import { totalOwnedCopies } from '../ownedData.js'
import { exportAllData, importAllData } from '../fullBackup.js'
import RetryMessage from '../components/RetryMessage.jsx'
import IllustrationRareBinder from '../components/IllustrationRareBinder.jsx'
import { loadMasterSetView } from '../masterSetSelections.js'

export default function Collection() {
  const [owned] = useOwned()
  const [cards, setCards] = useState([])
  const [error, setError] = useState('')
  const [backupMessage, setBackupMessage] = useState('')
  const [masterSetOpen, setMasterSetOpen] = useState(() => loadMasterSetView().opened)
  const [digitalBinderOpen, setDigitalBinderOpen] = useState(false)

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

  const handleImport = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const result = await importAllData(file)
      setBackupMessage(`Backup merged: ${result.uniqueCards} owned cards, ${result.wishlistEntries} wishlist entries, ${result.decks} decks, and ${result.masterSetChoices} Master Set choices.`)
    } catch (cause) {
      setBackupMessage(cause.message || 'Could not import that backup.')
    }
  }

  return (
    <section className="collection">
      <h1>I Have It</h1>
      <p className="count">
        {owned.size} unique card{owned.size === 1 ? '' : 's'} · {copies} total cop{copies === 1 ? 'y' : 'ies'} across {setCount} set{setCount === 1 ? '' : 's'}
      </p>
      <div className="backup-controls">
        <button type="button" onClick={() => { exportAllData(); setBackupMessage('Exported owned cards, wishlist, decks, and Master Set choices.') }}>
          Export all data
        </button>
        <label className="backup-file-button">
          Import full backup
          <input type="file" accept="application/json,.json" onChange={handleImport} />
        </label>
        <span>Includes your collection, wishlist, decks, and Master Set card choices.</span>
      </div>
      {backupMessage && <p className="backup-message" role="status">{backupMessage}</p>}
      {error && <RetryMessage>{error}</RetryMessage>}
      {!digitalBinderOpen && <IllustrationRareBinder onOpenChange={setMasterSetOpen} />}
      {!masterSetOpen && <DigitalBinder cards={cards} onOpenChange={setDigitalBinderOpen} />}
    </section>
  )
}
