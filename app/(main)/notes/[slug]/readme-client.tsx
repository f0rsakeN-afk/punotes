"use client";

import { useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import axiosInstance from "@/services/axios";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  FileText,
  Loader,
  User,
} from "lucide-react";
import remarkGfm from "remark-gfm";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";

const ReactMarkdown = dynamic(
  () => import("react-markdown").then((mod) => mod.default),
  { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-lg bg-muted" /> }
);

export default function ReadmeClient() {
  const { slug } = useParams<{ slug: string }>();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["readme", slug],
    queryFn: async () => {
      const res = await axiosInstance.get(`/api/notes/${slug}`);
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          icon={<AlertCircle className="size-6 text-destructive" />}
          title="Failed to load note content"
          description="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => refetch()}
        />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          icon={<FileText className="size-6" />}
          title="Note not found"
          description="The requested note could not be found or has been removed."
          actionLabel="Browse Notes"
          actionHref="/pdfs"
        />
      </div>
    );
  }

  const isEmptyContent = !data.content || data.content.trim().length === 0;

  if (isEmptyContent) {
    return (
      <>
        <Button
          variant="ghost"
          size="sm"
          className="mb-6 gap-2 text-muted-foreground hover:text-primary"
          asChild
        >
          <Link href="/pdfs">
            <ArrowLeft className="size-4" />
            Back to Notes
          </Link>
        </Button>
        <div className="mx-auto max-w-2xl">
          <EmptyState
            icon={<FileText className="size-6" />}
            title="No content available"
            description="This note has no content yet. Please check back later or browse other notes."
            actionLabel="Browse Notes"
            actionHref="/pdfs"
          />
        </div>
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl">
      <Button
        variant="ghost"
        size="sm"
        className="mb-6 gap-2 text-muted-foreground hover:text-primary"
        asChild
      >
        <Link href="/pdfs">
          <ArrowLeft className="size-4" />
          Back to Notes
        </Link>
      </Button>

      <div className="mb-10 space-y-4">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="border-primary/20 bg-primary/10 text-primary">
            {data.branch}
          </Badge>
          <Badge variant="outline">Semester {data.semester}</Badge>
        </div>

        <PageHeader title={data.title} />

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-line py-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <User className="size-4" />
            <span>By PuNotes Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="size-4" />
            <span>
              {new Date(data.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>
        </div>
      </div>

      <Card className="py-0">
        <CardContent className="p-6 sm:p-8">
          <div className="prose max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {data.content}
            </ReactMarkdown>
          </div>
        </CardContent>
      </Card>

      <div className="border-t border-line mt-8 pt-6 text-center">
        <p className="text-sm text-muted-foreground">
          Found an error? Let us know via the feedback page or contribute to the repository.
        </p>
      </div>
    </div>
  );
}
