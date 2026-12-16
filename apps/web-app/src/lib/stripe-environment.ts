// Stripe test data must never be attached to a remote merchant database.
export function assertStripeEnvironment(env: NodeJS.ProcessEnv = process.env) {
  const key = env.STRIPE_SECRET_KEY ?? "";
  const live = /^(sk|rk)_live_/.test(key);
  const test = /^(sk|rk)_test_/.test(key);
  if (!live && !test) throw new Error("Mode Stripe non configuré.");
  if ((live && env.VERCEL_ENV !== "production") || (env.VERCEL_ENV && (env.VERCEL_ENV !== "production" || !live)))
    throw new Error("Environnement Stripe déployé non autorisé.");
  if (test) {
    let host = "";
    try { host = new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname; } catch { /* fail closed */ }
    if (!["localhost", "127.0.0.1", "[::1]"].includes(host))
      throw new Error("Stripe de test requiert un stockage local isolé.");
  }
}
