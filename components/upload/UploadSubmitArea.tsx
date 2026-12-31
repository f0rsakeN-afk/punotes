"use client";

import { AlertCircle, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { UploadFailedStage, UploadFlowPhase } from "./useAutoUpload";

interface UploadSubmitAreaProps {
  phase: UploadFlowPhase;
  failedStage: UploadFailedStage;
  error: string | null;
  publishLabel: string;
}

export default function UploadSubmitArea({
  phase,
  failedStage,
  error,
  publishLabel,
}: UploadSubmitAreaProps) {
  // Upload-stage failures are handled inside the file card (retry/choose
  // another file), so there is nothing to publish yet.
  if (
    phase === "idle" ||
    phase === "success" ||
    (phase === "error" && failedStage === "upload")
  ) {
    return null;
  }

  const uploading = phase === "uploading";
  const submitting = phase === "submitting";
  const submitError =
    phase === "error" && failedStage === "submit" ? error : null;

  return (
    <div className="space-y-3">
      {submitError && (
        <p
          role="alert"
          className="flex items-start gap-1.5 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{submitError}</span>
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        className="h-11 w-full sm:h-10"
        disabled={uploading || submitting}
        aria-busy={uploading || submitting}
      >
        {uploading ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Uploading file…
          </>
        ) : submitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Publishing…
          </>
        ) : (
          <>
            <Upload
              data-icon="inline-start"
              className="size-4"
              aria-hidden="true"
            />
            {submitError ? "Try publishing again" : publishLabel}
          </>
        )}
      </Button>
    </div>
  );
}
