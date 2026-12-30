import { useId } from "react";
import { canadianContestTimeZones, getCanadianContestTimeZone, getCanadianPrizeValueCents } from "@/lib/canadian-contest";
import type { CampaignSetupInput } from "@/lib/types";

type Props = {
  contest: CampaignSetupInput["canadianContest"];
  prizes: CampaignSetupInput["prizes"];
  onContestChange: (contest: NonNullable<CampaignSetupInput["canadianContest"]>) => void;
  onValueChange: (index: number, cents: number | null) => void;
};

const fieldClass = "mt-1 w-full min-w-0 rounded-lg border border-[#d7d0de] bg-white px-3 py-2 text-sm text-[#211326]";

export function CanadianContestFields({ contest, prizes, onContestChange, onValueChange }: Props) {
  const contactHelpId = useId();
  if (!contest) return null;
  const timeZone = getCanadianContestTimeZone(contest.timeZone);
  return (
    <fieldset className="my-4 min-w-0 rounded-xl border border-[#e5dfea] bg-[#faf8fb] px-4 pb-4">
      <legend className="px-1 text-sm font-semibold text-[#242126]">Règlement du jeu</legend>
      <p className="mt-1 text-sm text-[#4b5567]">Règlement canadien selon les paramètres de l’établissement.</p>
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
          <select className={fieldClass} value={timeZone}
            onChange={(event) => onContestChange({ ...contest, timeZone: event.target.value })}>
            {!canadianContestTimeZones.some(([name]) => name === timeZone) && (
              <option value={timeZone}>{timeZone === "Europe/Paris" ? "France métropolitaine (établissement)" : timeZone}</option>
            )}
            {canadianContestTimeZones.map(([name, label]) => <option key={name} value={name}>{label}</option>)}
          </select>
        </label>
        {prizes.map((prize, index) => {
          const cents = getCanadianPrizeValueCents(prize);
          return (
            <label key={prize.id ?? index} className="min-w-0 text-sm">
              Valeur marchande unitaire en CAD · {prize.label || `lot ${index + 1}`}
              <input type="number" min={0} step="0.01" className={fieldClass}
                value={cents == null ? "" : cents / 100}
                onChange={(event) => onValueChange(index, event.target.value === ""
                  ? null : Math.round(event.target.valueAsNumber * 100))} />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
