import Link from "next/link";
import { Check } from "lucide-react";
import { BreakEven } from "@/components/marketing/break-even";
import { LocalizedPrice } from "@/components/marketing/localized-price";
import { PrimaryButton } from "@/components/marketing/primary-button";
import { PageSchema } from "@/components/marketing/structured-data";
import styles from "@/components/marketing/showcase.module.css";
import { APP_URL, pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "/tarifs",
  "Tarifs Okado : abonnement et 30 jours d’essai gratuit",
  "Okado Pro : 20 € HT par mois en France, sans engagement. Découvrez les fonctionnalités incluses, les coûts des lots et l’essai de 30 jours sans carte bancaire.",
);
const included = [
  { title: "Créer", items: ["Roue de la fortune et ticket à gratter", "Modèles personnalisables, logo et textes"] },
  { title: "Animer", items: ["Jeux, scans, participations et contacts illimités", "Affiches A4/A5 et QR codes téléchargeables", "Configuration des lots, probabilités et stocks"] },
  { title: "Piloter", items: ["Scans, participations, gains et retraits", "Validation des retraits par QR et PIN", "Notifications et synthèses configurables", "Export CSV des contacts et résultats"] },
];
const faqs = [
  { question: "Comment fonctionne l’essai gratuit ?", answer: "Vous disposez de 30 jours pour essayer Okado sans carte bancaire. Un abonnement est nécessaire pour poursuivre après l’essai." },
  { question: "Y a-t-il un engagement ?", answer: "L’abonnement mensuel est sans engagement. La résiliation se fait depuis le portail de facturation et prend effet à la fin de la période payée." },
  { question: "Combien de jeux et de participations sont inclus ?", answer: "L’offre comprend des jeux, scans, participations et contacts illimités." },
  { question: "Les récompenses et l’impression sont-elles incluses ?", answer: "Non. Vous choisissez et financez les lots et l’impression de vos supports, ainsi que les éventuels autres coûts propres à votre établissement." },
  { question: "Quelles fonctionnalités sont incluses ?", answer: "Les jeux personnalisables, affiches et QR codes, gestion des lots, suivi des gains et retraits, notifications et exports sont inclus dans l’offre présentée." },
  { question: "Comment gérer plusieurs établissements ?", answer: "Okado permet de gérer plusieurs établissements. Contactez-nous pour connaître les conditions et la tarification multi-établissements." },
];

export default function PricingPage() {
  return (
    <main id="contenu" className="bg-[#FAF7F2] px-5 py-14 text-[#211326]">
      <PageSchema path="/tarifs" name="Tarifs Okado" faqs={faqs} />
      <div className="mx-auto max-w-[1000px]">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#6c00f6]">
            Abonnement et essai
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-tight tracking-[-0.04em] md:text-6xl">
            Un jeu à votre image.
            <br />
            Une offre lisible.
          </h1>
          <p className="mt-6 text-lg leading-8 text-[#475569]">
            Essayez pendant 30 jours sans carte bancaire. Choisissez vos lots et
            votre budget, puis suivez les participations, les gains et les retraits
            depuis votre espace marchand.
          </p>
        </div>
        <div className="mt-10 grid gap-8 rounded-3xl border border-[#ded4f3] bg-white p-7 md:grid-cols-2 md:p-10">
          <div>
            <h2 className="text-xl font-semibold text-[#6c00f6]">Okado Pro</h2>
            <LocalizedPrice selectable />
            <p className="mt-5 text-sm leading-7 text-[#475569]">
              Abonnement mensuel sans engagement. Les cadeaux et prestations
              sont choisis et financés par votre établissement.
            </p>
            <div className="mt-7">
              <PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="pricing_page">
                Commencer mon essai gratuit
              </PrimaryButton>
            </div>
          </div>
          <div className="space-y-6">{included.map(group => <section key={group.title}><h3 className="font-bold text-[#49128C]">{group.title}</h3><ul className="mt-3 space-y-3">{group.items.map(item => <li key={item} className="flex gap-3 text-sm leading-6"><Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-[#6c00f6]" />{item}</li>)}</ul></section>)}</div>
        </div>
        <section className="mt-12 grid gap-7 md:grid-cols-2">
          <article className="rounded-2xl border border-[#e5e7eb] bg-white p-7">
            <h2 className="text-2xl font-semibold">
              Ce qui s’ajoute à l’abonnement
            </h2>
            <p className="mt-4 leading-8 text-[#475569]">
              Vos lots, leurs remises et l’impression de vos supports restent à
              votre charge. Un cadeau valorisé à 10 € n’a pas forcément un coût
              de 10 € pour votre établissement. Précisez vos hypothèses avant de
              comparer le coût de plusieurs jeux.
            </p>
            <Link
              href="/guides/cout-jeu-marketing"
              className="mt-4 inline-block text-sm font-semibold text-[#6c00f6] underline"
            >
              Calculer le coût des dotations
            </Link>
          </article>
          <article className="rounded-2xl border border-[#e5e7eb] bg-white p-7">
            <h2 className="text-2xl font-semibold">Essai et résiliation</h2>
            <p className="mt-4 leading-8 text-[#475569]">
              Vous créez votre compte et testez le service sans carte bancaire.
              À la fin de l’essai, un abonnement est nécessaire pour poursuivre
              l’exploitation des jeux. La résiliation se fait depuis le portail
              de facturation et prend effet en fin de période payée.
            </p>
            <Link
              href="/cgv"
              className="mt-4 inline-block text-sm font-semibold text-[#6c00f6] underline"
            >
              Lire les conditions d’abonnement
            </Link>
          </article>
        </section>
        <BreakEven simulatorOnly />
        <aside className="mt-8 rounded-2xl bg-[#CBB5FA] p-7">
          <h2 className="text-xl font-semibold">
            Vous gérez plusieurs établissements ?
          </h2>
          <p className="mt-3 leading-7 text-[#211326]">
            Okado permet de gérer plusieurs établissements. La tarification
            multi-établissements est disponible sur demande : contactez{" "}
            <a
              href="mailto:contact@okado.app"
              className="font-semibold underline"
            >
              contact@okado.app
            </a>
            .
          </p>
        </aside>
        <section className="mt-14"><h2 className="text-3xl font-bold">Questions sur les tarifs</h2><div className={`${styles.faqList} mt-6`}>{faqs.map(item => <details key={item.question} className={styles.faqItem}><summary className={styles.faqSummary}><span>{item.question}</span><span className={styles.faqIcon} aria-hidden="true" /></summary><p className={styles.faqAnswer}>{item.answer}</p></details>)}</div><div className="mt-8"><PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="pricing_footer">Créer mon premier jeu</PrimaryButton></div></section>
      </div>
    </main>
  );
}
