"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { PageHeader } from "@/components/shared/PageHeader";
import { useAuth } from "@/components/shared/AuthProvider";
import { Link2, FileText, BookOpen, ScrollText, CheckCircle, Loader2, Users, Upload, AlertTriangle } from "lucide-react";
import { toast } from "react-hot-toast";
import type { AboutStatsData } from "@/lib/stats";
import { MAX_UPLOAD_SIZE_MB } from "@/lib/uploadLimits";
import { parseGoogleLink } from "@/utils/googleDrive";

const FileDropZone = dynamic(
  () => import("@/components/upload/FileDropZone"),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-[154px] animate-pulse rounded-xl border border-dashed border-border bg-muted/40"
        aria-hidden="true"
      />
    ),
  }
);

interface ShareClientProps {
  branches: string[];
  stats: AboutStatsData | null;
}

const TYPE_OPTIONS = {
  NOTES: { label: "Notes", icon: FileText },
  SYLLABUS: { label: "Syllabus", icon: BookOpen },
  PYQ: { label: "Past Questions", icon: ScrollText },
} as const;

type ResourceType = keyof typeof TYPE_OPTIONS;

export default function ShareClient({ branches, stats }: ShareClientProps) {
  const { user, isLoading: authLoading } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [uploadMethod, setUploadMethod] = useState<"link" | "upload">("link");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    url: "",
    branch: "",
    semester: "",
    type: "NOTES" as ResourceType,
    subject: "",
    year: "",
    title: "",
    description: "",
  });

  const handleUploadMethodChange = (value: string) => {
    const next = value as "link" | "upload";
    setUploadMethod(next);
    setForm((prev) => ({ ...prev, url: "" }));
    setErrors((prev) => ({ ...prev, url: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(false);

    if (uploadMethod === "upload" && authLoading) {
      return;
    }

    if (uploadMethod === "upload" && !user) {
      toast.error("Sign in to upload files directly");
      return;
    }

    const newErrors: Record<string, string> = {};
    if (!form.url) newErrors.url = uploadMethod === "link" ? "Google Drive or Docs link is required" : "File is required";
    else if (uploadMethod === "link" && !parseGoogleLink(form.url)) newErrors.url = "Enter a valid Google Drive, Docs, Sheets, or Slides link";
    if (!form.branch) newErrors.branch = "Branch is required";
    if (!form.semester) newErrors.semester = "Semester is required";
    if (form.type === "PYQ" && !/^\d{4}$/.test(form.year.trim())) {
      newErrors.year = "Enter a valid 4-digit year";
    }
    if (!form.title.trim()) newErrors.title = "Title is required";
    if (form.title.trim().length > 0 && form.title.trim().length < 3) newErrors.title = "Title must be at least 3 characters";
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/public-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: form.url,
          branch: form.branch,
          semester: form.semester,
          type: form.type,
          subject:
            form.type === "SYLLABUS"
              ? undefined
              : form.subject.trim() || undefined,
          year: form.type === "PYQ" ? form.year.trim() : undefined,
          title: form.title,
          description: form.description || undefined,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error || "Failed to submit link");
      }
      toast.success("Resource submitted! It will be reviewed by an admin.");
      setSubmitted(true);
      // Confetti is decoration only; skip the dynamic import and animation for
      // visitors who ask for reduced motion.
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!prefersReducedMotion) {
        // Loaded on demand - keeps canvas-confetti out of the initial page bundle.
        const { default: confetti } = await import("canvas-confetti");
        confetti({
          particleCount: 80,
          spread: 65,
          origin: { y: 0.65 },
          colors: ["#b4532a", "#d97706", "#a8a29e", "#e7e5e4"],
        });
      }
      setForm({
        url: "",
        branch: "",
        semester: "",
        type: "NOTES",
        subject: "",
        year: "",
        title: "",
        description: "",
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to submit link";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedType = TYPE_OPTIONS[form.type];
  const SelectedTypeIcon = selectedType.icon;

  return (
    <>
      <PageHeader
        eyebrow="Contribute"
        title="Share Resources"
        description="Help the PU community by sharing study materials. Submit a Google Drive or Docs link, or upload a PDF or DOCX directly. Our admins review every submission before it is published."
        className="mb-8"
      />

      {/* Stats Section */}
      {stats && (
        <dl className="frame-line-bottom mb-8 grid grid-cols-2 gap-x-6 gap-y-6 pb-8 md:grid-cols-4">
          {[
            { icon: Users, label: "Registered Users", value: stats.userCount.toLocaleString() },
            { icon: FileText, label: "Notes", value: stats.notesCount.toLocaleString() },
            { icon: BookOpen, label: "Syllabus", value: stats.syllabusCount.toLocaleString() },
            { icon: ScrollText, label: "Past Questions", value: stats.pyqCount.toLocaleString() },
          ].map((stat) => (
            <div key={stat.label} className="min-w-0">
              <dt className="flex items-center gap-2 text-[0.8125rem] leading-5 font-medium text-muted-foreground">
                <stat.icon
                  className="size-4 shrink-0 text-primary"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{stat.label}</span>
              </dt>
              <dd className="mt-2 font-heading text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums sm:text-[2rem]">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className="grid w-full min-w-0 gap-6 lg:grid-cols-5 lg:items-start lg:gap-8">
        {/* Form */}
        <div className="min-w-0 lg:col-span-3">
          <Card className="min-w-0 overflow-hidden py-0">
            <CardContent className="min-w-0 p-6 sm:p-8">
              {submitted ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-6 flex items-start gap-3 rounded-xl border border-success/30 bg-success/5 p-4 text-sm"
                >
                  <CheckCircle className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-foreground">Submission received</p>
                    <p className="mt-0.5 text-muted-foreground">
                      Your resource is queued for admin review. You can submit another below.
                    </p>
                  </div>
                </div>
              ) : null}
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Upload Method Toggle */}
                <Tabs value={uploadMethod} onValueChange={handleUploadMethodChange}>
                  <TabsList className="w-full">
                    <TabsTrigger value="link" className="h-11 flex-1 gap-1.5 px-2 text-xs sm:h-10 sm:gap-2 sm:text-sm">
                      <Link2 className="hidden size-4 sm:block" aria-hidden="true" />
                      Google Drive / Docs
                    </TabsTrigger>
                    <TabsTrigger value="upload" className="h-11 flex-1 gap-1.5 px-2 text-xs sm:h-10 sm:gap-2 sm:text-sm">
                      <Upload className="hidden size-4 sm:block" aria-hidden="true" />
                      Upload File
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="link" className="mt-4 space-y-2">
                    <Label htmlFor="url">
                      Google Drive / Docs Link <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="url"
                      placeholder="https://drive.google.com/... or https://docs.google.com/..."
                      value={form.url}
                      onChange={(e) => { setForm({ ...form, url: e.target.value }); if (errors.url) setErrors((p) => ({ ...p, url: "" })); }}
                      required
                      className="h-11 sm:h-10"
                      aria-invalid={!!errors.url}
                      aria-describedby={errors.url ? "url-error" : undefined}
                    />
                    {errors.url && <p id="url-error" className="text-sm text-destructive" role="alert">{errors.url}</p>}
                    <p className="text-xs text-muted-foreground">
                      Google Drive files and Google Docs, Sheets, or Slides links are accepted. Make sure the link is publicly accessible (anyone with the link can view) — we check it before accepting.
                    </p>
                  </TabsContent>

                  <TabsContent value="upload" className="mt-4 space-y-2">
                    {authLoading ? (
                      <div
                        className="h-[154px] animate-pulse rounded-xl border border-dashed border-border bg-muted/40"
                        aria-hidden="true"
                      />
                    ) : !user ? (
                      <div className="rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center">
                        <div className="mx-auto mb-3 grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                          <Upload className="size-4" aria-hidden="true" />
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          Sign in to upload files directly
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Guests can still share resources with a Google Drive or Docs link.
                        </p>
                        <Button asChild size="sm" variant="outline" className="mt-4 h-11 sm:h-9">
                          <Link href="/handler/sign-in">Sign in to upload</Link>
                        </Button>
                      </div>
                    ) : (
                      <>
                        <Label htmlFor="share-file">
                          File <span className="text-destructive">*</span>
                        </Label>
                        <FileDropZone
                          id="share-file"
                          aria-invalid={!!errors.url}
                          aria-describedby={errors.url ? "share-file-error" : undefined}
                          onUploadComplete={(url) => {
                            setForm((prev) => ({ ...prev, url }));
                            if (errors.url) setErrors((p) => ({ ...p, url: "" }));
                          }}
                          onUploadRemove={() => {
                            setForm((prev) => ({ ...prev, url: "" }));
                          }}
                        />
                        {errors.url && <p id="share-file-error" className="text-sm text-destructive" role="alert">{errors.url}</p>}
                        <p className="text-xs text-muted-foreground">
                          Max file size: {MAX_UPLOAD_SIZE_MB}MB. Accepted
                          formats: PDF, DOCX
                        </p>
                      </>
                    )}
                  </TabsContent>
                </Tabs>

                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="title">
                    Title <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="title"
                    placeholder="e.g., Data Structures Notes - Semester 3"
                    value={form.title}
                    onChange={(e) => { setForm({ ...form, title: e.target.value }); if (errors.title) setErrors((p) => ({ ...p, title: "" })); }}
                    required
                    className="h-11 sm:h-10"
                    aria-invalid={!!errors.title}
                    aria-describedby={errors.title ? "title-error" : undefined}
                  />
                  {errors.title && <p id="title-error" className="text-sm text-destructive" role="alert">{errors.title}</p>}
                </div>

                {/* Type */}
                <div className="space-y-2">
                  <Label htmlFor="share-type">Type <span className="text-destructive">*</span></Label>
                  <Select
                    value={form.type}
                    onValueChange={(v) => setForm({ ...form, type: v as typeof form.type })}
                  >
                    <SelectTrigger id="share-type" className="h-11 w-full sm:h-10" aria-required="true">
                      <SelectValue>
                        <span className="flex items-center gap-2">
                          <SelectedTypeIcon className="size-4" aria-hidden="true" />
                          {selectedType.label}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(TYPE_OPTIONS) as ResourceType[]).map((key) => {
                        const option = TYPE_OPTIONS[key];
                        return (
                          <SelectItem key={key} value={key}>
                            <div className="flex items-center gap-2">
                              <option.icon className="size-4" aria-hidden="true" />
                              {option.label}
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                {/* Subject (not needed for syllabus) */}
                {form.type !== "SYLLABUS" && (
                  <div className="space-y-2">
                    <Label htmlFor="subject">Subject</Label>
                    <Input
                      id="subject"
                      placeholder="e.g., Mathematics, Physics"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="h-11 sm:h-10"
                    />
                  </div>
                )}

                {/* Year for past questions */}
                {form.type === "PYQ" && (
                  <div className="space-y-2">
                    <Label htmlFor="year">
                      Exam Year <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="year"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="e.g., 2025"
                      value={form.year}
                      onChange={(e) => {
                        setForm({ ...form, year: e.target.value.replace(/\D/g, "").slice(0, 4) });
                        if (errors.year) setErrors((p) => ({ ...p, year: "" }));
                      }}
                      required
                      className="h-11 sm:h-10"
                      aria-invalid={!!errors.year}
                      aria-describedby={errors.year ? "year-error" : undefined}
                    />
                    {errors.year && (
                      <p id="year-error" className="text-sm text-destructive" role="alert">
                        {errors.year}
                      </p>
                    )}
                  </div>
                )}

                {/* Branch and Semester */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="share-branch">
                      Branch <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={form.branch}
                      onValueChange={(v) => { setForm({ ...form, branch: v }); if (errors.branch) setErrors((p) => ({ ...p, branch: "" })); }}
                    >
                      <SelectTrigger id="share-branch" className="h-11 w-full sm:h-10" aria-invalid={!!errors.branch} aria-describedby={errors.branch ? "branch-error" : undefined} aria-required="true">
                        <SelectValue placeholder="Select branch" />
                      </SelectTrigger>
                      <SelectContent>
                        {branches.map((b) => (
                          <SelectItem key={b} value={b}>
                            {b}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.branch && <p id="branch-error" className="text-sm text-destructive" role="alert">{errors.branch}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="share-semester">
                      Semester <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={form.semester}
                      onValueChange={(v) => { setForm({ ...form, semester: v }); if (errors.semester) setErrors((p) => ({ ...p, semester: "" })); }}
                    >
                      <SelectTrigger id="share-semester" className="h-11 w-full sm:h-10" aria-invalid={!!errors.semester} aria-describedby={errors.semester ? "semester-error" : undefined} aria-required="true">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 8 }, (_, i) => (
                          <SelectItem key={i + 1} value={String(i + 1)}>
                            Semester {i + 1}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.semester && <p id="semester-error" className="text-sm text-destructive" role="alert">{errors.semester}</p>}
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description (optional)</Label>
                  <Textarea
                    id="description"
                    placeholder="Brief description of what's in this file..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="min-h-[100px]"
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="h-11 w-full sm:h-10"
                  disabled={
                    isSubmitting || (uploadMethod === "upload" && authLoading)
                  }
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      Submit for review
                      <CheckCircle className="size-4" aria-hidden="true" />
                    </>
                  )}
                </Button>

                {!user && (
                  <p className="text-center text-xs text-muted-foreground">
                    You&apos;re submitting as a guest.{" "}
                    <Link
                      href="/handler/sign-in"
                      className="inline-flex min-h-11 items-center rounded-sm px-0.5 font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 sm:min-h-0"
                    >
                      Sign in
                    </Link>{" "}
                    to track your submissions.
                  </p>
                )}
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Guidelines */}
        <div className="min-w-0 lg:col-span-2">
          <Card className="min-w-0 overflow-hidden">
            <CardHeader>
              <CardTitle>Guidelines</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 text-sm">
              <Alert variant="warning">
                <AlertTriangle className="size-4" aria-hidden="true" />
                <AlertTitle>Limited Storage</AlertTitle>
                <AlertDescription>
                  We have limited storage space. Please only upload necessary files. Avoid duplicates or low-quality scans. Compress images before uploading.
                </AlertDescription>
              </Alert>
              <div>
                <h2 className="mb-1 font-heading text-sm font-semibold">Use Your Own Google Drive or Docs</h2>
                <p className="text-muted-foreground">
                  Upload your study materials to Google Drive, Docs, Sheets, or Slides and paste the share link here. Make sure the link is publicly accessible — every Google link is verified before it is accepted.
                </p>
              </div>
              <div>
                <h2 className="mb-1 font-heading text-sm font-semibold">Link Requirements</h2>
                <ul className="list-inside list-disc space-y-1 text-muted-foreground">
                  <li>Must be a Google Drive file or Google Docs, Sheets, or Slides link you own, OR upload a file directly</li>
                  <li>Google link must be publicly viewable (anyone with link can view)</li>
                  <li>Accepted formats: PDF, DOCX</li>
                  <li>
                    Maximum file size: {MAX_UPLOAD_SIZE_MB}MB for direct upload,
                    100MB for Google Drive
                  </li>
                </ul>
              </div>
              <div>
                <h2 className="mb-1 font-heading text-sm font-semibold">What Happens Next?</h2>
                <p className="text-muted-foreground">
                  Admins will review your submission. Approved links are added to the resource library for everyone.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
