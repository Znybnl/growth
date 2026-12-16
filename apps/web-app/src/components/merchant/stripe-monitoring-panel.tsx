import type { StripeMonitorFilters, StripeMonitorRow } from "@/lib/stripe-monitoring";
import { SupportTable } from "@/components/merchant/support-tables";
import { StripeAffiliateReviewButton } from "@/components/merchant/stripe-affiliate-review-button";
import { affiliateReviewReasons } from "@/lib/stripe-affiliate-base";

const labels:Record<string,string> = {received:"Reçu",pending:"En attente",processing:"En cours",processed:"Traité",
  ignored:"Ignoré",error:"Erreur",retry:"En reprise",review:"À vérifier"};
const reviewLabels:Record<string,string> = {
  affiliate_invoice_inconsistent:"Facture ou titulaire incohérent",
  affiliate_payment_ambiguous:"Paiement à rapprocher",
  affiliate_lines_ambiguous:"Lignes ou montants HT à vérifier",
  affiliate_proration:"Prorata à vérifier",
  affiliate_price_configuration:"Référence de tarif à vérifier",
};
const date=(v:string|null)=>v && Number.isFinite(Date.parse(v)) ? new Intl.DateTimeFormat("fr-FR",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Paris"}).format(new Date(v)) : "—";
const input="min-w-0 w-full rounded-xl border border-border bg-white px-3 py-3 text-sm";

export function StripeMonitoringPanel({filters:f,data}:{filters:StripeMonitorFilters;data:{rows:StripeMonitorRow[];total:number;review:number}|null}) {
  const pageLink=(page:number)=>{
    const p=new URLSearchParams({sbProvider:f.provider,sbQ:f.q,sbMerchant:f.merchant,sbType:f.type,sbStatus:f.status,sbFrom:f.from,sbTo:f.to,sbPage:String(page)});
    return "/support?"+p.toString()+"#stripe-billing";
  };
  return <section id="stripe-billing" className="min-w-0 space-y-4">
    <div className="okado-card p-5 space-y-4">
      <h2 className="okado-section-title">Webhooks et facturation</h2>
      <form action="/support#stripe-billing" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label>Fournisseur<select name="sbProvider" defaultValue={f.provider} className={input}>
          <option value="stripe">Stripe</option><option value="resend">Resend</option><option value="brevo">Brevo</option></select></label>
        <label>Recherche / identifiant Stripe<input name="sbQ" defaultValue={f.q} className={input}/></label>
        <label>Identifiant marchand<input name="sbMerchant" defaultValue={f.merchant} className={input}/></label>
        <label>Type d’événement<input name="sbType" defaultValue={f.type} placeholder="invoice.paid" className={input}/></label>
        <label>Statut<select name="sbStatus" defaultValue={f.status} className={input}><option value="">Tous</option>
          {Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
        <label>Du (UTC)<input type="date" name="sbFrom" defaultValue={f.from} className={input}/></label>
        <label>Au (UTC inclus)<input type="date" name="sbTo" defaultValue={f.to} className={input}/></label>
        <button className="okado-primary-action px-4" type="submit">Filtrer</button>
      </form>
      {f.error && <p role="alert">{f.error}</p>}
      {f.provider === "resend" ? <a href="/support?section=webhooks#monitor-webhooks">Consulter les webhooks Resend</a> :
       f.provider === "brevo" ? <p>La synchronisation Brevo est disponible dans Supervision. Aucun historique de webhook Brevo n’est disponible ici.</p> :
       <p>Événements à vérifier ou en reprise sur la période filtrée · {data ? data.review : "Indisponible"}. La réception HTTP et le traitement métier sont suivis séparément.</p>}
    </div>
    {f.provider === "stripe" && <><SupportTable id="stripe-events" title="Événements Stripe" subtitle="Réception et résultat du traitement métier."
      count={data ? data.total+" résultats" : "Indisponible"} headers={["Événement","Marchand / références","Réception / émission","Traitement","Résultat"]}
      empty={data ? "Aucun événement correspondant." : "Données indisponibles."} hasRows={Boolean(data?.rows.length)}>
      {data?.rows.map(r=><tr key={r.id}>
        <td className="p-3 text-sm">{r.event_type}<p>{r.id}</p></td>
        <td className="p-3 text-sm">{r.company_name ?? r.merchant_id ?? "Non associé"}<p>{r.customer_id}</p><p>{r.subscription_id}</p></td>
        <td className="p-3 text-sm">Reçu {date(r.received_at)}<p>Émis {date(r.emitted_at)}</p></td>
        <td className="p-3 text-sm">{labels[r.status] ?? r.status}<p>{r.attempts} tentative(s)</p><p>{date(r.processed_at)}</p>
          {r.status === "review" && r.error_code && <p>{reviewLabels[r.error_code] ?? r.error_code}</p>}
          {r.status === "review" && r.event_type === "invoice.paid" &&
            affiliateReviewReasons.some(reason => reason === r.error_code) && <StripeAffiliateReviewButton eventId={r.id}/>}
        </td>
        <td className="p-3 text-sm">{r.result ?? "—"}</td>
      </tr>)}
    </SupportTable><nav className="flex gap-4">
      {f.page>1 && <a href={pageLink(f.page-1)}>Précédent</a>}
      {data && f.page*25<data.total && <a href={pageLink(f.page+1)}>Suivant</a>}
    </nav></>}
  </section>;
}
