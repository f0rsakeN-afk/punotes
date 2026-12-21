"use client";

import { useState, useEffect } from "react";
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
import { useAuthUser } from "@/components/shared/AuthProvider";
import { Link2, FileText, BookOpen, ScrollText, CheckCircle, Loader2, Users, Upload, AlertTriangle } from "lucide-react";
import { toast } from "react-hot-toast";
const FileDropZone = dynamic(
  () => import("@/components/upload/FileDropZone"),
  {
    ssr: false,
    loading: () => (
      <div className="h-28 animate-pulse rounded-lg bg-muted" aria-hidden="true" />
    ),
  }
);

interface ShareClientProps {
  branches: string[];
}

const TYPE_OPTIONS = {
  NOTES: { label: "Notes", icon: FileText },
  SYLLABUS: { label: "Syllabus", icon: BookOpen },
  PYQ: { label: "Past Questions", icon: ScrollText },
} as const;

type ResourceType = keyof typeof TYPE_OPTIONS;

interface Stats {
  userCount: number;
  anonymousUsers: number | null;
  notesCount: number;
  syllabusCount: number;
  pyqCount: number;
}

export default function ShareClient({ branches }: ShareClientProps) {
  const user = useAuthUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [uploadMethod, setUploadMethod] = useState<"link" | "upload">("link");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    url: "",
    branch: "",
    semester: "",
    type: "NOTES" as ResourceType,
    subject: "",
    title: "",
    description: "",
  });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/stats/about")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setStats(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Clear URL when switching upload methods
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm((prev) => ({ ...prev, url: "" }));
  }, [uploadMethod]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (uploadMethod === "upload" && !user) {
      toast.error("Sign in to upload files directly");
      return;
    }

    const newErrors: Record<string, string> = {};
    if (!form.url) newErrors.url = uploadMethod === "link" ? "Google Drive link is required" : "File is required";
    else if (uploadMethod === "link" && !form.url.includes("drive.google.com")) newErrors.url = "Only Google Drive links are accepted";
    if (!form.branch) newErrors.branch = "Branch is required";
    if (!form.semester) newErrors.semester = "Semester is required";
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
          subject: form.subject || undefined,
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
      toast.success("Link submitted! It will be reviewed by an admin.");
      // Loaded on demand - keeps canvas-confetti out of the initial page bundle.
      const { default: confetti } = await import("canvas-confetti");
      confetti({
        particleCount: 80,
        spread: 65,
        origin: { y: 0.65 },
        colors: ["#b4532a", "#d97706", "#a8a29e", "#e7e5e4"],
      });
      setForm({
        url: "",
        branch: "",
        semester: "",
        type: "NOTES",
        subject: "",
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
        description="Help the PU community by sharing study materials. Submit a Google Drive link and our admins will review it."
        className="mb-8"
      />

      {/* Stats Section */}
      {stats && (
        <div className="frame-line-bottom mb-8 grid grid-cols-2 gap-x-6 gap-y-6 pb-8 md:grid-cols-4">
          {[
            { icon: Users, label: "Registered Users", value: stats.userCount.toLocaleString() },
            { icon: FileText, label: "Notes", value: stats.notesCount },
            { icon: BookOpen, label: "Syllabus", value: stats.syllabusCount },
            { icon: ScrollText, label: "Past Questions", value: stats.pyqCount },
          ].map((stat) => (
            <div key={stat.label} className="flex items-center gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-card text-primary shadow-xs">
                <stat.icon className="size-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p className="font-heading text-xl leading-tight font-semibold tracking-tight tabular-nums text-foreground">
                  {stat.value}
                </p>
                <p className="truncate text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid w-full min-w-0 gap-6 lg:grid-cols-5 lg:items-start lg:gap-8">
        {/* Form */}
        <div className="min-w-0 lg:col-span-3">
          <Card className="min-w-0 overflow-hidden py-0">
            <CardContent className="min-w-0 p-6 sm:p-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Upload Method Toggle */}
                <Tabs value={uploadMethod} onValueChange={(v) => setUploadMethod(v as "link" | "upload")}>
                  <TabsList className="w-full">
                    <TabsTrigger value="link" className="flex-1 gap-1.5 px-2 text-xs sm:gap-2 sm:text-sm">
                      <Link2 className="hidden size-4 sm:block" />
                      Google Drive Link
                    </TabsTrigger>
                    <TabsTrigger value="upload" className="flex-1 gap-1.5 px-2 text-xs sm:gap-2 sm:text-sm">
                      <Upload className="hidden size-4 sm:block" />
                      Upload File
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="link" className="mt-4 space-y-2">
                    <Label htmlFor="url">
                      Google Drive Link <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="url"
                      placeholder="https://drive.google.com/..."
                      value={form.url}
                      onChange={(e) => { setForm({ ...form, url: e.target.value }); if (errors.url) setErrors((p) => ({ ...p, url: "" })); }}
                      required
                      aria-invalid={!!errors.url}
                      aria-describedby={errors.url ? "url-error" : undefined}
                    />
                    {errors.url && <p id="url-error" className="text-sm text-destructive" role="alert">{errors.url}</p>}
                    <p className="text-xs text-muted-foreground">
                      Make sure the link is publicly accessible (anyone with the link can view)
                    </p>
                  </TabsContent>

                  <TabsContent value="upload" className="mt-4 space-y-2">
                    {!user ? (
                      <div className="rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center">
                        <div className="mx-auto mb-3 grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                          <Upload className="size-4" aria-hidden="true" />
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          Sign in to upload files directly
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Guests can still share resources with a Google Drive link.
                        </p>
                        <Button asChild size="sm" variant="outline" className="mt-4">
                          <Link href="/handler/sign-in">Sign in to upload</Link>
                        </Button>
                      </div>
                    ) : (
                      <>
                        <Label>
                          File <span className="text-destructive">*</span>
                        </Label>
                        <FileDropZone
                          onUploadComplete={(url) => { setForm({ ...form, url }); if (errors.url) setErrors((p) => ({ ...p, url: "" })); }}
                        />
                        {errors.url && <p className="text-sm text-destructive" role="alert">{errors.url}</p>}
                        <p className="text-xs text-muted-foreground">
                          Max file size: 25MB. Accepted formats: PDF, DOCX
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
                    <SelectTrigger id="share-type" className="w-full">
                      <SelectValue>
                        <span className="flex items-center gap-2">
                          <SelectedTypeIcon className="size-4" />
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
                              <option.icon className="size-4" />
                              {option.label}
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                {/* Subject */}
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    placeholder="e.g., Mathematics, Physics"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  />
                </div>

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
                      <SelectTrigger id="share-branch" className="w-full" aria-invalid={!!errors.branch} aria-describedby={errors.branch ? "branch-error" : undefined} aria-required="true">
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
                      <SelectTrigger id="share-semester" className="w-full" aria-invalid={!!errors.semester} aria-describedby={errors.semester ? "semester-error" : undefined} aria-required="true">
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
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      Submit
                      <CheckCircle className="size-4" />
                    </>
                  )}
                </Button>

                {!user && (
                  <p className="text-center text-xs text-muted-foreground">
                    You&apos;re submitting as a guest.{" "}
                    <Link
                      href="/handler/sign-in"
                      className="rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/40"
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
                <AlertTriangle className="size-4" />
                <AlertTitle>Limited Storage</AlertTitle>
                <AlertDescription>
                  We have limited storage space. Please only upload necessary files. Avoid duplicates or low-quality scans. Compress images before uploading.
                </AlertDescription>
              </Alert>
              <div>
                <h2 className="mb-1 font-heading text-sm font-semibold">Use Your Own Google Drive</h2>
                <p className="text-muted-foreground">
                  Upload your study materials to your own Google Drive and paste the share link here. Make sure the file is publicly accessible.
                </p>
              </div>
              <div>
                <h2 className="mb-1 font-heading text-sm font-semibold">Link Requirements</h2>
                <ul className="list-inside list-disc space-y-1 text-muted-foreground">
                  <li>Must be a Google Drive link you own, OR upload a file directly</li>
                  <li>Google Drive: file must be publicly viewable (anyone with link can view)</li>
                  <li>Accepted formats: PDF, DOCX</li>
                  <li>Maximum file size: 25MB for direct upload, 100MB for Google Drive</li>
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
