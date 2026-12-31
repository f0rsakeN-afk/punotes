"use client";

import Link from "next/link";
import {
  BarChart3Icon,
  ClipboardListIcon,
  HistoryIcon,
  Link2Icon,
  LogInIcon,
  LogOutIcon,
  UploadIcon,
} from "./ClientIcons";
import type { ComponentType, SVGProps } from "react";

import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
} from "@/lib/userProfile";

interface NavItem {
  name: string;
  route: string;
}

interface AdminNavItem extends NavItem {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

interface MobileUser {
  displayName: string | null;
  profileImageUrl: string | null;
  isAdmin: boolean;
}

const adminItems: AdminNavItem[] = [
  { name: "Usage Reports", route: "/admin/reports", icon: BarChart3Icon },
  { name: "Review Links", route: "/admin/public-links", icon: Link2Icon },
  { name: "Resource Requests", route: "/admin/requests", icon: ClipboardListIcon },
  { name: "Audit Logs", route: "/admin/audit-logs", icon: HistoryIcon },
  { name: "Upload Resources", route: "/contribute", icon: UploadIcon },
];

export function MobileMenuSheet({
  open,
  onOpenChange,
  pathname,
  displayUser,
  initials,
  onSignOut,
  navItems,
  mobileExtraItems,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pathname: string;
  displayUser: MobileUser | null;
  initials: string;
  onSignOut: () => void;
  navItems: NavItem[];
  mobileExtraItems: NavItem[];
}) {
  const safeDisplayName = sanitizeDisplayName(displayUser?.displayName);
  const safeProfileImageUrl = sanitizeProfileImageUrl(
    displayUser?.profileImageUrl
  );
  const visibleExtraItems = displayUser
    ? [...mobileExtraItems, { name: "All Users", route: "/users" }]
    : mobileExtraItems;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        id="mobile-nav-menu"
        side="right"
        className="w-[min(18rem,calc(100vw-1rem))] gap-0 p-0"
      >
        <SheetTitle className="sr-only">Navigation menu</SheetTitle>
        <SheetDescription className="sr-only">
          Main navigation links
        </SheetDescription>
        <div className="flex h-full flex-col">
          {/* Sheet header */}
          <div className="flex h-16 items-center gap-2.5 border-b border-line pr-12 pl-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized 1 KB static logo avoids shipping the Next Image runtime */}
            <img
              src="/logo-64.webp"
              width={64}
              height={41}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-7 object-contain"
            />
            <span className="font-heading text-base font-semibold tracking-tight">
              PuNotes
            </span>
          </div>

          {/* Nav links */}
          <nav className="min-h-0 flex-1 overflow-y-auto px-1 py-3">
            <div className="flex flex-col gap-0.5">
              {[...navItems, ...visibleExtraItems].map((item) => {
                const active =
                  item.route === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.route);
                return (
                  <Link
                    key={item.name}
                    href={item.route}
                    onClick={() => onOpenChange(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                      active
                        ? "bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </div>

            {displayUser?.isAdmin && (
              <div className="mt-4 border-t border-line pt-4">
                <p className="eyebrow mb-2 px-3 text-muted-foreground">
                  Admin
                </p>
                <div className="flex flex-col gap-0.5">
                  {adminItems.map((item) => {
                    const active = pathname.startsWith(item.route);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.name}
                        href={item.route}
                        onClick={() => onOpenChange(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                          active
                            ? "bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        )}
                      >
                        <Icon
                          data-icon="inline-start"
                          className="size-4"
                        />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </nav>

          {/* Sheet footer */}
          <div className="mt-auto border-t border-line px-4 py-4">
            {displayUser ? (
              <>
                <div className="flex items-center gap-3">
                  <Avatar className="size-9 border border-border">
                    {safeProfileImageUrl && (
                      <AvatarImage
                        src={safeProfileImageUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                    <AvatarFallback className="bg-muted text-xs font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {safeDisplayName ?? "Account"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    onSignOut();
                    onOpenChange(false);
                  }}
                  className="mt-3 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-destructive transition-colors outline-none hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <LogOutIcon data-icon="inline-start" className="size-4" />
                  Log out
                </button>
              </>
            ) : (
              <Button className="w-full gap-2" asChild>
                <Link
                  href="/handler/sign-in"
                  onClick={() => onOpenChange(false)}
                >
                  <LogInIcon data-icon="inline-start" className="size-4" />
                  Sign in
                </Link>
              </Button>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
