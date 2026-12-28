export function createBackup(app, key, value) {
  return { app, version: 1, savedAt: new Date().toISOString(), [key]: value }
}

export function parseBackup(text, app, key) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That file is not a valid JSON backup.')
  }
  if (!data || data.app !== app || data.version !== 1 || !Array.isArray(data[key])) {
    throw new Error('That file is not a compatible backup for this data.')
  }
  return data[key]
}

export function downloadBackup(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function datedFilename(prefix) {
  return `${prefix}-${new Date().toISOString().slice(0, 10)}.json`
}
