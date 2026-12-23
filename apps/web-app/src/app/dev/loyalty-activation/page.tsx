import { notFound } from "next/navigation";
import { LoyaltyActivationFixture } from "../../../../e2e/fixtures/loyalty-activation-1066";
export default async function Page({searchParams}:{searchParams:Promise<{active?:string}>}) {
 if(process.env.NODE_ENV!=="development") notFound();
 return <LoyaltyActivationFixture active={(await searchParams).active==="1"} />;
}
