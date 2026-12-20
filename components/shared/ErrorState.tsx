"use client";

const buttonBase =
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[var(--motion-ease-standard)] outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 active:not-aria-[haspopup]:scale-[var(--motion-press-scale)] disabled:pointer-events-none aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const buttonSize =
  "h-9 gap-2 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5";

const buttonVariants = {
  default:
    "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 hover:shadow-sm active:shadow-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none",
  outline:
    "border-border bg-background shadow-xs hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground disabled:opacity-60 dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
} as const;

export function ErrorState({
  title = "Something went wrong",
  message = "An unexpected error occurred. Please try again.",
  digest,
  onRetry,
  onHome,
}: {
  title?: string;
  message?: string;
  digest?: string;
  onRetry?: () => void;
  onHome?: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-xs">
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width={24}
            height={24}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="size-6"
          >
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
        </div>
        <h2 className="font-heading text-lg font-semibold tracking-tight text-foreground">{title}</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">{message}</p>
        {digest ? (
          <p className="mt-3 font-mono text-xs text-muted-foreground">Error ID: {digest}</p>
        ) : null}
        {onRetry || onHome ? (
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {onRetry ? (
              <button
                type="button"
                data-slot="button"
                data-variant="default"
                data-size="default"
                className={`${buttonBase} ${buttonSize} ${buttonVariants.default}`}
                onClick={onRetry}
              >
                Try again
              </button>
            ) : null}
            {onHome ? (
              <button
                type="button"
                data-slot="button"
                data-variant="outline"
                data-size="default"
                className={`${buttonBase} ${buttonSize} ${buttonVariants.outline}`}
                onClick={onHome}
              >
                Go home
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
