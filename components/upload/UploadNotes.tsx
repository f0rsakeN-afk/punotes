"use client";

import { useState } from "react";
import { BranchEnum, notesSchema, NotesInput } from "@/schema/upload";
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
import { Button } from "../ui/button";
import { useUploadNotes } from "@/services/notes";
import { CheckCircle2, Loader } from "lucide-react";
import FileDropZone from "./FileDropZone";
import { toast } from "react-hot-toast";

const semesterData = [
  { name: "1st semester", value: 1 },
  { name: "2nd semester", value: 2 },
  { name: "3rd semester", value: 3 },
  { name: "4th semester", value: 4 },
  { name: "5th semester", value: 5 },
  { name: "6th semester", value: 6 },
  { name: "7th semester", value: 7 },
  { name: "8th semester", value: 8 },
];

export default function UploadNotes() {
  const mutation = useUploadNotes();
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);

  const form = useForm<NotesInput>({
    resolver: zodResolver(notesSchema),
    defaultValues: {
      semester: "1",
      branch: BranchEnum.options[0],
      fileSize: "24",
      name: "",
      url: "",
      subject: "",
    },
  });

  const onSubmit = (data: NotesInput) => {
    mutation.mutate(data, {
      onSuccess: () => {
        form.reset();
        setUploadedUrl(null);
      },
    });
  };

  return (
    <div>
      <DialogHeader>
        <DialogTitle>Upload Notes</DialogTitle>
        <DialogDescription>
          Provide required details carefully.
        </DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <FormField
            control={form.control}
            name="semester"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Semester</FormLabel>
                <FormControl>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value?.toString()}
                  >
                    <SelectTrigger aria-label="Select semester" className="w-full">
                      <SelectValue placeholder="Select a semester" />
                    </SelectTrigger>
                    <SelectContent>
                      {semesterData.map((el) => (
                        <SelectItem value={el.value.toString()} key={el.value}>
                          {el.name}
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
                <FormLabel>Branch</FormLabel>
                <FormControl>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger aria-label="Select branch" className="w-full">
                      <SelectValue placeholder="Select a branch" />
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

          <FormField
            control={form.control}
            name="subject"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Enter Subject</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    placeholder="Type subject's name"
                    {...field}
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
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    placeholder="Enter notes name"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="fileSize"
            render={({ field }) => (
              <FormItem>
                <FormLabel>File Size (e.g., 2MB)</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    placeholder="Enter file size"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="url"
            render={({ field }) => (
              <FormItem>
                <FormLabel>File</FormLabel>
                {!uploadedUrl ? (
                  <FileDropZone
                    onUploadComplete={(url) => {
                      setUploadedUrl(url);
                      field.onChange(url);
                      toast.success("File uploaded! You can now submit.");
                    }}
                  />
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 p-3">
                    <CheckCircle2 className="size-4 shrink-0 text-success" />
                    <span className="min-w-0 flex-1 truncate text-sm">{uploadedUrl.split("/").pop()}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setUploadedUrl(null);
                        field.onChange("");
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <>
                <Loader className="size-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                Upload Notes
                <CheckCircle2 className="size-4" />
              </>
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}
