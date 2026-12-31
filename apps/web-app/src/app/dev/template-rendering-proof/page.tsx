import { notFound } from "next/navigation";
import { TemplateRenderingProof } from "../../../../e2e/fixtures/template-rendering";
import type { GamePageTemplateId, TextFont } from "@/lib/types";

export const metadata = { robots: { index: false, follow: false } };

export default async function Page({ searchParams }: {
  searchParams: Promise<{ mode?: string; template?: string; background?: string; darken?: string; ink?: string; font?: string; business?: string; brand?: string; secondary?: string; wheelPrimary?: string; wheelSecondary?: string; button?: string; buttonText?: string; prizes?: string; headline?: string; headingSize?: string; styles?: string; logo?: string; canada?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const query = await searchParams;
  const font = ["playfair", "cormorant", "bodoni"].includes(query.font ?? "") ? query.font as TextFont : undefined;
  return <TemplateRenderingProof mode={query.mode} templateId={query.template as GamePageTemplateId} background={query.background} darkenPercent={Number(query.darken ?? 0)} ink={query.ink} font={font} business={query.business} brand={query.brand} secondary={query.secondary} wheelPrimary={query.wheelPrimary} wheelSecondary={query.wheelSecondary} button={query.button} buttonText={query.buttonText} prizeCase={query.prizes} headline={query.headline} headingSize={query.headingSize} savedStyles={query.styles} logo={query.logo} canada={query.canada} />;
}
