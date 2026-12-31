"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  SESSION_LAST_ACTIVITY_STORAGE_PREFIX,
  SESSION_STARTED_STORAGE_PREFIX,
} from "@/lib/session-security";
import { captureClientProductEvent, resetProductAnalytics } from "@/lib/client-product-analytics";
import { stopBetaReplayForSignOut } from "@/lib/beta-replay-client";

export function SignOutButton({ fullDocument = false }: { fullDocument?: boolean } = {}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  async function handleSignOut() {
    stopBetaReplayForSignOut();
    setIsLoading(true);

    await fetch("/api/auth/signout", {
      method: "POST",
    });
    captureClientProductEvent("logout_completed");
    resetProductAnalytics();

    try {
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (
          key?.startsWith(SESSION_STARTED_STORAGE_PREFIX) ||
          key?.startsWith(SESSION_LAST_ACTIVITY_STORAGE_PREFIX)
        ) {
          window.localStorage.removeItem(key);
          index -= 1;
        }
      }
    } catch {
      // Ignore storage cleanup failures.
    }

    if (fullDocument) window.location.replace("/connexion");
    else router.push("/connexion");
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isLoading}
      className="okado-sidebar-action disabled:cursor-not-allowed disabled:opacity-60"
    >
      <LogOut size={15} aria-hidden="true" />
      {isLoading ? "Sortie..." : "Déconnexion"}
    </button>
  );
}
