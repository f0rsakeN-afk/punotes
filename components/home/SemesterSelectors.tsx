"use client";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ACADEMIC_BRANCHES, ACADEMIC_SEMESTERS } from "@/lib/academicOptions";

interface SemesterSelectorsProps {
  branch: string;
  semester: string;
  saving: boolean;
  branchError?: string;
  semesterError?: string;
  onBranchChange: (value: string) => void;
  onSemesterChange: (value: string) => void;
}

export function SemesterSelectors({
  branch,
  semester,
  saving,
  branchError,
  semesterError,
  onBranchChange,
  onSemesterChange,
}: SemesterSelectorsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="my-semester-branch">
          Branch{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <Select
          value={branch || undefined}
          onValueChange={onBranchChange}
          disabled={saving}
        >
          <SelectTrigger
            id="my-semester-branch"
            className="h-11 w-full sm:h-10"
            aria-required="true"
            aria-invalid={!!branchError}
            aria-describedby={
              branchError ? "my-semester-branch-error" : undefined
            }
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
        {branchError ? (
          <p
            id="my-semester-branch-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {branchError}
          </p>
        ) : null}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="my-semester-semester">
          Semester{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <Select
          value={semester || undefined}
          onValueChange={onSemesterChange}
          disabled={saving}
        >
          <SelectTrigger
            id="my-semester-semester"
            className="h-11 w-full sm:h-10"
            aria-required="true"
            aria-invalid={!!semesterError}
            aria-describedby={
              semesterError ? "my-semester-semester-error" : undefined
            }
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
        {semesterError ? (
          <p
            id="my-semester-semester-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {semesterError}
          </p>
        ) : null}
      </div>
    </div>
  );
}
