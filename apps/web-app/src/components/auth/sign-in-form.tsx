"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { captureClientProductEvent, identifyMerchantForAnalytics } from "@/lib/client-product-analytics";
import { useProductStepTracking } from "@/components/analytics/product-step-tracking";

export function SignInForm() {
  const searchParams = useSearchParams();
  useProductStepTracking("login_failed", searchParams.get("error") === "google_oauth" ? "google_callback" : undefined,
    { method: "google", errorType: "callback_failed" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const authError = useMemo(() => {
    const reason = searchParams.get("reason");
    if (reason === "session-expired") {
      return "Votre session a expiré pour des raisons de sécurité. Reconnectez-vous pour continuer.";
    }
    if (reason === "access-unavailable") return "Accès temporairement indisponible. Réessayez plus tard.";
    if (reason === "access-assistance") return "Votre accès nécessite une vérification. Contactez l’assistance.";
    return searchParams.get("error") === "google_oauth"
      ? reason || "La connexion Google a échoué. Vérifiez la configuration Supabase / Google puis réessayez."
      : null;
  }, [searchParams]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
      });
      const payload = (await response.json()) as {
        error?: string;
        merchant?: { id?: string; onboardingCompleted?: boolean };
        user?: { id?: string; merchantId?: string; email?: string };
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "Connexion impossible.");
      }

      if (payload.user?.merchantId && payload.user.id) {
        identifyMerchantForAnalytics(payload.user.merchantId, payload.user.id, payload.merchant?.id, payload.user.email);
      }
      captureClientProductEvent("login_completed", { method: "password" });
      window.location.assign(payload.merchant?.onboardingCompleted ? "/" : "/onboarding");
    } catch (submitError) {
      captureClientProductEvent("login_failed", {
        method: "password",
        errorType: submitError instanceof Error ? submitError.name : "unknown",
      });
      setError(submitError instanceof Error ? submitError.message : "Connexion impossible.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form className="okado-auth-credentials flex flex-col py-4" onSubmit={handleSubmit}>
      <div>
        <h1 className="okado-page-title">Bienvenue</h1>
        <p className="mt-2 text-base leading-6 text-[#554b59]">
          Connectez-vous à votre espace Okado.
        </p>
      </div>

      <div className="mt-4">
        <GoogleAuthButton mode="signin" nextPath="/" />
      </div>

      <div className="mt-4 flex items-center gap-4">
        <div className="h-px flex-1 bg-fog" />
        <span className="text-sm text-[#66596b]">ou continuez par email</span>
        <div className="h-px flex-1 bg-fog" />
      </div>

      <div className="mt-4 space-y-3">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-[#423748]">Adresse e-mail</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            className="h-[46px] w-full rounded-[12px] border border-[#cbc5cf] bg-white px-4 text-base text-carbon outline-none transition placeholder:text-[#76707d] focus:border-aubergine focus:shadow-[0_0_0_3px_rgba(97,31,105,0.16)]"
            required
          />
        </label>

        <div className="block text-sm">
          <label htmlFor="signin-password" className="mb-1 block font-medium text-[#423748]">Mot de passe</label>
          <div className="relative">
          <input
            id="signin-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Mot de passe"
            className="h-[46px] w-full rounded-[12px] border border-[#cbc5cf] bg-white pl-4 pr-12 text-base text-carbon outline-none transition placeholder:text-[#76707d] focus:border-aubergine focus:shadow-[0_0_0_3px_rgba(97,31,105,0.16)]"
            required
          />
          <button type="button" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#554b59] hover:text-aubergine focus-visible:outline-2 focus-visible:outline-aubergine">
            {showPassword ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
          </button>
          </div>
        </div>
      </div>

      <div className="-mt-1 flex justify-end">
        <Link
          href="/mot-de-passe-oublie"
          prefetch={false}
          onClick={() => {
            const savedEmail = email.trim();
            if (!savedEmail) return;
            try {
              sessionStorage.setItem("okado:password-recovery-email", savedEmail);
            } catch {
              // Prefilling is optional when browser storage is unavailable.
            }
          }}
          className="inline-flex min-h-10 items-center rounded-md px-2 text-sm font-medium text-aubergine underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine"
        >
          Mot de passe oublié ?
        </Link>
      </div>

      <div className="mt-1 flex items-center justify-between gap-4 text-sm">
        <label className="flex items-center gap-3 text-ash">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="h-4 w-4 rounded border-fog text-aubergine"
          />
          <span>Se souvenir de moi</span>
        </label>
      </div>

      {error || authError ? (
        <div className="mt-4 rounded-[8px] border border-coral-alert/30 bg-coral-alert/10 px-4 py-3 text-sm text-coral-alert">
          {error || authError}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isLoading}
        className="okado-filled-action okado-auth-action mt-8 w-full text-base disabled:opacity-60"
      >
        {isLoading ? "Connexion…" : "Se connecter"}
      </button>
      <p className="mt-4 text-center text-sm text-[#554b59]">Vous découvrez Okado ? {" "}<Link href="/inscription" className="okado-link font-medium">Créer un compte gratuitement</Link></p>
    </form>
  );
}
