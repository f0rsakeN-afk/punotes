"use client";

import Link from "next/link";
import * as React from "react";
import { usePathname } from "next/navigation";
import {
  LogInIcon,
  MenuIcon,
  MessageSquareIcon,
  SearchIcon,
} from "./ClientIcons";
import ThemeToggle from "./ThemeToggler";
import { Container } from "./Container";
import { useAuth } from "./AuthProvider";
import { joinClasses, shellButtonClass } from "./shellStyles";
import { SearchDialog } from "@/components/common/SearchDialog";
import { getProfileInitials } from "@/lib/userProfile";

const AccountMenu = React.lazy(() =>
  import("./AccountMenu").then((mod) => ({ default: mod.AccountMenu }))
);

type MobileMenuComponent = typeof import("./MobileMenuSheet").MobileMenuSheet;
let mobileMenuPromise: Promise<MobileMenuComponent> | null = null;

function loadMobileMenu() {
  if (!mobileMenuPromise) {
    mobileMenuPromise = import("./MobileMenuSheet")
      .then((mod) => mod.MobileMenuSheet)
      .catch((error) => {
        mobileMenuPromise = null;
        throw error;
      });
  }
  return mobileMenuPromise;
}

const navItems = [
  { name: "Notes", route: "/pdfs" },
  { name: "Subjects", route: "/subjects" },
  { name: "Syllabus", route: "/syllabus" },
  { name: "Past Questions", route: "/pyqs" },
  { name: "Share", route: "/share" },
  { name: "About", route: "/about" },
];

const mobileExtraItems = [
  { name: "My Favorites", route: "/favorites" },
  { name: "My Submissions", route: "/submissions" },
  { name: "Request a Resource", route: "/requests" },
  { name: "Feedback", route: "/feedback" },
];

const subscribeNoop = () => () => {};

function getShortcutLabel() {
  const platform =
    (
      navigator as Navigator & {
        userAgentData?: { platform?: string };
      }
    ).userAgentData?.platform ||
    navigator.platform ||
    "";
  return /mac|iphone|ipad|ipod/i.test(platform) ? "⌘K" : "Ctrl K";
}

const getServerShortcutLabel = () => "⌘K";

