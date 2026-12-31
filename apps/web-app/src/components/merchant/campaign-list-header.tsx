import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/workspace";
import styles from "./campaign-list.module.css";

export function CampaignListHeader() {
  return (
    <PageHeader
      className={styles.pageHeader}
      eyebrow={<span className="hidden md:inline">Gestion des animations</span>}
      title={<><span className="md:hidden">Mes jeux</span><span className="hidden md:inline">Vos jeux</span></>}
      description="Comparez les performances et gérez la diffusion de vos jeux."
      actions={
        <Button asChild variant="primary" size="lg">
          <Link href="/campaigns/new/guided" prefetch={false}>Créer un jeu</Link>
        </Button>
      }
    />
  );
}
