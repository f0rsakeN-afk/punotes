"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAuth } from "@/components/shared/AuthProvider";
import type { ResourceType } from "@/lib/resourceMeta";

type FavoriteType = ResourceType;

interface Favorite {
  id: string;
  userId: string;
  type: FavoriteType;
  itemId: string;
  createdAt: string;
}

interface FavoritesContextValue {
  favorites: Favorite[];
  favoritesSet: Set<string>;
  toggleFavorite: (type: FavoriteType, itemId: string) => Promise<void>;
  isFavorited: (type: FavoriteType, itemId: string) => boolean;
  isFavoritedFast: (type: FavoriteType, itemId: string) => boolean;
  refetch: () => Promise<unknown>;
  isMutating: boolean;
}

async function fetchFavorites({ signal }: { signal: AbortSignal }): Promise<Favorite[]> {
  const res = await fetch("/api/favorites", { signal });
  if (!res.ok) throw new Error("Failed to load favorites");
  return res.json();
}

export const favoritesQueryOptions = queryOptions({
  queryKey: ["favorites"],
  queryFn: fetchFavorites,
  staleTime: 1000 * 60 * 5, // 5 minutes
});

const EMPTY_FAVORITES: Favorite[] = [];

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

/**
 * Owns the single favorites query and mutation for a resource page. A grid can
 * render dozens of cards, so sharing one observer avoids mounting N identical
 * queries/mutations and N optimistic cache subscribers.
 */
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { user, isLoading: authLoading } = useAuth();
  const { data: fetchedFavorites = EMPTY_FAVORITES, refetch } = useQuery({
    ...favoritesQueryOptions,
    enabled: !authLoading && !!user,
  });
  // Never leak a previous session's cached favorites into the signed-out UI.
  const favorites = useMemo(
    () => (user ? fetchedFavorites : EMPTY_FAVORITES),
    [user, fetchedFavorites]
  );

  // O(1) lookup set for per-card checks - avoids O(N*M) every render
  const favoritesSet = useMemo(
    () => new Set(favorites.map((f) => `${f.type}:${f.itemId}`)),
    [favorites]
  );

  const mutation = useMutation({
    mutationFn: async ({
      type,
      itemId,
      action,
    }: {
      type: FavoriteType;
      itemId: string;
      action: "add" | "remove";
    }) => {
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
        if (action === "add" && !old.some((f) => `${f.type}:${f.itemId}` === key)) {
          return [
            ...old,
            {
              id: `optimistic-${key}`,
              userId: "me",
              type,
              itemId,
              createdAt: new Date().toISOString(),
            },
          ];
        }
        if (action === "remove") {
          return old.filter((f) => `${f.type}:${f.itemId}` !== key);
        }
        return old;
      });
      return { previous };
    },
    onError: (_err, { type, itemId, action }, ctx) => {
      // Roll back only the failed item so a concurrent toggle on another card
      // isn't clobbered by a stale full-list snapshot.
      const key = `${type}:${itemId}`;
      queryClient.setQueryData<Favorite[]>(["favorites"], (old = []) => {
        if (action === "add") {
          return old.filter((f) => `${f.type}:${f.itemId}` !== key);
        }
        const previousItem = ctx?.previous?.find(
          (f) => `${f.type}:${f.itemId}` === key
        );
        if (
          previousItem &&
          !old.some((f) => `${f.type}:${f.itemId}` === key)
        ) {
          return [...old, previousItem];
        }
        return old;
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });

  const { mutateAsync } = mutation;

  const toggleFavorite = useCallback(
    async (type: FavoriteType, itemId: string) => {
      const key = `${type}:${itemId}`;
      const isFav = favoritesSet.has(key);
      await mutateAsync({ type, itemId, action: isFav ? "remove" : "add" });
    },
    [favoritesSet, mutateAsync]
  );

  const isFavorited = useCallback(
    (type: FavoriteType, itemId: string) => favoritesSet.has(`${type}:${itemId}`),
    [favoritesSet]
  );

  const isMutating = mutation.isPending;
  const value = useMemo<FavoritesContextValue>(
    () => ({
      favorites,
      favoritesSet,
      toggleFavorite,
      isFavorited,
      isFavoritedFast: isFavorited,
      refetch,
      isMutating,
    }),
    [
      favorites,
      favoritesSet,
      toggleFavorite,
      isFavorited,
      refetch,
      isMutating,
    ]
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error("useFavorites must be used within a FavoritesProvider");
  }
  return context;
}
