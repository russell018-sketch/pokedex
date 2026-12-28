import { useState } from 'react'
import { clearTcgDexCache } from '../api.js'

export default function RefreshCardDataButton() {
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const refresh = async () => {
    setRefreshing(true)
    setError('')
    try {
      await clearTcgDexCache()
      window.location.reload()
    } catch {
      setError('Could not clear cached card data. Please reload the page and try again.')
      setRefreshing(false)
    }
  }

  return (
    <span className="refresh-card-data">
      <button type="button" onClick={refresh} disabled={refreshing}>
        {refreshing ? 'Refreshing card data…' : 'Refresh card data'}
      </button>
      {error && <span role="alert">{error}</span>}
    </span>
  )
}
