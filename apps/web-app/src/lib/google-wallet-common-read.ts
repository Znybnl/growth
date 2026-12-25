import type { WalletPassProjection } from "./wallet-pass-projection";
import { googleProjectionFromShared } from "@/lib/google-wallet-common-bridge";

type Rpc = (name: "wallet_read_1076" | "wallet_resolve_checkout_1076", args: Record<string, string>) => Promise<{ data: unknown; error: unknown }>;
type Scope = { workspace: string; scope: string; program: string; digest: string };

function projection(value: unknown): WalletPassProjection | null {
  try {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const card = value as WalletPassProjection;
    googleProjectionFromShared({version: "rpc", card});
    return {commerce: card.commerce, stamps: card.stamps, threshold: card.threshold, reward: card.reward, conditions: card.conditions, availableRewards: card.availableRewards};
  } catch { return null; }
}
function common(input: Scope) {
  if (!input.workspace || !input.scope || !input.program || !/^[0-9a-f]{64}$/.test(input.digest)) throw new Error("Wallet unavailable");
  return {p_workspace: input.workspace, p_scope: input.scope, p_program: input.program, p_provider: "google", p_digest: input.digest};
}

// Invoke only from trusted server code after flags and session/actor validation.
// The result of either read never authorizes checkout mutations.
export async function readGoogleWalletProjection(rpc: Rpc, input: Scope & {sessionDigest: string}): Promise<WalletPassProjection | null> {
  try {
    if (!/^[0-9a-f]{64}$/.test(input.sessionDigest)) return null;
    const result = await rpc("wallet_read_1076", {...common(input), p_session_digest: input.sessionDigest});
    return result.error ? null : projection(result.data);
  } catch { return null; }
}
export async function resolveGoogleWalletForCheckout(rpc: Rpc, input: Scope & {auth: string; site: string}): Promise<{cardId: string; identityId: string; projection: WalletPassProjection} | null> {
  try {
    if (!input.auth || !input.site) return null;
    const result = await rpc("wallet_resolve_checkout_1076", {...common(input), p_auth: input.auth, p_location: input.site});
    if (result.error || !result.data || typeof result.data !== "object" || Array.isArray(result.data)) return null;
    const row = result.data as Record<string, unknown>;
    const card = projection(row.projection);
    if (typeof row.cardId !== "string" || !row.cardId || typeof row.identityId !== "string" || !row.identityId || !card) return null;
    return {cardId: row.cardId, identityId: row.identityId, projection: card};
  } catch { return null; }
}
