import type { PublicRedemptionContext } from "@/lib/types";

export type PublicRedemptionView = Pick<
  PublicRedemptionContext,
  | "status"
  | "campaignTitle"
  | "prizeLabel"
  | "prizeUsageConditions"
  | "rewardAvailableAt"
  | "rewardExpiresAt"
  | "purchaseRequired"
  | "redeemedAt"
  | "merchantName"
  | "merchantCity"
  | "isPreview"
>;

/** Project the server-side redemption record to fields needed by the public UI. */
export function toPublicRedemptionView(context: PublicRedemptionContext): PublicRedemptionView {
  return {
    status: context.status,
    campaignTitle: context.campaignTitle,
    prizeLabel: context.prizeLabel,
    prizeUsageConditions: context.prizeUsageConditions,
    rewardAvailableAt: context.rewardAvailableAt,
    rewardExpiresAt: context.rewardExpiresAt,
    purchaseRequired: context.purchaseRequired,
    redeemedAt: context.redeemedAt,
    merchantName: context.merchantName,
    merchantCity: context.merchantCity,
    isPreview: context.isPreview,
  };
}
