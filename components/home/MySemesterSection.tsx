"use client";

import { useCallback, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRightIcon,
  BookOpenIcon,
  FileTextIcon,
  GraduationCapIcon,
  LoaderCircleIcon,
  ScrollTextIcon,
} from "@/components/shared/ClientIcons";
import { useAuth } from "@/components/shared/AuthProvider";
import { shellButtonClass } from "@/components/shared/shellStyles";
import { Button } from "@/components/ui/button";
import {
  normalizeStudyPreference,
  notesHrefForPreference,
  requestHrefForPreference,
  type StudyPreference,
} from "@/lib/academicOptions";
import { apiFetch } from "@/lib/apiClient";
import type { MySemesterOverview } from "@/lib/resourceRequests";
import { preferencesSchema } from "@/schema/preferencesSchema";
import { showSuccessToast } from "@/lib/toastClient";

const SemesterSelectors = dynamic(
  () => import("./SemesterSelectors").then((mod) => mod.SemesterSelectors),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-4 sm:grid-cols-2" aria-hidden="true">
        {[0, 1].map((key) => (
          <div key={key} className="space-y-1.5">
            <div className="h-4 w-20 animate-pulse rounded bg-muted" />
            <div className="h-11 w-full animate-pulse rounded-lg bg-muted sm:h-10" />
          </div>
        ))}
      </div>
    ),
  }
);

interface MySemesterSectionProps {
  signedIn: boolean;
  initialPreference: StudyPreference | null;
  initialOverview: MySemesterOverview | null;
}

const eyebrow = "eyebrow text-primary";

