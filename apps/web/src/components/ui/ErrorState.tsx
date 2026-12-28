export function ErrorState({
  title,
  message,
  hint,
  onRetry,
}: {
  title: string;
  message?: string;
  hint?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4" role="alert">
      <p className="font-medium text-red-200">{title}</p>
      {message ? <p className="mt-1 text-sm text-red-200/80">{message}</p> : null}
      {hint ? <p className="mt-2 text-xs text-red-200/60">{hint}</p> : null}
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-red-500/20 px-3 py-1.5 text-sm text-red-100 hover:bg-red-500/30"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}
