import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { readLoyaltySession } from "@/lib/loyalty-identity-server";

type Terms = { reward?: string; conditions?: string };
function publicTerms(value: unknown): Terms {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const terms = value as Record<string, unknown>;
  return { reward: typeof terms.reward === "string" ? terms.reward : "", conditions: typeof terms.conditions === "string" ? terms.conditions : "" };
}

// Every lookup is constrained by the server-validated session; the browser
// never chooses a contact, workspace or program identifier.
export async function readLoyaltyCard(scope: string, token: string) {
  const session = await readLoyaltySession(scope, token);
  if (!session) return null;
  const db = getSupabaseAdmin();
  const link = await db.from("loyalty_identity_contacts_1058").select("contact_id")
    .eq("workspace_id", session.workspace_id).eq("scope_id", scope).eq("identity_id", session.identity_id).maybeSingle();
  if (link.error) throw new Error("Carte indisponible");
  // Sessions issued before this migration must verify a new code once.
  if (!link.data) return { reconnect: true, programs: [] };
  const contact = link.data.contact_id;
  const [scopeInfo, programs, cycles, rewards] = await Promise.all([
    db.from("customer_scopes").select("display_name").eq("workspace_id", session.workspace_id).eq("id", scope).maybeSingle(),
    db.from("loyalty_programs_1051").select("id,active,threshold,reward_terms").eq("workspace_id", session.workspace_id).eq("scope_id", scope),
    db.from("loyalty_cycles_1051").select("id,program_id,threshold,reward_terms,completed_at").eq("workspace_id", session.workspace_id).eq("scope_id", scope).eq("contact_id", contact),
    db.from("loyalty_rewards_1051").select("id,program_id,reward_terms,awarded_at").eq("workspace_id", session.workspace_id).eq("scope_id", scope).eq("contact_id", contact).order("awarded_at", { ascending: false }),
  ]);
  if (scopeInfo.error || !scopeInfo.data || programs.error || cycles.error || rewards.error) throw new Error("Carte indisponible");
  // The disabled checkout flag must not touch the new storage. Do not expose
  // identifiers or operator details; only query rewards already scoped above.
  const rewardIds = (rewards.data || []).map(r => r.id);
  const usedAtByReward = new Map<string, string>();
  if (process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true" && rewardIds.length) {
    const redemptions = await db.from("loyalty_reward_redemptions_1062")
      .select("reward_id,used_at").in("reward_id", rewardIds);
    if (redemptions.error) throw new Error("Carte indisponible");
    for (const row of redemptions.data || []) usedAtByReward.set(row.reward_id, row.used_at);
  }
  const visible = (programs.data || []).filter(p => p.active || (cycles.data || []).some(c => c.program_id === p.id));
  const result = [];
  for (const program of visible) {
    const [sites, stamps] = await Promise.all([
      db.from("loyalty_program_sites_1051").select("location_id").eq("workspace_id", session.workspace_id).eq("scope_id", scope).eq("program_id", program.id).eq("active", true).eq("selected", true),
      db.from("loyalty_stamps_1051").select("cycle_id").eq("workspace_id", session.workspace_id).eq("scope_id", scope).eq("program_id", program.id).eq("contact_id", contact),
    ]);
    if (sites.error || stamps.error) throw new Error("Carte indisponible");
    const ids = (sites.data || []).map(s => s.location_id);
    const memberships = ids.length ? await db.from("customer_scope_locations").select("location_id,valid_from,valid_until").eq("workspace_id", session.workspace_id).eq("scope_id", scope).in("location_id", ids) : { data: [], error: null };
    if (memberships.error) throw new Error("Carte indisponible");
    const now = Date.now();
    const currentIds = (memberships.data || []).filter(m => Date.parse(m.valid_from) <= now && (!m.valid_until || Date.parse(m.valid_until) > now)).map(m => m.location_id);
    const locations = currentIds.length ? await db.from("merchants").select("company_name").eq("workspace_id", session.workspace_id).in("id", currentIds) : { data: [], error: null };
    if (locations.error) throw new Error("Carte indisponible");
    const cycle = (cycles.data || []).find(c => c.program_id === program.id && !c.completed_at);
    const terms = publicTerms(cycle?.reward_terms || program.reward_terms);
    result.push({ active: program.active, threshold: cycle?.threshold || program.threshold,
      stamps: cycle ? (stamps.data || []).filter(s => s.cycle_id === cycle.id).length : 0,
      reward: terms.reward || "", conditions: terms.conditions || "",
      locations: (locations.data || []).map(l => l.company_name).filter(Boolean),
      rewards: (rewards.data || []).filter(r => r.program_id === program.id).map(r => ({ terms: publicTerms(r.reward_terms), awardedAt: r.awarded_at,
        ...(process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true" ? { status: usedAtByReward.has(r.id) ? "used" : "available", usedAt: usedAtByReward.get(r.id) ?? null } : {}) })) });
  }
  return { reconnect: false, commerce: scopeInfo.data.display_name, programs: result };
}
