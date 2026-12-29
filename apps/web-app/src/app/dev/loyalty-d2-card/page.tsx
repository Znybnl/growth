import { notFound } from "next/navigation";
import { LoyaltyLogin } from "../../fidelite/[scope]/loyalty-login";

export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <LoyaltyLogin scope="00000000-0000-4000-8000-000000000001" />;
}
