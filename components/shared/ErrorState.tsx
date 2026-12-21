"use client";

import { Button } from "@/components/ui/button";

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
              <Button type="button" onClick={onRetry}>
                Try again
              </Button>
            ) : null}
            {onHome ? (
              <Button type="button" variant="outline" onClick={onHome}>
                Go home
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
