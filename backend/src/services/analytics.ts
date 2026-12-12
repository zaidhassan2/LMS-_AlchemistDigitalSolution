import type { SupabaseClient } from "@supabase/supabase-js";
import { serviceClient } from "../lib/supabase";
import { HttpError } from "../middleware/auth";

type Db = SupabaseClient;

export interface AnalyticsDTO {
  active_students: number;
  published_courses: number;
  avg_batch_completion: number;
  active_batches: number;
  pending_dues_pkr: number;
  to_grade: number;
  batch_completion: { name: string; pct: number }[];
  recent_messages: { sender_name: string; body: string; sent_at: string }[];
}

// SQL-computed via SECURITY DEFINER RPCs — no row loading into Node.
// Admin/instructor call their own function; student is rejected at the route.
export async function getAnalytics(role: "admin" | "instructor", userId: string): Promise<AnalyticsDTO> {
  const fn = role === "admin" ? "analytics_admin" : "analytics_instructor";
  const args = role === "admin" ? {} : { p_uid: userId };
  // serviceClient: RPCs are SECURITY DEFINER and already scope by caller args;
  // using it avoids RLS on profiles/messages inside the function body.
  const { data, error } = await serviceClient.rpc(fn, args);
  if (error) throw new HttpError(500, "Could not load analytics.");
  return data as AnalyticsDTO;
}
