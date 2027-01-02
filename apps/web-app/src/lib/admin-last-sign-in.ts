import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminLastSignIn =
  | { status: "available"; at: string }
  | { status: "never" }
  | { status: "unavailable" };

/** Server-only usage from protected Pilotage. Keep Auth metadata in the database. */
export async function readAdminLastSignIns(
  supabase: SupabaseClient,
  merchantUserIds: string[],
): Promise<Map<string, AdminLastSignIn>> {
  const ids = [...new Set(merchantUserIds)];
  const unavailable = () => new Map<string, AdminLastSignIn>(ids.map(id => [id, { status: "unavailable" }]));
  const result = unavailable();
  try {
    for (let offset = 0; offset < ids.length; offset += 500) {
      const { data, error } = await supabase.rpc("get_pilotage_last_sign_ins", {
        p_merchant_user_ids: ids.slice(offset, offset + 500),
      });
      if (error || !Array.isArray(data)) return unavailable();
      for (const row of data) {
        if (!result.has(row.merchant_user_id)) continue;
        if (row.status === "never" && row.last_sign_in_at === null) {
          result.set(row.merchant_user_id, { status: "never" });
        } else if (row.status === "available" && typeof row.last_sign_in_at === "string" &&
          Number.isFinite(Date.parse(row.last_sign_in_at))) {
          result.set(row.merchant_user_id, { status: "available", at: new Date(row.last_sign_in_at).toISOString() });
        }
      }
    }
    return result;
  } catch {
    return unavailable();
  }
}
