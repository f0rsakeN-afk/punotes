import { BookOpen, FileText, ScrollText } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { FavoriteButton } from "@/components/shared/ResourceButtons";
import { ResourceCard } from "@/components/shared/ResourceCard";
import {
  formatFileSize,
  formatResourceDate,
} from "@/lib/resourceMeta";
import { cleanSubjectLabel } from "@/lib/subjects";
import type {
  SubjectNote,
  SubjectPyq,
  SubjectSyllabus,
} from "@/lib/subjectsServer";
import { NoteResourceActions, PdfResourceActions } from "./ResourceActions";

export function SubjectNoteCard({ note }: { note: SubjectNote }) {
  const tracking = {
    resourceType: "NOTES" as const,
    resourceId: note.id,
  };

  return (
    <ResourceCard
      id={`resource-${note.id}`}
      icon={FileText}
      title={note.name}
      subtitle={cleanSubjectLabel(note.subject)}
      meta={
        <>
          {formatFileSize(note.fileSize)} &middot;{" "}
          {formatResourceDate(note.createdAt)}
        </>
      }
      contributor={note.contributor}
      topRight={<FavoriteButton itemId={note.id} type="NOTES" />}
      actions={
        <NoteResourceActions
          url={note.url}
          title={note.name}
          tracking={tracking}
        />
      }
    />
  );
}

export function SubjectPyqCard({ pyq }: { pyq: SubjectPyq }) {
  const tracking = {
    resourceType: "PYQ" as const,
    resourceId: pyq.id,
  };

  return (
    <ResourceCard
      id={`resource-${pyq.id}`}
      icon={ScrollText}
      title={`Semester ${pyq.semester}`}
      subtitle={pyq.branch}
      meta={
        <>
          {formatFileSize(pyq.fileSize)} &middot;{" "}
          {formatResourceDate(pyq.createdAt)}
        </>
      }
      contributor={pyq.contributor}
      topRight={
        <>
          <FavoriteButton itemId={pyq.id} type="PYQ" />
          <Badge variant="secondary" className="font-semibold">
            {pyq.year}
          </Badge>
        </>
      }
      actions={
        <PdfResourceActions
          url={pyq.url}
          title={`Semester ${pyq.semester} · ${pyq.year}`}
          tracking={tracking}
        />
      }
    />
  );
}

export function SubjectSyllabusCard({ item }: { item: SubjectSyllabus }) {
  const tracking = {
    resourceType: "SYLLABUS" as const,
    resourceId: item.id,
  };

  return (
    <ResourceCard
      id={`resource-${item.id}`}
      icon={BookOpen}
      title={`Semester ${item.semester}`}
      subtitle={item.branch}
      meta={
        <>
          {formatFileSize(item.fileSize)} &middot;{" "}
          {formatResourceDate(item.createdAt)}
        </>
      }
      contributor={item.contributor}
      topRight={<FavoriteButton itemId={item.id} type="SYLLABUS" />}
      actions={
        <PdfResourceActions
          url={item.url}
          title={`Semester ${item.semester} · ${item.branch}`}
          tracking={tracking}
        />
      }
    />
  );
}
