import { notFound } from "next/navigation";
import { LoyaltyActivationFixture } from "../../../../e2e/fixtures/loyalty-activation-1066";
export default async function Page({searchParams}:{searchParams:Promise<{active?:string; multiple?:string; missingLogo?:string}>}) {
 if(process.env.NODE_ENV!=="development") notFound();
 const params = await searchParams;
 return <LoyaltyActivationFixture active={params.active==="1"} multiple={params.multiple==="1"} googleWalletLogoMissing={params.missingLogo==="1"} />;
}
