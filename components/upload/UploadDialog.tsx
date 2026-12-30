"use client";

import dynamic from "next/dynamic";
import { BookOpen, FileText, ScrollText } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const formLoading = (
  <div className="h-64 animate-pulse rounded-lg bg-muted" aria-hidden="true" />
);

const UploadSyllabus = dynamic(() => import("./UploadSyllabus"), {
  ssr: false,
  loading: () => formLoading,
});

const UploadNotes = dynamic(() => import("./UploadNotes"), {
  ssr: false,
  loading: () => formLoading,
});

const UploadPYQ = dynamic(() => import("./UploadPYQ"), {
  ssr: false,
  loading: () => formLoading,
});

type UploadKind = "syllabus" | "notes" | "pyq";

const config: Record<
  UploadKind,
  { label: string; icon: LucideIcon }
> = {
  syllabus: { label: "Upload Syllabus", icon: BookOpen },
  notes: { label: "Upload Notes", icon: FileText },
  pyq: { label: "Upload Past Questions", icon: ScrollText },
};

function UploadForm({ kind }: { kind: UploadKind }) {
  if (kind === "syllabus") return <UploadSyllabus />;
  if (kind === "notes") return <UploadNotes />;
  return <UploadPYQ />;
}

export function UploadDialog({ kind }: { kind: UploadKind }) {
  const { label, icon: Icon } = config[kind];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="lg"
          className="w-full justify-start gap-3"
        >
          <Icon className="size-4 text-primary" />
          <span className="font-medium">{label}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <UploadForm kind={kind} />
      </DialogContent>
    </Dialog>
  );
}
