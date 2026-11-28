import { ExpressRedemption } from "@/components/public/express-redemption";
import { getPublicRedemptionContext } from "@/lib/store";
import { toPublicRedemptionView } from "@/lib/public-redemption-context";

export const dynamic = "force-dynamic";

type RedeemPageProps = {
  params: Promise<{ code: string }>;
};

export default async function RedeemPage({ params }: RedeemPageProps) {
  const { code: rawCode } = await params;
  let code = rawCode;
  try {
    code = decodeURIComponent(rawCode);
  } catch {
    // Keep the raw segment when a malformed QR URL is scanned.
  }

  let context = null;
  try {
    context = await getPublicRedemptionContext(code);
  } catch {
    // The client can retry through the public API and show its safe error state.
  }

  return (
    <ExpressRedemption
      key={code}
      code={code}
      initialContext={context ? toPublicRedemptionView(context) : null}
    />
  );
}
