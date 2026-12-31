"use client";

import { useEffect, useRef, useState } from "react";
import { Star, FileText, BookOpen, ScrollText, Plus, FolderOpen, Folder, Trash2, Check, GripVertical, ExternalLink } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  RESOURCE_TYPE_LABEL,
  type ResourceType,
} from "@/lib/resourceMeta";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { showUndoToast } from "@/components/shared/UndoToast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "react-hot-toast";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/shared/PageHeader";
import { formatDisplayDate } from "@/lib/dates";
import {
  favoriteFallbackMeta,
  type Favorite,
} from "@/lib/favorites";
import { EmptyState } from "@/components/shared/EmptyState";
import { FilterChip } from "@/components/shared/FilterChip";
import { ResourceSkeleton } from "@/components/shared/ResourceCard";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
} from "@dnd-kit/core";
import type { DragStartEvent } from "@dnd-kit/core";

interface Collection {
  id: string;
  name: string;
  description: string | null;
  itemCount: number;
  createdAt: string;
}

async function request(input: string, init?: RequestInit) {
  const res = await fetch(input, init);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res;
}

async function requestJson<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await request(input, init);
  return (await res.json()) as T;
}

const typeIcons: Record<ResourceType, LucideIcon> = {
  NOTES: FileText,
  SYLLABUS: BookOpen,
  PYQ: ScrollText,
};

