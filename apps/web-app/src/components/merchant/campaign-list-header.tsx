import type { ReactNode } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/workspace";

export function CampaignListHeader({ counts }: { counts: ReactNode }) {
  return (
    <PageHeader
      eyebrow="Gestion des animations"
      title="Vos jeux"
      description="Comparez les performances de vos jeux et modifiez leurs réglages."
      actions={
        <>
          <div className="flex min-h-[var(--okado-action-primary-height)] items-center px-2 text-sm font-semibold text-ash">
            {counts}
          </div>
          <Button asChild variant="primary" size="lg">
            <Link href="/campaigns/new/guided" prefetch={false}>Créer un jeu</Link>
          </Button>
        </>
      }
    />
  );
}
