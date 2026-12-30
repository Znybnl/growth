import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";

type Merchant = { company_name: string | null; location_status: string | null };
type Location = { valid_from: string; valid_until: string | null; merchants: Merchant | Merchant[] | null };

/** Called only after the public pilot gate or an existing read-only session is verified. */
export async function loyaltyCommerceName(scope: string): Promise<string | null> {
  try {
    const { data, error } = await getSupabaseAdmin().from("customer_scopes")
      .select("display_name,customer_scope_locations(valid_from,valid_until,merchants!customer_scope_locations_site_fk_1022(company_name,location_status))")
      .eq("id", scope).eq("status", "active").limit(1001, { referencedTable: "customer_scope_locations" }).maybeSingle();
    // At the PostgREST row cap, completeness cannot be proved; never select an
    // arbitrary site as the brand for a potentially larger multisite scope.
    if (error || !data || !Array.isArray(data.customer_scope_locations) || data.customer_scope_locations.length >= 1000) return null;
    const now = Date.now();
    const names = new Set((data.customer_scope_locations as unknown as Location[]).flatMap(location => {
      const start = Date.parse(location.valid_from), end = location.valid_until === null ? Infinity : Date.parse(location.valid_until);
      const merchant = Array.isArray(location.merchants) ? (location.merchants.length === 1 ? location.merchants[0] : null) : location.merchants;
      const name = merchant?.company_name?.trim();
      return Number.isFinite(start) && start <= now && end > now && merchant?.location_status === "active" && name ? [name] : [];
    }));
    if (names.size === 1) return [...names][0];
    // Multiple sites may have different names: use the shared scope label.
    return names.size > 1 && typeof data.display_name === "string" ? data.display_name.trim() || null : null;
  } catch { return null; }
}
