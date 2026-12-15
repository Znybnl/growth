import { AffiliateAccountTable } from "@/components/merchant/affiliate-account-table";
import { FileDownloadButton } from "@/components/merchant/download-feedback";
import { AffiliateCommissionActions } from "@/components/merchant/affiliate-commission-actions";
import type { AffiliateAdminOverview, AffiliateCommissionStatus } from "@/lib/types";
import { MetricCard, PageHeader, ResponsiveTable } from "@/components/ui/workspace";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatAffiliateAmounts, formatAffiliateMoney } from "@/lib/affiliate-money";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

function statusLabel(status: AffiliateCommissionStatus) {
  switch (status) {
    case "payable":
      return "À payer";
    case "paid":
      return "Payée";
    case "void":
      return "Annulée";
    default:
      return "En attente";
  }
}

function statusTone(status: AffiliateCommissionStatus) {
  if (status === "paid") return "active" as const;
  if (status === "void") return "muted" as const;
  if (status === "payable") return "warning" as const;
  return "muted" as const;
}

export function AffiliateAdminScreen({ overview, query = "", status = "all" }: { overview: AffiliateAdminOverview; query?: string; status?: string }) {
  const exportParams = new URLSearchParams();
  if (query) exportParams.set("q", query);
  if (status !== "all") exportParams.set("status", status);
  exportParams.set("format", "csv");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Affiliation"
        title="Programme affiliés"
        description="Gérez l’affiliation par compte marchand, les filleuls et les commissions à verser manuellement."
      />

      <section className="grid gap-4 md:grid-cols-5">
        {[
          ["Affiliés actifs", String(overview.totals.activeAffiliates)],
          ["Filleuls", String(overview.totals.referrals)],
          ["En attente", formatAffiliateAmounts(overview.totals.amountsByCurrency,"pending",overview.totals.pendingCommissionCents)],
          ["À payer", formatAffiliateAmounts(overview.totals.amountsByCurrency,"payable",overview.totals.payableCommissionCents)],
          ["Payées", formatAffiliateAmounts(overview.totals.amountsByCurrency,"paid",overview.totals.paidCommissionCents)],
        ].map(([label, value]) => <MetricCard key={label} label={label} value={value} />)}
      </section>

      <section className="okado-card p-5">
        <form className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px_auto_auto]" action="/affiliates">
          <label className="text-sm">
            <span className="mb-2 block text-ash">Recherche</span>
            <input
              name="q"
              defaultValue={query}
              placeholder="Compte, e-mail de connexion, filleul, facture..."
              className="w-full rounded-[12px] border border-[#cfcfcf] bg-white px-4 py-3 outline-none"
            />
          </label>
          <label className="text-sm">
            <span className="mb-2 block text-ash">Statut des commissions</span>
            <select
              name="status"
              defaultValue={status}
              className="w-full rounded-[12px] border border-[#cfcfcf] bg-white px-4 py-3 outline-none"
            >
              <option value="all">Tous</option>
              <option value="pending">En attente</option>
              <option value="payable">À payer</option>
              <option value="paid">Payées</option>
              <option value="void">Annulées</option>
            </select>
          </label>
          <button className="okado-primary-action self-end px-5">
            Filtrer
          </button>
          <FileDownloadButton
            href={`/api/affiliates/commissions?${exportParams.toString()}`}
            fileName="okado-affiliation-commissions.csv"
            title="Export des commissions"
            className="okado-secondary-action self-end px-5"
          >
            Export CSV
          </FileDownloadButton>
        </form>
      </section>

      <section className="overflow-hidden">
        <div className="border-b border-border px-6 py-5">
          <p className="okado-label">Paramétrage</p>
          <h2 className="okado-section-title mt-2">
            Gestion des affiliés
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-ash">
            Tous les comptes marchands inscrits sont proposés, du plus récent au plus ancien. Le programme est désactivé par défaut. Activez manuellement les comptes autorisés,
            puis définissez leur taux et leur durée de commission. Ces réglages s’appliquent à tous leurs établissements.
          </p>
        </div>
        <AffiliateAccountTable accounts={overview.accounts} />
      </section>

      <section className="overflow-hidden">
        <ResponsiveTable>
          <table className="okado-data-table okado-affiliate-table w-full text-left text-sm">
            <thead className="okado-table-header">
              <tr>
                <th className="px-5 py-4">Affilié</th>
                <th className="px-5 py-4">Filleul</th>
                <th className="px-5 py-4">Facture</th>
                <th data-align="right" className="px-5 py-4">Montant HT</th>
                <th data-align="right" className="px-5 py-4">Commission</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {overview.commissions.length ? (
                overview.commissions.map((commission) => (
                  <tr key={commission.id} className="border-t border-border">
                    <td className="px-5 py-4 font-semibold">{commission.affiliateMerchantName}</td>
                    <td className="px-5 py-4">{commission.referredMerchantName}</td>
                    <td className="px-5 py-4">
                      <p className="font-mono text-xs">{commission.stripeInvoiceId}</p>
                      <p className="mt-1 text-xs text-ash">
                        {formatDate(commission.invoicePaidAt)}
                      </p>
                    </td>
                    <td data-align="right" className="px-5 py-4">{formatAffiliateMoney(commission.invoiceAmountCents,commission.currency)}</td>
                    <td data-align="right" className="px-5 py-4 font-semibold">
                      {formatAffiliateMoney(commission.commissionAmountCents,commission.currency)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge tone={statusTone(commission.status)}>{statusLabel(commission.status)}</StatusBadge>
                    </td>
                    <td className="px-5 py-4">
                      <AffiliateCommissionActions
                        commissionId={commission.id}
                        currentStatus={commission.status}
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-ash">
                    Aucune commission affiliée pour ces filtres.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </ResponsiveTable>
      </section>
    </div>
  );
}
