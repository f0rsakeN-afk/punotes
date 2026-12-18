export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-3"
      >
        <span className="font-heading text-sm font-semibold tracking-tight text-foreground">
          PuNotes
        </span>
        <span className="h-px w-16 overflow-hidden bg-muted">
          <span className="block h-full w-1/2 animate-pulse rounded-full bg-primary" />
        </span>
        <span className="sr-only">Loading content</span>
      </div>
    </div>
  );
}
