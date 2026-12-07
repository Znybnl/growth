import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, CircleDashed, Compass, Gift, QrCode } from "lucide-react";
import { LocalizedPrice } from "@/components/marketing/localized-price";
import { PageSchema } from "@/components/marketing/structured-data";
import { PrimaryButton } from "@/components/marketing/primary-button";
import { TravelDemo } from "@/components/marketing/travel-demo";
import { TravelModelGallery } from "@/components/marketing/travel-model-gallery";
import { accountConnectionFaq } from "@/lib/marketing-faqs";
import { APP_URL, pageMetadata } from "@/lib/site";

const path = "/agences-voyages";
const faqs = [
  accountConnectionFaq,
  { question: "Que comprend l’essai gratuit ?", answer: "Vous pouvez essayer Okado pendant 30 jours sans carte bancaire. En France, l’offre Pro coûte ensuite 20 € HT par mois, sans engagement. Les lots et leur impression sont choisis et financés par l’agence." },
  { question: "Puis-je utiliser la roue et le ticket à gratter ?", answer: "Oui. Les trois modèles de voyage présentés sont disponibles en roue comme en ticket à gratter. Personnalisez le jeu et ses dotations avant de le diffuser par QR code ou lien." },
  { question: "Les contacts collectés ont-ils accepté de recevoir du marketing ?", answer: "La collecte d’une coordonnée et le consentement à recevoir des communications marketing sont distincts. Le consentement marketing est séparé, explicite et facultatif." },
  { question: "La participation peut-elle dépendre d’un avis Google ?", answer: "Non. La participation et le gain ne dépendent jamais du dépôt d’un avis ni de sa note. Un éventuel lien vers Google reste facultatif, indépendant et sans récompense." },
  { question: "Comment suivre les résultats du jeu ?", answer: "Les scans, les participations, les contacts, les gains et les retraits sont des indicateurs distincts. Un retrait ne prouve pas une réservation ; rapprochez vos dossiers séparément si vous souhaitez mesurer ce résultat." },
];

export const metadata = pageMetadata(
  path,
  "Jeu concours agence de voyages : roue et ticket QR code | Okado",
  "Créez un jeu-concours aux couleurs de votre agence de voyages : roue, ticket à gratter, QR code, goodies et suivi des participations. Essai gratuit 30 jours.",
);

const steps = [
  { title: "Choisissez votre format", text: "Sélectionnez une roue ou un ticket à gratter et un modèle adapté à votre agence.", icon: Compass },
  { title: "Personnalisez le jeu", text: "Ajoutez votre logo, vos textes et les dotations que vous choisissez et financez.", icon: Gift },
  { title: "Diffusez le QR code", text: "Placez-le en agence, lors d’une journée destination ou sur un support en ligne.", icon: QrCode },
  { title: "Suivez chaque étape", text: "Retrouvez séparément les participations, contacts, gains et retraits.", icon: Check },
];

