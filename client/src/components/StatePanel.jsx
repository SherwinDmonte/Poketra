import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function EmptyState({ title = 'Nothing here yet', message, icon: Icon = Inbox, action }) {
  return (
    <div className="glass-panel flex min-h-64 flex-col items-center justify-center rounded-3xl px-6 py-12 text-center">
      <div className="mb-4 rounded-2xl border border-white/8 bg-white/5 p-4 text-cyan">
        <Icon size={30} aria-hidden="true" />
      </div>
      <h2 className="font-display text-lg font-bold">{title}</h2>
      {message && <p className="mt-2 max-w-md text-sm text-text-muted">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Connection disrupted', message, onRetry }) {
  return (
    <div
      className="glass-panel flex min-h-64 flex-col items-center justify-center rounded-3xl border-ember/20 px-6 py-12 text-center"
      role="alert"
    >
      <div className="mb-4 rounded-2xl border border-ember/20 bg-ember/10 p-4 text-ember">
        <AlertTriangle size={30} aria-hidden="true" />
      </div>
      <h2 className="font-display text-lg font-bold">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-text-muted">
        {message || 'We could not reach this part of the world. Please try again.'}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="game-button mt-5">
          <RefreshCw size={16} />
          Try again
        </button>
      )}
    </div>
  );
}
