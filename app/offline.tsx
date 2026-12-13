import Link from "next/link";
import { WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function Offline() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
        <WifiOff className="size-6" />
      </div>
      <h1 className="font-heading text-2xl font-bold tracking-tight">You are offline</h1>
      <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
        Check your internet connection. Some pages are available offline once visited.
      </p>
      <Button asChild className="mt-2">
        <Link href="/">Go home</Link>
      </Button>
    </div>
  );
}
