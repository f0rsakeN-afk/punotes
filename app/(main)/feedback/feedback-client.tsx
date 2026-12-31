"use client";

import { useEffect } from "react";
import { type feedbackInput, feedbackSchema } from "@/schema/feedbackSchema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Mail,
  User,
  MessageCircle,
  CheckCircle2,
  Loader,
  ScrollText,
} from "lucide-react";
import { useAuth } from "@/components/shared/AuthProvider";
import { useSendFeedback } from "@/services/feedback";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { PageHeader } from "@/components/shared/PageHeader";
import FeedbackContent from "@/components/me/FeedbackContent";
import { sanitizeDisplayName } from "@/lib/userProfile";

export default function Feedback() {
  const { user, isLoading } = useAuth();
  const isAdmin = user?.isAdmin;
  const prefilledName = sanitizeDisplayName(user?.displayName) ?? "";

  const form = useForm({
    resolver: zodResolver(feedbackSchema),
    mode: "onTouched",
    defaultValues: {
      email: "",
      name: prefilledName,
      message: "",
    },
  });

  useEffect(() => {
    if (!prefilledName) return;
    if (form.getValues("name").trim().length > 0) return;
    form.setValue("name", prefilledName, {
      shouldDirty: false,
      shouldValidate: false,
    });
  }, [prefilledName, form]);

  const sendFeedbackMutation = useSendFeedback();

  const onSubmit = (data: feedbackInput) => {
    sendFeedbackMutation.mutate(data, {
      onSuccess: () => {
        form.reset({
          email: "",
          name: prefilledName,
          message: "",
        });
      },
    });
  };

  return (
    <div className="relative">
      {isAdmin && (
        <Dialog>
          <DialogTrigger asChild>
            <Button aria-label="View submitted feedback" size="icon" className="fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-50 size-12 rounded-full shadow-lg sm:right-5">
              <ScrollText className="size-5" aria-hidden="true" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle className="sr-only">View submitted feedback</DialogTitle>
            <DialogDescription className="sr-only">List of feedback submitted by users</DialogDescription>
            <FeedbackContent />
          </DialogContent>
        </Dialog>
      )}
      {/* Page Heading */}
      <div className="mx-auto max-w-xl">
        <PageHeader
          eyebrow="Contact"
          title="Share Feedback"
          description="We love hearing from you. Whether it's a suggestion, a feature request, or just some thoughts about your experience, your input helps us improve."
          className="mb-8"
        />
      </div>

      {sendFeedbackMutation.isSuccess ? (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto mb-4 flex max-w-xl items-start gap-3 rounded-xl border border-success/30 bg-success/5 p-4 text-sm"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
          <div>
            <p className="font-medium text-foreground">Thanks for your feedback!</p>
            <p className="mt-0.5 text-muted-foreground">
              Your message has been received. We read every submission.
            </p>
          </div>
        </div>
      ) : null}

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="mx-auto max-w-xl space-y-6 rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8"
        >
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-2 text-sm font-medium">
                  <Mail className="size-4 text-primary" aria-hidden="true" /> Email Address
                  <span className="text-destructive" aria-hidden="true">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={isLoading ? "Checking your account..." : "you@example.com"}
                    autoComplete="email"
                    {...field}
                    type="email"
                    className="h-11 sm:h-10"
                  />
                </FormControl>
                <FormMessage />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  We won&apos;t share your email. Only used to respond if needed.
                </p>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-2 text-sm font-medium">
                  <User className="size-4 text-primary" aria-hidden="true" /> Full Name
                  <span className="text-destructive" aria-hidden="true">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    disabled={isLoading || !!prefilledName}
                    type="text"
                    autoComplete="name"
                    {...field}
                    placeholder={isLoading ? "Checking your account..." : "Your name"}
                    className="h-11 sm:h-10"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="message"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-2 text-sm font-medium">
                  <MessageCircle className="size-4 text-primary" aria-hidden="true" /> Your Message
                  <span className="text-destructive" aria-hidden="true">*</span>
                </FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Type your suggestions, issues, or anything you'd like us to know..."
                    className="min-h-[150px]"
                  />
                </FormControl>
                <FormMessage />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Be as detailed as you like! We appreciate every message.
                </p>
              </FormItem>
            )}
          />

          <Button
            type="submit"
            size="lg"
            className="h-11 w-full cursor-pointer gap-2 sm:h-10"
            disabled={sendFeedbackMutation.isPending}
            aria-describedby="feedback-status"
          >
            {sendFeedbackMutation.isPending ? (
              <span className="flex items-center gap-2">
                <Loader className="size-4 animate-spin" aria-hidden="true" />
                Submitting...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Submit Feedback
                <CheckCircle2 className="size-4" aria-hidden="true" />
              </span>
            )}
          </Button>
          <div id="feedback-status" role="status" aria-live="polite" className="sr-only">
            {sendFeedbackMutation.isPending ? "Submitting feedback" : sendFeedbackMutation.isSuccess ? "Feedback submitted successfully" : sendFeedbackMutation.isError ? "Failed to submit feedback" : ""}
          </div>
        </form>
      </Form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Your feedback is important to us. Thank you for helping us make this platform better!
      </p>
    </div>
  );
}
