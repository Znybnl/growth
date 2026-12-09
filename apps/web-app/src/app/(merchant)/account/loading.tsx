import { AccountFieldsSkeleton } from "@/components/merchant/account-fields-skeleton";
import { PageHeader } from "@/components/ui/workspace";
import { Settings2 } from "lucide-react";

export default function AccountLoading() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Compte marchand"
        title="Mon compte"
        description="Profil, abonnement et réglages de l’établissement sélectionné."
        icon={<Settings2 className="h-5 w-5" />}
      />
      <div className="rounded-xl border border-border bg-white p-5">
        <AccountFieldsSkeleton label="Chargement de Mon compte…" fields={6} action />
      </div>
    </div>
  );
}
