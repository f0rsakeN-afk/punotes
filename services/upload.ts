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

async function getAuthParams(signal?: AbortSignal): Promise<UploadAuthParams> {
  const response = await fetch("/api/upload-auth", { signal });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(data?.error || "Failed to get upload auth params");
  }
  return response.json();
}

function isAbortError(error: unknown): boolean {
  if (error instanceof ImageKitAbortError) return true;
  return (
    error instanceof DOMException &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  );
}

export function useUploadFile() {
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
      toast.success("File uploaded successfully");
    },
    onError: (error: unknown) => {
      if (isAbortError(error)) {
        toast.error("Upload cancelled");
      } else if (error instanceof ImageKitInvalidRequestError) {
        toast.error(`Invalid request: ${error.message}`);
      } else if (error instanceof ImageKitUploadNetworkError) {
        toast.error("Network error during upload");
      } else if (error instanceof ImageKitServerError) {
        toast.error(`Server error: ${error.message}`);
      } else if (
        error instanceof Error &&
        error.message.includes("Failed to get upload auth params")
      ) {
        toast.error("Please sign in to upload files");
      } else {
        toast.error("Failed to upload file");
      }
    },
  });
}
