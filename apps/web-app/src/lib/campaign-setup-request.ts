export async function postCampaignSetup<TPayload>(
  payload: unknown,
  endpoint = "/api/campaigns/setup",
) {
  const serializationStartedAt = performance.now();
  const body = JSON.stringify(payload);
  const serializationMs = Math.round((performance.now() - serializationStartedAt) * 10) / 10;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Okado-Setup-Serialize-Ms": String(serializationMs),
      "X-Okado-Setup-Payload-Chars": String(body?.length ?? 0),
    },
    body,
  });

  const result = (await response.json().catch(() => null)) as TPayload | null;
  return { response, payload: result };
}

type PrizeStock = number | null;

export type CampaignSetupStockConflict = {
  errorCode?: string;
  prizeId?: string;
  current?: PrizeStock;
};

type PrizeStockField = { id?: string; remainingQuantity?: PrizeStock };

export function getPrizeStockUpdate(prize: PrizeStockField, baseline: ReadonlyMap<string, PrizeStock>) {
  const expected = prize.id ? baseline.get(prize.id) : undefined;
  const changed = prize.remainingQuantity !== expected;
  return {
    remainingQuantity: changed ? prize.remainingQuantity : undefined,
    expectedRemainingQuantity: changed ? expected : undefined,
  };
}

export function applyPrizeStockConflict(
  status: number,
  conflict: CampaignSetupStockConflict | null,
  prizes: Array<PrizeStockField & { label: string }>,
  baseline: Map<string, PrizeStock>,
) {
  if (
    status !== 409 || conflict?.errorCode !== "stock_conflict" || !conflict.prizeId ||
    (typeof conflict.current !== "number" && conflict.current !== null)
  ) return;

  const prize = prizes.find(({ id }) => id === conflict.prizeId);
  if (!prize) return;

  baseline.set(conflict.prizeId, conflict.current);
  return `Le stock de « ${prize.label} » est maintenant de ${conflict.current ?? "illimité"}. Enregistrez à nouveau pour confirmer votre saisie (${prize.remainingQuantity ?? "illimité"}), ou modifiez-la.`;
}
