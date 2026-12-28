// Copy counter for one card printing.
export default function OwnedButton({ count = 0, onAdd, onRemove }) {
  return (
    <div className={`own-counter ${count > 0 ? 'on' : ''}`}>
      <button type="button" className="own-count-change" onClick={onRemove} disabled={count === 0} aria-label="Remove one copy">−</button>
      <span aria-live="polite">{count > 0 ? `${count} owned` : 'Not owned'}</span>
      <button type="button" className="own-count-change" onClick={onAdd} aria-label="Add one copy">+</button>
    </div>
  )
}
