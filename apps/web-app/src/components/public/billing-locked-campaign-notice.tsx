export function BillingLockedCampaignNotice() {
  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top,_#f1e8f7_0%,_#faf8fc_48%,_#f5f7fb_100%)] px-4 py-8 sm:px-6 sm:py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-16 size-64 rounded-full bg-[#eadcf1]/50 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-20 size-72 rounded-full bg-[#f7e9d8]/60 blur-3xl"
      />

      <article
        aria-labelledby="billing-locked-campaign-title"
        className="relative w-full max-w-[720px] rounded-[30px] border border-white/90 bg-white/95 px-6 py-10 text-center shadow-[0_28px_80px_rgba(47,30,61,0.12)] sm:rounded-[36px] sm:px-12 sm:py-14"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-7 flex size-14 items-center justify-center rounded-full bg-[#f4edf7] text-[#682374]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="size-7"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18l-1.8-5.4L4.5 10.8 10.2 9 12 3.5Z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m18.7 15.8.8 2.4 2.5.8-2.5.8-.8 2.4-.8-2.4-2.5-.8 2.5-.8.8-2.4Z"
            />
          </svg>
        </div>

        <h1
          id="billing-locked-campaign-title"
          className="mx-auto max-w-[600px] font-display text-[clamp(2rem,7vw,3.5rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-[#25172b] text-balance"
        >
          On se retrouve pour une prochaine animation !
        </h1>

        <div className="mx-auto mt-7 max-w-[550px] space-y-3 text-base leading-7 text-[#59515f] sm:mt-8 sm:text-lg sm:leading-8">
          <p>Ce jeu n’est plus disponible pour le moment.</p>
          <p>
            Merci de votre visite et à bientôt chez votre commerçant pour de nouvelles surprises.
          </p>
        </div>

        <div className="mx-auto my-8 flex max-w-[480px] items-center gap-4" aria-hidden="true">
          <span className="h-px flex-1 bg-[#e8dfea]" />
          <span className="size-2 rotate-45 rounded-[2px] bg-[#a67daf]" />
          <span className="h-px flex-1 bg-[#e8dfea]" />
        </div>

        <section
          aria-labelledby="billing-locked-reward-title"
          className="mx-auto max-w-[570px] rounded-[24px] border border-[#efe5f1] bg-[#fbf8fc] px-5 py-6 sm:px-8 sm:py-7"
        >
          <h2
            id="billing-locked-reward-title"
            className="font-display text-xl font-semibold leading-snug text-[#45234d] sm:text-2xl"
          >
            Vous avez déjà gagné un cadeau ?
          </h2>
          <p className="mt-3 text-base leading-7 text-[#59515f] sm:text-lg sm:leading-8">
            Rapprochez-vous directement de votre commerçant pour connaître les modalités de retrait
            de votre cadeau.
          </p>
        </section>

        <p className="mt-8 text-sm text-[#766d7b] sm:mt-9 sm:text-base">
          Une expérience propulsée par <strong className="font-semibold text-[#45234d]">Okado</strong>
        </p>
      </article>
    </main>
  );
}
