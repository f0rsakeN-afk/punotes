"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch } from "@/lib/apiClient";
import {
  ACADEMIC_BRANCHES,
  ACADEMIC_SEMESTERS,
  notesHrefForPreference,
  type AcademicBranch,
  type AcademicSemester,
} from "@/lib/academicOptions";
import { RESOURCE_TYPE_LABEL } from "@/lib/resourceMeta";
import type { ResourceRequestPrefill } from "@/lib/resourceRequests";
import { resourceRequestSchema } from "@/schema/resourceRequest";

type RequestType = "NOTES" | "SYLLABUS" | "PYQ";

interface FieldErrors {
  branch?: string;
  semester?: string;
  type?: string;
  subject?: string;
  note?: string;
}

interface SubmittedRequest {
  branch: AcademicBranch;
  semester: AcademicSemester;
  type: RequestType;
  subject: string | null;
}

export default function RequestsClient({
  initialPrefill,
  signedIn,
}: {
  initialPrefill: ResourceRequestPrefill;
  signedIn: boolean;
}) {
  const [branch, setBranch] = useState(initialPrefill.branch ?? "");
  const [semester, setSemester] = useState(initialPrefill.semester ?? "");
  const [type, setType] = useState<RequestType>(initialPrefill.type ?? "NOTES");
  const [subject, setSubject] = useState(initialPrefill.subject ?? "");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedRequest | null>(null);

  const clearFieldError = (field: keyof FieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = resourceRequestSchema.safeParse({
      branch,
      semester,
      type,
      subject,
      note,
    });
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          (field === "branch" ||
            field === "semester" ||
            field === "type" ||
            field === "subject" ||
            field === "note") &&
          !nextErrors[field]
        ) {
          nextErrors[field] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        const first = Object.values(nextErrors)[0];
        setError(first ?? "Check the form and try again.");
      } else {
        setError(parsed.error.issues[0]?.message ?? "Check the form and try again.");
      }
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const result = await apiFetch<{ message: string }>(
        "/api/resource-requests",
        {
          method: "POST",
          json: parsed.data,
        }
      );
      const saved: SubmittedRequest = {
        branch: parsed.data.branch,
        semester: parsed.data.semester,
        type: parsed.data.type,
        subject: parsed.data.subject ?? null,
      };
      setSubmitted(saved);
      setNote("");
      toast.success(result.message || "Request submitted");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not submit your request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Card>
        <CardContent className="space-y-5 p-6 text-center sm:p-8">
          <span
            aria-hidden="true"
            className="mx-auto grid size-12 place-items-center rounded-full bg-success/10 text-success"
          >
            <CheckCircle2 className="size-5" />
          </span>
          <div className="space-y-1.5">
            <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground">
              Request received
            </h2>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
              We review requests as they come in. Your request for{" "}
              {RESOURCE_TYPE_LABEL[submitted.type].toLowerCase()} in{" "}
              {submitted.branch}, Semester {submitted.semester}
              {submitted.subject ? ` (${submitted.subject})` : ""} is on the
              list.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              className="h-11 sm:h-10"
              onClick={() => {
                setSubmitted(null);
                setFieldErrors({});
                setError(null);
              }}
            >
              Request another resource
            </Button>
            <Button variant="outline" asChild className="h-11 sm:h-10">
              <Link
                href={notesHrefForPreference({
                  branch: submitted.branch,
                  semester: submitted.semester,
                })}
              >
                Browse notes for this semester
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="request-branch">
                Branch <span className="text-destructive" aria-hidden="true">*</span>
              </Label>
              <Select
                value={branch || undefined}
                onValueChange={(value) => {
                  setBranch(value);
                  clearFieldError("branch");
                }}
                disabled={submitting}
              >
                <SelectTrigger
                  id="request-branch"
                  className="h-11 w-full sm:h-10"
                  aria-required="true"
                  aria-invalid={!!fieldErrors.branch}
                  aria-describedby={fieldErrors.branch ? "request-branch-error" : undefined}
                >
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {ACADEMIC_BRANCHES.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {fieldErrors.branch ? (
                <p id="request-branch-error" role="alert" className="text-sm text-destructive">
                  {fieldErrors.branch}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="request-semester">
                Semester <span className="text-destructive" aria-hidden="true">*</span>
              </Label>
              <Select
                value={semester || undefined}
                onValueChange={(value) => {
                  setSemester(value);
                  clearFieldError("semester");
                }}
                disabled={submitting}
              >
                <SelectTrigger
                  id="request-semester"
                  className="h-11 w-full sm:h-10"
                  aria-required="true"
                  aria-invalid={!!fieldErrors.semester}
                  aria-describedby={fieldErrors.semester ? "request-semester-error" : undefined}
                >
                  <SelectValue placeholder="Select semester" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {ACADEMIC_SEMESTERS.map((item) => (
                      <SelectItem key={item} value={item}>
                        Semester {item}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {fieldErrors.semester ? (
                <p id="request-semester-error" role="alert" className="text-sm text-destructive">
                  {fieldErrors.semester}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="request-type">
              Resource type <span className="text-destructive" aria-hidden="true">*</span>
            </Label>
            <Select
              value={type}
              onValueChange={(value) => {
                setType(value as RequestType);
                clearFieldError("type");
                clearFieldError("subject");
              }}
              disabled={submitting}
            >
              <SelectTrigger
                id="request-type"
                className="h-11 w-full sm:h-10"
                aria-required="true"
                aria-invalid={!!fieldErrors.type}
                aria-describedby={fieldErrors.type ? "request-type-error" : undefined}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="NOTES">{RESOURCE_TYPE_LABEL.NOTES}</SelectItem>
                  <SelectItem value="SYLLABUS">
                    {RESOURCE_TYPE_LABEL.SYLLABUS}
                  </SelectItem>
                  <SelectItem value="PYQ">
                    {RESOURCE_TYPE_LABEL.PYQ}
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            {fieldErrors.type ? (
              <p id="request-type-error" role="alert" className="text-sm text-destructive">
                {fieldErrors.type}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="request-subject">
              Subject{" "}
              {type === "SYLLABUS" ? (
                <span className="font-normal text-muted-foreground">(optional)</span>
              ) : (
                <>
                  <span className="text-destructive" aria-hidden="true">*</span>
                  <span className="sr-only"> (required)</span>
                </>
              )}
            </Label>
            <Input
              id="request-subject"
              value={subject}
              onChange={(event) => {
                setSubject(event.target.value);
                clearFieldError("subject");
              }}
              placeholder="e.g. Data Structures and Algorithms"
              maxLength={100}
              required={type !== "SYLLABUS"}
              disabled={submitting}
              autoComplete="off"
              className="h-11 sm:h-10"
              aria-invalid={!!fieldErrors.subject}
              aria-describedby={fieldErrors.subject ? "request-subject-error" : undefined}
              aria-required={type !== "SYLLABUS"}
            />
            {fieldErrors.subject ? (
              <p id="request-subject-error" role="alert" className="text-sm text-destructive">
                {fieldErrors.subject}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="request-note">
              Additional details{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Textarea
              id="request-note"
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                clearFieldError("note");
              }}
              placeholder="Anything that would help, like a specific unit, year, or author."
              maxLength={500}
              disabled={submitting}
              aria-invalid={!!fieldErrors.note}
              aria-describedby={fieldErrors.note ? "request-note-error" : undefined}
              className="min-h-24"
            />
            {fieldErrors.note ? (
              <p id="request-note-error" role="alert" className="text-sm text-destructive">
                {fieldErrors.note}
              </p>
            ) : null}
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {signedIn
                ? "Your request will be linked to your account."
                : "No account needed. Sign in is optional."}
            </p>
            <Button type="submit" disabled={submitting} className="h-11 sm:h-10">
              {submitting ? (
                <Loader2
                  data-icon="inline-start"
                  className="size-4 animate-spin"
                />
              ) : null}
              {submitting ? "Submitting..." : "Submit request"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
