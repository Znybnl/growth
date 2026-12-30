import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PageHeader,SectionCard } from "@/components/ui/workspace";
import { SyntheticShell } from "../synthetic-shell";

export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{error?:string}>}) {
  if(process.env.NODE_ENV!=="development") notFound();
  const {error}=await searchParams;
  return <SyntheticShell><div className="space-y-5"><Link href="/dev/contacts-sql-1091" className="text-sm text-primary underline">← Retour aux contacts</Link><PageHeader title="Ajouter un contact" description="Enregistrez une adresse fictive." /><SectionCard><form action="/dev/contacts-sql-1091/create" method="post" className="max-w-lg space-y-4"><p className="text-sm text-ash">Cette opération fictive ne constitue pas un consentement marketing.</p>{error&&<p role="alert" className="text-sm text-red-700">Utilisez une adresse fictive se terminant par @example.test.</p>}<label className="block space-y-2 text-sm font-medium">Adresse e-mail<input name="email" type="email" required maxLength={254} className="h-11 w-full rounded border border-fog bg-white px-3 font-normal" /></label><Button type="submit" variant="primary">Ajouter le contact</Button></form></SectionCard></div></SyntheticShell>;
}
