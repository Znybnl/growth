export class AssignedPrizeRemoval extends Error {
  readonly prizeIds: string[];

  constructor(prizeIds: string[]) {
    super("Un lot déjà gagné doit être conservé pour permettre son retrait.");
    this.prizeIds = prizeIds;
  }
}

export class PrizeStockConflict extends Error {
  readonly prizeId: string;
  readonly current: number | null;

  constructor(prizeId: string, current: number | null) {
    super("Le stock disponible a changé.");
    this.prizeId = prizeId;
    this.current = current;
  }
}

export const CAMPAIGN_SETUP_ERROR_CODES = {
  validation: "validation",
  security: "security",
  sessionExpired: "session_expired",
  duplicateAction: "duplicate_action",
  assignedPrize: "assigned_prize",
  server: "server_error",
} as const;

export type CampaignSetupErrorCode =
  (typeof CAMPAIGN_SETUP_ERROR_CODES)[keyof typeof CAMPAIGN_SETUP_ERROR_CODES];

const SECURITY_ERROR_MESSAGE =
  "Votre session de sécurité n'est plus valide ou la page a été ouverte depuis une adresse non autorisée. Rechargez la page depuis votre espace Okado puis réessayez.";
const SESSION_ERROR_MESSAGE = "Votre session a expiré. Reconnectez-vous puis réessayez.";
const DUPLICATE_ACTION_ERROR_MESSAGE =
  "Impossible d’enregistrer ce jeu pour le moment. Vérifiez les actions marketing puis réessayez.";
const ASSIGNED_PRIZE_ERROR_MESSAGE =
  "Ce lot est lié à des gains déjà attribués et ne peut pas être supprimé. Conservez-le dans la configuration pour permettre le suivi des retraits.";
const SERVER_ERROR_MESSAGE =
  "Une erreur serveur a empêché l’enregistrement du jeu. Vos modifications restent dans l’éditeur. Réessayez ; si l’erreur persiste, contactez l’assistance.";
const NETWORK_ERROR_MESSAGE =
  "La connexion au serveur a échoué. Vérifiez votre connexion puis réessayez. Vos modifications restent dans l’éditeur.";

export function isDuplicateCampaignSetupError(error: unknown) {
  if (!error || typeof error !== "object") return false;

  const candidate = error as { code?: unknown; message?: unknown };
  if (candidate.code === "23505") return true;
  return typeof candidate.message === "string" && /duplicate key/i.test(candidate.message);
}

export function isAssignedPrizeRemovalError(error: unknown) {
  if (!error || typeof error !== "object") return false;

  const candidate = error as { code?: unknown; message?: unknown };
  return candidate.code === "P0001" &&
    typeof candidate.message === "string" &&
    /\bun lot\b[\s\S]{0,80}\battribu.{0,8}\s+ne peut pas[\s\S]{0,24}\bsupprim/i.test(candidate.message);
}

export function getCampaignSetupFailureMessage(input: {
  status?: number | null;
  errorCode?: unknown;
  detail?: unknown;
  kind?: "network" | "unexpected";
}) {
  if (input.kind === "network") return NETWORK_ERROR_MESSAGE;

  switch (input.errorCode) {
    case CAMPAIGN_SETUP_ERROR_CODES.validation:
      return typeof input.detail === "string" && input.detail.trim().length > 0 && input.detail.length <= 500
        ? input.detail
        : "Certaines informations du jeu sont invalides. Vérifiez les champs puis réessayez.";
    case CAMPAIGN_SETUP_ERROR_CODES.security:
      return SECURITY_ERROR_MESSAGE;
    case CAMPAIGN_SETUP_ERROR_CODES.sessionExpired:
      return SESSION_ERROR_MESSAGE;
    case CAMPAIGN_SETUP_ERROR_CODES.duplicateAction:
      return DUPLICATE_ACTION_ERROR_MESSAGE;
    case CAMPAIGN_SETUP_ERROR_CODES.assignedPrize:
      return ASSIGNED_PRIZE_ERROR_MESSAGE;
    case CAMPAIGN_SETUP_ERROR_CODES.server:
      return SERVER_ERROR_MESSAGE;
  }

  if (input.status === 401) return SESSION_ERROR_MESSAGE;
  if (input.status === 403) return SECURITY_ERROR_MESSAGE;
  if (input.status === 400 || input.status === 422) {
    return "Certaines informations du jeu sont invalides. Vérifiez les champs puis réessayez.";
  }
  if (typeof input.status === "number" && input.status >= 500) return SERVER_ERROR_MESSAGE;
  if (input.kind === "unexpected") return SERVER_ERROR_MESSAGE;

  return "Le jeu n’a pas pu être enregistré. Vérifiez les informations puis réessayez.";
}

export function isCampaignSetupNetworkFailure(error: unknown) {
  if (error instanceof TypeError) return true;
  return typeof DOMException !== "undefined" && error instanceof DOMException &&
    (error.name === "AbortError" || error.name === "NetworkError");
}
