"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  File,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from "lucide-react";
import { useUploadFile, getUploadErrorMessage } from "@/services/upload";
import { Button } from "@/components/ui/button";
import { formatUploadSize } from "@/lib/uploadLimits";
import UploadDropzone from "./UploadDropzone";
import { validateUploadFile } from "./uploadValidation";

type Phase = "idle" | "uploading" | "uploaded" | "error";

interface FileDropZoneProps {
  onUploadComplete: (url: string) => void;
  onUploadRemove?: () => void;
  className?: string;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

export default function FileDropZone({
  onUploadComplete,
  onUploadRemove,
  className,
  id,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: FileDropZoneProps) {
  const [file, setFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const mutation = useUploadFile({ silent: true });
  const { mutateAsync: uploadFile } = mutation;
  const abortRef = useRef<AbortController | null>(null);
  const runIdRef = useRef(0);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runIdRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
      busyRef.current = false;
    };
  }, []);

  const startUpload = useCallback(
    async (selectedFile: File) => {
      if (busyRef.current) return;
      busyRef.current = true;
      const runId = ++runIdRef.current;
      const controller = new AbortController();
      abortRef.current = controller;

      setFile(selectedFile);
      setPhase("uploading");
      setProgress(0);
      setError(null);
      setCancelling(false);

      try {
        const result = await uploadFile({
          file: selectedFile,
          onProgress: (value) => {
            if (
              mountedRef.current &&
              runIdRef.current === runId &&
              !controller.signal.aborted
            ) {
              setProgress(value);
            }
          },
          signal: controller.signal,
        });

        if (!mountedRef.current || runIdRef.current !== runId) return;
        if (abortRef.current === controller) abortRef.current = null;
        if (controller.signal.aborted) return;

        setProgress(100);
        setPhase("uploaded");
        onUploadComplete(result.url);
      } catch (err) {
        if (!mountedRef.current || runIdRef.current !== runId) return;
        if (abortRef.current === controller) abortRef.current = null;
        setCancelling(false);
        if (controller.signal.aborted) {
          setError("Upload cancelled.");
          setProgress(0);
          setPhase("error");
          return;
        }
        setError(getUploadErrorMessage(err));
        setProgress(0);
        setPhase("error");
      } finally {
        if (runIdRef.current === runId) busyRef.current = false;
      }
    },
    [uploadFile, onUploadComplete]
  );

  const handleFiles = (files: File[]) => {
    if (busyRef.current) return;
    if (files.length > 1) {
      setFileError("Upload one file at a time.");
      return;
    }
    const selected = files[0];
    const validationError = validateUploadFile(selected);
    if (validationError) {
      setFileError(validationError);
      return;
    }
    setFileError(null);
    void startUpload(selected);
  };

  const handleCancel = () => {
    if (!abortRef.current) return;
    setCancelling(true);
    abortRef.current.abort();
  };

  const handleClear = () => {
    runIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    busyRef.current = false;
    setFile(null);
    setPhase("idle");
    setProgress(0);
    setError(null);
    setFileError(null);
    setCancelling(false);
    onUploadRemove?.();
  };

  const busy = phase === "uploading";

  if (!file) {
    return (
      <UploadDropzone
        id={id}
        className={className}
        onFiles={handleFiles}
        error={fileError}
        disabled={busy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
      />
    );
  }

  const roundedProgress = Math.min(100, Math.max(0, Math.round(progress)));

  return (
    <div className={className}>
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
              onClick={handleClear}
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
              variant="outline"
              size="sm"
              onClick={handleCancel}
              disabled={cancelling}
              className="h-11 w-full sm:h-10"
            >
              <Ban className="size-3.5" aria-hidden="true" />
              {cancelling ? "Cancelling…" : "Cancel upload"}
            </Button>
          </div>
        )}

        {phase === "uploaded" && (
          <div
            className="flex items-center gap-1.5 text-sm text-success"
            role="status"
            aria-live="polite"
          >
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            File uploaded — attach the details and submit.
          </div>
        )}

        {phase === "error" && error && (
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
                onClick={() => void startUpload(file)}
                className="w-full sm:flex-1"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Try again
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClear}
                className="w-full sm:flex-1"
              >
                <Upload className="size-3.5" aria-hidden="true" />
                Choose another file
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
