"use client";

import { Suspense, useState } from "react";
import { AuthGateDialog } from "@/components/common/AuthGateDialog";
import { InstallPrompt } from "@/components/common/InstallPrompt";
import { PDFViewerDialog } from "@/components/common/PDFViewerDialog";
import { ShareQRDialog } from "@/components/common/ShareQRDialog";
import { Button } from "@/components/ui/button";

export default function DesignPreviewPage() {
  const [authOpen, setAuthOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  return (
    <div className="space-y-4 py-10">
      <h1 className="font-display text-3xl tracking-tight">Component preview</h1>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => setAuthOpen(true)}>Auth gate</Button>
        <Button onClick={() => setShareOpen(true)}>Share dialog</Button>
        <Suspense fallback={null}>
          <PDFViewerDialog
            url="https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view?usp=sharing"
            title="Data Structures Notes"
          />
        </Suspense>
      </div>
      <AuthGateDialog open={authOpen} onOpenChange={setAuthOpen} />
      <ShareQRDialog
        url="https://notes.nareshrajbanshi.com.np/pdfs/Computer%20Engineering/3"
        title="Data Structures Notes - Semester 3"
        open={shareOpen}
        onOpenChange={setShareOpen}
      />
      <InstallPrompt />
    </div>
  );
}
