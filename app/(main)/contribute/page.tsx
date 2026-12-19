import { redirect } from "next/navigation";
import {
  FileText,
  BookOpen,
  HelpCircle,
  Shield,
  CheckCircle,
  Clock,
  AlertTriangle,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import UploadSyllabus from "@/components/upload/UploadSyllabus";
import UploadPYQ from "@/components/upload/UploadPYQ";
import UploadNotes from "@/components/upload/UploadNotes";
import { getStackUser, getCurrentUser } from "@/lib/auth";
import { PageHeader } from "@/components/shared/PageHeader";

export default async function Page() {
  const user = await getStackUser();

  if (!user) {
    redirect("/");
  }

  const userData = await getCurrentUser();

  if (!userData) {
    redirect("/");
  }

  return (
    <>
      <PageHeader
        eyebrow="Contribute"
        title="Share Study Materials"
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
                <AlertTitle>Admin approval required</AlertTitle>
                <AlertDescription>
                  All uploaded content goes through an admin verification
                  process before being published. You&apos;ll receive a
                  notification once your submission is reviewed.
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
                        <span className="font-medium text-foreground">25 MB</span> for direct upload,{" "}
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
                <span>Average approval time: 24–48 hours</span>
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
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="h-10 w-full justify-start gap-3 px-4">
                    <BookOpen className="size-4 text-primary" />
                    <span className="font-medium">Upload Syllabus</span>
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <UploadSyllabus />
                </DialogContent>
              </Dialog>

              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="h-10 w-full justify-start gap-3 px-4">
                    <FileText className="size-4 text-primary" />
                    <span className="font-medium">Upload Notes</span>
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <UploadNotes />
                </DialogContent>
              </Dialog>

              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="h-10 w-full justify-start gap-3 px-4">
                    <HelpCircle className="size-4 text-primary" />
                    <span className="font-medium">Upload Past Questions</span>
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <UploadPYQ />
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
