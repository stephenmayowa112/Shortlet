import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono, Playfair_Display } from "next/font/google";
import { getCanonicalAppUrl } from "@/lib/config/env";
import { generateLocalBusinessSchema } from "@/lib/seo/structured-data";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import "./globals.css";
import "../styles/glassmorphism.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-serif",
});

const CANONICAL_URL = getCanonicalAppUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F8F7F4",
};

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_URL),
  title: "Shortlet Connect — Verified Apartments, Cars & Boats in Nigeria",
  description:
    "Verified only. See apartment on live video before you pay. No double booking. Book Lagos shortlet apartments, executive cars, and lagoon yachts.",
  keywords: [
    "Lagos shortlet apartments",
    "verified shortlets Nigeria",
    "Ikoyi shortlet",
    "Lekki Phase 1 apartments",
    "Victoria Island shortlet",
    "chauffeur car rental Lagos",
    "Lagos boat and yacht charter",
    "Shortlet Connect",
    "luxury shortlet apartments Ikoyi",
    "verified shortlets Lekki Phase 1",
    "chauffeur car rental Victoria Island Lagos",
    "private yacht charter Lagos lagoon",
    "no double booking Lagos apartments",
  ],
  authors: [{ name: "Shortlet Connect Nigeria" }],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    url: CANONICAL_URL,
    siteName: "Shortlet Connect",
    title: "Shortlet Connect — Verified Apartments, Cars & Boats in Nigeria",
    description:
      "See your apartment on live video before you pay. No double booking guarantee. Verified Lagos rentals.",
    images: [
      {
        url: "/api/media/public/hero_lagos_penthouse.jpg?submitter=platform",
        width: 1200,
        height: 630,
        alt: "Shortlet Connect verified Lagos penthouse apartment",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Shortlet Connect — Verified Apartments, Cars & Boats in Nigeria",
    description:
      "See your apartment on live video before you pay. No double booking guarantee. Verified Lagos rentals.",
    images: ["/api/media/public/hero_lagos_penthouse.jpg?submitter=platform"],
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Shortlet Connect",
      url: CANONICAL_URL,
      logo: `${CANONICAL_URL}/images/logo.webp`,
      areaServed: {
        "@type": "Country",
        name: "Nigeria",
      },
      description:
        "Managed booking marketplace for approved shortlet apartments, chauffeur-driven cars, and lagoon boats in Nigeria.",
    },
    {
      "@type": "WebSite",
      name: "Shortlet Connect",
      url: CANONICAL_URL,
      inLanguage: "en-NG",
    },
    generateLocalBusinessSchema(),
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} ${playfair.variable}`}
    >
      <head>
        <meta name="geo.region" content="NG-LA" />
        <meta name="geo.placename" content="Lagos" />
        <meta name="geo.position" content="6.5244;3.3792" />
        <meta name="ICBM" content="6.5244, 3.3792" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="font-sans bg-[#F8F7F4] text-[#111318] antialiased selection:bg-[#9A6B32]/20 selection:text-[#111318]"
      >
        {children}
        <FloatingWhatsApp />
      </body>
    </html>
  );
}
