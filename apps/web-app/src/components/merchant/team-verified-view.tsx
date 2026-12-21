import { SectionCard } from "@/components/ui/workspace";

export function TeamVerifiedView({ failed }: { failed:boolean }) {
  return <main className="mx-auto min-h-screen max-w-xl px-4 py-12 text-carbon"><SectionCard className="space-y-4">
    <p className="text-sm font-medium text-primary">Okado</p><h1 className="text-3xl font-semibold">{failed ? "Vérification indisponible" : "Adresse vérifiée"}</h1>
    <p className="text-sm text-ash">{failed ? "Ce lien ne peut pas être utilisé. Rouvrez l’invitation et demandez un nouveau lien de vérification." : "Rouvrez le lien d’invitation transmis par votre responsable pour rejoindre son équipe."}</p>
  </SectionCard></main>;
}
