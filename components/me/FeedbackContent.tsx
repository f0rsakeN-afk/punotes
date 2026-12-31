import { useGetFeedbackData } from "@/services/feedback";
import { DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Loader } from "lucide-react";
import { formatDateTime } from "@/lib/dates";
import { ScrollArea } from "../ui/scroll-area";
import {
  getProfileInitials,
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
} from "@/lib/userProfile";

export default function FeedbackContent() {
  const { data, isLoading, isError } = useGetFeedbackData();

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle>Feedback</DialogTitle>
        <DialogDescription>
          All feedback submitted by users.
        </DialogDescription>
      </DialogHeader>

      <ScrollArea className="h-64 pr-2">
        {isLoading && (
          <div className="flex justify-center py-10">
            <Loader className="size-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {isError && (
          <div className="py-10 text-center text-sm text-destructive">
            Failed to load feedback. Please try again.
          </div>
        )}

        {!isLoading && !isError && (!data || data.length === 0) && (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No feedback has been submitted yet.
          </div>
        )}

        {data && data.length > 0 && (
          <ul className="space-y-3">
            {data.map((item) => {
              const name = sanitizeDisplayName(item.name) ?? "Anonymous";
              const profileImageUrl = sanitizeProfileImageUrl(
                item.profileImageUrl
              );
              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-border p-3.5 transition-colors duration-150 hover:bg-muted/40"
                >
                  <p className="text-sm leading-relaxed">{item.message}</p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <Avatar className="size-5">
                      {profileImageUrl && (
                        <AvatarImage
                          src={profileImageUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                      <AvatarFallback className="text-[10px] font-semibold">
                        {getProfileInitials(name)}
                      </AvatarFallback>
                    </Avatar>
                    <span>by {name}</span>
                    {item.createdAt ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <time dateTime={item.createdAt}>
                          {formatDateTime(item.createdAt)}
                        </time>
                      </>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </ScrollArea>
    </div>
  );
}
