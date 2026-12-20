"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { FileText, FileSearch } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, Download } from "lucide-react";
import { DownloadButton } from "@/components/common/DownloadButton";
import { useAuthUser } from "@/components/shared/AuthProvider";

const PDFViewerDialog = dynamic(
  () => import("@/components/common/PDFViewerDialog").then((m) => m.PDFViewerDialog),
  { loading: () => <Button size="sm" className="h-8 text-xs gap-1.5" disabled>Loading...</Button> }
);

const AuthGateDialog = dynamic(
  () => import("@/components/common/AuthGateDialog").then((m) => m.AuthGateDialog),
  { loading: () => null }
);

interface NotesData {
  id: string;
  name: string;
  subject: string;
  fileSize: string;
  url: string;
  createdAt: Date;
  semester: string;
  branch: string;
}

export function SearchNotesClient({ initialData }: { initialData: NotesData[] }) {
  const [query, setQuery] = useState("");
  const [authGateOpen, setAuthGateOpen] = useState(false);
  const user = useAuthUser();

  const filtered = initialData.filter((n) =>
    `${n.name} ${n.subject}`.toLowerCase().includes(query.toLowerCase())
  );

  const handleGatedAction = (e: React.MouseEvent) => {
    if (!user) {
      e.preventDefault();
      e.stopPropagation();
      setAuthGateOpen(true);
    }
  };

  return (
    <>
      <AuthGateDialog open={authGateOpen} onOpenChange={setAuthGateOpen} />

      <div className="mb-7">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or subject…"
          aria-label="Search notes by name or subject"
          className="max-w-sm h-10"
        />
      </div>

      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
          <FileSearch className="h-8 w-8" />
          <p className="text-sm">No notes match your search.</p>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((note) => (
            <div
              key={note.id}
              className="group flex flex-col gap-3 rounded-xl border border-border bg-background p-4 transition-[border-color,box-shadow] duration-150 ease-[var(--motion-ease-standard)] hover:border-foreground/15 hover:shadow-sm"
            >
              {/* Top row */}
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0 w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  <FileText data-icon="inline-start" className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground leading-snug truncate">
                    {note.name}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{note.subject}</p>
                </div>
              </div>

              {/* Meta */}
              <p className="text-xs text-muted-foreground pl-11">
                {note.fileSize} MB &middot; {new Date(note.createdAt).toLocaleDateString()}
              </p>

              {/* Actions */}
              <div className="flex items-center gap-2 pl-11" onClick={handleGatedAction} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleGatedAction(e as unknown as React.MouseEvent); } }} aria-label="View or download note (requires sign-in if gated)">
                {user ? (
                  <>
                    <PDFViewerDialog url={note.url} title={note.name} buttonClassName="h-8 text-xs gap-1.5" />
                    <DownloadButton url={note.url} className="h-8 text-xs" />
                  </>
                ) : (
                  <>
                    <Button size="sm" className="h-8 text-xs gap-1.5">
                      <Eye data-icon="inline-start" className="w-3.5 h-3.5" />
                      View
                    </Button>
                    <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                      <Download data-icon="inline-start" className="w-3.5 h-3.5" />
                      Download
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
