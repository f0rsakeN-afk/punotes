import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";

import { ResourceGrid } from "@/components/shared/ResourceCard";
import { formatResourceDate } from "@/lib/resourceMeta";
import type {
  SubjectPyq,
  SubjectReadme,
  SubjectSyllabus,
} from "@/lib/subjectsServer";
import {
  SubjectPyqCard,
  SubjectSyllabusCard,
} from "./ResourceCards";
import { SubjectSectionHeading } from "./SectionHeading";

function ReadmeGuideCard({ guide }: { guide: SubjectReadme }) {
  const descriptor = [
    guide.branch,
    guide.semester ? `Semester ${guide.semester}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/notes/${encodeURIComponent(guide.slug)}`}
      className="group flex items-start gap-3 rounded-xl border border-border bg-card p-5 shadow-xs transition-[border-color,box-shadow] duration-200 ease-[var(--motion-ease-standard)] hover:border-foreground/15 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      <span
        aria-hidden="true"
        className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15"
      >
        <BookOpen className="size-4" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-heading text-[0.95rem] leading-snug font-semibold tracking-tight text-foreground">
          {guide.title}
        </h3>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {descriptor ? `${descriptor} · ` : ""}
          Study guide · Added {formatResourceDate(guide.createdAt)}
        </p>
      </div>
      <ArrowRight
        className="mt-1 size-4 shrink-0 text-muted-foreground/60 transition-[color,transform] duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
        aria-hidden="true"
      />
    </Link>
  );
}

export function SharedResourcesSections({
  branch,
  semester,
  pyqs,
  syllabus,
  readmes,
}: {
  branch: string;
  semester: string;
  pyqs: SubjectPyq[];
  syllabus: SubjectSyllabus[];
  readmes: SubjectReadme[];
}) {
  if (pyqs.length === 0 && syllabus.length === 0 && readmes.length === 0) {
    return null;
  }

  return (
    <div className="space-y-12">
      {pyqs.length > 0 ? (
        <section aria-labelledby="past-questions-heading">
          <SubjectSectionHeading
            id="past-questions-heading"
            title="Past questions"
            description={`Semester-wide question papers for ${branch}, Semester ${semester}. These apply across every subject.`}
          />
          <ResourceGrid>
            {pyqs.map((pyq) => (
              <SubjectPyqCard key={pyq.id} pyq={pyq} />
            ))}
          </ResourceGrid>
        </section>
      ) : null}

      {syllabus.length > 0 ? (
        <section aria-labelledby="syllabus-heading">
          <SubjectSectionHeading
            id="syllabus-heading"
            title="Syllabus"
            description={`Official semester-wide syllabus for ${branch}, Semester ${semester}.`}
          />
          <ResourceGrid>
            {syllabus.map((item) => (
              <SubjectSyllabusCard key={item.id} item={item} />
            ))}
          </ResourceGrid>
        </section>
      ) : null}

      {readmes.length > 0 ? (
        <section aria-labelledby="study-guides-heading">
          <SubjectSectionHeading
            id="study-guides-heading"
            title="Study guides"
            description={`Guides and readmes related to ${branch}, Semester ${semester}.`}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {readmes.map((guide) => (
              <ReadmeGuideCard key={guide.slug} guide={guide} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
