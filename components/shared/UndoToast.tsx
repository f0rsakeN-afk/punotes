"use client";

import { RotateCcw } from "lucide-react";
import { toast } from "react-hot-toast";

/**
 * Show a toast with a single Undo action. react-hot-toast has no built-in
 * action button, so this renders a compact custom toast that matches the
 * app's popover tokens.
 */
export function showUndoToast(
  message: string,
  onUndo: () => Promise<void> | void
) {
  toast.custom(
    (t) => (
      <div
        role="status"
        className="pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-lg border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-lg"
        style={{ opacity: t.visible ? 1 : 0 }}
      >
        <span className="min-w-0">{message}</span>
        <button
          type="button"
          onClick={() => {
            toast.dismiss(t.id);
            void Promise.resolve(onUndo()).catch(() => {
              toast.error("Couldn't undo that action");
            });
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-primary transition-colors outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <RotateCcw className="size-3" aria-hidden="true" />
          Undo
        </button>
      </div>
    ),
    { duration: 6000 }
  );
}
