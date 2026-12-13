import type { Metadata } from "next";
import { AlertTriangle, FileText, Shield } from "lucide-react";

import { LegalPage, type LegalSection } from "@/components/shared/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms and conditions for using PuNotes.",
};

const lastUpdated = "December 13, 2026";

const sections: LegalSection[] = [
  {
    icon: FileText,
    title: "Acceptance of Terms",
    body: "By accessing and using this website, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by these terms, please do not use this service.",
  },
  {
    icon: FileText,
    title: "Use License",
    body: "Permission is granted to temporarily download one copy of the materials (information or software) on PuNotes' website for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title.",
  },
  {
    icon: AlertTriangle,
    title: "Disclaimer",
    body: "The materials on PuNotes' website are provided on an 'as is' basis. PuNotes makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.",
    tone: "warning",
  },
  {
    icon: Shield,
    title: "Limitations",
    body: "In no event shall PuNotes or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on PuNotes' website.",
    tone: "danger",
  },
  {
    icon: FileText,
    title: "Revisions",
    body: "PuNotes may revise these terms of service at any time without notice. By using this website, you agree to be bound by the current version of these terms and conditions.",
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of Service"
      updated={lastUpdated}
      sections={sections}
    />
  );
}
