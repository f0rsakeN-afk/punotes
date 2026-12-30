"use client";

import { useId, useRef, useState } from "react";
import { AlertCircle, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { MAX_UPLOAD_SIZE_MB } from "@/lib/uploadLimits";
import { ACCEPT_ATTR } from "./uploadValidation";

interface UploadDropzoneProps {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
  error?: string | null;
  id?: string;
  className?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

export default function UploadDropzone({
  onFiles,
  disabled = false,
  error,
  id,
  className,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepth = useRef(0);
  const generatedId = useId();
  const inputId = id ?? `${generatedId}-input`;
  const hintId = `${generatedId}-hint`;
  const errorId = `${generatedId}-error`;

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled) return;
    dragDepth.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = disabled ? "none" : "copy";
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepth.current = 0;
    setIsDragging(false);
    if (disabled) return;
    const files = Array.from(event.dataTransfer.files ?? []);
    if (files.length > 0) onFiles(files);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    // Reset so selecting the same file again (e.g. after cancelling/removing)
    // still fires onChange.
    event.target.value = "";
    if (files.length > 0) onFiles(files);
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative cursor-pointer rounded-xl border border-dashed p-6 text-center transition-[border-color,background-color] duration-200 ease-[var(--motion-ease-standard)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/40",
          isDragging
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50 hover:bg-muted/40",
          error && "border-destructive",
          disabled && "cursor-not-allowed opacity-60"
        )}
      >
        <p id={hintId} className="sr-only">
          PDF or DOCX, max {MAX_UPLOAD_SIZE_MB}MB. Drag and drop or click to
          browse.
        </p>
        <input
          id={inputId}
          type="file"
          aria-label="Choose a PDF or DOCX file to upload"
          aria-describedby={[hintId, error ? errorId : null, ariaDescribedBy]
            .filter(Boolean)
            .join(" ")}
          aria-invalid={error || ariaInvalid ? true : undefined}
          accept={ACCEPT_ATTR}
          onChange={handleInputChange}
          disabled={disabled}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 outline-none disabled:cursor-not-allowed"
        />
        <Upload
          className={cn(
            "mx-auto mb-3 size-8",
            isDragging ? "text-primary" : "text-muted-foreground"
          )}
          aria-hidden="true"
        />
        <p className="mb-1 text-sm font-medium">
          {isDragging ? "Drop file here" : "Drag & drop or click to browse"}
        </p>
        <p className="text-xs text-muted-foreground">
          PDF or DOCX · up to {MAX_UPLOAD_SIZE_MB} MB
        </p>
      </div>
      {error && (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
