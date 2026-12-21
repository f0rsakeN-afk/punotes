"use client";

import { useCallback, useMemo } from "react";
import { useQuery, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthUser } from "@/components/shared/AuthProvider";
import type { ResourceType } from "@/lib/resourceMeta";

type FavoriteType = ResourceType;

interface Favorite {
  id: string;
  userId: string;
  type: FavoriteType;
  itemId: string;
  createdAt: string;
}

async function fetchFavorites(): Promise<Favorite[]> {
  const res = await fetch("/api/favorites");
  if (!res.ok) throw new Error("Failed to load favorites");
  return res.json();
}

export const favoritesQueryOptions = queryOptions({
  queryKey: ["favorites"],
  queryFn: fetchFavorites,
  staleTime: 1000 * 60 * 5, // 5 minutes
});

export function useFavorites() {
  const queryClient = useQueryClient();
  const user = useAuthUser();
  const { data: fetchedFavorites = [], refetch } = useQuery({
    ...favoritesQueryOptions,
    enabled: !!user,
  });
  // Never leak a previous session's cached favorites into the signed-out UI.
  const favorites = user ? fetchedFavorites : [];

  // O(1) lookup set for per-card checks - avoids O(N*M) every render
  const favoritesSet = useMemo(
    () => new Set(favorites.map((f) => `${f.type}:${f.itemId}`)),
    [favorites]
  );

  const mutation = useMutation({
    mutationFn: async ({ type, itemId, action }: { type: FavoriteType; itemId: string; action: "add" | "remove" }) => {
      const res =
        action === "add"
          ? await fetch("/api/favorites", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ type, itemId }),
            })
          : await fetch(
              `/api/favorites?type=${encodeURIComponent(type)}&itemId=${encodeURIComponent(itemId)}`,
              { method: "DELETE" }
            );
      if (!res.ok) throw new Error("Failed to update favorite");
    },
    onMutate: async ({ type, itemId, action }) => {
      await queryClient.cancelQueries({ queryKey: ["favorites"] });
      const previous = queryClient.getQueryData<Favorite[]>(["favorites"]);
      const key = `${type}:${itemId}`;
      queryClient.setQueryData<Favorite[]>(["favorites"], (old = []) => {
        if (action === "add" && !old.some(f => `${f.type}:${f.itemId}` === key)) {
          return [...old, { id: `optimistic-${key}`, userId: "me", type, itemId, createdAt: new Date().toISOString() }];
        }
        if (action === "remove") return old.filter(f => `${f.type}:${f.itemId}` !== key);
        return old;
      });
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(["favorites"], ctx.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });

  const toggleFavorite = useCallback(
    async (type: FavoriteType, itemId: string) => {
      const key = `${type}:${itemId}`;
      const isFav = favoritesSet.has(key);
      await mutation.mutateAsync({ type, itemId, action: isFav ? "remove" : "add" });
    },
    [favoritesSet, mutation]
  );

  const isFavorited = useCallback((type: FavoriteType, itemId: string) => favoritesSet.has(`${type}:${itemId}`), [favoritesSet]);
  const isFavoritedFast = useCallback((type: FavoriteType, itemId: string) => favoritesSet.has(`${type}:${itemId}`), [favoritesSet]);

  return { favorites, favoritesSet, toggleFavorite, isFavorited, isFavoritedFast, refetch, isMutating: mutation.isPending };
}
