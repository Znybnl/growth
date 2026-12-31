import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/workspace";

export function CampaignListHeader() {
  return (
    <PageHeader
      eyebrow="Gestion des animations"
      title="Vos jeux"
      description="Comparez les performances et gérez la diffusion de vos jeux."
      actions={
        <Button asChild variant="primary" size="lg">
          <Link href="/campaigns/new/guided" prefetch={false}>Créer un jeu</Link>
        </Button>
      }
    />
  );
}
