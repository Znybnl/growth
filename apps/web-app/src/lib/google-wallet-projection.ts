// A projection only: all values must come from an already scoped P1-08 read.
export type WalletSnapshot = {
  commerce: string; program: string; stamps: number; threshold: number;
  rewards: ReadonlyArray<{ reward: string; status: "available" | "used" }>;
};

export function projectGoogleWallet(snapshot: WalletSnapshot) {
  if (!snapshot.commerce.trim() || !snapshot.program.trim() ||
      !Number.isSafeInteger(snapshot.stamps) || snapshot.stamps < 0 ||
      !Number.isSafeInteger(snapshot.threshold) || snapshot.threshold < 1 ||
      snapshot.stamps > snapshot.threshold) throw new Error("Invalid loyalty snapshot");
  const available = snapshot.rewards.filter(reward => reward.status === "available");
  return {
    loyaltyPoints: { label: "Tampons", balance: { string: `${snapshot.stamps} / ${snapshot.threshold}` } },
    textModulesData: [
      { id: "program", header: "Programme", body: snapshot.program },
      { id: "rewards", header: "Récompenses disponibles", body: available.length ? available.map(r => r.reward).join("\n") : "Aucune" },
    ],
  };
}
