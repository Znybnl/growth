import type { ReactNode } from "react";

export async function DelayedProof({ children }: { children: ReactNode }) {
  await new Promise((resolve) => setTimeout(resolve, 3000));
  return children;
}
