import { ArrowLeft, QrCode } from "lucide-react";
import styles from "./landing-demo.module.css";

export function DemoRedemption({ beauty = true, travel = false }: { beauty?: boolean; travel?: boolean }) {
  return (
    <div className={styles.mockQr} data-testid="demo-redemption-qr">
      <QrCode size={72} aria-hidden="true" />
      <p>{travel ? "QR code illustratif, non utilisable." : `Présentez ce QR code lors de votre ${beauty ? "rendez-vous" : "prochaine visite"}.`}</p>
    </div>
  );
}

export function DemoMailPreview({
  businessName,
  rewardLabel,
  beauty,
  travel = false,
  onBack,
}: {
  businessName: string;
  rewardLabel: string;
  beauty?: boolean;
  travel?: boolean;
  onBack: () => void;
}) {
  return (
    <>
      <div className={styles.mailPreview}>
        <div className={styles.mailMeta}>
          <span>De : {businessName}</span>
          <span>À : camille@exemple.test</span>
        </div>
        <h4>Félicitations Camille&nbsp;!</h4>
        <p>
          Votre gain : <strong>{rewardLabel}</strong>
        </p>
        <DemoRedemption beauty={beauty} travel={travel} />
      </div>
      <button type="button" onClick={onBack} className={styles.secondary}>
        <ArrowLeft size={16} aria-hidden="true" />
        Revenir à la confirmation
      </button>
    </>
  );
}
