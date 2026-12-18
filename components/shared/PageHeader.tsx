import { cn } from "@/lib/utils";

// Standard page heading: one H1 scale, one spacing rhythm everywhere.
// Use `center` for landing-style centered headers (share, contribute).
export function PageHeader({
  title,
  description,
  center,
  eyebrow,
  action,
  className,
}: {
  title: string;
  description?: string;
  center?: boolean;
  eyebrow?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        action && "sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className={cn("space-y-2", center && "flex flex-col items-center")}>
        {eyebrow ? (
          <p
            className={cn(
              "flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-primary",
              center && "justify-center"
            )}
          >
            <span
              aria-hidden="true"
              className="h-px w-4 bg-current opacity-50"
            />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-3xl leading-[1.1] font-normal tracking-[-0.01em] text-foreground sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p
            className={cn(
              "max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]",
              center && "mx-auto"
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
