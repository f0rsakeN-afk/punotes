"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Upload, X, File, Loader2, CheckCircle2, AlertCircle, Ban } from "lucide-react";
import { toast } from "react-hot-toast";
import { useUploadFile } from "@/services/upload";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  MAX_UPLOAD_SIZE_BYTES,
  MAX_UPLOAD_SIZE_MB,
} from "@/lib/uploadLimits";
const ACCEPTED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const ACCEPT_ATTR =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function validateFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return "Only PDF and DOCX files are accepted";
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return `File too large. Maximum size is ${MAX_UPLOAD_SIZE_MB}MB.`;
  }
  return null;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface FileDropZoneProps {
  onUploadComplete: (url: string) => void;
  className?: string;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

export default function FileDropZone({
  onUploadComplete,
  className,
  id,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: FileDropZoneProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [cancelling, setCancelling] = useState(false);

  const mutation = useUploadFile();
  const generatedId = useId();
  const inputId = id ?? `${generatedId}-input`;
  const hintId = `${generatedId}-hint`;
  const describedBy = [hintId, ariaDescribedBy].filter(Boolean).join(" ");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  const handleFile = useCallback((selectedFile: File) => {
    const error = validateFile(selectedFile);
    if (error) {
      setUploadError(error);
      toast.error(error);
      return;
    }
    setUploadError(null);
    setFile(selectedFile);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) {
        handleFile(droppedFile);
      }
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      handleFile(selectedFile);
    }
  };

  const handleUpload = () => {
    if (!file || mutation.isPending) return;
    setUploadError(null);
    setProgress(0);
    setCancelling(false);

    const controller = new AbortController();
    abortRef.current = controller;

    mutation.mutate(
      { file, onProgress: setProgress, signal: controller.signal },
      {
        onSuccess: (data) => {
          if (abortRef.current === controller) abortRef.current = null;
          setCancelling(false);
          setFile(null);
          setProgress(0);
          onUploadComplete(data.url);
        },
        onError: (error: unknown) => {
          if (abortRef.current === controller) abortRef.current = null;
          setCancelling(false);
          setProgress(0);
          if (controller.signal.aborted) {
            setUploadError("Upload cancelled");
            return;
          }
          const err = error as { message?: string };
          setUploadError(err.message || "Upload failed");
        },
      }
    );
  };

  const handleCancel = () => {
    if (!abortRef.current) return;
    setCancelling(true);
    abortRef.current.abort();
  };

  const handleClear = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setCancelling(false);
    setFile(null);
    setUploadError(null);
    setProgress(0);
    mutation.reset();
  };

  const roundedProgress = Math.round(progress);

  return (
    <div className={cn("space-y-3", className)}>
      {!file ? (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={cn(
            "relative cursor-pointer rounded-xl border border-dashed p-8 text-center transition-[border-color,background-color] duration-200 ease-[var(--motion-ease-standard)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/40",
            isDragging
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/50 hover:bg-muted/40",
            (uploadError || ariaInvalid) && "border-destructive"
          )}
        >
          <p id={hintId} className="sr-only">
            PDF or DOCX, max {MAX_UPLOAD_SIZE_MB}MB. Drag and drop or click
            to browse.
          </p>
          <input
            id={inputId}
            type="file"
            aria-label="Choose a PDF or DOCX file to upload"
            aria-describedby={describedBy}
            aria-invalid={ariaInvalid || undefined}
            accept={ACCEPT_ATTR}
            onChange={handleInputChange}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 outline-none"
          />
          <Upload
            className={cn(
              "mx-auto mb-3 size-9",
              isDragging ? "text-primary" : "text-muted-foreground"
            )}
            aria-hidden="true"
          />
          <p className="mb-1 text-sm font-medium">
            {isDragging ? "Drop file here" : "Drag & drop or click to browse"}
          </p>
          <p className="text-xs text-muted-foreground">
            PDF or DOCX, max {MAX_UPLOAD_SIZE_MB}MB
          </p>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10">
              <File className="size-4 text-primary" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">{formatSize(file.size)}</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={handleClear}
              disabled={mutation.isPending}
              aria-label="Remove selected file"
              className="size-9 shrink-0 sm:size-8"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </div>

          {mutation.isPending && (
            <div className="space-y-2">
              <div className="space-y-1">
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
                    style={{ transform: `scaleX(${progress / 100})` }}
                  />
                </div>
                <p
                  className="flex items-center gap-1 text-xs text-muted-foreground"
                  role="status"
                  aria-live="polite"
                >
                  <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                  {cancelling
                    ? "Cancelling upload..."
                    : `Uploading... ${roundedProgress}%`}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCancel}
                disabled={cancelling}
                className="w-full"
              >
                <Ban className="size-3.5" aria-hidden="true" />
                {cancelling ? "Cancelling..." : "Cancel upload"}
              </Button>
            </div>
          )}

          {mutation.isSuccess && (
            <div className="flex items-center gap-1 text-sm text-success" role="status">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Uploaded successfully
            </div>
          )}

          {uploadError && (
            <div className="flex items-center gap-1 text-sm text-destructive" role="alert">
              <AlertCircle className="size-4" aria-hidden="true" />
              {uploadError}
            </div>
          )}

          {!mutation.isPending && !mutation.isSuccess && (
            <Button type="button" size="lg" onClick={handleUpload} className="w-full">
              <Upload data-icon="inline-start" className="size-4" aria-hidden="true" />
              {uploadError ? "Try upload again" : "Upload File"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
