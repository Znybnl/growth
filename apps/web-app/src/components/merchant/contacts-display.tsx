export const contactSources: Record<string, string> = {
  game: "Jeu",
  manual: "Ajout manuel",
  loyalty: "Carte de fidélité",
  import: "Import",
  unknown: "Non renseignée",
};

const sourceColors: Record<string, string> = {
  game: "bg-[#edf4ff] text-[#305d99]",
  manual: "bg-[#f1f0f4] text-[#625f6e]",
  loyalty: "bg-purple-haze text-primary",
};

export const contactPreferences: Record<string, string> = {
  unknown: "Non renseignée",
  not_allowed: "Refus ou retrait sur une source",
  opposed: "Opposition sur une source",
};

export function ContactSourceTags({ sources }: { sources: string[] }) {
  if (!sources.length) return <span className="text-ash">Non renseignée</span>;
  return <ul aria-label="Sources du contact" className="flex flex-wrap gap-1">
    {sources.map(source => <li key={source} data-contact-source={source}
      className={`rounded-md px-2 py-1 text-xs leading-tight font-medium ${sourceColors[source] ?? sourceColors.manual}`}>
      {contactSources[source] ?? contactSources.unknown}
    </li>)}
  </ul>;
}
