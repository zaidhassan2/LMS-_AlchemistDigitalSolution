import { z } from "zod";

// Pakistan mobile: 03XXXXXXXXX (11 digits). Accepts spaces/dashes/parens.
export const pakistanPhoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required.")
  .transform((v) => v.replace(/[\s\-()]/g, ""))
  .pipe(
    z
      .string()
      .regex(/^03\d{9}$/, "Enter a valid Pakistani mobile (03XXXXXXXXX).")
  );

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .email("Enter a valid email address.")
  .max(120, "Email is too long.");

export const httpsUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid URL.")
  .refine((v) => v.startsWith("https://"), {
    message: "Link must use https://",
  });

export const githubUrlSchema = z
  .string()
  .trim()
  .min(1, "GitHub URL is required.")
  .url("Enter a valid URL.")
  .refine((v) => /^https:\/\/github\.com\/[\w.-]+(\/[\w.-]+)*\/?$/.test(v), {
    message: "Must be an https://github.com/... link.",
  });

export type YoutubeVimeoKind = "youtube" | "vimeo";

export function parseVideoUrl(raw: string): {
  kind: YoutubeVimeoKind;
  embedUrl: string;
} | null {
  const url = raw.trim();
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    const host = u.hostname.replace(/^www\./, "");

    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = u.searchParams.get("v");
      const parts = u.pathname.split("/").filter(Boolean);
      const id =
        v ??
        (parts[0] === "watch" ? undefined : parts[1] === "watch" ? u.searchParams.get("v") : parts[1]);
      const videoId = v ?? (parts[0] === "shorts" ? parts[1] : parts[0] === "embed" ? parts[1] : v);
      const resolved = videoId && /^[\w-]{6,20}$/.test(videoId) ? videoId : null;
      if (resolved) {
        return {
          kind: "youtube",
          embedUrl: `https://www.youtube-nocookie.com/embed/${resolved}`,
        };
      }
      return null;
    }
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      if (id && /^[\w-]{6,20}$/.test(id)) {
        return {
          kind: "youtube",
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        };
      }
      return null;
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const parts = u.pathname.split("/").filter(Boolean);
      const id = /^\d+$/.test(parts[parts.length - 1] ?? "")
        ? parts[parts.length - 1]
        : null;
      if (id) {
        return { kind: "vimeo", embedUrl: `https://player.vimeo.com/video/${id}` };
      }
      return null;
    }
    return null;
  } catch {
    return null;
  }
}

export const videoSourceUrlSchema = z
  .string()
  .trim()
  .min(1, "Paste a YouTube or Vimeo URL.")
  .refine((v) => parseVideoUrl(v) !== null, {
    message: "Only https YouTube or Vimeo links are supported.",
  });

export const pkrAmountSchema = z
  .string()
  .trim()
  .min(1, "Amount is required.")
  .regex(/^\d+(\.\d{1,2})?$/, "Enter a valid amount (e.g. 15000).")
  .transform(Number)
  .pipe(z.number().positive("Amount must be greater than 0."));

// Client-side file checks. The server will re-validate on upload.
export const FILE_RULES = {
  video: {
    maxBytes: 50 * 1024 * 1024,
    mime: ["video/mp4", "video/webm"],
    ext: [".mp4", ".webm"],
    label: "MP4 or WebM video up to 50 MB",
  },
  resource: {
    maxBytes: 20 * 1024 * 1024,
    mime: [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/zip",
      "application/x-zip-compressed",
    ],
    ext: [".pdf", ".docx", ".pptx", ".zip"],
    label: "PDF, DOCX, PPTX or ZIP up to 20 MB",
  },
  image: {
    maxBytes: 2 * 1024 * 1024,
    mime: ["image/jpeg", "image/png", "image/webp"],
    ext: [".jpg", ".jpeg", ".png", ".webp"],
    label: "JPG, PNG or WebP image up to 2 MB",
  },
  submission: {
    maxBytes: 20 * 1024 * 1024,
    mime: ["application/pdf", "application/zip", "application/x-zip-compressed"],
    ext: [".pdf", ".zip"],
    label: "PDF or ZIP file up to 20 MB",
  },
} as const;

export type FileRuleKind = keyof typeof FILE_RULES;

export function validateFile(
  file: File,
  kind: FileRuleKind
): { ok: true } | { ok: false; error: string } {
  const rule = FILE_RULES[kind];
  const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  const mimeOk = rule.mime.includes(file.type as never);
  const extOk = rule.ext.includes(ext as never);
  if (!mimeOk && !extOk) {
    return { ok: false, error: `Unsupported file type. Allowed: ${rule.label}.` };
  }
  if (file.size > rule.maxBytes) {
    const mb = Math.round(rule.maxBytes / (1024 * 1024));
    return { ok: false, error: `File is too large. Maximum size is ${mb} MB.` };
  }
  if (file.size === 0) {
    return { ok: false, error: "File is empty." };
  }
  return { ok: true };
}
