interface LoadErrorProps {
  /** Short, user-facing sentence. Never pass raw server or status text here. */
  message?: string;
  onRetry: () => void;
  retrying?: boolean;
  className?: string;
}

/** Shared banner for failed data loads: a plain message and a Retry button, no status codes. */
export default function LoadError({
  message = "Couldn't load this right now. Please try again.",
  onRetry,
  retrying = false,
  className = '',
}: LoadErrorProps) {
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-700 ${className}`}
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="rounded-lg bg-orange-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {retrying ? 'Retrying…' : 'Retry'}
      </button>
    </div>
  );
}
