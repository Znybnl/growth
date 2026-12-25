import { notFound } from "next/navigation";

import { VisualSupportsProof } from "../../../../e2e/fixtures/visual-supports";

export const metadata = { robots: { index: false, follow: false } };

export default async function VisualSupportsProofPage({ searchParams }: {
  searchParams: Promise<{ game?: string; logo?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { game, logo } = await searchParams;
  return <VisualSupportsProof gameType={game === "scratch" ? "scratch" : "wheel"} logo={logo === "image" || logo === "none" ? logo : "text"} />;
}
