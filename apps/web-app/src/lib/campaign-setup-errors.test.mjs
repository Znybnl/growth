import assert from "node:assert/strict";
import test from "node:test";

const {
  CAMPAIGN_SETUP_ERROR_CODES,
  getCampaignSetupFailureMessage,
  isAssignedPrizeRemovalError,
  isDuplicateCampaignSetupError,
} = await import("./campaign-setup-errors.ts");
const { MerchantInputValidationError, parseCampaignSetupInput } = await import("./merchant-input.ts");

test("les validations reconnues affichent leur explication", () => {
  assert.equal(
    getCampaignSetupFailureMessage({
      status: 400,
      errorCode: CAMPAIGN_SETUP_ERROR_CODES.validation,
      detail: "Le total des probabilités ne peut pas dépasser 100 %.",
    }),
    "Le total des probabilités ne peut pas dépasser 100 %.",
  );
});

test("les catégories de sécurité et de doublon utilisent un texte connu", () => {
  const securityMessage = getCampaignSetupFailureMessage({
    status: 403,
    errorCode: CAMPAIGN_SETUP_ERROR_CODES.security,
    detail: "private@example.test token=secret",
  });
  assert.match(securityMessage, /Rechargez la page depuis votre espace Okado/);
  assert.doesNotMatch(securityMessage, /private@example|secret/);

  assert.match(
    getCampaignSetupFailureMessage({
      status: 409,
      errorCode: CAMPAIGN_SETUP_ERROR_CODES.duplicateAction,
    }),
    /Vérifiez les actions marketing/,
  );
});

test("les détails d'erreur serveur et réseau ne sont jamais affichés", () => {
  const privateError = "select * from users; email private@example.test Bearer token-secret";
  const serverMessage = getCampaignSetupFailureMessage({
    status: 500,
    errorCode: CAMPAIGN_SETUP_ERROR_CODES.server,
    detail: privateError,
  });
  assert.match(serverMessage, /erreur serveur/i);
  assert.match(serverMessage, /réessayez/i);
  assert.doesNotMatch(serverMessage, /select|private@example|token-secret/);

  const networkMessage = getCampaignSetupFailureMessage({ kind: "network" });
  assert.match(networkMessage, /connexion au serveur/i);
  assert.doesNotMatch(networkMessage, /private@example|token-secret/);
});

test("les doublons de base sont reconnus sans exposer leur message", () => {
  assert.equal(isDuplicateCampaignSetupError({ code: "23505" }), true);
  assert.equal(isDuplicateCampaignSetupError(new Error("duplicate key value violates constraint")), true);
  assert.equal(isDuplicateCampaignSetupError(new Error("database unavailable")), false);
});

test("le refus de suppression d’un lot attribué devient un conflit actionnable", () => {
  const databaseError = {
    code: "P0001",
    message: "Un lot déjà attribué ne peut pas être supprimé. Détails internes ignorés.",
  };
  assert.equal(isAssignedPrizeRemovalError(databaseError), true);
  assert.equal(
    isAssignedPrizeRemovalError({
      code: "P0001",
      message: "Un lot dÃ©jÃ  attribuÃ© ne peut pas Ãªtre supprimÃ©.",
    }),
    true,
  );
  assert.equal(isAssignedPrizeRemovalError({ code: "P0001", message: "database unavailable" }), false);
  assert.equal(isAssignedPrizeRemovalError({ code: "XX000", message: databaseError.message }), false);

  const message = getCampaignSetupFailureMessage({
    status: 409,
    errorCode: CAMPAIGN_SETUP_ERROR_CODES.assignedPrize,
    detail: databaseError.message,
  });
  assert.match(message, /gains déjà attribués/);
  assert.match(message, /suivi des retraits/);
  assert.doesNotMatch(message, /Détails internes/);
});

test("les refus du parseur de jeu ont un type de validation explicite", () => {
  assert.throws(
    () => parseCampaignSetupInput({}, "fixture-merchant"),
    (error) => error instanceof MerchantInputValidationError && error.message === "Payload invalide.",
  );
});
