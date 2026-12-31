"use client";

import { useState } from "react";
import { BranchEnum, PyqInput, pyqSchema } from "@/schema/upload";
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
import { usePostPYQ } from "@/services/pyq";
import { formatUploadSize } from "@/lib/uploadLimits";
import { toast } from "react-hot-toast";
import { validateUploadFile, SEMESTER_OPTIONS } from "./uploadValidation";
import { extractMetadataFromFilename } from "./fileMetadata";
import { AutoBadge, AutoFillNotice } from "./MetadataHints";
import UploadFlowPanel from "./UploadFlowPanel";
import UploadSubmitArea from "./UploadSubmitArea";
import { useAutoUpload } from "./useAutoUpload";

type AutoField = "semester" | "branch" | "year";

export default function UploadPYQ() {
  const mutation = usePostPYQ({ silent: true });
  const [fileError, setFileError] = useState<string | null>(null);
  const [autoFields, setAutoFields] = useState<
    Partial<Record<AutoField, boolean>>
  >({});

  const form = useForm<PyqInput>({
    resolver: zodResolver(pyqSchema),
    mode: "onChange",
    defaultValues: {
      semester: "",
      branch: undefined,
      year: new Date().getFullYear().toString(),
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
        year: values.year,
        fileSize: formatUploadSize(file.size),
        url,
      });
      toast.success(result?.message || "Past questions uploaded successfully.");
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
    if (metadata.year && !dirty.year) {
      form.setValue("year", metadata.year, {
        shouldDirty: false,
        shouldValidate: false,
      });
      next.year = true;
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
    const metadataValid = await form.trigger(["semester", "branch", "year"]);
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
    successTitle: "Past questions uploaded and published.",
    onFiles: handleFiles,
    onRetry: () => void flow.retry(),
    onCancel: flow.cancel,
    onClear: handleClear,
    onReset: handleClear,
  };

  return (
    <div>
      <DialogHeader className="pr-8">
        <DialogTitle>Upload Past Questions</DialogTitle>
        <DialogDescription>
          Drop the question paper first — we&apos;ll fill in the year, semester
          and branch from its name. All fields are required; edit anything
          before publishing.
        </DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form onSubmit={handleFormSubmit} className="mt-5 space-y-4" noValidate>
          <UploadFlowPanel id="pyq-file" {...panelProps} />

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
                  name="year"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        Exam year <span className="text-destructive" aria-hidden="true">*</span>
                        {autoFields.year && <AutoBadge />}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          inputMode="numeric"
                          maxLength={4}
                          placeholder="e.g., 2025"
                          disabled={submitting}
                          className="h-11 sm:h-10"
                          {...field}
                          onChange={(event) => {
                            field.onChange(
                              event.target.value.replace(/\D/g, "").slice(0, 4)
                            );
                            clearAutoField("year");
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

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

              <UploadSubmitArea
                phase={flow.phase}
                failedStage={flow.failedStage}
                error={flow.error}
                publishLabel="Publish Past Questions"
              />
            </>
          )}
        </form>
      </Form>
    </div>
  );
}
