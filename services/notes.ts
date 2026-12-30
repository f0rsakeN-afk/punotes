import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";
import { NotesInput } from "@/schema/upload";
import toast from "react-hot-toast";

interface UploadResponse {
  message?: string;
}

async function uploadNotes(data: NotesInput) {
  return apiFetch<UploadResponse>("/api/notes", {
    method: "POST",
    json: data,
  });
}

export function useUploadNotes(options?: { silent?: boolean }) {
  return useMutation({
    mutationFn: uploadNotes,
    onSuccess: (data) => {
      if (!options?.silent) {
        toast.success(data?.message || "Notes posted successfully.");
      }
    },
    onError: (error) => {
      if (!options?.silent) {
        toast.error(error.message || "Failed to upload notes.");
      }
    },
  });
}
