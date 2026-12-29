import { useId } from "react";
import { canadianContestTimeZones, getCanadianContestTimeZone } from "@/lib/canadian-contest";
import type { CampaignSetupInput } from "@/lib/types";

type Props = {
  contest: CampaignSetupInput["canadianContest"];
  prizes: CampaignSetupInput["prizes"];
  establishmentTimeZone?: string;
  onContestChange: (contest: CampaignSetupInput["canadianContest"]) => void;
  onValueChange: (index: number, cents: number | null) => void;
};

const fieldClass = "mt-1 w-full min-w-0 rounded-lg border border-[#d7d0de] bg-white px-3 py-2 text-sm text-[#211326]";

export function CanadianContestFields({ contest, prizes, establishmentTimeZone, onContestChange, onValueChange }: Props) {
  const contactHelpId = useId();
  return (
    <fieldset className="my-4 min-w-0 rounded-xl border border-[#e5dfea] bg-[#faf8fb] px-4 pb-4">
      <legend className="px-1 text-sm font-semibold text-[#242126]">Règlement du jeu</legend>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={Boolean(contest)}
          onChange={(event) => onContestChange(event.target.checked
            ? { contactEmail: "", timeZone: getCanadianContestTimeZone(establishmentTimeZone) }
            : null)}
        />
        Ce jeu est destiné au Canada
      </label>
      {contest ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label className="text-sm">
              Courriel public de l’établissement
              <input type="email" maxLength={160} aria-describedby={contactHelpId} className={fieldClass} value={contest.contactEmail}
                onChange={(event) => onContestChange({ ...contest, contactEmail: event.target.value })} />
            </label>
            <p id={contactHelpId} className="mt-1 text-xs text-[#4b5567]">
              Adresse publique où joindre la personne qui a créé l’établissement pour les demandes de confidentialité liées au jeu.
            </p>
          </div>
          <label className="min-w-0 text-sm">
            Fuseau horaire du jeu
            <select className={fieldClass} value={getCanadianContestTimeZone(contest.timeZone ?? establishmentTimeZone)}
              onChange={(event) => onContestChange({ ...contest, timeZone: event.target.value })}>
              {canadianContestTimeZones.map(([name, label]) => <option key={name} value={name}>{label}</option>)}
            </select>
          </label>
          {prizes.map((prize, index) => (
            <label key={prize.id ?? index} className="min-w-0 text-sm">
              Valeur marchande unitaire en CAD · {prize.label || `lot ${index + 1}`}
              <input type="number" min={0} step="0.01" className={fieldClass}
                value={prize.canadianRetailValueCents == null ? "" : prize.canadianRetailValueCents / 100}
                onChange={(event) => onValueChange(index, event.target.value === ""
                  ? null : Math.round(event.target.valueAsNumber * 100))} />
            </label>
          ))}
        </div>
      ) : null}
    </fieldset>
  );
}
