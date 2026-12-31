"use client";

import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { CheckCircle, XCircle, ExternalLink, Clock, FileText, BookOpen, ScrollText } from "lucide-react";
import { toast } from "react-hot-toast";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { apiFetch } from "@/lib/apiClient";
import { formatDateTime, formatDisplayDate } from "@/lib/dates";
import { RESOURCE_TYPE_LABEL } from "@/lib/resourceMeta";
import {
  getProfileInitials,
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
  type PublicUserProfile,
} from "@/lib/userProfile";

interface PublicLink {
  id: string;
  url: string;
  branch: string;
  semester: string;
  type: "NOTES" | "SYLLABUS" | "PYQ";
  status: "PENDING" | "APPROVED" | "REJECTED";
  submitter: PublicUserProfile | null;
  title: string;
  description: string | null;
  subject?: string | null;
  year?: string | null;
  fileSize?: string | null;
  adminNotes: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

function SubmitterLabel({
  submitter,
}: {
  submitter: PublicUserProfile | null;
}) {
  const displayName = sanitizeDisplayName(submitter?.displayName);
  if (!displayName) {
    return <span>Submitted anonymously</span>;
  }
  const profileImageUrl = sanitizeProfileImageUrl(submitter?.profileImageUrl);
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <Avatar className="size-5">
        {profileImageUrl && (
          <AvatarImage
            src={profileImageUrl}
            alt=""
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
          />
        )}
        <AvatarFallback className="text-[10px] font-semibold">
          {getProfileInitials(displayName)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 break-words">
        Submitted by{" "}
        <span className="font-medium text-foreground">{displayName}</span>
      </span>
    </span>
  );
}

const PAGE_SIZE = 10;

const typeIcons = {
  NOTES: FileText,
  SYLLABUS: BookOpen,
  PYQ: ScrollText,
};

function Pagination({
  page,
  totalPages,
  total,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm text-muted-foreground">
      <span>
        Page {page} of {totalPages} · {total} total
      </span>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-11 sm:h-8"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
        >
          Previous
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-11 sm:h-8"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export default function PublicLinksClient({
  pendingLinks,
  reviewedLinks,
  reviewedTotal,
}: {
  pendingLinks: PublicLink[];
  reviewedLinks: PublicLink[];
  reviewedTotal: number;
}) {
  const [pending, setPending] = useState(pendingLinks);
  const [reviewed, setReviewed] = useState(reviewedLinks);
  const [processing, setProcessing] = useState<string | null>(null);
  const [pendingPage, setPendingPage] = useState(1);
  const [reviewedPage, setReviewedPage] = useState(1);
  const [reviewTarget, setReviewTarget] = useState<{
    link: PublicLink;
    status: "APPROVED" | "REJECTED";
  } | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const processingRef = useRef(false);

  const pendingTotalPages = Math.max(1, Math.ceil(pending.length / PAGE_SIZE));
  const reviewedTotalPages = Math.max(1, Math.ceil(reviewed.length / PAGE_SIZE));
  const safePendingPage = Math.min(pendingPage, pendingTotalPages);
  const safeReviewedPage = Math.min(reviewedPage, reviewedTotalPages);

  const visiblePending = useMemo(
    () =>
      pending.slice(
        (safePendingPage - 1) * PAGE_SIZE,
        safePendingPage * PAGE_SIZE
      ),
    [pending, safePendingPage]
  );
  const visibleReviewed = useMemo(
    () =>
      reviewed.slice(
        (safeReviewedPage - 1) * PAGE_SIZE,
        safeReviewedPage * PAGE_SIZE
      ),
    [reviewed, safeReviewedPage]
  );

  const openReview = (link: PublicLink, status: "APPROVED" | "REJECTED") => {
    setErrorMessage(null);
    setAdminNotes("");
    setReviewTarget({ link, status });
  };

  const handleReview = async () => {
    if (!reviewTarget || processingRef.current) return;
    const { link, status } = reviewTarget;
    processingRef.current = true;
    setProcessing(link.id);
    setErrorMessage(null);
    try {
      const payload = await apiFetch<{ data?: PublicLink }>(
        "/api/public-links/admin",
        {
          method: "PATCH",
          json: {
            id: link.id,
            status,
            adminNotes: adminNotes.trim() || undefined,
          },
        }
      );

      const updated: PublicLink = payload.data
        ? { ...link, ...payload.data }
        : {
            ...link,
            status,
            adminNotes: adminNotes.trim() || null,
            updatedAt: new Date().toISOString(),
          };

      setPending((prev) => prev.filter((item) => item.id !== link.id));
      setReviewed((prev) => [
        updated,
        ...prev.filter((item) => item.id !== link.id),
      ]);
      setPendingPage(1);
      setReviewedPage(1);
      setReviewTarget(null);
      setAdminNotes("");
      toast.success(`Link ${status.toLowerCase()} successfully`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update link";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      processingRef.current = false;
      setProcessing(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Public Link Submissions"
        description="Review and approve links submitted by users."
        className="mb-8"
      />

      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="pending">
            <Clock className="size-4" aria-hidden="true" />
            Pending
            {pending.length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {pending.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="reviewed">
            <CheckCircle className="size-4" aria-hidden="true" />
            Reviewed
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          {pending.length === 0 ? (
            <EmptyState
              icon={<Clock className="size-6" aria-hidden="true" />}
              title="No pending submissions"
              description="New public link submissions will appear here for review."
            />
          ) : (
            <>
              <div className="space-y-4">
                {visiblePending.map((link) => (
                  <Card key={link.id} className="py-0">
                    <CardContent className="p-5 sm:p-6">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex items-center gap-2">
                            {(() => {
                              const Icon = typeIcons[link.type];
                              return Icon ? (
                                <Icon
                                  className="size-4 shrink-0 text-primary"
                                  aria-hidden="true"
                                />
                              ) : null;
                            })()}
                            <h3 className="min-w-0 flex-1 break-words font-heading font-semibold text-foreground">
                              {link.title}
                            </h3>
                            <Badge variant="outline" className="shrink-0">
                              {RESOURCE_TYPE_LABEL[link.type]}
                            </Badge>
                          </div>
                          <p className="mb-2 text-sm text-muted-foreground">
                            {link.branch} · Semester {link.semester}
                            {link.year ? ` · ${link.year}` : ""}
                          </p>
                          {link.description && (
                            <p className="mb-2 text-sm break-words text-muted-foreground">
                              {link.description}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                            <SubmitterLabel submitter={link.submitter} />
                            <span>·</span>
                            <span>{formatDisplayDate(link.createdAt)}</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-stretch">
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 sm:min-h-8"
                          >
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                            View Link
                          </a>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-11 text-success hover:bg-success/10 sm:h-8"
                            onClick={() => openReview(link, "APPROVED")}
                            disabled={processing === link.id}
                          >
                            <CheckCircle className="size-4" aria-hidden="true" />
                            Approve
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-11 text-destructive hover:bg-destructive/10 sm:h-8"
                            onClick={() => openReview(link, "REJECTED")}
                            disabled={processing === link.id}
                          >
                            <XCircle className="size-4" aria-hidden="true" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Pagination
                page={safePendingPage}
                totalPages={pendingTotalPages}
                total={pending.length}
                onChange={setPendingPage}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="reviewed">
          {reviewed.length === 0 ? (
            <EmptyState
              icon={<CheckCircle className="size-6" aria-hidden="true" />}
              title="No reviewed links yet"
              description="Approved and rejected submissions will appear here."
            />
          ) : (
            <>
              {reviewedTotal > reviewedLinks.length ? (
                <p className="mb-4 text-xs text-muted-foreground">
                  Showing the latest {reviewedLinks.length} of {reviewedTotal}{" "}
                  reviewed submissions. Older decisions are hidden from this
                  view.
                </p>
              ) : null}
              <div className="space-y-4">
                {visibleReviewed.map((link) => (
                  <Card key={link.id} className="py-0">
                    <CardContent className="p-5 sm:p-6">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex items-center gap-2">
                            {(() => {
                              const Icon = typeIcons[link.type];
                              return Icon ? (
                                <Icon
                                  className="size-4 shrink-0 text-primary"
                                  aria-hidden="true"
                                />
                              ) : null;
                            })()}
                            <h3 className="min-w-0 flex-1 break-words font-heading font-semibold text-foreground">
                              {link.title}
                            </h3>
                            <Badge
                              variant={link.status === "APPROVED" ? "success" : "destructive"}
                              className="shrink-0"
                            >
                              {link.status === "APPROVED" ? "Approved" : "Rejected"}
                            </Badge>
                          </div>
                          <p className="mb-2 text-sm text-muted-foreground">
                            {link.branch} · Semester {link.semester}
                            {link.year ? ` · ${link.year}` : ""}
                          </p>
                          {link.adminNotes && (
                            <p className="mb-2 text-sm break-words italic text-muted-foreground">
                              Admin note: {link.adminNotes}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                            <SubmitterLabel submitter={link.submitter} />
                            <span>·</span>
                            <span>
                              {formatDisplayDate(link.createdAt)}
                              {link.reviewedAt
                                ? ` · Reviewed ${formatDateTime(link.reviewedAt)}`
                                : ""}
                            </span>
                          </div>
                        </div>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 sm:min-h-8"
                        >
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                          View Link
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Pagination
                page={safeReviewedPage}
                totalPages={reviewedTotalPages}
                total={reviewed.length}
                onChange={setReviewedPage}
              />
            </>
          )}
        </TabsContent>
      </Tabs>

      <Dialog
        open={reviewTarget !== null}
        onOpenChange={(open) => {
          if (!open && !processing) {
            setReviewTarget(null);
            setAdminNotes("");
            setErrorMessage(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogTitle className="font-heading text-base font-semibold">
            {reviewTarget?.status === "APPROVED"
              ? "Approve submission?"
              : "Reject submission?"}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {reviewTarget?.status === "APPROVED"
              ? `This will publish "${reviewTarget?.link.title}" to the public ${reviewTarget ? RESOURCE_TYPE_LABEL[reviewTarget.link.type].toLowerCase() : ""} library.`
              : `"${reviewTarget?.link.title}" will be marked as rejected and will not be published.`}
          </DialogDescription>
          <div className="space-y-2">
            <label htmlFor="review-notes" className="text-sm font-medium text-foreground">
              Admin notes {reviewTarget?.status === "REJECTED" ? "(recommended)" : "(optional)"}
            </label>
            <Textarea
              id="review-notes"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Add a short note for the submitter..."
            />
          </div>
          {errorMessage && (
            <p className="text-sm text-destructive" role="alert">
              {errorMessage}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setReviewTarget(null)}
              disabled={processing !== null}
              className="h-11 sm:h-8"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={reviewTarget?.status === "REJECTED" ? "destructive" : "default"}
              onClick={handleReview}
              disabled={processing !== null}
              className="h-11 sm:h-8"
            >
              {processing !== null
                ? "Saving..."
                : reviewTarget?.status === "APPROVED"
                  ? "Approve & Publish"
                  : "Reject"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
