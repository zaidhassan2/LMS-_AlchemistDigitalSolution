import type { Metadata } from "next";
import { Unbounded, Outfit, Plus_Jakarta_Sans } from "next/font/google";
import { MotionConfig } from "framer-motion";
import { AppProvider } from "@/lib/store";
import { getAvailable3dAssets } from "@/lib/assets-server";
import { ToastRegion } from "@/components/ui/Toast";
import "./globals.css";

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-outfit",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Forgeline Academy — Coding & IT Training Portal",
  description:
    "Batch-based coding and IT training academy portal for students, instructors, and administration.",
  openGraph: {
    title: "Forgeline Academy — Coding & IT Training Portal",
    description:
      "Batch-based coding and IT training academy portal for students, instructors, and administration.",
    images: ["/images/campus-studio.jpg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const available3dAssets = getAvailable3dAssets();

  return (
    <html
      lang="en"
      className={`${unbounded.variable} ${outfit.variable} ${jakarta.variable}`}
    >
      <body className="font-sans antialiased bg-canvas text-text">
        <MotionConfig reducedMotion="user">
          <AppProvider available3dAssets={available3dAssets}>
            {children}
            <ToastRegion />
          </AppProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
