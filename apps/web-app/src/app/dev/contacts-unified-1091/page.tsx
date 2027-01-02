import { notFound } from "next/navigation";
import { ContactsUnifiedFixture } from "../../../../e2e/fixtures/contacts-unified-1091";

export default async function Page({searchParams}:{searchParams:Promise<{q?:string;partial?:string;view?:string;row?:string;long?:string;loyalty?:string;consents?:string}>}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const params=await searchParams;
  return <ContactsUnifiedFixture query={{q:params.q ?? "",page:1,perPage:25}} partial={params.partial==="true"} detail={params.view==="detail"} row={params.row === "b" ? "b" : "a"} long={params.long==="true"} loyalty={params.loyalty==="true"} consents={params.consents==="true"} />;
}
