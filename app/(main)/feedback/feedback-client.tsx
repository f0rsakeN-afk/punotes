"use client";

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
import { useUser } from "@stackframe/stack";
import { useSendFeedback } from "@/services/feedback";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { PageHeader } from "@/components/shared/PageHeader";
import FeedbackContent from "@/components/me/FeedbackContent";
import { useGetMe } from "@/services/me";

export default function Feedback() {
  const user = useUser();
  const { data: meData } = useGetMe();

  const form = useForm({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      email: user?.primaryEmail || "",
      name: user?.displayName || "",
      message: "",
    },
  });

  const sendFeedbackMutation = useSendFeedback();

  const onSubmit = (data: feedbackInput) => {
    sendFeedbackMutation.mutate(data, {
      onSuccess: () => {
        form.reset();
      },
    });
  };

  const isAdmin = meData?.data?.role === "ADMIN";

  return (
    <div className="relative">
      {isAdmin && (
        <Dialog>
          <DialogTrigger asChild>
            <Button aria-label="View submitted feedback" size="icon" className="fixed bottom-5 right-5 z-50 size-12 rounded-full shadow-lg">
              <ScrollText className="size-5" />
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
      <div className="mb-8 text-center">
        <div className="mb-6 inline-grid size-16 place-items-center rounded-xl bg-primary/10 text-primary">
          <MessageCircle className="size-8" />
        </div>
        <PageHeader
          center
          title="Share Your Feedback"
          description="We love hearing from you! Whether it's a suggestion, a feature request, or just some thoughts about your experience, your input helps us improve."
        />
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="mx-auto max-w-xl space-y-6 rounded-xl border border-border/70 bg-card p-6 shadow-xs sm:p-8"
        >
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-2 text-sm font-medium">
                  <Mail className="size-4 text-primary" /> Email Address
                </FormLabel>
                <FormControl>
                  <Input
                    disabled={!!user?.primaryEmail}
                    placeholder="you@example.com"
                    autoComplete="email"
                    {...field}
                    type="email"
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
                  <User className="size-4 text-primary" /> Full Name
                </FormLabel>
                <FormControl>
                  <Input
                    disabled={!!user?.displayName}
                    type="text"
                    autoComplete="name"
                    {...field}
                    placeholder="Your name"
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
                  <MessageCircle className="size-4 text-primary" /> Your Message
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
            className="w-full cursor-pointer gap-2"
            disabled={sendFeedbackMutation.isPending}
            aria-describedby="feedback-status"
          >
            {sendFeedbackMutation.isPending ? (
              <span className="flex items-center gap-2">
                <Loader className="size-4 animate-spin" />
                Submitting...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Submit Feedback
                <CheckCircle2 className="size-4" />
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
