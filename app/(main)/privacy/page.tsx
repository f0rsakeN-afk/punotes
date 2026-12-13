import type { Metadata } from "next";
import { Eye, Lock, Shield, Users } from "lucide-react";

import { LegalPage, type LegalSection } from "@/components/shared/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy policy for PuNotes.",
};

const lastUpdated = "December 13, 2026";

const sections: LegalSection[] = [
  {
    icon: Eye,
    title: "Information We Collect",
    body: "We only ask for personal information when we truly need it to provide a service to you. We collect it by fair and lawful means, with your knowledge and consent. We also let you know why we're collecting it and how it will be used.",
  },
  {
    icon: Lock,
    title: "How We Use Information",
    body: "We retain collected information for as long as necessary to provide you with your requested service. What data we store, we'll protect within commercially acceptable means to prevent loss and theft, as well as unauthorized access, disclosure, copying, use or modification.",
  },
  {
    icon: Users,
    title: "Sharing of Information",
    body: "We don't share any personally identifying information publicly or with third-parties, except when required to by law. Your data is kept confidential and is only used to improve your experience on PuNotes.",
  },
  {
    icon: Shield,
    title: "Third Parties",
    body: "Our website may link to external sites that are not operated by us. Please be aware that we have no control over the content and practices of these sites, and cannot accept responsibility or liability for their respective privacy policies.",
  },
  {
    icon: Lock,
    title: "Data Security",
    body: "We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.",
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      updated={lastUpdated}
      sections={sections}
    />
  );
}
