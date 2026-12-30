"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getUploadErrorMessage, useUploadFile } from "@/services/upload";

export type UploadFlowPhase =
  | "idle"
  | "uploading"
  | "ready"
  | "submitting"
  | "success"
  | "error";

export type UploadFailedStage = "upload" | "submit" | null;

interface UseAutoUploadOptions {
  /** Persist the metadata once the user publishes the uploaded file. */
  submit: (url: string, file: File) => Promise<void>;
  onSuccess?: () => void;
}

const SILENT_UPLOAD = { silent: true } as const;

function getSubmitErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Couldn't save this upload. Please try again.";
}

/**
 * Orchestrates the file-first upload flow:
 *
 * file selected → background upload to ImageKit → user reviews auto-filled
 * metadata → publish saves metadata → done.
 *
 * Keeps the uploaded URL when only the metadata request fails so retrying
 * doesn't re-upload the file. Uses a run token so aborted/cancelled runs can
 * never overwrite newer state.
 */
export function useAutoUpload({ submit, onSuccess }: UseAutoUploadOptions) {
  const uploadMutation = useUploadFile(SILENT_UPLOAD);
  const { mutateAsync: uploadFile } = uploadMutation;

  const [file, setFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<UploadFlowPhase>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [failedStage, setFailedStage] = useState<UploadFailedStage>(null);
  const [cancelling, setCancelling] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const uploadedUrlRef = useRef<string | null>(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const runIdRef = useRef(0);
  const lastProgressRef = useRef(-1);
  const submitRef = useRef(submit);
  const onSuccessRef = useRef(onSuccess);
  const fileRef = useRef<File | null>(null);

  useEffect(() => {
    submitRef.current = submit;
    onSuccessRef.current = onSuccess;
  });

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
      uploadedUrlRef.current = null;
      fileRef.current = selectedFile;
      lastProgressRef.current = -1;

      setFile(selectedFile);
      setPhase("uploading");
      setProgress(0);
      setError(null);
      setFailedStage(null);
      setCancelling(false);

      try {
        const result = await uploadFile({
          file: selectedFile,
          onProgress: (value) => {
            const rounded = Math.min(100, Math.max(0, Math.round(value)));
            if (rounded === lastProgressRef.current) return;
            lastProgressRef.current = rounded;
            if (
              mountedRef.current &&
              runIdRef.current === runId &&
              !controller.signal.aborted
            ) {
              setProgress(rounded);
            }
          },
          signal: controller.signal,
        });

        if (!mountedRef.current || runIdRef.current !== runId) return;
        if (abortRef.current === controller) abortRef.current = null;
        if (controller.signal.aborted) return;

        uploadedUrlRef.current = result.url;
        setProgress(100);
        setPhase("ready");
      } catch (err) {
        if (!mountedRef.current || runIdRef.current !== runId) return;
        if (abortRef.current === controller) abortRef.current = null;
        setCancelling(false);

        if (controller.signal.aborted) {
          uploadedUrlRef.current = null;
          setFailedStage("upload");
          setError("Upload cancelled.");
          setProgress(0);
          setPhase("error");
          return;
        }

        setFailedStage("upload");
        setError(getUploadErrorMessage(err));
        setProgress(0);
        setPhase("error");
      } finally {
        if (runIdRef.current === runId) busyRef.current = false;
      }
    },
    [uploadFile]
  );

  const publish = useCallback(async () => {
    if (busyRef.current) return;
    const url = uploadedUrlRef.current;
    const selectedFile = fileRef.current;
    if (!url || !selectedFile) return;

    busyRef.current = true;
    const runId = ++runIdRef.current;
    setPhase("submitting");
    setError(null);
    setFailedStage(null);

    try {
      await submitRef.current(url, selectedFile);
      if (!mountedRef.current || runIdRef.current !== runId) return;
      setPhase("success");
      onSuccessRef.current?.();
    } catch (err) {
      if (!mountedRef.current || runIdRef.current !== runId) return;
      setFailedStage("submit");
      setError(getSubmitErrorMessage(err));
      setPhase("error");
    } finally {
      if (runIdRef.current === runId) busyRef.current = false;
    }
  }, []);

  const retry = useCallback(async () => {
    if (busyRef.current) return;
    if (failedStage === "submit" && uploadedUrlRef.current) {
      await publish();
      return;
    }
    if (fileRef.current) {
      await startUpload(fileRef.current);
    }
  }, [failedStage, publish, startUpload]);

  const cancel = useCallback(() => {
    if (!abortRef.current) return;
    setCancelling(true);
    abortRef.current.abort();
  }, []);

  const clear = useCallback(() => {
    runIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    uploadedUrlRef.current = null;
    fileRef.current = null;
    busyRef.current = false;
    lastProgressRef.current = -1;
    setFile(null);
    setPhase("idle");
    setProgress(0);
    setError(null);
    setFailedStage(null);
    setCancelling(false);
  }, []);

  return {
    file,
    phase,
    progress,
    error,
    failedStage,
    cancelling,
    busy: phase === "uploading" || phase === "submitting",
    startUpload,
    publish,
    retry,
    cancel,
    clear,
  };
}
