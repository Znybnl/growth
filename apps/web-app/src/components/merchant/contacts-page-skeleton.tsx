import { LoadingSkeleton, PageHeader, SectionCard } from "@/components/ui/workspace";

export function ContactsPageSkeleton({ detail = false }: { detail?: boolean }) {
  return <div className="space-y-4" role="status" aria-busy="true">
    <PageHeader title={detail ? "Fiche contact" : "Contacts"} />
    <SectionCard className="space-y-3">
      <p className="text-sm text-ash">{detail ? "Chargement de la fiche…" : "Chargement des contacts…"}</p>
      <LoadingSkeleton className="h-10 w-full motion-reduce:animate-none" />
      <LoadingSkeleton className="h-14 w-full motion-reduce:animate-none" />
    </SectionCard>
  </div>;
}
