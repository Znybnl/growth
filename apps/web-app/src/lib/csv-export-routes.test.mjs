import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const mocks = {
  "next/server": "export const NextResponse = Response; export const NextRequest = Request;",
  "@/lib/auth": `export const getAuthenticatedSession = () => globalThis.csvFixture.session;
    export const requireAuthenticatedSession = getAuthenticatedSession;`,
  "@/lib/admin": "export const isSaasAdminEmail = email => email === 'admin@example.test';",
  "@/lib/billing": `export function assertMerchantBillingAccess(merchant, action) {
    if (action !== 'csv_export' || !merchant.canExport) throw new Error('Export indisponible');
  }`,
  "@/lib/crm-legacy-history-server": `export function readLegacyContactData(site, read) {
    globalThis.csvFixture.historySite = site;
    return globalThis.csvFixture.historyBlocked ? null : read();
  }`,
  "@/lib/store": `export function getMerchantLeads(site, campaign) {
    globalThis.csvFixture.leadScope = [site, campaign];
    return globalThis.csvFixture.leads;
  }`,
  "@/lib/affiliate-repository": `export const getAffiliateAdminOverview = query => {
    globalThis.csvFixture.affiliateFilter = query;
    return { commissions: globalThis.csvFixture.commissions };
  };`,
};
const hooks = registerHooks({ resolve(specifier, context, next) {
  if (Object.hasOwn(mocks, specifier)) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
  if (specifier === "@/lib/csv-cell.mjs") return { url: new URL("./csv-cell.mjs", import.meta.url).href, shortCircuit: true };
  return next(specifier, context);
} });
const { GET: resultsCsv } = await import("../app/api/merchant/leads/route.ts");
const { GET: affiliateCsv } = await import("../app/api/affiliates/commissions/route.ts");
hooks.deregister();

test("Résultats protège les cellules de texte et conserve son CSV et son JSON", async () => {
  const session = { merchant: { id: "site-a", canExport: true } };
  const leads = [{ id: "gain-a", firstName: "  =1+1", email: "joueur@example.test", campaignTitle: 'Jeu, "été"',
    goalType: "lead_capture", prizeLabel: "Café", emailErrorMessage: "\n@exemple", marketingConsent: false }];
  globalThis.csvFixture = { session, leads };
  const url = new URL("https://example.test/api/merchant/leads?format=csv&campaign=jeu-a");
  const response = await resultsCsv({ nextUrl: url });
  assert.equal(response.headers.get("content-type"), "text/csv; charset=utf-8");
  assert.equal(response.headers.get("content-disposition"), 'attachment; filename="merchant-leads.csv"');
  assert.equal(globalThis.csvFixture.historySite, "site-a");
  assert.deepEqual(globalThis.csvFixture.leadScope, ["site-a", "jeu-a"]);
  assert.equal(await response.text(), [
    "lead_id,prenom,email,campaign_title,goal_type,prize_label,status,email_status,email_sent_at,email_delivered_at,email_error,marketing_consent,consent_timestamp",
    `"gain-a","'  =1+1","joueur@example.test","Jeu, ""été""","lead_capture","Café","","","","","'\n@exemple","false",""`,
  ].join("\n"));

  session.merchant.canExport = false;
  assert.equal((await resultsCsv({ nextUrl: url })).status, 403);
  url.searchParams.delete("format");
  assert.deepEqual(await (await resultsCsv({ nextUrl: url })).json(), leads);

  session.merchant.canExport = true;
  globalThis.csvFixture.historyBlocked = true;
  for (const format of ["json", "csv"]) {
    url.searchParams.set("format", format);
    const unavailable = await resultsCsv({ nextUrl: url });
    assert.equal(unavailable.status, 503);
    assert.equal(unavailable.headers.get("cache-control"), "private, no-store");
    assert.equal(unavailable.headers.get("content-disposition"), null);
  }
});

test("Affiliation protège les noms et conserve séparateur, montants et accès admin", async () => {
  globalThis.csvFixture = { session: { user: { email: "marchand@example.test" } }, commissions: [{
    affiliateMerchantName: "＝exemple", referredMerchantName: 'Boutique; "Nord"', stripeInvoiceId: "in_test",
    invoicePaidAt: "2026-01-01", invoiceAmountCents: 2055, commissionAmountCents: -400, status: "pending",
  }] };
  const req = new Request("https://example.test/api/affiliates/commissions?format=csv&status=pending");
  assert.equal((await affiliateCsv(req)).status, 403);
  assert.equal(globalThis.csvFixture.affiliateFilter, undefined);
  globalThis.csvFixture.session.user.email = "admin@example.test";
  const response = await affiliateCsv(req);
  assert.deepEqual(globalThis.csvFixture.affiliateFilter, { query: "", status: "pending" });
  assert.equal(response.headers.get("content-disposition"), 'attachment; filename="okado-affiliation-commissions.csv"');
  assert.equal(await response.text(), [
    '"Affilié";"Filleul";"Facture Stripe";"Date facture";"Montant HT";"Commission";"Statut"',
    `"'＝exemple";"Boutique; ""Nord""";"in_test";"2026-01-01";"20,55";"-4,00";"pending"`,
  ].join("\n"));
});
