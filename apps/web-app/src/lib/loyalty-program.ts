export type LoyaltyProgramInput = {
  threshold: number;
  reward: string;
  conditions: string;
  locationIds: string[];
};

/** Validate untrusted input before asking the database to repeat its checks. */
export function parseLoyaltyProgram(value: unknown): LoyaltyProgramInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (!Number.isInteger(input.threshold) || (input.threshold as number) < 3 || (input.threshold as number) > 20 ||
      typeof input.reward !== "string" || typeof input.conditions !== "string" ||
      !Array.isArray(input.locationIds) || input.locationIds.length < 1 || input.locationIds.length > 100 ||
      input.locationIds.some(id => typeof id !== "string" || !id || id.length > 200) ||
      new Set(input.locationIds).size !== input.locationIds.length) return null;
  const reward = input.reward.trim();
  const conditions = input.conditions.trim();
  if (!reward || reward.length > 200 || conditions.length > 2000) return null;
  return { threshold: input.threshold as number, reward, conditions, locationIds: input.locationIds as string[] };
}
