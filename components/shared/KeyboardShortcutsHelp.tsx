"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const shortcuts: Array<{ keys: string; label: string }> = [
  { keys: "⌘/Ctrl K", label: "Open search" },
  { keys: "/", label: "Open search" },
  { keys: "d", label: "Toggle dark mode" },
  { keys: "f", label: "Go to favorites" },
  { keys: "s", label: "Go to share" },
  { keys: "g h", label: "Go home" },
  { keys: "?", label: "Show shortcuts" },
];

export function KeyboardShortcutsHelp({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            Move around PuNotes without leaving the keyboard.
          </DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2.5 text-sm">
          {shortcuts.map((shortcut) => (
            <div key={shortcut.keys} className="contents">
              <dt>
                <kbd className="inline-flex h-6 min-w-7 items-center justify-center rounded-md border border-border bg-muted/70 px-2 font-mono text-[11px] leading-none text-foreground">
                  {shortcut.keys}
                </kbd>
              </dt>
              <dd className="text-muted-foreground">{shortcut.label}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
