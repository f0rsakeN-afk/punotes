"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useUser } from "@stackframe/stack";
import { Menu, LogOut, MessageSquare, LogIn, FileText, Shield, Star, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import ThemeToggle from "./ThemeToggler";
import { Container } from "./Container";
import { cn } from "@/lib/utils";
import { SearchDialog } from "@/components/common/SearchDialog";

const navItems = [
  { name: "PDFs", route: "/pdfs" },
  { name: "Syllabus", route: "/syllabus" },
  { name: "Past Questions", route: "/pyqs" },
  { name: "Share Drive", route: "/share" },
  { name: "Contribute", route: "/contribute" },
  { name: "About", route: "/about" },
];

const mobileExtraItems = [
  { name: "My Favorites", route: "/favorites" },
  { name: "My Submissions", route: "/submissions" },
  { name: "Feedback", route: "/feedback" },
];

export function TopHeader({
  isAdmin,
  initialUser,
}: {
  isAdmin?: boolean;
  initialUser?: {
    displayName: string | null;
    primaryEmail: string | null;
    profileImageUrl: string | null;
  } | null;
}) {
  const pathname = usePathname();
  const user = useUser();
  // Server-rendered identity avoids the signed-out flash while useUser hydrates.
  const displayUser = user ?? initialUser;
  const [open, setOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrolled(window.scrollY > 8);
          ticking = false;
        });
        ticking = true;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const initials = displayUser?.displayName
    ? displayUser.displayName.slice(0, 2).toUpperCase()
    : displayUser?.primaryEmail?.slice(0, 2).toUpperCase() ?? "??";

  return (
    <header className="sticky top-0 z-50 w-full">
      <Container
        className={cn(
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
            <Image
              src="/logo.webp"
              width={28}
              height={28}
              alt=""
              priority
              sizes="28px"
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
                  className={cn(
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
              <Button
                variant="ghost"
                size="sm"
                aria-label="Search notes, syllabus and past questions"
                className="h-9 gap-2 border border-transparent px-2.5 text-muted-foreground hover:text-foreground md:border-border md:bg-card/70 md:shadow-2xs md:hover:border-foreground/15 md:hover:bg-card"
                title="Search (Cmd+K)"
              >
                <Search className="size-4" />
                <span className="hidden text-xs font-medium xl:inline">Search</span>
                <kbd className="hidden h-5 items-center rounded border border-border bg-muted/70 px-1.5 font-mono text-[10px] leading-none text-muted-foreground xl:inline-flex">
                  ⌘K
                </kbd>
              </Button>
            </SearchDialog>

            <ThemeToggle />

            {/* Feedback shortcut - desktop only */}
            <Button variant="ghost" size="icon" aria-label="Give feedback" className="text-muted-foreground hover:text-foreground max-lg:hidden" asChild>
              <Link href="/feedback" aria-label="Give feedback">
                <MessageSquare data-icon="inline-start" className="size-4" />
              </Link>
            </Button>

            {/* User menu */}
            {displayUser ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button aria-label="Account menu" className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
                    <Avatar className="size-9 border border-border transition-opacity hover:opacity-80">
                      <AvatarImage src={displayUser.profileImageUrl ?? ""} alt={displayUser.displayName ?? displayUser.primaryEmail ?? "User avatar"} />
                      <AvatarFallback className="bg-muted text-xs font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal py-2">
                    <p className="text-sm font-semibold truncate">
                      {displayUser.displayName ?? "Account"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {displayUser.primaryEmail}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/favorites" className="cursor-pointer">
                      <Star data-icon="inline-start" className="size-4" />
                      My Favorites
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/submissions" className="cursor-pointer">
                      <FileText data-icon="inline-start" className="size-4" />
                      My Submissions
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/feedback" className="cursor-pointer">
                      <MessageSquare data-icon="inline-start" className="size-4" />
                      Feedback
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="text-xs text-muted-foreground">Admin</DropdownMenuLabel>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/public-links" className="cursor-pointer">
                          <Shield data-icon="inline-start" className="size-4" />
                          Review Links
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/audit-logs" className="cursor-pointer">
                          <Shield data-icon="inline-start" className="size-4" />
                          Audit Logs
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer"
                    onClick={() => user?.signOut()}
                  >
                    <LogOut data-icon="inline-start" className="size-4" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button size="sm" className="h-9 gap-1.5 px-2.5 sm:px-3.5" asChild>
                <Link href="/handler/signin" aria-label="Sign in">
                  <LogIn data-icon="inline-start" className="size-3.5" />
                  <span className="hidden sm:inline">Sign in</span>
                </Link>
              </Button>
            )}

            {/* Mobile menu */}
            <div className="lg:hidden">
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Open menu">
                    <Menu data-icon="inline-start" className="size-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[min(18rem,calc(100vw-1rem))] gap-0 p-0" aria-describedby={undefined}>
                  <SheetTitle className="sr-only">Navigation menu</SheetTitle>
                  <SheetDescription className="sr-only">Main navigation links</SheetDescription>
                  <div className="flex flex-col h-full">
                    {/* Sheet header */}
                    <div className="flex h-16 items-center gap-2.5 border-b border-line pr-12 pl-4">
                      <Image
                        src="/logo.webp"
                        width={24}
                        height={24}
                        alt=""
                        className="size-6 object-contain"
                      />
                      <span className="font-heading text-base font-semibold tracking-tight">PuNotes</span>
                    </div>

                    {/* Nav links */}
                    <nav className="flex flex-col gap-0.5 px-1 py-3">
                      {[...navItems, ...mobileExtraItems].map((item) => {
                        const active =
                          item.route === "/"
                            ? pathname === "/"
                            : pathname.startsWith(item.route);
                        return (
                          <Link
                            key={item.name}
                            href={item.route}
                            onClick={() => setOpen(false)}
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
                    </nav>

                    {/* Sheet footer */}
                    <div className="mt-auto border-t border-line px-4 py-4">
                      {displayUser ? (
                        <>
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9 border border-border">
                              <AvatarImage src={displayUser.profileImageUrl ?? ""} alt={displayUser.displayName ?? displayUser.primaryEmail ?? "User avatar"} />
                              <AvatarFallback className="bg-muted text-xs font-semibold">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{displayUser.displayName ?? "Account"}</p>
                              <p className="text-xs text-muted-foreground truncate">{displayUser.primaryEmail}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => { user?.signOut(); setOpen(false); }}
                            className="mt-3 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-destructive transition-colors outline-none hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring/40"
                          >
                            <LogOut data-icon="inline-start" className="size-4" />
                            Log out
                          </button>
                        </>
                      ) : (
                          <Button className="w-full gap-2" asChild>
                            <Link
                              href="/handler/signin"
                              onClick={() => setOpen(false)}
                            >
                              <LogIn data-icon="inline-start" className="size-4" />
                              Sign in
                            </Link>
                          </Button>
                      )}
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </Container>
    </header>
  );
}
