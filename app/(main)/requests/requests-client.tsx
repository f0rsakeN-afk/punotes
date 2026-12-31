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
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedRequest | null>(null);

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
      setError(parsed.error.issues[0]?.message ?? "Check the form and try again.");
      return;
    }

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
              onClick={() => setSubmitted(null)}
            >
              Request another resource
            </Button>
            <Button variant="outline" asChild>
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
              <Label htmlFor="request-branch">Branch</Label>
              <Select
                value={branch || undefined}
                onValueChange={setBranch}
                disabled={submitting}
              >
                <SelectTrigger id="request-branch" className="w-full">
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
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="request-semester">Semester</Label>
              <Select
                value={semester || undefined}
                onValueChange={setSemester}
                disabled={submitting}
              >
                <SelectTrigger id="request-semester" className="w-full">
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
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="request-type">Resource type</Label>
            <Select
              value={type}
              onValueChange={(value) => setType(value as RequestType)}
              disabled={submitting}
            >
              <SelectTrigger id="request-type" className="w-full">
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
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="request-subject">
              Subject{" "}
              <span className="font-normal text-muted-foreground">
                {type === "SYLLABUS" ? "(optional)" : "(required)"}
              </span>
            </Label>
            <Input
              id="request-subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="e.g. Data Structures and Algorithms"
              maxLength={100}
              required={type !== "SYLLABUS"}
              disabled={submitting}
              autoComplete="off"
            />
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
              onChange={(event) => setNote(event.target.value)}
              placeholder="Anything that would help, like a specific unit, year, or author."
              maxLength={500}
              disabled={submitting}
            />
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
            <Button type="submit" disabled={submitting}>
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
