// Big tap-friendly toggle for "I have it"
export default function OwnedButton({ owned, onToggle }) {
  return (
    <button
      type="button"
      className={`own-btn ${owned ? 'on' : ''}`}
      aria-pressed={owned}
      onClick={onToggle}
    >
      {owned ? '✓ I have it' : '+ I have it'}
    </button>
  )
}