function DraggableFavorite({
  favorite,
  onRemove,
  onAddToCollection,
  collections,
  showAddToCollection,
}: {
  favorite: Favorite;
  onRemove: () => void;
  onAddToCollection?: (favoriteId: string, collectionId: string) => void;
  collections?: Collection[];
  showAddToCollection?: boolean;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: favorite.itemId,
    data: { favorite },
  });

  const TypeIcon = typeIcons[favorite.type] ?? FileText;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative",
        isDragging && "z-50 opacity-50"
      )}
    >
      <Card
        className="py-0 transition-[border-color,box-shadow] duration-200 ease-[var(--motion-ease-standard)] hover:border-foreground/15 hover:shadow-sm"
      >
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            {showAddToCollection && (
              <button
                type="button"
                {...attributes}
                {...listeners}
                aria-label="Drag to a collection"
                className="mt-0.5 grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 active:cursor-grabbing sm:size-8"
              >
                <GripVertical className="size-4" aria-hidden="true" />
              </button>
            )}
            <div
              aria-hidden="true"
              className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
            >
              <TypeIcon className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h3
                className="line-clamp-2 font-heading text-[0.95rem] leading-snug font-semibold tracking-tight text-foreground"
                title={favorite.meta.title}
              >
                {favorite.meta.title}
              </h3>
              {favorite.meta.subtitle ? (
                <p
                  className="mt-0.5 line-clamp-2 text-xs text-muted-foreground"
                  title={favorite.meta.subtitle}
                >
                  {favorite.meta.subtitle}
                </p>
              ) : null}
              <p className="mt-0.5 text-xs text-muted-foreground">
                Saved {formatDisplayDate(favorite.createdAt)}
              </p>
            </div>
            <Badge variant="secondary" className="shrink-0">
              {RESOURCE_TYPE_LABEL[favorite.type]}
            </Badge>
          </div>
          <div
            className={cn(
              "mt-3 flex flex-wrap items-center gap-2",
              showAddToCollection ? "ml-[5.5rem]" : "ml-12"
            )}
          >
            <Button size="sm" asChild>
              <Link href={favorite.meta.href}>
                Open
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
            {onAddToCollection && collections && collections.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="outline" className="h-9 gap-1.5 sm:h-8">
                    <Folder className="size-3.5" aria-hidden="true" />
                    Add to
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-44">
                  {collections.map((col) => (
                    <DropdownMenuItem
                      key={col.id}
                      onSelect={() => onAddToCollection(favorite.id, col.id)}
                      className="gap-2"
                    >
                      <Folder className="size-3.5" aria-hidden="true" />
                      {col.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="h-9 text-muted-foreground hover:text-destructive sm:h-8"
              onClick={onRemove}
            >
              Remove
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DroppableCollection({
  collection,
  onClick,
  isActive,
}: {
  collection: Collection;
  onClick?: () => void;
  isActive: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: collection.id,
  });

  return (
    <div
      ref={setNodeRef}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      aria-label={onClick ? `Open collection ${collection.name}` : undefined}
      className={cn(
        "rounded-xl border border-dashed outline-none transition-[border-color,background-color,transform] duration-200 ease-[var(--motion-ease-standard)] focus-visible:ring-2 focus-visible:ring-ring/40",
        onClick && "cursor-pointer",
        isOver
          ? "scale-[1.02] border-primary bg-primary/5"
          : "border-border hover:border-foreground/15 hover:bg-muted/20",
        isActive && "border-primary/50"
      )}
    >
      <Card className="border-0 bg-transparent py-0 shadow-none">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className={cn(
                "mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg transition-colors",
                isOver ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
              )}
            >
              <Folder className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-heading text-[0.9rem] leading-snug font-semibold tracking-tight text-foreground">
                {collection.name}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {collection.itemCount} item{collection.itemCount !== 1 ? "s" : ""}
              </p>
            </div>
            {isOver && (
              <Badge className="bg-primary text-primary-foreground">Drop here</Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SkeletonCard() {
  return <ResourceSkeleton />;
}

export default function FavoritesClient({
  initialFavorites,
  initialCollections,
}: {
  initialFavorites?: Favorite[];
  initialCollections?: Collection[];
}) {
  const hasInitialData = initialFavorites !== undefined && initialCollections !== undefined;
  const [loading, setLoading] = useState(!hasInitialData);
  const [favorites, setFavorites] = useState<Favorite[]>(initialFavorites ?? []);
  const [collections, setCollections] = useState<Collection[]>(initialCollections ?? []);
  const [activeTab, setActiveTab] = useState<"FAVORITES" | "COLLECTIONS">("FAVORITES");
  const [favoriteTab, setFavoriteTab] = useState<"ALL" | "NOTES" | "SYLLABUS" | "PYQ">("ALL");
  const [showCreateCollection, setShowCreateCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [creating, setCreating] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);
  const [collectionItems, setCollectionItems] = useState<Favorite[]>([]);
  const [loadingCollection, setLoadingCollection] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<Collection | null>(null);
  const selectedCollectionRef = useRef<Collection | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  useEffect(() => {
    selectedCollectionRef.current = selectedCollection;
  }, [selectedCollection]);

  useEffect(() => {
    // Server already provided initial data - skip the client fetch.
    if (hasInitialData) return;

    const controller = new AbortController();
    let active = true;

    const load = async () => {
      try {
        const [favoriteData, collectionData] = await Promise.all([
          requestJson<Favorite[]>("/api/favorites", {
            signal: controller.signal,
          }),
          requestJson<{ data: Collection[] }>("/api/collections", {
            signal: controller.signal,
          }),
        ]);
        if (!active) return;
        setFavorites(favoriteData);
        setCollections(collectionData.data);
        setLoadError(false);
      } catch (error) {
        if (
          !active ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        setLoadError(true);
        toast.error("Failed to load favorites");
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [hasInitialData, refreshKey]);

  const retryLoad = () => {
    setLoading(true);
    setLoadError(false);
    setRefreshKey((key) => key + 1);
  };

  const createCollection = async () => {
    if (!newCollectionName.trim()) return;
    setCreating(true);
    try {
      const created = await requestJson<Pick<Collection, "id" | "name" | "itemCount">>(
        "/api/collections",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: newCollectionName }),
        }
      );
      setCollections((prev) => [{ ...created, description: null, createdAt: new Date().toISOString() }, ...prev]);
      setNewCollectionName("");
      setShowCreateCollection(false);
      toast.success("Collection created");
    } catch {
      toast.error("Failed to create collection");
    } finally {
      setCreating(false);
    }
  };

  const deleteCollection = async (id: string) => {
    try {
      await request(`/api/collections/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      setCollections((prev) => prev.filter((c) => c.id !== id));
      if (selectedCollectionRef.current?.id === id) {
        setSelectedCollection(null);
        setCollectionItems([]);
      }
      toast.success("Collection deleted");
    } catch {
      toast.error("Failed to delete");
    }
  };

  const openCollection = async (collection: Collection) => {
    setSelectedCollection(collection);
    setLoadingCollection(true);
    try {
      const detail = await requestJson<{
        data: {
          items: {
            id: string;
            favoriteId?: string;
            type: string;
            itemId: string;
            addedAt: string;
          }[];
        };
      }>(`/api/collections/${encodeURIComponent(collection.id)}`);
      const favoriteByKey = new Map(
        favorites.map((favorite) => [
          `${favorite.type}:${favorite.itemId}`,
          favorite,
        ])
      );
      const items = detail.data.items.map((item) => {
        const type = item.type as "NOTES" | "SYLLABUS" | "PYQ";
        const matchingFavorite = favoriteByKey.get(`${type}:${item.itemId}`);
        return {
          // Collection items are addressed by their Favorite row id.
          id:
            item.favoriteId ??
            matchingFavorite?.id ??
            item.id,
          type,
          itemId: item.itemId,
          createdAt: item.addedAt,
          meta:
            matchingFavorite?.meta ??
            favoriteFallbackMeta(type, item.itemId),
        };
      });
      setCollectionItems(items);
    } catch {
      toast.error("Failed to load collection");
    } finally {
      setLoadingCollection(false);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(event.active.id as string);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);

    if (over && active.id !== over.id) {
      const collectionId = over.id as string;
      const favorite = favorites.find((f) => f.itemId === active.id);

      if (favorite) {
        try {
          await requestJson<unknown>(
            `/api/collections/${encodeURIComponent(collectionId)}/items`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ favoriteId: favorite.id }),
            }
          );
          setCollections((prev) =>
            prev.map((c) =>
              c.id === collectionId ? { ...c, itemCount: c.itemCount + 1 } : c
            )
          );
          toast.success("Added to collection");
        } catch {
          toast.error("Failed to add to collection");
        }
      }
    }
  };

  const removeFromCollection = async (favoriteId: string) => {
    if (!selectedCollection) return;
    const collection = selectedCollection;
    const removed = collectionItems.find((f) => f.id === favoriteId);
    try {
      await request(
        `/api/collections/${encodeURIComponent(collection.id)}/items?favoriteId=${encodeURIComponent(favoriteId)}`,
        { method: "DELETE" }
      );
      setCollectionItems((prev) => prev.filter((f) => f.id !== favoriteId));
      setCollections((prev) =>
        prev.map((c) =>
          c.id === collection.id
            ? { ...c, itemCount: Math.max(0, c.itemCount - 1) }
            : c
        )
      );
      showUndoToast("Removed from collection", async () => {
        await requestJson<unknown>(
          `/api/collections/${encodeURIComponent(collection.id)}/items`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ favoriteId }),
          }
        );
        if (
          removed &&
          selectedCollectionRef.current?.id === collection.id
        ) {
          setCollectionItems((prev) =>
            prev.some((f) => f.id === removed.id) ? prev : [...prev, removed]
          );
        }
        setCollections((prev) =>
          prev.map((c) =>
            c.id === collection.id
              ? { ...c, itemCount: c.itemCount + 1 }
              : c
          )
        );
      });
    } catch {
      toast.error("Failed to remove");
    }
  };

  const addToCollection = async (favoriteId: string, collectionId: string) => {
    try {
      await requestJson<unknown>(
        `/api/collections/${encodeURIComponent(collectionId)}/items`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ favoriteId }),
        }
      );
      setCollections((prev) =>
        prev.map((c) =>
          c.id === collectionId ? { ...c, itemCount: c.itemCount + 1 } : c
        )
      );
      toast.success("Added to collection");
    } catch {
      toast.error("Failed to add");
    }
  };

  const removeFavorite = async (type: "NOTES" | "SYLLABUS" | "PYQ", itemId: string) => {
    try {
      await request(
        `/api/favorites?type=${encodeURIComponent(type)}&itemId=${encodeURIComponent(itemId)}`,
        { method: "DELETE" }
      );
      setFavorites((prev) => prev.filter((f) => !(f.type === type && f.itemId === itemId)));
      showUndoToast("Removed from favorites", async () => {
        const created = await requestJson<{ data?: Favorite }>("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, itemId }),
        });
        if (created.data) {
          const restored = created.data;
          setFavorites((prev) =>
            prev.some(
              (f) =>
                f.id === restored.id ||
                (f.type === restored.type && f.itemId === restored.itemId)
            )
              ? prev
              : [restored, ...prev]
          );
        } else {
          const fresh = await requestJson<Favorite[]>("/api/favorites");
          setFavorites(fresh);
        }
      });
    } catch {
      toast.error("Failed to remove");
    }
  };

  const filteredFavorites = favorites.filter((f) =>
    favoriteTab === "ALL" ? true : f.type === favoriteTab
  );

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <>
        {/* Header */}
        <div className="mb-6">
          <PageHeader
            eyebrow="Library"
            title="My Favorites"
            description="Drag items into collections to keep them organized."
            className="mb-4"
          />

          {/* Main Tabs */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <FilterChip
              active={activeTab === "FAVORITES"}
              onClick={() => setActiveTab("FAVORITES")}
            >
              <Star className="size-3.5" aria-hidden="true" />
              Favorites
            </FilterChip>
            <FilterChip
              active={activeTab === "COLLECTIONS"}
              onClick={() => setActiveTab("COLLECTIONS")}
            >
              <FolderOpen className="size-3.5" aria-hidden="true" />
              Collections
            </FilterChip>
          </div>

          {activeTab === "FAVORITES" && (
            <div className="flex flex-wrap items-center gap-2">
              {(["ALL", "NOTES", "SYLLABUS", "PYQ"] as const).map((tab) => (
                <FilterChip
                  key={tab}
                  active={favoriteTab === tab}
                  onClick={() => setFavoriteTab(tab)}
                >
                  {tab === "ALL" ? "All" : RESOURCE_TYPE_LABEL[tab]}
                  {tab !== "ALL" && (
                    <span className="opacity-60">
                      ({favorites.filter((f) => f.type === tab).length})
                    </span>
                  )}
                </FilterChip>
              ))}
            </div>
          )}

          {activeTab === "COLLECTIONS" && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                {collections.length} collection{collections.length !== 1 ? "s" : ""} · Drag favorites onto collections to add
              </p>
              <Button
                size="sm"
                variant="outline"
                className="h-9 gap-1.5 sm:h-8"
                onClick={() => setShowCreateCollection(true)}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                New Collection
              </Button>
            </div>
          )}
        </div>

        {/* Create Collection Modal */}
        <Dialog open={showCreateCollection} onOpenChange={setShowCreateCollection}>
          <DialogContent className="sm:max-w-sm">
            <DialogTitle className="font-heading text-base font-semibold">
              Create Collection
            </DialogTitle>
            <DialogDescription className="sr-only">
              Name a new collection to group your favorite resources.
            </DialogDescription>
            <div className="flex gap-2">
              <Input
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                placeholder="e.g. Exam Prep, Semester 5..."
                aria-label="New collection name"
                className="flex-1"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && createCollection()}
              />
              <Button
                type="button"
                size="icon-lg"
                onClick={createCollection}
                disabled={creating || !newCollectionName.trim()}
                aria-label="Create collection"
              >
                <Check className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <AlertDialog
          open={deleteTarget !== null}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete collection?</AlertDialogTitle>
              <AlertDialogDescription>
                {deleteTarget
                  ? `“${deleteTarget.name}” and its saved item links will be permanently deleted. This can’t be undone.`
                  : ""}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                aria-label="Delete collection"
                onClick={() => {
                  const target = deleteTarget;
                  setDeleteTarget(null);
                  if (target) void deleteCollection(target.id);
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Selected Collection View */}
        {selectedCollection && activeTab === "COLLECTIONS" && (
          <div className="mb-8 rounded-xl border border-border bg-muted/25 p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Folder className="size-4 text-primary" aria-hidden="true" />
                <h2 className="font-heading font-semibold tracking-tight">{selectedCollection.name}</h2>
                <Badge variant="secondary" className="text-xs">
                  {collectionItems.length} item{collectionItems.length !== 1 ? "s" : ""}
                </Badge>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  className="size-9 text-destructive sm:size-8"
                  onClick={() => setDeleteTarget(selectedCollection)}
                  aria-label="Delete collection"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-9 sm:h-8"
                  onClick={() => setSelectedCollection(null)}
                >
                  Close
                </Button>
              </div>
            </div>

            {loadingCollection ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : collectionItems.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                This collection is empty. Drag favorites here to add them.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {collectionItems.map((fav) => {
                  const TypeIcon = typeIcons[fav.type] ?? FileText;
                  return (
                  <Card
                    key={fav.id}
                    className="py-0 transition-[border-color,box-shadow] duration-200 ease-[var(--motion-ease-standard)] hover:border-foreground/15 hover:shadow-sm"
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div
                          aria-hidden="true"
                          className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
                        >
                          <TypeIcon className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3
                            className="line-clamp-2 font-heading text-[0.95rem] leading-snug font-semibold tracking-tight text-foreground"
                            title={fav.meta.title}
                          >
                            {fav.meta.title}
                          </h3>
                          {fav.meta.subtitle ? (
                            <p
                              className="mt-0.5 line-clamp-2 text-xs text-muted-foreground"
                              title={fav.meta.subtitle}
                            >
                              {fav.meta.subtitle}
                            </p>
                          ) : null}
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Added {formatDisplayDate(fav.createdAt)}
                          </p>
                        </div>
                        <Badge variant="secondary" className="shrink-0">
                          {RESOURCE_TYPE_LABEL[fav.type]}
                        </Badge>
                      </div>
                      <div className="mt-3 ml-12 flex flex-wrap items-center gap-2">
                        <Button size="sm" asChild>
                          <Link href={fav.meta.href}>
                            Open
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </Link>
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-9 text-muted-foreground hover:text-destructive sm:h-8"
                          onClick={() => removeFromCollection(fav.id)}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          Remove
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Collections Grid - as drop targets */}
        {activeTab === "COLLECTIONS" && !selectedCollection && (
          <>
            {loading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : loadError ? (
              <EmptyState
                icon={<FolderOpen className="size-6" aria-hidden="true" />}
                title="Couldn't load collections"
                description="Check your connection and try again."
                actionLabel="Try again"
                onAction={retryLoad}
              />
            ) : collections.length === 0 ? (
              <EmptyState
                icon={<FolderOpen className="size-6" aria-hidden="true" />}
                title="No collections yet"
                description="Create collections to organize your favorites into exam-ready groups."
                actionLabel="Create Collection"
                onAction={() => setShowCreateCollection(true)}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {collections.map((col) => (
                  <DroppableCollection
                    key={col.id}
                    collection={col}
                    onClick={() => openCollection(col)}
                    isActive={activeDragId !== null}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Favorites Grid - draggable items */}
        {activeTab === "FAVORITES" && (
          <>
            {activeDragId && collections.length > 0 && (
              <div className="fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 px-4">
                <div className="mx-auto max-h-[45dvh] w-full max-w-xl space-y-3 overflow-y-auto rounded-xl border border-primary/25 bg-popover p-4 shadow-xl">
                  <p className="text-center text-sm text-muted-foreground">
                    <Folder className="mr-1.5 inline size-4" aria-hidden="true" />
                    Drop on a collection to add it
                  </p>
                  <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                    {collections.map((col) => (
                      <DroppableCollection
                        key={col.id}
                        collection={col}
                        isActive={activeDragId !== null}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
            {loading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : loadError ? (
              <EmptyState
                icon={<Star className="size-6" aria-hidden="true" />}
                title="Couldn't load favorites"
                description="Check your connection and try again."
                actionLabel="Try again"
                onAction={retryLoad}
              />
            ) : filteredFavorites.length === 0 ? (
              <EmptyState
                icon={<Star className="size-6" aria-hidden="true" />}
                title="No favorites yet"
                description="Star notes, syllabus, or past questions to save them here."
                actionLabel="Browse Notes"
                actionHref="/pdfs"
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFavorites.map((fav) => (
                  <DraggableFavorite
                    key={fav.id}
                    favorite={fav}
                    onRemove={() => removeFavorite(fav.type, fav.itemId)}
                    onAddToCollection={addToCollection}
                    collections={collections}
                    showAddToCollection={collections.length > 0}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </>

      <DragOverlay>
        {activeDragId && (
          <Card className="py-0 shadow-lg opacity-90">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <GripVertical className="size-4" aria-hidden="true" />
                <span className="line-clamp-1">
                  {favorites.find((f) => f.itemId === activeDragId)?.meta.title ??
                    "Dragging..."}
                </span>
              </div>
            </CardContent>
          </Card>
        )}
      </DragOverlay>
    </DndContext>
  );
}
