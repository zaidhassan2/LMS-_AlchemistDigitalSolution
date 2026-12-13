import { apiFetch } from "./client";
import { Scope } from "./scope";
import { Certificate } from "@/lib/types";

export async function listCertificates(scope: Scope): Promise<Certificate[]> {
  const res = await apiFetch<{ data: Certificate[] }>("/certificates/me");
  return res.data;
}

// Public verification — no scope, intentionally exposes only safe fields.
export async function verifyCertificate(code: string): Promise<Certificate | null> {
  try {
    const res = await apiFetch<{ data: Certificate }>(
      `/public/verify/${encodeURIComponent(code.trim())}`
    );
    return res.data;
  } catch {
    return null;
  }
}
