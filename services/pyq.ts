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

export function usePostPYQ() {
  return useMutation({
    mutationFn: postPYQ,
    onSuccess: (data) => {
      toast.success(data?.message || "PYQs uploaded successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to submit PYQs.");
    },
  });
}
