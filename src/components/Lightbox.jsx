import { useEffect } from 'react'

// Full-screen image viewer. Close with the X, by clicking outside the image, or with Esc.
export default function Lightbox({ src, alt, onClose }) {
  useEffect(() => {
    if (!src) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden' // stop the page from scrolling behind
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [src, onClose])

  if (!src) return null

  return (
    <div className="lightbox" onClick={onClose} role="dialog" aria-modal="true">
      <button className="lightbox-close" onClick={onClose} aria-label="Close">×</button>
      <img src={src} alt={alt} onClick={(e) => e.stopPropagation()} />
      {alt && <p className="lightbox-caption">{alt}</p>}
    </div>
  )
}
