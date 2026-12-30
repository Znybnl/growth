import { PageHeader,SectionCard } from "@/components/ui/workspace";

export default function LoadingContacts() {
  return <div className="space-y-5">
    <PageHeader title="Contacts" />
    <SectionCard><p role="status" className="text-sm text-ash">Chargement des contacts…</p></SectionCard>
  </div>;
}
