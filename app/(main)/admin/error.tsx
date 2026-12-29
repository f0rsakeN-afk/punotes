"use client";

import { useRouter } from "next/navigation";

import { ErrorState } from "@/components/shared/ErrorState";

export default function AdminError({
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
      : "Could not load this admin page. Please try again.";

  return (
    <ErrorState
      title="Admin page failed to load"
      message={message || "Could not load this admin page. Please try again."}
      digest={error.digest}
      onRetry={reset}
      onHome={() => router.push("/admin")}
    />
  );
}
