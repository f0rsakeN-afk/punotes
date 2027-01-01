import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  HelpCircle,
  Shield,
  CheckCircle,
  Clock,
  AlertTriangle,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { UploadDialog } from "@/components/upload/UploadDialog";
import { QueryProvider } from "@/components/shared/QueryProvider";
import { getCurrentUser } from "@/lib/auth";
import { MAX_UPLOAD_SIZE_MB } from "@/lib/uploadLimits";
import { PageHeader } from "@/components/shared/PageHeader";
import { AdminNav } from "@/components/shared/AdminNav";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Upload Resources",
  robots: PRIVATE_ROBOTS,
};

export default async function Page() {
  const userData = await getCurrentUser();

  if (!userData || userData.role !== "ADMIN") {
    redirect("/share");
  }

  return (
    <QueryProvider>
      <AdminNav className="mb-6" />
      <PageHeader
        eyebrow="Admin"
        title="Upload Resources"
        description="Upload verified academic resources to the PuNotes library."
        className="mb-8"
      />

      <div className="grid w-full min-w-0 gap-6 lg:grid-cols-5 lg:gap-8">
        {/* Guidelines */}
        <div className="min-w-0 lg:col-span-3">
          <Card className="h-full min-w-0 overflow-hidden py-0">
            <CardContent className="space-y-6 p-6 sm:p-8">
              <Alert variant="warning">
                <Shield />
                <AlertTitle>Uploads go live immediately</AlertTitle>
                <AlertDescription>
                  As an admin, files you upload here are published to the
                  library right away. Double-check the branch, semester and
                  file before uploading.
                </AlertDescription>
              </Alert>

              <Alert>
                <HelpCircle />
                <AlertTitle>Upload guidelines</AlertTitle>
                <AlertDescription>
                  <ul className="mt-3 space-y-2.5 text-sm">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>Exclusively for university students to share academic materials</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>Authentication required for all uploads</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>Upload only relevant academic content</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        Accepted formats: <span className="font-medium text-foreground">PDF</span> and{" "}
                        <span className="font-medium text-foreground">DOCX</span>
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        Convert images to <span className="font-medium text-foreground">PDF</span> before uploading
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        Maximum file size:{" "}
                        <span className="font-medium text-foreground">
                          {MAX_UPLOAD_SIZE_MB} MB
                        </span>{" "}
                        for direct upload,{" "}
                        <span className="font-medium text-foreground">100 MB</span> via URL
                      </span>
                    </li>
                  </ul>
                </AlertDescription>
              </Alert>

              <Alert variant="warning">
                <AlertTriangle />
                <AlertTitle>Limited storage space</AlertTitle>
                <AlertDescription>
                  We have limited storage space. Please upload only necessary
                  files, avoid duplicates, and compress images before uploading.
                  Help us keep the platform sustainable for everyone.
                </AlertDescription>
              </Alert>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="size-4" aria-hidden="true" />
                <span>File size is detected automatically — no need to type it.</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Upload Options */}
        <div className="min-w-0 lg:col-span-2">
          <Card className="h-full min-w-0 overflow-hidden">
            <CardHeader>
              <CardTitle>Choose upload type</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <UploadDialog kind="syllabus" />
              <UploadDialog kind="notes" />
              <UploadDialog kind="pyq" />
            </CardContent>
          </Card>
        </div>
      </div>
    </QueryProvider>
  );
}
