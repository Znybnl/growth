import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { customerCases, customerCasesPath } from "@/lib/customer-cases";
import { CustomerCasesCarousel } from "./customer-cases-carousel";
import styles from "./customer-cases.module.css";

function CaseCards({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <ul className={styles.cards} aria-label="Les six cas clients" aria-hidden={duplicate || undefined} data-case-cycle>
      {customerCases.map(({ id, sector, cardTitle, summary, linkLabel }) => (
        <li key={id} className={styles.card}>
          <p className={`dplus-kicker ${styles.sector}`}>{sector}</p>
          <h3>{cardTitle}</h3>
          <p>{summary}</p>
          <Link href={`${customerCasesPath}#${id}`} className={styles.textLink} tabIndex={duplicate ? -1 : undefined}>
            {linkLabel} <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function CustomerCasesSection() {
  return (
    <section id="cas-clients" aria-labelledby="cas-clients-titre" className={styles.homeSection}>
      <div className={styles.homeInner}>
        <header className={styles.homeHeading}>
          <h2 id="cas-clients-titre" className="dplus-h2">Cas clients</h2>
          <Link href={customerCasesPath} className={styles.textLink}>
            Voir tous les cas clients <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </header>
        <CustomerCasesCarousel>
          <CaseCards />
          <CaseCards duplicate />
        </CustomerCasesCarousel>
      </div>
    </section>
  );
}
