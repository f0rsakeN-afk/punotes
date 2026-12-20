export function HomeQuickCount({
  value,
  fallback,
  suffix,
  className,
  suffixClassName,
}: {
  value?: number;
  fallback: string;
  suffix?: string;
  className?: string;
  suffixClassName?: string;
}) {
  if (typeof value !== "number") {
    return <span className={className}>{fallback}</span>;
  }

  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className={className}>{value.toLocaleString("en-US")}</span>
      {suffix ? <span className={suffixClassName}>{suffix}</span> : null}
    </span>
  );
}
