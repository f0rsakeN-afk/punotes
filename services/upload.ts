import { useMutation } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { upload } from "@imagekit/next";
import {
  ImageKitAbortError,
  ImageKitInvalidRequestError,
  ImageKitServerError,
  ImageKitUploadNetworkError,
} from "@imagekit/next";

interface UploadResponse {
  url: string;
  fileId: string;
  name: string;
  size: number;
}

interface UploadAuthParams {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
}

class UploadAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadAuthError";
  }
}

async function getAuthParams(signal?: AbortSignal): Promise<UploadAuthParams> {
  const response = await fetch("/api/upload-auth", { signal });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    if (response.status === 401) {
      throw new UploadAuthError("Please sign in again to upload files.");
    }
    if (response.status === 429) {
      throw new UploadAuthError(
        data?.error || "Too many uploads. Wait a moment and try again."
      );
    }
    throw new UploadAuthError(
      data?.error || "Uploads are unavailable right now. Please try again."
    );
  }
  return response.json();
}

function isAbortError(error: unknown): boolean {
  if (error instanceof ImageKitAbortError) return true;
  return (
    (error instanceof DOMException &&
      (error.name === "AbortError" || error.name === "TimeoutError")) ||
    (error instanceof Error && error.name === "AbortError")
  );
}

export function getUploadErrorMessage(error: unknown): string {
  if (isAbortError(error)) return "Upload cancelled.";
  if (error instanceof UploadAuthError) return error.message;
  if (error instanceof ImageKitInvalidRequestError) {
    return "Couldn't process this file. Make sure it's a valid PDF or DOCX.";
  }
  if (error instanceof ImageKitUploadNetworkError) {
    return "Upload failed — check your connection and try again.";
  }
  if (error instanceof ImageKitServerError) {
    return "Upload service is temporarily unavailable. Please try again.";
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Upload failed. Please try again.";
}

export function useUploadFile(options?: { silent?: boolean }) {
  return useMutation({
    mutationFn: async ({
      file,
      onProgress,
      signal,
    }: {
      file: File;
      onProgress?: (progress: number) => void;
      signal?: AbortSignal;
    }): Promise<UploadResponse> => {
      const abortController = new AbortController();
      const abortFromExternal = () => abortController.abort();
      if (signal?.aborted) abortController.abort();
      signal?.addEventListener("abort", abortFromExternal, { once: true });

      try {
        const authParams = await getAuthParams(abortController.signal);

        const uploadResponse = await upload({
          ...authParams,
          file,
          fileName: file.name,
          folder: "/punotes",
          useUniqueFileName: true,
          onProgress: (event) => {
            if (!onProgress) return;
            const total = event.total || file.size;
            const percent = total > 0 ? (event.loaded / total) * 100 : 0;
            onProgress(Math.min(100, Math.max(0, percent)));
          },
          abortSignal: abortController.signal,
        });

        return {
          url: uploadResponse.url || "",
          fileId: uploadResponse.fileId || "",
          name: uploadResponse.name || "",
          size: uploadResponse.size || 0,
        };
      } finally {
        signal?.removeEventListener("abort", abortFromExternal);
      }
    },
    onSuccess: () => {
      if (!options?.silent) toast.success("File uploaded successfully");
    },
    onError: (error: unknown) => {
      if (!options?.silent) toast.error(getUploadErrorMessage(error));
    },
  });
}
