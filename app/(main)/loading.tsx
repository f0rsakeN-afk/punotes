// Instant fallback shown during client-side navigation while the
// (main) layout/page server components (auth + data) resolve.
export default function MainLoading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading content">
      <div className="mb-2 h-9 w-56 rounded-lg bg-muted" />
      <div className="mb-8 h-4 w-80 max-w-full rounded bg-muted" />
      <div className="mb-6 flex gap-2 border-b border-line pb-6">
        <div className="h-9 w-40 rounded-full bg-muted" />
        <div className="h-9 w-24 rounded-full bg-muted" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-border/70 bg-card p-4">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-lg bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-3/4 rounded bg-muted" />
                <div className="h-3 w-1/2 rounded bg-muted" />
              </div>
            </div>
            <div className="h-3 w-1/4 rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
