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
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b backdrop-blur-md transition-all duration-200",
        scrolled
          ? "border-border bg-background/95 shadow-[0_1px_12px_-4px_rgb(0_0_0/0.12)]"
          : "border-border/40 bg-background/90"
      )}
    >
      <Container>
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <Image
              src="/logo.webp"
              width={28}
              height={28}
              alt=""
              priority
              sizes="28px"
              className="transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-heading text-sm font-semibold tracking-tight text-foreground sm:text-base">
              PuNotes
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const active =
                item.route === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.route);
              return (
                <Link
                  key={item.name}
                  href={item.route}
                  className={cn(
                    "relative px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                    active
                      ? "text-foreground bg-muted"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  )}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-1">
            {/* Global search */}
            <SearchDialog>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Search notes, syllabus and past questions"
                className="h-9 gap-2 px-2.5 text-muted-foreground hover:text-foreground"
                title="Search (Cmd+K)"
              >
                <Search className="size-4" />
                <span className="hidden xl:inline text-xs font-medium">Search</span>
                <kbd className="hidden xl:inline rounded border border-border bg-muted px-1 font-mono text-[10px] leading-4 text-muted-foreground">
                  ⌘K
                </kbd>
              </Button>
            </SearchDialog>

            <ThemeToggle />

            {/* Feedback shortcut — desktop only */}
            <Button variant="ghost" size="icon" aria-label="Give feedback" className="text-muted-foreground hover:text-foreground max-lg:hidden" asChild>
              <Link href="/feedback" aria-label="Give feedback">
                <MessageSquare data-icon="inline-start" className="size-4" />
              </Link>
            </Button>

            {/* User menu */}
            {displayUser ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button aria-label="Account menu" className="cursor-pointer rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
                    <Avatar className="size-9 border border-border/60 transition-opacity hover:opacity-80">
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
                      <Star data-icon="inline-start" className="size-4 mr-2" />
                      My Favorites
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/submissions" className="cursor-pointer">
                      <FileText data-icon="inline-start" className="size-4 mr-2" />
                      My Submissions
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/feedback" className="cursor-pointer">
                      <MessageSquare data-icon="inline-start" className="size-4 mr-2" />
                      Feedback
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="text-xs text-muted-foreground">Admin</DropdownMenuLabel>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/public-links" className="cursor-pointer">
                          <Shield data-icon="inline-start" className="size-4 mr-2" />
                          Review Links
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/audit-logs" className="cursor-pointer">
                          <Shield data-icon="inline-start" className="size-4 mr-2" />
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
                    <LogOut data-icon="inline-start" className="size-4 mr-2" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button size="sm" className="gap-1.5 px-3.5" asChild>
                <Link href="/handler/signin">
                  <LogIn data-icon="inline-start" className="size-3.5" />
                  Sign in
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
                <SheetContent side="right" className="w-72 p-0" aria-describedby={undefined}>
                  <SheetTitle className="sr-only">Navigation menu</SheetTitle>
                  <SheetDescription className="sr-only">Main navigation links</SheetDescription>
                  <div className="flex flex-col h-full">
                    {/* Sheet header */}
                    <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border/60">
                      <Image
                        src="/logo.webp"
                        width={24}
                        height={24}
                        alt=""
                      />
                      <span className="font-heading font-semibold text-base tracking-tight">PuNotes</span>
                    </div>

                    {/* Nav links */}
                    <nav className="flex flex-col px-3 py-3 gap-0.5">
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
                            className={cn(
                              "flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                              active
                                ? "bg-muted text-foreground"
                                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                            )}
                          >
                            {item.name}
                          </Link>
                        );
                      })}
                    </nav>

                    {/* Sheet footer */}
                    <div className="mt-auto border-t border-border/60 px-5 py-4">
                      {displayUser ? (
                        <>
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9 border border-border/60">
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
                            className="mt-3 flex w-full items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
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
