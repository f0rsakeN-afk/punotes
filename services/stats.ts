import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export interface Stats {
  userCount: number;
  anonymousUsers: number | null;
  notesCount: number;
  syllabusCount: number;
  pyqCount: number;
}

export function useGetStats() {
  return useQuery<Stats>({
    queryKey: ["stats"],
    queryFn: () => apiFetch<Stats>("/api/stats/about"),
    staleTime: 1000 * 60 * 60, // 1 hour
    gcTime: 1000 * 60 * 60 * 24, // 24 hours
  });
}
