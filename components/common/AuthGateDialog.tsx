"use client";

import { LogIn, Lock } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface AuthGateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Resource noun shown in the gate copy, e.g. "notes" or "resources". */
  resourceLabel?: string;
}

export function AuthGateDialog({
  open,
  onOpenChange,
  resourceLabel = "resources",
}: AuthGateDialogProps) {
  const pathname = usePathname();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-sm">
        <DialogTitle className="sr-only">Sign in required</DialogTitle>
        <DialogDescription className="sr-only">
          You need to sign in to view and download {resourceLabel}
        </DialogDescription>
        {/* Header */}
        <div className="border-b border-line bg-muted/30 px-6 py-5">
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
            >
              <Lock className="size-4" />
            </div>
            <div>
              <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
                Sign in to continue
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Create a free account to view and download {resourceLabel}.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="m-0 flex-row items-center justify-between gap-3 rounded-b-xl border-t border-line bg-muted/20 px-6 py-4">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-muted-foreground"
          >
            Cancel
          </Button>
          <Button asChild className="gap-1.5">
            <Link href={`/handler/sign-in?after=${encodeURIComponent(pathname)}`}>
              <LogIn className="size-3.5" aria-hidden="true" />
              Sign in
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
