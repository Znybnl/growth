import { Resend } from "resend";
import { transactionalSender } from "@/lib/transactional-sender";

import {
  markRewardEmailFailedInSupabase,
  markRewardEmailSentInSupabase,
  upsertRewardEmailDeliveryInSupabase,
} from "@/lib/campaign-repository";
import {
  renderEmailTemplate,
  renderRewardEmailHtml,
  renderRewardEmailText,
  resolveRewardEmailVariables,
  upgradeLegacyRewardEmailSettings,
} from "@/lib/email-settings";
import { formatDateTime } from "@/lib/format";
import { captureProductEvent } from "@/lib/product-analytics";
import { logSupportEvent } from "@/lib/support-log";
import { allowLocalTlsBypass } from "@/lib/supabase";
import { CampaignEmailSettings } from "@/lib/types";
import { prepareRewardEmailLogo } from "@/lib/reward-email-logo";

export type SendRewardEmailInput = {
  origin: string;
  campaignId: string;
  leadId: string;
  merchantName: string;
  campaignTitle: string;
  leadFirstName: string;
  leadEmail: string;
  prizeLabel: string;
  redemptionCode: string;
  rewardWonAt?: string;
  rewardAvailableAt?: string;
  rewardExpiresAt?: string;
  purchaseRequired?: boolean;
  usageConditions?: string;
  appointmentUrl?: string;
  emailSettings: CampaignEmailSettings;
  logoUrl?: string;
  merchantId?: string;
  preview?: boolean;
};

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    return null;
  }

  return new Resend(apiKey);
}

function buildAvailabilityMessage(input: SendRewardEmailInput) {
  if (input.rewardAvailableAt) {
    return `Disponible à partir du ${formatDateTime(input.rewardAvailableAt)}.`;
  }

  return "Disponible dès maintenant au comptoir.";
}

function classifyRewardEmailFailure(error: unknown): "timeout" | "provider_error" {
  if (error instanceof Error && /timeout|abort/i.test(`${error.name} ${error.message}`)) {
    return "timeout";
  }
  return "provider_error";
}

export async function sendRewardEmail(input: SendRewardEmailInput) {
  allowLocalTlsBypass();

  const resend = getResendClient();
  const from = process.env.RESEND_FROM_EMAIL;

  const harmonized = process.env.OKADO_TRANSACTIONAL_SENDER_ENABLED === "true";
  if (!resend || (!harmonized && !from)) {
    return {
      sent: false,
      reason: "missing_config",
    } as const;
  }

  const redeemUrl = `${input.origin}/redeem/${encodeURIComponent(input.redemptionCode)}`;
  const qrUrl = `${input.origin}/api/public/redeem/${encodeURIComponent(input.redemptionCode)}/qr`;
  const availabilityMessage = buildAvailabilityMessage(input);
  const rewardDate = formatDateTime(input.rewardWonAt ?? new Date().toISOString());
  const expiryMessage = input.rewardExpiresAt
    ? `Valable jusqu'au ${formatDateTime(input.rewardExpiresAt)}.`
    : "";
  const purchaseMessage = input.purchaseRequired
    ? "Retrait du lot soumis à une condition d'achat."
    : "";
  const usageConditionsMessage = input.usageConditions?.trim() ?? "";
  const variables = resolveRewardEmailVariables({
    firstName: input.leadFirstName,
    merchantName: input.merchantName,
    campaignTitle: input.campaignTitle,
    prizeLabel: input.prizeLabel,
    redemptionCode: input.redemptionCode,
    redeemUrl,
    qrUrl,
    rewardAvailability: availabilityMessage,
    rewardExpiry: expiryMessage,
    rewardDate,
    purchaseCondition: purchaseMessage,
    usageConditions: usageConditionsMessage,
  });
  const emailSettings = upgradeLegacyRewardEmailSettings(input.emailSettings);
  const renderedSenderName = renderEmailTemplate(
    emailSettings.senderName || "{{merchantName}}",
    variables,
  );
  const sender = transactionalSender({ configuredFrom: from ?? "", harmonized, merchantName: input.merchantName,
    customName: renderedSenderName, customReplyTo: emailSettings.replyTo });
  if (!sender) return { sent: false, reason: "missing_config" } as const;
  const emailLogo = await prepareRewardEmailLogo(input.logoUrl, input.origin, input.merchantId);
  const renderedSubject = renderEmailTemplate(emailSettings.subject, variables);
  const subject = input.preview
    ? `[TEST] [Pr\u00e9visualisation] ${renderedSubject}`
    : renderedSubject;
  const delivery = input.preview
    ? null
    : await upsertRewardEmailDeliveryInSupabase({
        campaignId: input.campaignId,
        leadId: input.leadId,
        recipientEmail: input.leadEmail,
        senderEmail: sender.senderEmail,
        replyToEmail: sender.replyTo ?? "",
        subject,
        metadata: {
          redemptionCode: input.redemptionCode,
          prizeLabel: input.prizeLabel,
          campaignTitle: input.campaignTitle,
        },
      });

  try {
    const result = await resend.emails.send({
      from: sender.from,
      to: input.leadEmail,
      subject,
      replyTo: sender.replyTo,
      text: renderRewardEmailText(emailSettings, variables, {
        appointmentUrl: input.appointmentUrl,
        rewardAvailableAt: input.rewardAvailableAt,
        rewardExpiresAt: input.rewardExpiresAt,
      }),
      html: renderRewardEmailHtml(emailSettings, variables, {
        logoSrc: emailLogo.src,
        appointmentUrl: input.appointmentUrl,
        rewardAvailableAt: input.rewardAvailableAt,
        rewardExpiresAt: input.rewardExpiresAt,
      }),
      ...(emailLogo.attachment ? { attachments: [emailLogo.attachment] } : {}),
    });

    if (result.error) {
      throw new Error(result.error.message);
    }

    if (delivery) {
      await markRewardEmailSentInSupabase(delivery.id, result.data?.id ?? null);
    }
    if (!input.preview) {
      await captureProductEvent("reward_email_sent", `campaign:${input.campaignId}`, {
        campaignId: input.campaignId,
        hasResendEmailId: Boolean(result.data?.id),
      });
    }
    logSupportEvent("info", "reward_email_sent", {
      campaignId: input.campaignId,
      leadId: input.leadId,
      deliveryId: delivery?.id ?? null,
      resendEmailId: result.data?.id ?? null,
      recipientEmail: input.leadEmail,
    });

    return {
      sent: true,
      id: result.data?.id ?? null,
    } as const;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Envoi Resend impossible";
    if (delivery) {
      await markRewardEmailFailedInSupabase(delivery.id, message);
    }
    if (!input.preview) {
      await captureProductEvent("reward_email_failed", `campaign:${input.campaignId}`, {
        campaignId: input.campaignId,
        failureType: classifyRewardEmailFailure(error),
      });
    }
    logSupportEvent("error", "reward_email_failed", {
      campaignId: input.campaignId,
      leadId: input.leadId,
      deliveryId: delivery?.id ?? null,
      recipientEmail: input.leadEmail,
      error: message,
      isPreview: Boolean(input.preview),
    });
    throw error;
  }
}
