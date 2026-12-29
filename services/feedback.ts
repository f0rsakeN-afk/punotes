import toast from "react-hot-toast";
import { feedbackInput } from "@/schema/feedbackSchema";
import { apiFetch } from "@/lib/apiClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getFeedbackResponse } from "@/types/feedback";

interface FeedbackSubmitResponse {
  message?: string;
}

async function sendFeedback(data: feedbackInput) {
  return apiFetch<FeedbackSubmitResponse>("/api/feedback", {
    method: "POST",
    json: data,
  });
}

export function useSendFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendFeedback,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["getFeedbackData"] });
      toast.success(data?.message || "Feedback submitted successfully.");
    },
    onError: (error) => {
      toast.error(
        error.message || "Failed to submit feedback. Please try again...",
      );
    },
  });
}

interface FeedbackListResponse {
  data?: getFeedbackResponse[];
  error?: string;
}

async function getFeedbackData(): Promise<getFeedbackResponse[]> {
  const response = await apiFetch<FeedbackListResponse>("/api/feedback");
  return response.data ?? [];
}

export function useGetFeedbackData() {
  return useQuery({
    queryKey: ["getFeedbackData"],
    queryFn: getFeedbackData,
    staleTime: 1000 * 60 * 60,
  });
}
