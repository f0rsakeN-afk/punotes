"use client";

import { useState } from "react";
import { BranchEnum, NotesInput, notesSchema } from "@/schema/upload";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Input } from "../ui/input";
import { useUploadNotes } from "@/services/notes";
import { formatUploadSize } from "@/lib/uploadLimits";
import { toast } from "react-hot-toast";
import { validateUploadFile, SEMESTER_OPTIONS } from "./uploadValidation";
import { extractMetadataFromFilename } from "./fileMetadata";
import { AutoBadge, AutoFillNotice } from "./MetadataHints";
import UploadFlowPanel from "./UploadFlowPanel";
import UploadSubmitArea from "./UploadSubmitArea";
import { useAutoUpload } from "./useAutoUpload";

type AutoField = "semester" | "branch" | "subject" | "name";

export default function UploadNotes() {
  const mutation = useUploadNotes({ silent: true });
  const [fileError, setFileError] = useState<string | null>(null);
  const [autoFields, setAutoFields] = useState<
    Partial<Record<AutoField, boolean>>
  >({});

  const form = useForm<NotesInput>({
    resolver: zodResolver(notesSchema),
    mode: "onChange",
    defaultValues: {
      semester: "",
      branch: undefined,
      subject: "",
      name: "",
      fileSize: "",
      url: "",
    },
  });

  const flow = useAutoUpload({
    submit: async (url, file) => {
      const values = form.getValues();
      const result = await mutation.mutateAsync({
        semester: values.semester,
        branch: values.branch,
        subject: values.subject,
        name: values.name,
        fileSize: formatUploadSize(file.size),
        url,
      });
      toast.success(result?.message || "Notes uploaded successfully.");
    },
  });

  const clearAutoField = (field: AutoField) => {
    setAutoFields((prev) =>
      prev[field] ? { ...prev, [field]: false } : prev
    );
  };

  const applyFilenameMetadata = (fileName: string) => {
    const metadata = extractMetadataFromFilename(fileName);
    const dirty = form.formState.dirtyFields;
    const next: Partial<Record<AutoField, boolean>> = {};

    if (metadata.semester && !dirty.semester) {
      form.setValue("semester", metadata.semester, {
        shouldDirty: false,
        shouldValidate: false,
      });
      next.semester = true;
    }
    if (metadata.branch && !dirty.branch) {
      form.setValue("branch", metadata.branch, {
        shouldDirty: false,
        shouldValidate: false,
      });
      next.branch = true;
    }
    if (metadata.subject && !dirty.subject) {
      form.setValue("subject", metadata.subject, {
        shouldDirty: false,
        shouldValidate: false,
      });
      next.subject = true;
    }
    if (metadata.title && !dirty.name) {
      form.setValue("name", metadata.title, {
        shouldDirty: false,
        shouldValidate: false,
      });
      next.name = true;
    }
    setAutoFields(next);
  };

  const handleFiles = (files: File[]) => {
    if (flow.busy) return;
    if (files.length > 1) {
      setFileError("Upload one file at a time.");
      return;
    }

    const selected = files[0];
    const validationError = validateUploadFile(selected);
    if (validationError) {
      setFileError(validationError);
      return;
    }

    setFileError(null);
    applyFilenameMetadata(selected.name);
    void flow.startUpload(selected);
  };

  const handleClear = () => {
    form.reset();
    setAutoFields({});
    setFileError(null);
    flow.clear();
  };

  const handlePublish = async () => {
    if (flow.busy || flow.phase === "success") return;
    if (!flow.file) {
      setFileError("Choose a PDF or DOCX file to upload.");
      return;
    }
    const metadataValid = await form.trigger([
      "semester",
      "branch",
      "subject",
      "name",
    ]);
    if (!metadataValid) return;
    await flow.publish();
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void handlePublish();
  };

  const submitting = flow.phase === "submitting";
  const hasAutoValues = Object.values(autoFields).some(Boolean);

  const panelProps = {
    file: flow.file,
    phase: flow.phase,
    progress: flow.progress,
    error: flow.error,
    failedStage: flow.failedStage,
    cancelling: flow.cancelling,
    fileError,
    successTitle: "Notes uploaded and published.",
    onFiles: handleFiles,
    onRetry: () => void flow.retry(),
    onCancel: flow.cancel,
    onClear: handleClear,
    onReset: handleClear,
  };

  return (
    <div>
      <DialogHeader className="pr-8">
        <DialogTitle>Upload Notes</DialogTitle>
        <DialogDescription>
          Drop your notes file first — we&apos;ll guess the subject, title,
          branch and semester from its name. All fields are required; edit
          anything before publishing.
        </DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form onSubmit={handleFormSubmit} className="mt-5 space-y-4" noValidate>
          <UploadFlowPanel id="notes-file" {...panelProps} />

          {flow.file && flow.phase !== "success" && (
            <>
              <AutoFillNotice hasAutoValues={hasAutoValues} />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="semester"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        Semester <span className="text-destructive" aria-hidden="true">*</span>
                        {autoFields.semester && <AutoBadge />}
                      </FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={(value) => {
                            field.onChange(value);
                            clearAutoField("semester");
                          }}
                          value={field.value || undefined}
                          disabled={submitting}
                        >
                          <SelectTrigger
                            aria-label="Select semester"
                            className="h-11 w-full sm:h-10"
                          >
                            <SelectValue placeholder="Select semester" />
                          </SelectTrigger>
                          <SelectContent>
                            {SEMESTER_OPTIONS.map((el) => (
                              <SelectItem value={el.value} key={el.value}>
                                {el.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="branch"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        Branch <span className="text-destructive" aria-hidden="true">*</span>
                        {autoFields.branch && <AutoBadge />}
                      </FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={(value) => {
                            field.onChange(value);
                            clearAutoField("branch");
                          }}
                          value={field.value || undefined}
                          disabled={submitting}
                        >
                          <SelectTrigger
                            aria-label="Select branch"
                            className="h-11 w-full sm:h-10"
                          >
                            <SelectValue placeholder="Select branch" />
                          </SelectTrigger>
                          <SelectContent>
                            {BranchEnum.options.map((b) => (
                              <SelectItem value={b} key={b}>
                                {b}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      Subject <span className="text-destructive" aria-hidden="true">*</span>
                      {autoFields.subject && <AutoBadge />}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="e.g., Data Structures and Algorithms"
                        disabled={submitting}
                        className="h-11 sm:h-10"
                        {...field}
                        onChange={(event) => {
                          field.onChange(event);
                          clearAutoField("subject");
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      Notes title <span className="text-destructive" aria-hidden="true">*</span>
                      {autoFields.name && <AutoBadge />}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="e.g., Unit 1–5 Complete Notes"
                        disabled={submitting}
                        className="h-11 sm:h-10"
                        {...field}
                        onChange={(event) => {
                          field.onChange(event);
                          clearAutoField("name");
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <UploadSubmitArea
                phase={flow.phase}
                failedStage={flow.failedStage}
                error={flow.error}
                publishLabel="Publish Notes"
              />
            </>
          )}
        </form>
      </Form>
    </div>
  );
}
