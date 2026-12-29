import { notFound } from "next/navigation";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import { TeamView } from "@/components/merchant/team-view";
import type { TeamOverview } from "@/lib/team-access-server";

const merchant = { id:"team-proof", companyName:"Atelier de démonstration", logoText:"Démo", onboardingCompleted:true, createdAt:"2026-01-01T10:00:00Z" };
const data: TeamOverview = {
  role:"owner", locations:[{ id:"site-a", name:"Centre-ville" }, { id:"site-b", name:"Boutique des Halles" }],
  members:[{ userId:"member-one", email:"camille.responsable@example.test", role:"manager", status:"active", locations:["site-a"] },
    { userId:"member-two", email:"equipe.caisse@example.test", role:"cashier", status:"suspended", locations:["site-b"] }],
  invitations:[{ id:"fixture-invitation", email:"nouvelle.personne@example.test", role:"cashier", expiresAt:"2027-01-01T12:00:00Z", locations:["site-a"] }],
  hasNext:false,
};

export default function TeamProof() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <MerchantShell merchant={merchant} user={{ id:"owner", merchantId:merchant.id, firstName:"Alex", lastName:"Test", email:"owner@example.test", password:"", createdAt:merchant.createdAt }}
    locations={[{ merchant, role:"owner" }]} activeLocationId={merchant.id} isSaasAdmin={false} teamVisible>
    <TeamView data={data} />
  </MerchantShell>;
}
