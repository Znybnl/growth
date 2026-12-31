import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionCard } from "@/components/ui/workspace";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import { isContactsPilot } from "@/lib/contacts-pilot-server";

export const dynamic = "force-dynamic";
export default async function NewContact({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (isContactsPilot() || !await resolveContactsContext("contacts_manage")) notFound();
  const { error } = await searchParams;
  return <div className="space-y-6"><Link href="/contacts" className="text-sm text-primary hover:underline">← Retour aux contacts</Link><PageHeader title="Ajouter un contact" description="Enregistrez une adresse e-mail dans votre liste de contacts." /><SectionCard><form action="/contacts/create" method="post" className="max-w-lg space-y-5"><p className="text-sm text-ash">Cet ajout ne constitue pas un consentement marketing.</p>{error ? <p role="alert" className="text-sm text-red-700">Impossible d’ajouter le contact. Vérifiez l’adresse et réessayez.</p> : null}<label className="block space-y-2 text-sm font-medium">Adresse e-mail<input required type="email" name="email" maxLength={320} autoComplete="email" className="h-11 w-full rounded border border-fog bg-white px-3 font-normal" /></label><Button type="submit" variant="primary">Ajouter le contact</Button></form></SectionCard></div>;
}
