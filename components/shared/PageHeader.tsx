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
        "flex flex-col gap-3",
        action && "sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className={cn("space-y-1.5", center && "flex flex-col items-center")}>
        {eyebrow ? (
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-primary">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p
            className={cn(
              "max-w-xl text-sm leading-relaxed text-muted-foreground",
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
