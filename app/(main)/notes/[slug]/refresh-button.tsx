"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";

export function RefreshButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      size="sm"
      className="h-9 sm:h-8"
      disabled={isPending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RotateCw
        className={isPending ? "size-4 animate-spin" : "size-4"}
        aria-hidden="true"
      />
      {isPending ? "Retrying..." : "Try again"}
    </Button>
  );
}
