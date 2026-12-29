import { apiFetch } from "@/lib/apiClient";
import { useMutation } from "@tanstack/react-query";
import { SyllabusInput } from "@/schema/upload";
import toast from "react-hot-toast";

interface UploadResponse {
  message?: string;
}

async function uploadSyllabus(data: SyllabusInput) {
  return apiFetch<UploadResponse>("/api/syllabus", {
    method: "POST",
    json: data,
  });
}

export function useUploadSyllabus() {
  return useMutation({
    mutationFn: uploadSyllabus,
    onSuccess: (data) => {
      toast.success(data?.message || "Uploaded successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to upload. Please try again.");
    },
  });
}
