export default function RetryMessage({ children, onRetry = () => window.location.reload() }) {
  return (
    <div className="retry-message" role="alert">
      <p>{children}</p>
      <button type="button" className="retry-button" onClick={onRetry}>Try again</button>
    </div>
  )
}
