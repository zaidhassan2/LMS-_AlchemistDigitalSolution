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

const REQUIRED_PUBLIC_ENV = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_API_URL",
];

function ConfigError() {
  const missing = REQUIRED_PUBLIC_ENV.filter((k) => !process.env[k]);
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          margin: 0,
          background: "#F3F4F7",
          color: "#0E0E10",
        }}
      >
        <div style={{ maxWidth: 480, padding: 24 }}>
          <h1 style={{ fontSize: 22, marginBottom: 8 }}>
            Configuration error
          </h1>
          <p style={{ color: "#5b6472", lineHeight: 1.6 }}>
            This app requires real backend configuration and has no demo mode.
            Missing environment variables:
          </p>
          <ul style={{ color: "#b3261e", fontFamily: "monospace" }}>
            {missing.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ul>
          <p style={{ color: "#5b6472", fontSize: 14 }}>
            Set them in <code>.env.local</code> (see{" "}
            <code>.env.example</code>) and restart the dev server. In
            production the build fails instead of shipping without config.
          </p>
        </div>
      </body>
    </html>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Dev-only safety net: next.config.mjs already throws for production
  // builds. Here we render a visible error instead of fake data.
  if (process.env.NODE_ENV !== "production" && REQUIRED_PUBLIC_ENV.some((k) => !process.env[k])) {
    return <ConfigError />;
  }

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
