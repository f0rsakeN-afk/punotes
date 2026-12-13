"use client";

import { Button } from "@/components/ui/button";
import { FileCode } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import UploadReadme from "./UploadReadme";
import toast from "react-hot-toast";
import { useState } from "react";

export default function AdminUploadButtonWrapper({ isAdmin }: { isAdmin: boolean }) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog
            open={open}
            onOpenChange={(val) => {
                if (!isAdmin && val) {
                    toast.error("You don't have this privilege. Admin only.");
                    return;
                }
                setOpen(val);
            }}
        >
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    className="h-auto w-full cursor-pointer justify-start gap-3 border-primary/20 bg-primary/5 py-4 text-primary hover:bg-primary/10 hover:text-primary"
                >
                    <FileCode data-icon="inline-start" className="size-5" />
                    <span className="font-medium">Upload README (Admin)</span>
                </Button>
            </DialogTrigger>
            {isAdmin ? (
                <DialogContent className="sm:max-w-2xl">
                    <UploadReadme />
                </DialogContent>
            ) : (
                <DialogContent className="sr-only" aria-describedby={undefined}>
                    <DialogTitle className="sr-only">Admin required</DialogTitle>
                    <DialogDescription className="sr-only">Admin privilege required</DialogDescription>
                    <p className="sr-only">Admin only</p>
                </DialogContent>
            )}
        </Dialog>
    );
}
