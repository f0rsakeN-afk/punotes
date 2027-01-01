import type { Metadata } from "next";
import {
  BarChart3,
  ClipboardList,
  Clock,
  Cookie,
  Eye,
  Lock,
  Shield,
  Users,
} from "lucide-react";

import { LegalPage, type LegalSection } from "@/components/shared/LegalPage";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
} from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy policy for PuNotes, the free Purbanchal University study resource library by Naresh Rajbanshi.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy Policy | PuNotes",
    description:
      "How PuNotes collects, uses, and protects information for Purbanchal University students.",
    url: `${SITE_URL}/privacy`,
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy Policy | PuNotes",
    description:
      "How PuNotes collects, uses, and protects information for Purbanchal University students.",
    images: DEFAULT_TWITTER_IMAGES,
  },
  robots: INDEXABLE_ROBOTS,
};

const lastUpdated = "December 31, 2026";

const sections: LegalSection[] = [
  {
    icon: Eye,
    title: "Information We Collect",
    body: "When you sign in, we receive your account identifier, email address, display name, and profile image from Stack Auth. We also store the branch and semester you choose to save, resource requests you submit, and limited interaction data described below. We collect this information by fair and lawful means, with your knowledge and consent, and we let you know why we're collecting it and how it will be used.",
  },
  {
    icon: Lock,
    title: "How We Use Information",
    body: "We use account information to sign you in, provide personalized features such as My Semester, review resource requests, prevent abuse, and maintain the service. We do not sell your personal information. We retain collected information only as long as needed for these purposes and protect it within commercially acceptable means to prevent loss, theft, or unauthorized access, disclosure, copying, use, or modification.",
  },
  {
    icon: ClipboardList,
    title: "Study Preferences and Resource Requests",
    body: "Your saved branch and semester are stored on your account and used to show matching notes, syllabus, and past questions on the home page. You can change them at any time. Resource requests store the selected branch, semester, resource type, subject, optional note, status, and resolution details. Anyone can submit a resource request without signing in; if you are signed in, the request is linked to your account. Request details are visible only to administrators, so please do not include sensitive personal information in request notes.",
  },
  {
    icon: BarChart3,
    title: "Usage and Demand Data",
    body: "We record limited interaction events such as resource previews, copy-link actions, share clicks, and outbound opens. These events include the resource identifier and its branch and semester, and may be linked to your account when you are signed in. When a search returns no results, we store a normalized version of the query for up to 90 days to understand which resources students need; email-like text and unsafe characters are removed, query length is bounded, and no account identifier is attached. These demand metrics are visible only to administrators and are not included in public analytics. Visitor analytics use a keyed one-way hash of your IP address and basic request metadata; rate limiting stores only short-lived hashed identifiers.",
  },
  {
    icon: Clock,
    title: "Data Retention and Cleanup",
    body: "Account data and saved study preferences are kept while your account is active. Usage events are automatically deleted after 90 days, and fulfilled or declined resource requests are automatically deleted 180 days after resolution. Open requests are kept until they are reviewed. A daily cleanup job enforces these windows. You can ask us to correct or delete your account data through the Feedback page; administrative audit records may be retained where needed for security and integrity.",
  },
  {
    icon: Users,
    title: "Sharing of Information",
    body: "We do not sell or share personal information publicly. We use service providers needed to operate PuNotes, such as authentication, database hosting, and infrastructure providers, and may disclose information when required by law. Your data is kept confidential and is only used to improve your experience on PuNotes.",
  },
  {
    icon: Cookie,
    title: "Advertising and Cookies",
    body: "We use Google AdSense to display advertisements on public content pages such as the home page, resource listings, and note articles. Google and its partners may use cookies or similar technologies to serve ads based on your prior visits to this or other websites. These ads help cover hosting costs; we do not show ad units on admin tools, sign-in prompts, forms, favorites, or resource request pages. You can manage personalized advertising in your Google Ads Settings or opt out of personalized ads from third-party vendors at aboutads.info. You can also control or clear cookies through your browser settings.",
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
