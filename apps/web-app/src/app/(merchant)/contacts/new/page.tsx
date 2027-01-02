import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionCard } from "@/components/ui/workspace";
import { getAuthenticatedMerchantRequest } from "@/lib/auth";
import { canStartStandardContact, getContactsAccess } from "@/lib/customer-scope-server";
import { isContactsPilot, isContactsRollout } from "@/lib/contacts-pilot-server";

export const dynamic = "force-dynamic";
export default async function NewContact({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const request = await getAuthenticatedMerchantRequest();
  if (!request || isContactsPilot(request.session.activeLocationId)) notFound();
  const rollout = isContactsRollout(request.session.activeLocationId);
  const access = await getContactsAccess(request);
  if (!access?.contacts_manage && (!rollout || !await canStartStandardContact(request))) notFound();
  const { error } = await searchParams;
  const needsConfirmation = rollout && !access?.contacts_manage;
  const field = "h-11 w-full rounded border border-fog bg-white px-3 font-normal";
  const message = error === "scope" ? "Le périmètre client existant ne permet pas cet ajout pour cet établissement."
    : error === "confirmation" ? "Confirmez le nom du responsable de traitement pour poursuivre."
    : "Impossible d’ajouter le contact. Vérifiez l’adresse et réessayez.";
  return <div className="space-y-6 ph-no-capture" data-replay-private>
    <Link href="/contacts" className="text-sm text-primary hover:underline">← Retour aux contacts</Link>
    <PageHeader title="Ajouter un contact" description="Enregistrez une adresse e-mail dans votre liste de contacts." />
    <SectionCard>
      <form action="/contacts/create" method="post" className="max-w-lg space-y-5">
        {rollout && <input type="hidden" name="requestId" value={randomUUID()} />}
        {error && <p role="alert" className="text-sm text-red-700">{message}</p>}
        {needsConfirmation && <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-semibold">Responsable de traitement</legend>
          <p id="contacts-controller-help" className="text-sm text-ash">Indiquez le nom officiel de l’entreprise ou de la personne responsable des données de cet établissement.</p>
          <label className="block space-y-2 text-sm font-medium">Nom officiel
            <input required name="controller" minLength={2} maxLength={180} defaultValue={request.session.merchant.companyName}
              aria-describedby="contacts-controller-help" className={field} />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input required type="checkbox" name="confirmed" value="yes" className="mt-1 accent-primary" />
            Je confirme que ce responsable de traitement est celui de mon établissement.
          </label>
        </fieldset>}
        <label className="block space-y-2 text-sm font-medium">Adresse e-mail
          <input required type="email" name="email" maxLength={320} autoComplete="email" className={field} />
        </label>
        {rollout && <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-2 text-sm font-medium">Prénom
            <input name="firstName" maxLength={80} autoComplete="given-name" className={field} />
          </label>
          <label className="block space-y-2 text-sm font-medium">Nom
            <input name="lastName" maxLength={80} autoComplete="family-name" className={field} />
          </label>
        </div>}
        <p className="text-sm text-ash">Cet ajout ne constitue pas un consentement marketing.</p>
        <Button type="submit" variant="primary">Ajouter le contact</Button>
      </form>
    </SectionCard>
  </div>;
}
