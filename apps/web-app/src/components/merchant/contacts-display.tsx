import { contactMarketingLabels, contactMarketingStatus } from "@/lib/contacts-marketing.mjs";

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

const marketingColors = {
  allowed: "bg-emerald-50 text-emerald-900",
  not_allowed: "bg-red-50 text-red-900",
  unknown: "bg-neutral-100 text-neutral-700",
};

export function ContactMarketingBadge({ value }: { value: string }) {
  const status = contactMarketingStatus(value);
  return <span className={`inline-flex whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium leading-tight ${marketingColors[status]}`}>
    {contactMarketingLabels[status]}
  </span>;
}

export function ContactSourceTags({ sources }: { sources: string[] }) {
  if (!sources.length) return <span className="text-ash">Non renseignée</span>;
  return <ul aria-label="Sources du contact" className="flex flex-wrap gap-1">
    {sources.map(source => <li key={source} data-contact-source={source}
      className={`rounded-md px-2 py-1 text-xs leading-tight font-medium ${sourceColors[source] ?? sourceColors.manual}`}>
      {contactSources[source] ?? contactSources.unknown}
    </li>)}
  </ul>;
}
