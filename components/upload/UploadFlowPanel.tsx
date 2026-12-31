"use client";

import {
  AlertCircle,
  CheckCircle2,
  File,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { formatUploadSize } from "@/lib/uploadLimits";
import UploadDropzone from "./UploadDropzone";
import type { UploadFailedStage, UploadFlowPhase } from "./useAutoUpload";

interface UploadFlowPanelProps {
  id?: string;
  file: File | null;
  phase: UploadFlowPhase;
  progress: number;
  error: string | null;
  failedStage: UploadFailedStage;
  cancelling: boolean;
  fileError: string | null;
  successTitle: string;
  onFiles: (files: File[]) => void;
  onRetry: () => void;
  onCancel: () => void;
  onClear: () => void;
  onReset: () => void;
}

export default function UploadFlowPanel({
  id,
  file,
  phase,
  progress,
  error,
  failedStage,
  cancelling,
  fileError,
  successTitle,
  onFiles,
  onRetry,
  onCancel,
  onClear,
  onReset,
}: UploadFlowPanelProps) {
  const busy = phase === "uploading" || phase === "submitting";
  const roundedProgress = Math.min(100, Math.max(0, Math.round(progress)));

  if (phase === "success") {
    return (
      <div className="space-y-4">
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-success/30 bg-success/5 p-4"
        >
          <div className="flex items-start gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-success/15">
              <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
            </div>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm font-medium text-foreground">
                {successTitle}
              </p>
              {file && (
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {file.name} · {formatUploadSize(file.size)}
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={onReset}
            className="h-11 w-full sm:h-10 sm:flex-1"
          >
            Upload another
          </Button>
          <DialogClose asChild>
            <Button type="button" className="h-11 w-full sm:h-10 sm:flex-1">
              Done
            </Button>
          </DialogClose>
        </div>
      </div>
    );
  }

  if (!file) {
    return (
      <UploadDropzone
        id={id}
        onFiles={onFiles}
        error={fileError}
        disabled={busy}
      />
    );
  }

  const uploadFailed = phase === "error" && failedStage === "upload";
  const uploaded = !uploadFailed && phase !== "uploading";

  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
      <div className="flex items-center gap-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10">
          <File className="size-4 text-primary" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{file.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatUploadSize(file.size)}
          </p>
        </div>
        {!busy && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onClear}
            aria-label="Remove selected file"
            className="size-11 shrink-0 sm:size-9"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      {phase === "uploading" && (
        <div className="space-y-2">
          <div
            role="progressbar"
            aria-label="Upload progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={roundedProgress}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full w-full origin-left bg-primary transition-transform duration-200 ease-[var(--motion-ease-standard)]"
              style={{ transform: `scaleX(${roundedProgress / 100})` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <p
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
              role="status"
              aria-live="polite"
            >
              <Loader2 className="size-3 animate-spin" aria-hidden="true" />
              {cancelling
                ? "Cancelling upload…"
                : `Uploading… ${roundedProgress}%`}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancel}
              disabled={cancelling}
              className="-mr-1 h-11 px-2 text-xs sm:h-8"
            >
              {cancelling ? "Cancelling…" : "Cancel"}
            </Button>
          </div>
        </div>
      )}

      {uploaded && (
        <p
          className="flex items-center gap-1.5 text-xs font-medium text-success"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
          {phase === "ready"
            ? "Uploaded — review details and publish."
            : "Uploaded"}
        </p>
      )}

      {uploadFailed && error && (
        <div className="space-y-3">
          <p
            className="flex items-start gap-1.5 text-sm text-destructive"
            role="alert"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{error}</span>
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              size="sm"
              onClick={onRetry}
              className="h-11 w-full sm:h-10 sm:flex-1"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Try upload again
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClear}
              className="h-11 w-full sm:h-10 sm:flex-1"
            >
              <Upload className="size-3.5" aria-hidden="true" />
              Choose another file
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
