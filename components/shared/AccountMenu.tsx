"use client";

import Link from "next/link";
import {
  BarChart3Icon,
  ClipboardListIcon,
  FileTextIcon,
  HistoryIcon,
  Link2Icon,
  LogOutIcon,
  MessageSquareIcon,
  StarIcon,
  UploadIcon,
  UsersIcon,
} from "./ClientIcons";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  getProfileInitials,
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
} from "@/lib/userProfile";
import type { SessionUser } from "./AuthProvider";

export function AccountMenu({
  user,
  onSignOut,
}: {
  user: SessionUser;
  onSignOut: () => void;
}) {
  const displayName = sanitizeDisplayName(user.displayName);
  const profileImageUrl = sanitizeProfileImageUrl(user.profileImageUrl);
  const initials = getProfileInitials(displayName);
  const isAdmin = user.isAdmin;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <Avatar className="size-9 border border-border transition-opacity hover:opacity-80">
            {profileImageUrl && (
              <AvatarImage
                src={profileImageUrl}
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
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal py-2">
          <p className="truncate text-sm font-semibold">
            {displayName ?? "Account"}
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/favorites" className="cursor-pointer">
            <StarIcon data-icon="inline-start" className="size-4" />
            My Favorites
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/submissions" className="cursor-pointer">
            <FileTextIcon data-icon="inline-start" className="size-4" />
            My Submissions
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/requests" className="cursor-pointer">
            <FileTextIcon data-icon="inline-start" className="size-4" />
            Request a Resource
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/feedback" className="cursor-pointer">
            <MessageSquareIcon data-icon="inline-start" className="size-4" />
            Feedback
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/users" className="cursor-pointer">
            <UsersIcon data-icon="inline-start" className="size-4" />
            All Users
          </Link>
        </DropdownMenuItem>
        {isAdmin && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Admin
            </DropdownMenuLabel>
            <DropdownMenuItem asChild>
              <Link href="/contribute" className="cursor-pointer">
                <UploadIcon data-icon="inline-start" className="size-4" />
                Upload Resources
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/admin/reports" className="cursor-pointer">
                <BarChart3Icon data-icon="inline-start" className="size-4" />
                Usage Reports
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/admin/public-links" className="cursor-pointer">
                <Link2Icon data-icon="inline-start" className="size-4" />
                Review Links
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/admin/requests" className="cursor-pointer">
                <ClipboardListIcon data-icon="inline-start" className="size-4" />
                Resource Requests
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/admin/audit-logs" className="cursor-pointer">
                <HistoryIcon data-icon="inline-start" className="size-4" />
                Audit Logs
              </Link>
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer"
          onClick={onSignOut}
        >
          <LogOutIcon data-icon="inline-start" className="size-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
