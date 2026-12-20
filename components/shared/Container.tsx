import { joinClasses } from "@/components/shared/shellStyles";

// Single source of truth for horizontal page alignment.
// Matches the header/footer chrome gutters at every breakpoint.
export function Container({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={joinClasses(
        "mx-auto w-full max-w-[var(--frame-max-w)] px-[var(--frame-pad)]",
        className
      )}
    >
      {children}
    </div>
  );
}
