import type { PublicCampaign } from "@/lib/types";
import { getCanadianContestTimeZone } from "@/lib/canadian-contest";

type CanadianCampaign = PublicCampaign & { canadianContest: NonNullable<PublicCampaign["canadianContest"]> };

const cad = new Intl.NumberFormat("fr-CA", { style: "currency", currency: "CAD", currencyDisplay: "code" });
const quantity = new Intl.NumberFormat("fr-CA");
const percentage = new Intl.NumberFormat("fr-CA", { style: "percent", maximumFractionDigits: 2 });
const headingClass = "font-semibold text-[#111827]";
const contactLink = (email: string) => `mailto:${encodeURIComponent(email).replace("%40", "@")}`;

export function CanadianContestPrivacyNotice({ campaign, beforeGame }: { campaign: CanadianCampaign; beforeGame: boolean }) {
  const { contactEmail } = campaign.canadianContest;
  return (
    <p className="text-sm leading-5 text-[#4b5567]">
      {campaign.merchantName} recueille votre prénom et votre courriel pour {beforeGame
        ? "enregistrer votre participation et vous remettre un gain éventuel"
        : "vous envoyer et vous remettre votre gain"}.
      {" "}Okado traite ces renseignements pour l’établissement. Ses fournisseurs peuvent les traiter hors Québec.
      {" "}{contactEmail ? (
        <><a href={contactLink(contactEmail)} className="underline">Exercer vos droits auprès de l’établissement</a>{" · "}</>
      ) : "Pour exercer vos droits, contactez l’établissement. "}
      <a href="https://www.okado.app/confidentialite#canada" target="_blank" rel="noreferrer" className="underline">Confidentialité</a>
    </p>
  );
}

export function CanadianContestRules({ campaign }: { campaign: CanadianCampaign }) {
  const { city, contactEmail, publishedAt, timeZone } = campaign.canadianContest;
  const dates = new Intl.DateTimeFormat("fr-CA", {
    dateStyle: "long", timeStyle: "short", timeZone: getCanadianContestTimeZone(timeZone),
  });
  const start = publishedAt ? new Date(publishedAt) : null;
  const datesText = start && Number.isFinite(start.getTime()) ? dates.format(start) : null;
  const interval = campaign.rewardRules.participationIntervalDays;
  const guaranteed = campaign.rewardRules.isWinningEveryTime;
  const availableWeight = campaign.prizes.reduce((sum, prize) =>
    sum + (prize.remainingQuantity !== 0 ? Math.max(0, prize.probability) : 0), 0);

  return (
    <>
      <section>
        <h3 className={headingClass}>Organisateur et admissibilité</h3>
        <p>{campaign.merchantName} organise le jeu « {campaign.title} ».</p>
        <p>{city ? `Territoire du jeu : établissement de ${city}, Canada.` : "Territoire du jeu : établissement organisateur, Canada."}</p>
        <p>Les personnes majeures peuvent participer dans cet établissement. {interval === 1
          ? "Une nouvelle participation est possible après un jour."
          : `Une nouvelle participation est possible après ${interval} jours.`}</p>
        {contactEmail && <a href={contactLink(contactEmail)} className="break-all underline">{contactEmail}</a>}
      </section>
      <section>
        <h3 className={headingClass}>Disponibilité du jeu</h3>
        {datesText ? <p>Publié le {datesText}, heure de l’établissement.</p> : <p>La date de début correspond à la publication du jeu.</p>}
        <p>Le jeu est disponible jusqu’à sa désactivation par le commerçant.</p>
      </section>
      <section>
        <h3 className={headingClass}>Attribution et lots</h3>
        <p>Le résultat est déterminé par un tirage au hasard préparé au lancement de la partie. Les chances dépendent des probabilités et du stock au moment du tirage. Un lot épuisé ne peut plus être attribué.</p>
        {guaranteed ? (
          <p>En mode 100 % gagnant, les chances sont réparties entre les lots admissibles encore disponibles. Une partie ne peut pas commencer si tous ces lots sont épuisés.</p>
        ) : null}
        <p>Les chances affichées correspondent au stock indiqué et peuvent changer au moment du tirage.</p>
        <ul className="mt-2 divide-y divide-[#e5e9f2] rounded-xl border border-[#e5e9f2]">
          {campaign.prizes.map((prize) => {
            const chance = prize.remainingQuantity === 0 || availableWeight === 0
              ? 0 : prize.probability / (guaranteed ? availableWeight : 100);
            return (
              <li key={prize.id} className="px-3 py-2">
                <p className={headingClass}>{prize.label}</p>
                <p className="text-xs leading-5">
                  Mise en jeu : {prize.totalQuantity == null ? "quantité illimitée" : quantity.format(prize.totalQuantity)}
                  {" · "}Disponibles : {prize.remainingQuantity == null ? "illimité" : quantity.format(prize.remainingQuantity)}
                  {prize.canadianRetailValueCents != null
                    ? ` · Valeur approximative par lot : ${cad.format(prize.canadianRetailValueCents / 100)}`
                    : ""}
                  {" · "}Chance : {percentage.format(chance)}
                </p>
                {prize.purchaseRequired ? <p className="text-xs leading-5">Achat requis pour le retrait de ce lot.</p> : null}
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <h3 className={headingClass}>Retrait</h3>
        <p>Présentez le QR code de retrait au commerçant pour récupérer votre lot. Le personnel valide le code à l’établissement.</p>
      </section>
      <section>
        <h3 className={headingClass}>Protection des renseignements personnels</h3>
        <CanadianContestPrivacyNotice campaign={campaign} beforeGame={campaign.emailCaptureEnabled} />
      </section>
    </>
  );
}