export function MySemesterSection({
  signedIn,
  initialPreference,
  initialOverview,
}: MySemesterSectionProps) {
  const router = useRouter();
  const { updatePreferences } = useAuth();
  // Keep only the just-saved preference locally so the summary updates before
  // the server refresh finishes; server props remain the source of truth for
  // the overview counts and latest notes.
  const [savedPreference, setSavedPreference] =
    useState<StudyPreference | null>(null);
  const preference = savedPreference ?? initialPreference;
  const [editing, setEditing] = useState(false);
  const [branch, setBranch] = useState(initialPreference?.branch ?? "");
  const [semester, setSemester] = useState(
    initialPreference?.semester ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    branch?: string;
    semester?: string;
  }>({});
  const [isRefreshing, startRefresh] = useTransition();

  const startEditing = useCallback(() => {
    setBranch(preference?.branch ?? "");
    setSemester(preference?.semester ?? "");
    setError(null);
    setFieldErrors({});
    setEditing(true);
  }, [preference]);

  const cancelEditing = useCallback(() => {
    setEditing(false);
    setError(null);
    setFieldErrors({});
  }, []);

  const handleBranchChange = useCallback((value: string) => {
    setBranch(value);
    setFieldErrors((prev) =>
      prev.branch ? { ...prev, branch: undefined } : prev
    );
  }, []);

  const handleSemesterChange = useCallback((value: string) => {
    setSemester(value);
    setFieldErrors((prev) =>
      prev.semester ? { ...prev, semester: undefined } : prev
    );
  }, []);

  const handleSave = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      const parsed = preferencesSchema.safeParse({ branch, semester });
      if (!parsed.success) {
        const nextErrors: { branch?: string; semester?: string } = {};
        for (const issue of parsed.error.issues) {
          const field = issue.path[0];
          if (field === "branch" && !nextErrors.branch) {
            nextErrors.branch = issue.message;
          }
          if (field === "semester" && !nextErrors.semester) {
            nextErrors.semester = issue.message;
          }
        }
        setFieldErrors(nextErrors);
        setError(
          nextErrors.branch ||
            nextErrors.semester ||
            parsed.error.issues[0]?.message ||
            "Select a branch and semester"
        );
        return;
      }

      setFieldErrors({});
      setSaving(true);
      setError(null);
      try {
        const result = await apiFetch<{ preferences: StudyPreference }>(
          "/api/me/preferences",
          {
            method: "PATCH",
            json: parsed.data,
          }
        );
        const saved = normalizeStudyPreference(
          result.preferences?.branch,
          result.preferences?.semester
        );
        if (!saved) {
          throw new Error("Could not save your semester. Please try again.");
        }
        setSavedPreference(saved);
        updatePreferences(saved);
        setEditing(false);
        showSuccessToast("Semester saved");
        startRefresh(() => {
          router.refresh();
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not save your semester. Please try again."
        );
      } finally {
        setSaving(false);
      }
    },
    [branch, semester, updatePreferences, router]
  );

  if (!signedIn) {
    return (
      <section className="pt-8 sm:pt-10">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
              >
                <GraduationCapIcon className="size-4" />
              </span>
              <div>
                <p className={eyebrow}>My Semester</p>
                <h2 className="mt-1.5 font-heading text-lg font-semibold tracking-tight text-foreground">
                  Keep your semester one tap away
                </h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  Sign in to save your branch and semester to your account and
                  see matching notes, syllabus, and past questions on the home
                  page.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
              <Link
                href="/handler/sign-in"
                className={shellButtonClass({ size: "defaultTall" })}
              >
                Sign in
              </Link>
              <Link
                href="/requests"
                className={shellButtonClass({
                  variant: "outline",
                  size: "defaultTall",
                })}
              >
                Request a resource
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const overviewForPreference =
    preference &&
    initialOverview &&
    initialOverview.branch === preference.branch &&
    initialOverview.semester === preference.semester
      ? initialOverview
      : null;

  if (!preference || editing) {
    return (
      <section className="pt-8 sm:pt-10">
        <div className="mx-auto max-w-4xl">
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
              >
                <GraduationCapIcon className="size-4" />
              </span>
              <div>
                <p className={eyebrow}>My Semester</p>
                <h2 className="mt-1.5 font-heading text-lg font-semibold tracking-tight text-foreground">
                  {preference ? "Update your semester" : "Set your semester"}
                </h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  Save your branch and semester to your account. PuNotes will
                  show your latest resources here without storing anything on
                  this device.
                </p>
              </div>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <SemesterSelectors
                branch={branch}
                semester={semester}
                saving={saving}
                branchError={fieldErrors.branch}
                semesterError={fieldErrors.semester}
                onBranchChange={handleBranchChange}
                onSemesterChange={handleSemesterChange}
              />

              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={saving} className="h-11 sm:h-10">
                  {saving ? (
                    <LoaderCircleIcon
                      data-icon="inline-start"
                      className="size-3.5 animate-spin"
                    />
                  ) : null}
                  {saving ? "Saving..." : "Save semester"}
                </Button>
                {preference ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={cancelEditing}
                    disabled={saving}
                    className="h-11 sm:h-10"
                  >
                    Cancel
                  </Button>
                ) : null}
                <Link
                  href={requestHrefForPreference({
                    ...(branch ? { branch: branch as StudyPreference["branch"] } : {}),
                    ...(semester ? { semester: semester as StudyPreference["semester"] } : {}),
                  })}
                  className="inline-flex min-h-11 items-center text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline sm:ml-auto sm:min-h-8"
                >
                  Can&apos;t find a resource? Request it
                </Link>
              </div>
            </form>
          </div>
        </div>
      </section>
    );
  }

  const notesHref = notesHrefForPreference(preference);
  const cards = [
    {
      label: "Notes",
      href: notesHref,
      icon: FileTextIcon,
      count: overviewForPreference?.counts.notes,
    },
    {
      label: "Syllabus",
      href: "/syllabus",
      icon: BookOpenIcon,
      count: overviewForPreference?.counts.syllabus,
    },
    {
      label: "Past Questions",
      href: "/pyqs",
      icon: ScrollTextIcon,
      count: overviewForPreference?.counts.pyqs,
    },
  ];

  return (
    <section className="pt-8 sm:pt-10">
      <div className="mx-auto max-w-4xl">
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
              >
                <GraduationCapIcon className="size-4" />
              </span>
              <div>
                <p className={eyebrow}>My Semester</p>
                <h2 className="mt-1.5 font-heading text-lg font-semibold tracking-tight text-foreground">
                  {preference.branch}
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Semester {preference.semester}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 sm:h-8"
                onClick={startEditing}
                disabled={isRefreshing}
              >
                Change
              </Button>
              <Link
                href={notesHref}
                className={shellButtonClass({ size: "sm" })}
              >
                Open notes
                <ArrowUpRightIcon className="size-3.5" />
              </Link>
            </div>
          </div>

          {isRefreshing && !overviewForPreference ? (
            <div
              role="status"
              className="flex items-center gap-2 px-5 py-8 text-sm text-muted-foreground sm:px-6"
            >
              <LoaderCircleIcon className="size-4 animate-spin" />
              Loading your semester resources...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {cards.map((card) => (
                  <Link
                    key={card.label}
                    href={card.href}
                    className="group flex items-center justify-between gap-3 p-4 outline-none transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring/40 sm:p-5"
                  >
                    <div className="flex items-center gap-3">
                      <card.icon
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {card.label}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {typeof card.count === "number"
                            ? `${card.count} file${card.count === 1 ? "" : "s"}`
                            : "Browse resources"}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRightIcon
                      className="size-4 shrink-0 text-muted-foreground/50 transition-[color,transform] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>

              <div className="border-t border-line p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-foreground">
                    Latest notes in your semester
                  </h3>
                  <Link
                    href={requestHrefForPreference(preference)}
                    className="inline-flex min-h-11 items-center text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline sm:min-h-8"
                  >
                    Request a resource
                  </Link>
                </div>
                {overviewForPreference?.latestNotes.length ? (
                  <ul className="mt-3 divide-y divide-line">
                    {overviewForPreference.latestNotes.map((note) => (
                      <li key={note.id}>
                        <Link
                          href={notesHref}
                          className="group flex flex-col gap-0.5 py-2.5 outline-none first:pt-1 last:pb-0 focus-visible:ring-2 focus-visible:ring-ring/40"
                        >
                          <span className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                            {note.name}
                          </span>
                          <span className="truncate text-xs text-muted-foreground">
                            {note.subject ? `${note.subject} · ` : ""}
                            {note.fileSize}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    No notes have been uploaded for this semester yet.
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
