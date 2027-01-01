import Link from "next/link";
import { Button } from "@/components/ui/button";
import { normalizeAcademicBranch, normalizeAcademicSemester, requestHrefForPreference } from "@/lib/academicOptions";
import { cn } from "@/lib/utils";

export function ResourceRequestCta({
  branch,
  semester,
  subject,
  className,
}: {
  branch: string;
  semester: string;
  subject?: string;
  className?: string;
}) {
  const normalizedBranch = normalizeAcademicBranch(branch);
  const normalizedSemester = normalizeAcademicSemester(semester);
  const base = {
    ...(normalizedBranch ? { branch: normalizedBranch } : {}),
    ...(normalizedSemester ? { semester: normalizedSemester } : {}),
  };

  const notesHref = requestHrefForPreference({
    ...base,
    type: "NOTES",
    ...(subject ? { subject } : {}),
  });
  const syllabusHref = requestHrefForPreference({
    ...base,
    type: "SYLLABUS",
  });
  const pyqHref = requestHrefForPreference({
    ...base,
    type: "PYQ",
    ...(subject ? { subject } : {}),
  });

  return (
    <section
      aria-label="Request a resource"
      className={cn(
        "rounded-xl border border-dashed border-border bg-card/50 p-5 sm:p-6",
        className
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
            Missing a resource?
          </h2>
          <p className="mt-1 max-w-lg text-sm leading-relaxed text-muted-foreground">
            Request notes, syllabus, or past questions and help us prioritize
            what to add next.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link href={notesHref}>Request notes</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href={syllabusHref}>Request syllabus</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href={pyqHref}>Request PYQs</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
