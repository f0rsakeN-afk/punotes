/**
 * Dependency-free class helpers for the public shell.
 *
 * The public header/layout used to import the full Button recipe and `cn`
 * (`tailwind-merge` + `clsx`), which pulled an extra ~9 KB gzip into every
 * public route. These helpers keep the same visual states without any runtime
 * dependencies. Only non-conflicting overrides should be passed via
 * `className`; responsive variants are fine because Tailwind orders them after
 * base utilities.
 */
export function joinClasses(
  ...classes: Array<string | false | null | undefined>
) {
  return classes.filter(Boolean).join(" ");
}

export const shellButtonBase =
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border bg-clip-padding font-medium whitespace-nowrap transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[var(--motion-ease-standard)] outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 active:not-aria-[haspopup]:scale-[var(--motion-press-scale)] disabled:pointer-events-none aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0";

export const shellButtonVariants = {
  default:
    "border-transparent bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 hover:shadow-sm active:shadow-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none",
  outline:
    "border-border bg-background shadow-xs hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground disabled:opacity-60 dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
  ghost:
    "border-transparent hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground disabled:opacity-50 dark:hover:bg-muted/50",
} as const;

export const shellButtonSizes = {
  default:
    "h-9 gap-2 px-3 text-sm has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5 [&_svg:not([class*='size-'])]:size-4",
  sm: "h-8 gap-1.5 px-2.5 text-[0.8rem] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
  lg: "h-10 gap-2 px-4 text-[0.925rem] has-data-[icon=inline-end]:pr-3.5 has-data-[icon=inline-start]:pl-3.5 [&_svg:not([class*='size-'])]:size-4",
  icon: "size-9 text-sm [&_svg:not([class*='size-'])]:size-4",
  headerSearch:
    "h-9 gap-2 px-2.5 text-[0.8rem] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
  headerAuth:
    "h-9 gap-1.5 px-2.5 text-[0.8rem] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
  defaultTall:
    "h-10 gap-2 px-3 text-sm has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5 [&_svg:not([class*='size-'])]:size-4",
} as const;

export function shellButtonClass({
  variant = "default",
  size = "default",
  className,
}: {
  variant?: keyof typeof shellButtonVariants;
  size?: keyof typeof shellButtonSizes;
  className?: string;
} = {}) {
  return joinClasses(
    shellButtonBase,
    shellButtonVariants[variant],
    shellButtonSizes[size],
    className
  );
}
