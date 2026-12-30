import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  getProfileInitials,
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
  type PublicUserProfile,
} from "@/lib/userProfile";

/**
 * Safe public attribution for contributor names and avatars. Defensively
 * re-sanitizes server payloads before rendering; names are rendered as text
 * and avatar URLs are restricted to public HTTPS URLs.
 */
export function ContributorBadge({
  contributor,
  prefix = "Contributed by",
  compact = false,
  className,
}: {
  contributor: PublicUserProfile | null | undefined;
  prefix?: string;
  compact?: boolean;
  className?: string;
}) {
  const displayName = sanitizeDisplayName(contributor?.displayName);
  if (!displayName) return null;
  const profileImageUrl = sanitizeProfileImageUrl(
    contributor?.profileImageUrl
  );

  return (
    <span
      className={cn(
        "inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground",
        className
      )}
    >
      <Avatar
        aria-hidden="true"
        className={cn(
          "border border-border/70",
          compact ? "size-4" : "size-5"
        )}
      >
        {profileImageUrl && (
          <AvatarImage
            src={profileImageUrl}
            alt=""
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
          />
        )}
        <AvatarFallback
          className={cn(
            "font-semibold",
            compact ? "text-[8px]" : "text-[10px]"
          )}
        >
          {getProfileInitials(displayName)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 truncate">
        {prefix ? (
          <>
            {prefix}{" "}
            <span className="font-medium text-foreground/80">
              {displayName}
            </span>
          </>
        ) : (
          <span className="font-medium text-foreground/80">{displayName}</span>
        )}
      </span>
    </span>
  );
}
