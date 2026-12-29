"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle, XCircle, ExternalLink, Clock, FileText, BookOpen, ScrollText } from "lucide-react";
import { toast } from "react-hot-toast";
import axios from "axios";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { RESOURCE_TYPE_LABEL } from "@/lib/resourceMeta";

interface PublicLink {
  id: string;
  url: string;
  branch: string;
  semester: string;
  type: "NOTES" | "SYLLABUS" | "PYQ";
  status: "PENDING" | "APPROVED" | "REJECTED";
  submittedBy: string | null;
  submitterEmail: string | null;
  title: string;
  description: string | null;
  adminNotes: string | null;
  createdAt: string;
}

const typeIcons = {
  NOTES: FileText,
  SYLLABUS: BookOpen,
  PYQ: ScrollText,
};

export default function PublicLinksClient({
  pendingLinks,
  reviewedLinks,
}: {
  pendingLinks: PublicLink[];
  reviewedLinks: PublicLink[];
}) {
  const [pending, setPending] = useState(pendingLinks);
  const [reviewed, setReviewed] = useState(reviewedLinks);
  const [processing, setProcessing] = useState<string | null>(null);

  const handleReview = async (id: string, status: "APPROVED" | "REJECTED") => {
    setProcessing(id);
    try {
      await axios.patch("/api/public-links/admin", { id, status });
      const link = pending.find((l) => l.id === id);
      setPending((prev) => prev.filter((l) => l.id !== id));
      setReviewed((prev) => [
        { ...link!, status, updatedAt: new Date().toISOString() } as PublicLink,
        ...prev,
      ]);
      toast.success(`Link ${status.toLowerCase()} successfully`);
    } catch {
      toast.error("Failed to update link");
    } finally {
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
            <Clock className="size-4" />
            Pending
            {pending.length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {pending.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="reviewed">
            <CheckCircle className="size-4" />
            Reviewed
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          {pending.length === 0 ? (
            <EmptyState
              icon={<Clock className="size-6" />}
              title="No pending submissions"
              description="New public link submissions will appear here for review."
            />
          ) : (
            <div className="space-y-4">
              {pending.map((link) => (
                <Card key={link.id} className="py-0">
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex items-center gap-2">
                          {(() => {
                            const Icon = typeIcons[link.type];
                            return Icon ? <Icon className="size-4 shrink-0 text-primary" /> : null;
                          })()}
                          <h3 className="min-w-0 flex-1 truncate font-heading font-semibold text-foreground">
                            {link.title}
                          </h3>
                          <Badge variant="outline" className="shrink-0">
                            {RESOURCE_TYPE_LABEL[link.type]}
                          </Badge>
                        </div>
                        <p className="mb-2 text-sm text-muted-foreground">
                          {link.branch} · Semester {link.semester}
                        </p>
                        {link.description && (
                          <p className="mb-2 text-sm text-muted-foreground">
                            {link.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          <span className="min-w-0 break-words">Submitted{link.submitterEmail ? ` by ${link.submitterEmail}` : " anonymously"}</span>
                          <span>·</span>
                          <span>{new Date(link.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-stretch">
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-sm text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
                        >
                          <ExternalLink className="size-3.5" />
                          View Link
                        </a>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-success hover:bg-success/10"
                          onClick={() => handleReview(link.id, "APPROVED")}
                          disabled={processing === link.id}
                        >
                          <CheckCircle className="size-4" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:bg-destructive/10"
                          onClick={() => handleReview(link.id, "REJECTED")}
                          disabled={processing === link.id}
                        >
                          <XCircle className="size-4" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="reviewed">
          {reviewed.length === 0 ? (
            <EmptyState
              icon={<CheckCircle className="size-6" />}
              title="No reviewed links yet"
              description="Approved and rejected submissions will appear here."
            />
          ) : (
            <div className="space-y-4">
              {reviewed.map((link) => (
                <Card key={link.id} className="py-0">
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex items-center gap-2">
                          {(() => {
                            const Icon = typeIcons[link.type];
                            return Icon ? <Icon className="size-4 shrink-0 text-primary" /> : null;
                          })()}
                          <h3 className="min-w-0 flex-1 truncate font-heading font-semibold text-foreground">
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
                        </p>
                        {link.adminNotes && (
                          <p className="mb-2 text-sm italic text-muted-foreground">
                            Admin note: {link.adminNotes}
                          </p>
                        )}
                      </div>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-sm text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
                      >
                        <ExternalLink className="size-3.5" />
                        View Link
                      </a>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </>
  );
}