export default function TravelAgenciesPage() {
  return (
    <main id="contenu" className="bg-[#fbfaf6] text-[#183326]">
      <PageSchema path={path} name="Okado pour les agences de voyage" description="Une roue ou un ticket à gratter personnalisé pour animer votre agence de voyages." faqs={faqs} />
      <section data-testid="travel-hero" className="mx-auto grid max-w-[1180px] items-center gap-10 px-5 pb-14 pt-8 md:grid-cols-[1.05fr_.95fr] md:gap-14 md:pb-20 md:pt-12">
        <div>
          <nav aria-label="Fil d’Ariane" className="mb-8 text-sm text-[#68746a]"><Link href="/" className="underline underline-offset-4">Okado</Link><span className="mx-2" aria-hidden="true">/</span><span aria-current="page">Agences de voyage</span></nav>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#39765a]">Pour les agences de voyage</p>
          <h1 className="mt-4 max-w-[720px] text-[42px] font-semibold leading-[1.04] tracking-[-0.055em] md:text-[64px]">Un jeu-concours à l’image de votre agence de voyages</h1>
          <p className="mt-6 max-w-[680px] text-lg leading-8 text-[#4c5f52]">Animez votre agence, faites gagner des goodies à vos clients et collectez des contacts avec une roue ou un ticket à gratter personnalisé, accessible par QR code ou lien.</p>
          <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row sm:items-center"><PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="travel_hero">Créer mon jeu gratuitement</PrimaryButton><Link href="#demo" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#cbd6cc] bg-white px-5 py-3 text-sm font-semibold text-[#254a36] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#315443]">Essayer une démonstration <ArrowRight size={16} aria-hidden="true" /></Link></div>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-[#586b5c]"><li className="flex items-center gap-2"><CircleDashed size={16} aria-hidden="true" /> Roue ou ticket</li><li className="flex items-center gap-2"><QrCode size={16} aria-hidden="true" /> QR code ou lien</li><li className="flex items-center gap-2"><Check size={16} aria-hidden="true" /> 30 jours sans carte</li></ul>
        </div>
        <figure className="relative mx-auto w-full max-w-[480px] rotate-[1deg] rounded-[30px] border border-[#e0d9c7] bg-white p-3 shadow-[0_30px_70px_-38px_rgba(27,57,38,.45)]"><Image src="/images/travel-models/elegant.webp" alt="Modèle de jeu de voyage élégant, avec une roue et un univers de passeport vert et doré" width={900} height={1200} priority sizes="(min-width: 768px) 42vw, 90vw" className="aspect-[3/4] w-full rounded-[22px] object-cover" /><figcaption className="absolute -bottom-4 left-6 rounded-full border border-[#e8e1d1] bg-[#fffdf7] px-4 py-2 text-xs font-semibold text-[#315443] shadow-sm">Un jeu à votre image, par QR code</figcaption></figure>
      </section>

      <section className="border-y border-[#e8e5dc] bg-white px-5 py-14 md:py-18"><div className="mx-auto grid max-w-[1080px] items-center gap-8 md:grid-cols-[1fr_auto]"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#39765a]">Un essai sans carte bancaire</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Testez une animation à votre rythme.</h2><p className="mt-4 max-w-2xl leading-7 text-[#566258]">Essayez les fonctions pendant 30 jours, puis décidez si l’offre correspond à votre agence. Sans engagement.</p><LocalizedPrice /></div><PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="travel_pricing">Créer mon jeu gratuitement</PrimaryButton></div></section>

      <section className="mx-auto max-w-[1120px] px-5 py-16 md:py-20"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#39765a]">Trois modèles existants</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Un décor de voyage, deux façons de jouer.</h2><p className="mt-4 leading-7 text-[#566258]">Choisissez l’un de ces modèles en format roue ou ticket à gratter. Adaptez ensuite le logo, les textes et les lots aux règles de votre opération.</p></div><TravelModelGallery /><div className="mt-7 flex flex-wrap gap-5 text-sm font-semibold text-[#315443]"><Link className="underline underline-offset-4" href="/roue-de-la-fortune">Découvrir la roue de la fortune</Link><Link className="underline underline-offset-4" href="/ticket-a-gratter">Découvrir le ticket à gratter</Link></div></section>

      <section className="bg-[#eef2eb] px-5 py-16 md:py-20"><div className="mx-auto max-w-[1120px]"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#39765a]">De la préparation au suivi</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Une animation simple à mettre en place.</h2></div><ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{steps.map(({ title, text, icon: Icon }, index) => <li key={title} className="rounded-2xl border border-[#dce4d9] bg-white p-5"><span className="flex size-10 items-center justify-center rounded-full bg-[#e9f0e7] text-[#315443]"><Icon size={20} aria-hidden="true" /></span><p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-[#6a7c6d]">Étape 0{index + 1}</p><h3 className="mt-2 text-lg font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#566258]">{text}</p></li>)}</ol></div></section>

      <section className="mx-auto max-w-[1120px] px-5 pb-12">
        <div className="rounded-3xl border border-[#e2e7dc] bg-white p-7 md:p-9">
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">Des occasions déjà présentes dans la vie de l’agence.</h2>
          <p className="mt-3 max-w-3xl leading-7 text-[#566258]">Proposez le jeu lors d’une visite en agence, d’une journée destination, de portes ouvertes ou d’un salon du tourisme. Vous pouvez aussi partager un lien dans une newsletter ou sur vos réseaux, selon vos règles de contact habituelles. Le jeu anime ces moments ; il ne garantit ni réservation ni recommandation.</p>
        </div>
      </section>

      <section id="demo" className="scroll-mt-28 px-5 py-16 md:py-20" aria-labelledby="travel-demo-title"><div className="mx-auto max-w-[1120px]"><p className="text-center text-xs font-bold uppercase tracking-[0.16em] text-[#39765a]">Démonstration locale</p><h2 id="travel-demo-title" className="mt-3 text-center text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Essayez la roue ou le ticket.</h2><p className="mx-auto mt-4 max-w-2xl text-center leading-7 text-[#566258]">Choisissez un format et un modèle, puis jouez. Cette simulation reste dans votre navigateur : aucune participation, coordonnée, dotation ou demande de contact n’est créée.</p><TravelDemo /></div></section>

      <section className="border-y border-[#e8e5dc] bg-white px-5 py-16 md:py-20"><div className="mx-auto grid max-w-[1120px] gap-10 md:grid-cols-2"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#39765a]">À vous de choisir</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">Des lots choisis selon votre opération.</h2><p className="mt-4 leading-7 text-[#566258]">Vous définissez les cadeaux, leur stock et les conditions de retrait ; l’agence les finance. Vous pouvez prévoir une étiquette de bagage, un tote bag, un carnet de voyage, une pochette passeport, des goodies partenaires ou un avantage sur une prestation, si ses conditions sont adaptées.</p></div><ul className="grid gap-3 sm:grid-cols-2">{["Étiquette de bagage", "Tote bag ou carnet", "Pochette passeport", "Goodies partenaires"].map((item) => <li key={item} className="flex items-center gap-3 rounded-xl border border-[#e7e4da] bg-[#fbfaf6] p-4 text-sm font-medium"><Gift size={18} className="shrink-0 text-[#39765a]" aria-hidden="true" />{item}</li>)}</ul></div></section>

      <section className="mx-auto max-w-[1120px] px-5 py-16 md:py-20"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#39765a]">Lire les bons indicateurs</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Chaque étape a son propre chiffre.</h2><p className="mt-4 leading-7 text-[#566258]">Le tableau de bord distingue les signaux du jeu. Un retrait ne signifie pas qu’une réservation a eu lieu ; mesurez vos réservations dans vos dossiers habituels.</p></div><dl className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{[["Scans", "Lectures du QR code ou ouvertures du lien."], ["Participations", "Jeux effectivement commencés ou terminés selon le suivi affiché."], ["Contacts", "Coordonnées recueillies pour le parcours prévu."], ["Gains", "Lots attribués par le jeu."], ["Retraits", "Gains dont la remise a été confirmée."]].map(([label, description]) => <div key={label} className="rounded-2xl border border-[#e7e4da] bg-white p-4"><dt className="font-semibold">{label}</dt><dd className="mt-2 text-sm leading-6 text-[#566258]">{description}</dd></div>)}</dl></section>

      <section className="bg-[#183d2d] px-5 py-16 text-white md:py-20"><div className="mx-auto max-w-[900px]"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#b8d5be]">Questions fréquentes</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Les réponses avant de vous lancer.</h2><div id="faq" className="mt-7 divide-y divide-white/20 border-y border-white/20">{faqs.map((item) => <details key={item.question} className="group py-5"><summary className="cursor-pointer list-none pr-6 text-lg font-semibold marker:hidden focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"><span>{item.question}</span><span className="float-right text-[#b8d5be] transition-transform group-open:rotate-45" aria-hidden="true">＋</span></summary><p className="mt-3 max-w-3xl leading-7 text-[#e2ebe2]">{item.answer}</p></details>)}</div><p className="mt-8 text-sm leading-7 text-[#e2ebe2]">Vous gérez plusieurs agences ? Contactez-nous pour étudier un pilote. <a className="font-semibold text-white underline underline-offset-4" href="mailto:contact@okado.app?subject=Pilote%20agences%20de%20voyage">Contacter Okado</a></p></div></section>

      <section className="mx-auto max-w-[1120px] px-5 py-16 md:py-20"><div className="grid gap-8 rounded-3xl border border-[#e1e6dc] bg-white p-7 shadow-sm md:grid-cols-[1fr_auto] md:items-center md:p-10"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#39765a]">Votre prochaine animation</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">Préparez votre premier jeu-concours.</h2><p className="mt-3 max-w-2xl leading-7 text-[#566258]">Essayez une roue ou un ticket, choisissez vos lots et adaptez le jeu à votre agence.</p><Link href="/blog/fideliser-clients-agence-voyage" className="mt-4 inline-block text-sm font-semibold text-[#315443] underline underline-offset-4">Lire aussi : fidéliser les clients d’une agence de voyage</Link></div><PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="travel_final">Créer mon jeu gratuitement</PrimaryButton></div><nav aria-label="Ressources pour agences de voyage" className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-[#315443]"><Link href="/comment-ca-marche" className="underline underline-offset-4">Comment ça marche</Link><Link href="/tarifs" className="underline underline-offset-4">Voir les tarifs</Link><Link href="/affiches-qr-code" className="underline underline-offset-4">Préparer vos supports QR</Link></nav></section>
    </main>
  );
}
