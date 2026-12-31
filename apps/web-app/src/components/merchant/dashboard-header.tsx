import type { ReactNode } from "react";

import { PageHeader } from "@/components/ui/workspace";
import styles from "./merchant-dashboard-content.module.css";

export function DashboardHeader({ actions }: { actions?: ReactNode }) {
  return (
    <PageHeader
      className={styles.header}
      eyebrow="Votre activité"
      title="Pilotez votre activité"
      description="Suivez vos jeux, les participations enregistrées et les gains à remettre."
      actions={actions}
    />
  );
}
