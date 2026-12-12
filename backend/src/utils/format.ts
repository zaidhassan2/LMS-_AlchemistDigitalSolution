// Row → frontend type mappers. DB enums are lowercase; the UI uses title-case
// display strings. Dates are stored as ISO `date`; the UI expects "14 Dec 2026".

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function displayDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function toTitle(s: string): string {
  return s
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function formatDuration(seconds: number): string {
  const m = Math.round(seconds / 60);
  return `${m} min`;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

// Frontend display enums
export const courseStatus = (s: string) => (s === "published" ? "Published" : "Draft");
export const lessonStatus = courseStatus;
export const lessonType = (s: string) => (s === "video" ? "Video" : s === "notes" ? "Notes" : "Code");
export const paymentStatus = (s: string) =>
  s === "paid" ? "Paid" : s === "installment_plan" ? "Installment plan" : "Pending dues";
export const enrollmentLevel = (s: string) =>
  s === "beginner" ? "Beginner" : s === "intermediate" ? "Intermediate" : "Advanced";
