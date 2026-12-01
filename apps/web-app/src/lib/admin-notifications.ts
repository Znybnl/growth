import { Resend } from "resend";

import { getSaasAdminEmails } from "@/lib/admin";
import { Merchant, MerchantUser } from "@/lib/types";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character];
  });
}

export async function notifyAdministratorsOfMerchantSignup(input: {
  merchant: Merchant;
  user: MerchantUser;
  origin: string;
  provider: "email" | "google";
  idempotencyKey?: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) return { sent: false, reason: "missing_config" } as const;

  const merchantName = input.merchant.companyName || "Nouveau commerce";
  const contactName = `${input.user.firstName} ${input.user.lastName}`.trim();
  const accountUrl = `${input.origin}/admin?q=${encodeURIComponent(input.user.email)}`;
  const detailEntries: Array<[string, string | undefined]> = [
    ["Contact", input.merchant.contactName || contactName || undefined],
    ["E-mail du compte", input.user.email],
    ["E-mail du commerce", input.merchant.restaurantEmail],
    ["Téléphone", input.merchant.phone],
    ["Secteur", [input.merchant.industry, input.merchant.industrySubsector, input.merchant.restaurantType]
      .filter(Boolean)
      .join(" · ") || undefined],
    ["Ville", input.merchant.city],
    ["Adresse", input.merchant.address],
    ["Site web", input.merchant.websiteUrl],
    ["Lien de rendez-vous", input.merchant.appointmentUrl],
    ["Objectifs", input.merchant.preferredGoals?.join(", ")],
    ["Supports de diffusion", input.merchant.diffusionSupport?.join(", ")],
    ["Coût indicatif par lot", input.merchant.defaultPrizeCost == null ? undefined : `${input.merchant.defaultPrizeCost} €`],
    ["Avis Google", input.merchant.googleReviewUrl],
    ["Établissement Google", [input.merchant.googlePlaceName, input.merchant.googlePlaceAddress]
      .filter(Boolean)
      .join(" · ") || undefined],
    ["Note Google", input.merchant.googlePlaceRating == null ? undefined : String(input.merchant.googlePlaceRating)],
    ["Nombre d’avis Google", input.merchant.googlePlaceReviewCount == null ? undefined : String(input.merchant.googlePlaceReviewCount)],
    ["Instagram", input.merchant.instagramUrl],
    ["Facebook", input.merchant.facebookUrl],
    ["TikTok", input.merchant.tiktokUrl],
    ["Tripadvisor", input.merchant.tripadvisorUrl],
    ["Lien personnalisé", input.merchant.customLinkUrl],
  ];
  const details = detailEntries.filter(
    (entry): entry is [string, string] => Boolean(entry[1]?.trim()),
  );
  const htmlDetails = details
    .map(([label, value]) => `<li><strong>${escapeHtml(label)} :</strong> ${escapeHtml(value ?? "")}</li>`)
    .join("");

  const resend = new Resend(apiKey);
  await resend.emails.send({
    from: `Okado <${from}>`,
    to: getSaasAdminEmails(),
    subject: `Nouvelle inscription Okado - ${merchantName}`,
    text: [
      "Un nouveau commerce a terminé son onboarding.",
      `Commerce : ${merchantName}`,
      ...details.map(([label, value]) => `${label} : ${value}`),
      `Inscription : ${input.provider}`,
      `Pilotage : ${accountUrl}`,
    ].join("\n"),
    html: `
      <div style="font-family:Arial,sans-serif;color:#101828;line-height:1.5">
        <h1 style="font-size:20px">Nouvelle inscription Okado</h1>
        <p><strong>Commerce :</strong> ${escapeHtml(merchantName)}</p>
        <ul>${htmlDetails}</ul>
        <p><strong>Inscription :</strong> ${input.provider}</p>
        <p><a href="${escapeHtml(accountUrl)}">Voir le compte dans le pilotage</a></p>
      </div>`,
  }, input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : undefined);

  return { sent: true } as const;
}
