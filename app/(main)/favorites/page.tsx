import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionIdentity } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { enrichFavorites } from "@/lib/favoritesServer";
import { PRIVATE_ROBOTS } from "@/lib/seo";
import FavoritesClient from "./favorites-client";

export const metadata: Metadata = {
  title: "My Favorites",
  description: "View your saved notes, syllabus, and past questions",
  robots: PRIVATE_ROBOTS,
};

export default async function FavoritesPage() {
  const session = await getSessionIdentity();

  if (!session) {
    redirect("/handler/sign-in");
  }
  if (session.blocked) {
    redirect("/");
  }
  const userId = session.stackUser.id;

  // Server-render initial data alongside auth: eliminates the
  // auth -> skeleton -> client-fetch waterfall (and a 2nd Stack
  // verification inside /api/favorites + /api/collections).
  const [favoriteRows, collections] = await Promise.all([
    prisma.favorite.findMany({
      where: { userId },
      select: { id: true, type: true, itemId: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.collection.findMany({
      where: { userId },
      include: { _count: { select: { items: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const favorites = await enrichFavorites(favoriteRows);

  return (
    <FavoritesClient
      initialFavorites={favorites}
      initialCollections={collections.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        itemCount: c._count.items,
        createdAt: c.createdAt.toISOString(),
      }))}
    />
  );
}
