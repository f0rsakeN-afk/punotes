import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

async function getMe() {
  return apiFetch("/api/me");
}

export function useGetMe() {
  return useQuery({
    queryKey: ["getMe"],
    queryFn: getMe,
    staleTime: 10 * 60 * 1000,
  });
}
