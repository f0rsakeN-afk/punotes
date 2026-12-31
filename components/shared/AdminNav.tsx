"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import {
  BarChart3Icon,
  ClipboardListIcon,
  HistoryIcon,
  Link2Icon,
  UploadIcon,
  UsersIcon,
} from "./ClientIcons";
import { cn } from "@/lib/utils";

const items: Array<{
  name: string;
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}> = [
  { name: "Reports", href: "/admin/reports", icon: BarChart3Icon },
  { name: "Requests", href: "/admin/requests", icon: ClipboardListIcon },
  { name: "Review Links", href: "/admin/public-links", icon: Link2Icon },
  { name: "Audit Logs", href: "/admin/audit-logs", icon: HistoryIcon },
  { name: "Upload Resources", href: "/contribute", icon: UploadIcon },
  { name: "Users", href: "/users", icon: UsersIcon },
];

export function AdminNav({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin navigation"
      className={cn(
        "scrollbar-hide -mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-1",
        className
      )}
    >
      {items.map(({ name, href, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              active
                ? "bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" />
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
