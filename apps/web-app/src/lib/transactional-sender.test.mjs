import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

import * as emailSettings from "./email-settings.ts";
import { transactionalSender } from "./transactional-sender.ts";

test("harmonise l'adresse et le Reply-To par défaut", () => {
  assert.deepEqual(transactionalSender({ configuredFrom: "Ancien <old@okado.app>", harmonized: true, merchantName: "Maison Douceur" }), {
    from: "Maison Douceur <contact@okado.app>", senderEmail: "contact@okado.app", replyTo: "contact@okado.app",
  });
});

test("préserve le nom et la réponse marchande valides", () => {
  assert.deepEqual(transactionalSender({ configuredFrom: "", harmonized: true, merchantName: "Maison Douceur",
    customName: "Club, Maison", customReplyTo: "bonjour@commerce.test" }), {
    from: '"Club, Maison" <contact@okado.app>', senderEmail: "contact@okado.app", replyTo: "bonjour@commerce.test",
  });
});

test("normalise l'ancienne configuration et refuse des adresses mal formées", () => {
  assert.equal(transactionalSender({ configuredFrom: "Okado <old@okado.app>", harmonized: false })?.from, "Okado <old@okado.app>");
  assert.equal(transactionalSender({ configuredFrom: "a@b.test\nCc: c@d.test", harmonized: false }), null);
  const local = transactionalSender({ configuredFrom: "", harmonized: true, customReplyTo: "a@b.test\nCc: c@d.test" });
  assert.equal(local?.from, "Okado <contact@okado.app>");
  assert.equal(local?.replyTo, "contact@okado.app");
});

test("reward delivery uses the selected headers in Resend and in its delivery record", async () => {
  const messages = [];
  const deliveries = [];
  const sent = [];
  const env = {
    OKADO_TRANSACTIONAL_SENDER_ENABLED: "true",
    RESEND_API_KEY: "synthetic",
    RESEND_FROM_EMAIL: "legacy@okado.app",
  };
  const dependencies = {
    resend: { Resend: class {
      emails = { send: async (message) => {
        messages.push(message);
        return { data: { id: "simulated" } };
      } };
    } },
    "@/lib/transactional-sender": { transactionalSender },
    "@/lib/email-settings": emailSettings,
    "@/lib/campaign-repository": {
      upsertRewardEmailDeliveryInSupabase: async (delivery) => {
        deliveries.push(delivery);
        return { id: "synthetic-delivery" };
      },
      markRewardEmailSentInSupabase: async (id, providerId) => sent.push([id, providerId]),
      markRewardEmailFailedInSupabase: async () => assert.fail("Simulated delivery failed"),
    },
    "@/lib/format": { formatDateTime: () => "1/1/2027" },
    "@/lib/product-analytics": { captureProductEvent: async () => null },
    "@/lib/support-log": { logSupportEvent: (_level, event) => assert.equal(event, "reward_email_sent") },
    "@/lib/supabase": { allowLocalTlsBypass: () => {} },
    "@/lib/reward-email-logo": { prepareRewardEmailLogo: async () => ({}) },
  };
  const source = readFileSync(new URL("./reward-email.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  runInNewContext(outputText, { exports, process: { env }, require: (name) => {
    assert.ok(Object.hasOwn(dependencies, name), name);
    return dependencies[name];
  } });
  const defaults = {
    senderName: "{{merchantName}}", replyTo: "", subject: "Votre lot", preheader: "",
    headline: "Votre lot", body: "{{prizeLabel}}", buttonLabel: "Voir le QR", footerNote: "", accentColor: "#111827",
  };
  const input = {
    origin: "https://app.example.test", campaignId: "campaign", leadId: "lead",
    merchantName: "Maison Douceur", campaignTitle: "Jeu", leadFirstName: "Camille",
    leadEmail: "camille@example.test", prizeLabel: "Un cafe", redemptionCode: "TEST",
    emailSettings: defaults,
  };

  assert.equal((await exports.sendRewardEmail(input)).sent, true);
  assert.equal((await exports.sendRewardEmail({
    ...input, emailSettings: { ...defaults, senderName: "Club {{merchantName}}", replyTo: "bonjour@commerce.test" },
  })).sent, true);
  assert.equal((await exports.sendRewardEmail({ ...input, merchantName: "" })).sent, true);
  env.OKADO_TRANSACTIONAL_SENDER_ENABLED = "false";
  assert.equal((await exports.sendRewardEmail(input)).sent, true);

  assert.deepEqual(messages.map(({ from, replyTo }) => [from, replyTo]), [
    ["Maison Douceur <contact@okado.app>", "contact@okado.app"],
    ["Club Maison Douceur <contact@okado.app>", "bonjour@commerce.test"],
    ["Okado <contact@okado.app>", "contact@okado.app"],
    ["Maison Douceur <legacy@okado.app>", undefined],
  ]);
  assert.deepEqual(deliveries.map(({ senderEmail, replyToEmail }) => [senderEmail, replyToEmail]), [
    ["contact@okado.app", "contact@okado.app"],
    ["contact@okado.app", "bonjour@commerce.test"],
    ["contact@okado.app", "contact@okado.app"],
    ["legacy@okado.app", ""],
  ]);
  assert.deepEqual(sent, Array.from({ length: 4 }, () => ["synthetic-delivery", "simulated"]));
});
