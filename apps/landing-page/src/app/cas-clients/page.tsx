import Link from "next/link";
import { customerCases, customerCasesIntro, customerCasesPath } from "@/lib/customer-cases";
import { PageSchema } from "@/components/marketing/structured-data";
import { manrope } from "@/lib/editorial-font";
import { pageMetadata } from "@/lib/site";
import styles from "@/components/marketing/customer-cases.module.css";

const description =
  "Découvrez comment six commerces ont animé leur activité avec une roue ou un ticket à gratter Okado, et quels résultats ils ont mesurés.";

export const metadata = pageMetadata(
  customerCasesPath,
  "Cas clients Okado | Jeux QR code pour commerces",
  description,
);

export default function CustomerCasesPage() {
  return (
    <main id="contenu" className={`okado-dplus ${styles.page} ${manrope.variable}`}>
      <PageSchema path={customerCasesPath} name="Cas clients" description={description} />
      <div className={styles.pageInner}>
        <header className={styles.hero}>
          <h1>Cas clients</h1>
          <p className={styles.intro}>{customerCasesIntro}</p>
        </header>
        <nav className={styles.caseNav} aria-label="Aller à un cas client">
          <ul>
            {customerCases.map(({ id, navigationLabel }) => (
              <li key={id}><a href={`#${id}`}>{navigationLabel}</a></li>
            ))}
          </ul>
        </nav>
        {customerCases.map(({ id, sector, title, paragraphs }) => (
          <section key={id} id={id} aria-labelledby={`${id}-titre`} className={styles.story}>
            <div className={styles.storyHeading}>
              <p className={`dplus-kicker ${styles.sector}`}>{sector}</p>
              <h2 id={`${id}-titre`}>{title}</h2>
            </div>
            <div className={styles.storyText}>
              {paragraphs.map((paragraph) => (
                <p key={paragraph}>
                  {paragraph.split("**").map((part, index) =>
                    index % 2 === 0 ? part : <strong key={index}>{part}</strong>,
                  )}
                </p>
              ))}
            </div>
          </section>
        ))}
        <footer className={styles.offer}>
          <Link href="/tarifs" className="dplus-button dplus-button--primary">Voir les offres Okado</Link>
        </footer>
      </div>
    </main>
  );
}
