import { useGetFeedbackData } from "@/services/feedback";
import { DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Loader } from "lucide-react";
import { ScrollArea } from "../ui/scroll-area";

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
            {data.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-border/70 p-3.5 transition-colors duration-150 hover:bg-muted/40"
              >
                <p className="text-sm leading-relaxed">{item.message}</p>
                <div className="mt-1.5 text-xs text-muted-foreground">
                  — {item.email ?? "Anonymous"}
                </div>
              </li>
            ))}
          </ul>
        )}
      </ScrollArea>
    </div>
  );
}
