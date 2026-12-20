import type { AboutStatsData } from "@/lib/stats";
import {
  BookOpenIcon,
  FileTextIcon,
  GraduationCapIcon,
  UsersIcon,
} from "@/components/shared/ClientIcons";

export function AboutStats({ stats }: { stats: AboutStatsData | null }) {
  const statItems = [
    {
      label: "Active Students",
      value: stats ? stats.userCount.toLocaleString() : "...",
      icon: UsersIcon,
    },
    {
      label: "Notes Available",
      value: stats ? stats.notesCount.toLocaleString() : "...",
      icon: FileTextIcon,
    },
    {
      label: "Syllabus Files",
      value: stats ? stats.syllabusCount.toLocaleString() : "...",
      icon: BookOpenIcon,
    },
    {
      label: "Past Questions",
      value: stats ? stats.pyqCount.toLocaleString() : "...",
      icon: GraduationCapIcon,
    },
  ];

  return (
    <section className="frame-line-bottom py-10">
      <div className="mx-auto grid w-full max-w-4xl grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-4">
        {statItems.map((stat) => (
          <div key={stat.label}>
            <stat.icon
              className="mb-3 size-4 text-primary"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div className="font-heading text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-3xl">
              {stat.value}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              {stat.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
