"use client";

import { LogIn, Lock } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface AuthGateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AuthGateDialog({ open, onOpenChange }: AuthGateDialogProps) {
  const pathname = usePathname();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-sm" aria-describedby={undefined}>
        <DialogTitle className="sr-only">Sign in required</DialogTitle>
        <DialogDescription className="sr-only">You need to sign in to view and download notes</DialogDescription>
        {/* Header */}
        <div className="border-b border-border/70 bg-muted/30 px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <Lock className="size-4" />
            </div>
            <div>
              <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
                Sign in to continue
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Create a free account to view and download notes.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="m-0 flex-row items-center justify-between gap-3 rounded-b-xl border-t border-border/70 bg-muted/20 px-6 py-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-muted-foreground"
          >
            Cancel
          </Button>
          <Button size="sm" asChild className="gap-1.5">
            <Link href={`/handler/signin?after=${encodeURIComponent(pathname)}`}>
              <LogIn className="size-3.5" />
              Sign in
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
