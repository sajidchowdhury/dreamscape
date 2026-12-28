export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-night-800 bg-night-800/40 p-4 text-center" role="note">
      <p className="font-medium text-sand-200">{title}</p>
      {hint ? <p className="mt-1 text-sm text-sand-200/60">{hint}</p> : null}
    </div>
  );
}
