import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";
import { PyqInput } from "@/schema/upload";
import toast from "react-hot-toast";

interface UploadResponse {
  message?: string;
}

async function postPYQ(data: PyqInput) {
  return apiFetch<UploadResponse>("/api/pyqs", {
    method: "POST",
    json: data,
  });
}

export function usePostPYQ(options?: { silent?: boolean }) {
  return useMutation({
    mutationFn: postPYQ,
    onSuccess: (data) => {
      if (!options?.silent) {
        toast.success(data?.message || "PYQs uploaded successfully.");
      }
    },
    onError: (error) => {
      if (!options?.silent) {
        toast.error(error.message || "Failed to submit PYQs.");
      }
    },
  });
}
