import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/shared/ThemeProvider";
import { LazyToaster } from "@/components/shared/LazyToaster";
import { JsonLd } from "@/components/seo/JsonLd";
import { caveat, hankenGrotesk } from "@/lib/fonts";
import { getAdSenseClient } from "@/lib/ads";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  siteGraphJsonLd,
} from "@/lib/seo";
import {
  MAIN_SITE_URL,
  PERSON_NAME,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1917" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "PuNotes by Naresh Rajbanshi | Purbanchal University Notes, Syllabus & PYQs",
    template: "%s | PuNotes",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Purbanchal University",
    "PU Notes",
    "PU Syllabus",
    "PU Question Papers",
    "Engineering Notes",
    "Computer Engineering",
    "Civil Engineering",
    "Electrical Engineering",
    "Electronics Engineering",
    "B.E. Notes",
    "Nepal Engineering",
    "Academic Resources",
    "PU PDF Downloads",
    "Purbanchal University Engineering Syllabus",
    "Naresh Rajbanshi",
    "PuNotes by Naresh Rajbanshi",
    "nareshrajbanshi.com.np",
  ],
  authors: [{ name: PERSON_NAME, url: MAIN_SITE_URL }],
  creator: PERSON_NAME,
  publisher: SITE_NAME,
  category: "Education",
  manifest: "/manifest.json",
  other: {
    "google-adsense-account": getAdSenseClient(),
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: "PuNotes by Naresh Rajbanshi | PU Notes, Syllabus & PYQs",
    description: SITE_DESCRIPTION,
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "PuNotes by Naresh Rajbanshi | PU Notes & Syllabus",
    description: SITE_DESCRIPTION,
    images: DEFAULT_TWITTER_IMAGES,
    creator: "@punotes",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/icons/icon-512x512.png",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`font-sans ${hankenGrotesk.variable} ${caveat.variable}`}
      data-scroll-behavior="smooth"
    >
      <head>
        {/* Hide a previously dismissed announcement before the first paint so
            the banner never appears and then collapses the page. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("punotes_maintenance_banner_dismissed"))document.documentElement.setAttribute("data-banner-dismissed","")}catch(e){}`,
          }}
        />
        <link rel="apple-touch-icon" href="/icons/icon-512x512.png" />
        {/* Render the AdSense loader in the initial HTML so crawler
            verification sees it immediately. */}
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${getAdSenseClient()}`}
          crossOrigin="anonymous"
        />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="PuNotes" />
        <JsonLd data={siteGraphJsonLd()} />
      </head>
      <body className="antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
          <LazyToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
