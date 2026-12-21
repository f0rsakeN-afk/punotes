import Link from "next/link";
import { BookOpenIcon } from "@/components/shared/ClientIcons";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-4 py-20 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--line)_1px,transparent_1px),linear-gradient(to_bottom,var(--line)_1px,transparent_1px)] bg-[size:56px_56px] opacity-70 [mask-image:radial-gradient(ellipse_55%_45%_at_50%_50%,black,transparent)]"
      />
      <div className="relative max-w-md">
        <p className="eyebrow mb-4 inline-flex items-center gap-2 text-primary">
          <span aria-hidden="true" className="h-px w-4 bg-current opacity-50" />
          Error 404
        </p>
        <h1 className="font-display text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-foreground sm:text-5xl">
          Page not found
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground sm:text-base">
          The page you are looking for does not exist, may have been moved, or is
          temporarily unavailable.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-2 sm:flex-row">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/">Go back home</Link>
          </Button>
          <Button variant="outline" size="lg" asChild className="w-full gap-2 sm:w-auto">
            <Link href="/pdfs">
              <BookOpenIcon className="size-4" />
              Browse notes
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
