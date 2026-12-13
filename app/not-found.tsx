import Link from "next/link";
import { BookOpen } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-4 py-20 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:48px_48px] opacity-20 [mask-image:radial-gradient(ellipse_55%_45%_at_50%_50%,black,transparent)]"
      />
      <div className="relative max-w-md">
        <p className="mb-4 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
          Error 404
        </p>
        <h1 className="font-heading text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          Page not found
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground sm:text-base">
          The page you are looking for does not exist, may have been moved, or is
          temporarily unavailable.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-2 sm:flex-row">
          <Button asChild className="w-full sm:w-auto">
            <Link href="/">Go back home</Link>
          </Button>
          <Button variant="outline" asChild className="w-full gap-2 sm:w-auto">
            <Link href="/pdfs">
              <BookOpen className="size-4" />
              Browse notes
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
