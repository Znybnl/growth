import type { CampaignAction } from "@/lib/types";

export type ActionVolume = {
  id: string;
  label: string;
  detail?: string;
  value: number;
};

export function getResultsCountMaximum(...values: number[]) {
  return Math.max(...values, 1);
}

export function getResultsBarWidth(value: number, maximum: number) {
  return value > 0 ? (value / Math.max(maximum, 1)) * 100 : 0;
}

export function buildActionVolumes(
  volumes: Array<{ actionIndex: number; actionId?: string | null; value: number }>,
  actions: CampaignAction[],
): ActionVolume[] {
  const actionCounts = new Map<CampaignAction["kind"], number>();
  for (const action of actions) actionCounts.set(action.kind, (actionCounts.get(action.kind) ?? 0) + 1);

  const actionOrdinals = new Map<CampaignAction["kind"], number>();
  const result = actions.map((action) => {
    const kindLabel = actionKindLabel(action.kind);
    const configuredLabel = action.label.trim();
    const primaryLabel = kindLabel === "Personnalisé" && configuredLabel
      ? configuredLabel
      : kindLabel;
    const ordinal = (actionOrdinals.get(action.kind) ?? 0) + 1;
    actionOrdinals.set(action.kind, ordinal);
    const label = (actionCounts.get(action.kind) ?? 0) > 1
      ? `${primaryLabel} · ${ordinal}`
      : primaryLabel;
    const detail = kindLabel === "Personnalisé"
      ? "Lien personnalisé"
      : configuredLabel && configuredLabel !== kindLabel
        ? configuredLabel
        : undefined;

    return {
      id: action.id,
      label,
      detail,
      value: volumes.filter((item) => item.actionId === action.id).reduce((total, item) => total + item.value, 0),
    };
  });

  const knownActionIds = new Set(actions.map((action) => action.id));
  const unknown = volumes
    .filter((item) => !item.actionId || !knownActionIds.has(item.actionId))
    .reduce((total, item) => total + item.value, 0);
  if (unknown) {
    result.push({
      id: "historical",
      label: "Clics historiques non attribués",
      detail: "Action d’origine inconnue",
      value: unknown,
    });
  }

  return result;
}

function actionKindLabel(kind: CampaignAction["kind"]) {
  switch (kind) {
    case "google":
      return "Google";
    case "instagram":
      return "Instagram";
    case "facebook":
      return "Facebook";
    case "tiktok":
      return "TikTok";
    case "tripadvisor":
      return "Tripadvisor";
    case "crm":
      return "Collecte email";
    default:
      return "Personnalisé";
  }
}
