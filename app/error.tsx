"use client";

import { useRouter } from "next/navigation";

import { ErrorState } from "@/components/shared/ErrorState";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  const message =
    process.env.NODE_ENV === "development"
      ? error.message
      : "An unexpected error occurred. Please try again.";

  return (
    <html lang="en">
      <body className="antialiased">
        <ErrorState
          message={message || "An unexpected error occurred. Please try again."}
          digest={error.digest}
          onRetry={reset}
          onHome={() => router.push("/")}
        />
      </body>
    </html>
  );
}
