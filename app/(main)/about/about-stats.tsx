import type { AboutStatsData } from "@/lib/stats";
import {
  BookOpenIcon,
  FileTextIcon,
  GhostIcon,
  ScrollTextIcon,
  UsersIcon,
} from "@/components/shared/ClientIcons";

export function AboutStats({ stats }: { stats: AboutStatsData | null }) {
  const statItems = [
    {
      label: "Registered Users",
      value: stats ? stats.userCount.toLocaleString() : "...",
      icon: UsersIcon,
    },
    {
      label: "Anonymous Users",
      value:
        stats && stats.anonymousUsers != null
          ? stats.anonymousUsers.toLocaleString()
          : "...",
      icon: GhostIcon,
    },
    {
      label: "Notes",
      value: stats ? stats.notesCount.toLocaleString() : "...",
      icon: FileTextIcon,
    },
    {
      label: "Syllabus",
      value: stats ? stats.syllabusCount.toLocaleString() : "...",
      icon: BookOpenIcon,
    },
    {
      label: "Past Questions",
      value: stats ? stats.pyqCount.toLocaleString() : "...",
      icon: ScrollTextIcon,
    },
  ];

  return (
    <section className="frame-line-bottom py-10">
      <div className="mx-auto grid w-full max-w-4xl grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-5">
        {statItems.map((stat, index) => {
          const isLast = index === statItems.length - 1;
          return (
            <div
              key={stat.label}
              className={
                isLast
                  ? "col-span-2 flex items-center gap-3 border-t border-line pt-5 sm:col-span-1 sm:block sm:border-0 sm:pt-0"
                  : undefined
              }
            >
              <stat.icon
                className={
                  isLast
                    ? "size-4 shrink-0 text-primary sm:mb-3"
                    : "mb-3 size-4 text-primary"
                }
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div className="font-heading text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-3xl">
                {stat.value}
              </div>
              <div
                className={
                  isLast
                    ? "text-sm text-muted-foreground sm:mt-1"
                    : "mt-1 text-sm text-muted-foreground"
                }
              >
                {stat.label}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