export function TopHeader() {
  const pathname = usePathname();
  const { user, isLoading, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [mobileMounted, setMobileMounted] = React.useState(false);
  const [MobileMenuSheet, setMobileMenuSheet] = React.useState<MobileMenuComponent | null>(null);
  const mobileMenuRequested = React.useRef(false);
  const mountedRef = React.useRef(true);
  const [scrolled, setScrolled] = React.useState(false);
  // The shortcut hint renders in the header even while search is closed, so
  // label it for the visitor's keyboard instead of assuming a Mac. Server and
  // hydration render the Mac label, then the client snapshot swaps it in.
  const shortcutLabel = React.useSyncExternalStore(
    subscribeNoop,
    getShortcutLabel,
    getServerShortcutLabel
  );
  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const prefetchMobileMenu = React.useCallback(() => {
    if (mobileMenuRequested.current) return;
    mobileMenuRequested.current = true;
    void loadMobileMenu()
      .then((Component) => {
        if (mountedRef.current) setMobileMenuSheet(() => Component);
      })
      .catch(() => {
        mobileMenuRequested.current = false;
      });
  }, []);

  const openMobileMenu = React.useCallback(() => {
    prefetchMobileMenu();
    setMobileMounted(true);
    setMobileOpen(true);
  }, [prefetchMobileMenu]);

  const sentinelRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    // A sentinel that scrolls out of the viewport after the first 8px replaces
    // a scroll listener + rAF loop. The observer fires only on threshold
    // crossings, so scrolling never runs header JS.
    const observer = new IntersectionObserver(([entry]) => {
      setScrolled(!entry.isIntersecting);
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);
  const initials = getProfileInitials(user?.displayName);

  return (
    <>
      {/* Positioned against #top (document top), not the sticky header itself. */}
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-2 w-px"
      />
      <header className="sticky top-0 z-50 w-full">
      <Container
        className={joinClasses(
          "border-b backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-200 xl:border-x xl:border-line",
          scrolled
            ? "border-border bg-background/95 shadow-[0_1px_0_var(--line),0_12px_24px_-18px_rgb(0_0_0/0.18)]"
            : "border-line bg-background/85"
        )}
      >
        <div className="grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 lg:grid-cols-[1fr_auto_1fr] lg:gap-0">

          {/* Logo */}
          <Link
            href="/"
            className="group flex min-w-0 shrink-0 items-center justify-self-start gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized 1 KB static logo avoids shipping the Next Image runtime */}
            <img
              src="/logo-64.webp"
              width={64}
              height={41}
              alt=""
              decoding="async"
              className="size-7 shrink-0 object-contain transition-transform duration-200 group-hover:scale-105"
            />
            <span className="truncate font-heading text-[0.95rem] font-semibold tracking-tight text-foreground sm:text-base">
              PuNotes
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 justify-self-center lg:flex">
            {navItems.map((item) => {
              const active =
                item.route === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.route);
              return (
                <Link
                  key={item.name}
                  href={item.route}
                  aria-current={active ? "page" : undefined}
                  className={joinClasses(
                    "relative inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium transition-[background-color,color,box-shadow] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    active
                      ? "bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="col-start-2 flex items-center justify-self-end gap-1 lg:col-start-3">
            {/* Global search */}
            <SearchDialog>
              <button
                type="button"
                aria-label="Search notes, syllabus and past questions"
                aria-keyshortcuts="Meta+K Control+K"
                className={shellButtonClass({
                  variant: "ghost",
                  size: "headerSearch",
                  className:
                    "text-muted-foreground md:border-border md:bg-card/70 md:shadow-2xs md:hover:border-foreground/15 md:hover:bg-card",
                })}
                title={`Search (${shortcutLabel})`}
              >
                <SearchIcon className="size-4" />
                <span className="hidden text-xs font-medium xl:inline">Search</span>
                <kbd className="hidden h-5 w-[3.5rem] shrink-0 items-center justify-center rounded-md border border-border bg-muted/70 px-1.5 font-sans text-[10px] leading-none font-medium tracking-tight whitespace-nowrap text-muted-foreground xl:inline-flex">
                  {shortcutLabel}
                </kbd>
              </button>
            </SearchDialog>

            <ThemeToggle />

            {/* Feedback shortcut - desktop only */}
            <Link
              href="/feedback"
              aria-label="Give feedback"
              className={shellButtonClass({
                variant: "ghost",
                size: "icon",
                className: "text-muted-foreground max-lg:hidden",
              })}
            >
              <MessageSquareIcon data-icon="inline-start" className="size-4" />
            </Link>

            {/* User menu. Width stays fixed so loading/signed-in states never
                shift the header actions around it. */}
            <div className="flex w-9 shrink-0 items-center justify-end sm:w-[5.75rem]">
              {isLoading ? (
                <span
                  aria-hidden="true"
                  className="size-9 rounded-full border border-border bg-muted/60"
                />
              ) : user ? (
                <React.Suspense
                  fallback={
                    <span
                      aria-hidden="true"
                      className="size-9 rounded-full border border-border bg-muted/60"
                    />
                  }
                >
                  <AccountMenu user={user} onSignOut={signOut} />
                </React.Suspense>
              ) : (
                <Link
                  href="/handler/sign-in"
                  aria-label="Sign in"
                  className={shellButtonClass({
                    size: "headerAuth",
                    className: "w-full",
                  })}
                >
                  <LogInIcon data-icon="inline-start" className="size-3.5" />
                  <span className="hidden sm:inline">Sign in</span>
                </Link>
              )}
            </div>

            {/* Mobile menu */}
            <div className="lg:hidden">
              <button
                type="button"
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                aria-haspopup="dialog"
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav-menu"
                onClick={openMobileMenu}
                onPointerEnter={prefetchMobileMenu}
                onFocus={prefetchMobileMenu}
                onTouchStart={prefetchMobileMenu}
                className={shellButtonClass({ variant: "ghost", size: "icon" })}
              >
                <MenuIcon data-icon="inline-start" className="size-4" />
              </button>
              {mobileMounted && MobileMenuSheet ? (
                <MobileMenuSheet
                  open={mobileOpen}
                  onOpenChange={setMobileOpen}
                  pathname={pathname}
                  displayUser={user ?? null}
                  initials={initials}
                  onSignOut={signOut}
                  navItems={navItems}
                  mobileExtraItems={mobileExtraItems}
                />
              ) : null}
            </div>
          </div>
        </div>
      </Container>
      </header>
    </>
  );
}
