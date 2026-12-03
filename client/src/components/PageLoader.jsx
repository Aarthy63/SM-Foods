/**
 * Branded loading state — tandoor ring, steam, shimmer bar.
 * @param {{ message?: string, variant?: 'app' | 'inline' }} props
 */
export default function PageLoader({ message = 'Loading…', variant = 'inline' }) {
  const app = variant === 'app'

  return (
    <div
      className={app ? 'page-loader page-loader--app page-status' : 'page-loader page-status'}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="page-loader__stage" aria-hidden="true">
        <span className="page-loader__ring" />
        <span className="page-loader__ring page-loader__ring--inner" />
        <img className="page-loader__logo" src="/logo.webp" alt="" width={app ? 64 : 52} height={app ? 64 : 52} />
        <div className="page-loader__steam">
          <span />
          <span />
          <span />
        </div>
      </div>
      <p className="page-loader__text">
        {message}
        <span className="page-loader__dots">
          <span />
          <span />
          <span />
        </span>
      </p>
      <div className="page-loader__bar">
        <span className="page-loader__bar-fill" />
      </div>
    </div>
  )
}