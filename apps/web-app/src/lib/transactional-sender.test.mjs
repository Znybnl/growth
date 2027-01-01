import test from "node:test";
import assert from "node:assert/strict";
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
