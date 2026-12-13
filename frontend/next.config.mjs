const REQUIRED_PUBLIC_ENV = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_API_URL",
];

const missingEnv = REQUIRED_PUBLIC_ENV.filter((k) => !process.env[k]);

const isProdBuild = process.env.NODE_ENV === "production";

// Production builds must never ship without real backend config — there is
// no mock fallback. In dev, missing vars render a "Configuration error"
// page (see app/layout.tsx) instead of silently falling back.
if (isProdBuild && missingEnv.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingEnv.join(", ")}. ` +
      "Set them in the Vercel project (or .env.local for local builds)."
  );
}

// CSP hosts come from the real env values — never fall back to localhost in
// production, and never guess: NEXT_PUBLIC_API_URL is required everywhere
// (dev included) so the CSP cannot silently allow the wrong origin.
if (!process.env.NEXT_PUBLIC_API_URL) {
  throw new Error(
    "NEXT_PUBLIC_API_URL is required (e.g. http://localhost:4000 for dev, " +
      "https://<backend>.vercel.app for production)."
  );
}

// In dev with missing Supabase vars the app renders a config-error page and
// makes no API calls — a wildcard CSP host is safe there.
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host
  : "https://*.supabase.co";
const apiHost = new URL(process.env.NEXT_PUBLIC_API_URL).host;

const isDev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  // 'unsafe-eval' is required by Next.js dev-mode react-refresh only.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://www.youtube.com https://player.vimeo.com`,
  `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
  `font-src 'self' https://fonts.gstatic.com`,
  `img-src 'self' data: blob: https://i.ytimg.com https://*.ytimg.com ${apiHost} https://*.supabase.co`,
  `media-src 'self' blob: https://*.youtube.com https://*.googlevideo.com https://player.vimeo.com ${apiHost} https://*.supabase.co`,
  `connect-src 'self' ${supabaseHost} ${apiHost} https://*.supabase.co wss://*.supabase.co https://www.youtube.com https://player.vimeo.com`,
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig = {
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
