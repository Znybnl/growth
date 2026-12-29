/** Public information rendered on a Wallet pass. Values come from the loyalty
 * registry, including the frozen terms and threshold of the current cycle. */
export type WalletPassProjection = {
  commerce: string;
  stamps: number;
  threshold: number;
  reward: string;
  conditions: string;
  availableRewards: number;
};

type RegistryProjection = {
  commerce: string;
  stamps: number;
  threshold: number;
  reward: string;
  conditions: string;
  rewards: ReadonlyArray<{ status: "available" | "used" }>;
};

/** Fail closed on incomplete or inconsistent registry data; never infer a
 * reward balance from a Wallet pass or calculate loyalty mutations here. */
export function projectWalletPass(input: RegistryProjection): WalletPassProjection {
  if (!input.commerce.trim() || !Number.isSafeInteger(input.stamps) || input.stamps < 0 ||
      !Number.isSafeInteger(input.threshold) || input.threshold < 1 || input.stamps >= input.threshold ||
      input.rewards.some(reward => reward.status !== "available" && reward.status !== "used")) {
    throw new Error("Invalid loyalty projection");
  }
  return {
    commerce: input.commerce,
    stamps: input.stamps,
    threshold: input.threshold,
    reward: input.reward,
    conditions: input.conditions,
    availableRewards: input.rewards.filter(reward => reward.status === "available").length,
  };
}
