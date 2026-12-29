import type { AboutStatsData } from "@/lib/stats";
import { cn } from "@/lib/utils";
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
    <section
      aria-label="PuNotes at a glance"
      className="frame-line-bottom py-10 sm:py-12"
    >
      <dl className="mx-auto grid w-full max-w-4xl grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-5 md:gap-x-4 lg:gap-x-6">
        {statItems.map((stat, index) => {
          const Icon = stat.icon;
          const isLast = index === statItems.length - 1;
          return (
            <div
              key={stat.label}
              className={cn("min-w-0", isLast && "col-span-2 md:col-span-1")}
            >
              <dt className="flex items-center gap-2 text-[0.8125rem] leading-5 font-medium text-muted-foreground">
                <Icon
                  className="size-4 shrink-0 text-primary"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{stat.label}</span>
              </dt>
              <dd className="mt-2 font-heading text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums sm:text-[2rem]">
                {stat.value}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
