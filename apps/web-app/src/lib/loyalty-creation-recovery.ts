import { parseLoyaltyProgram, type LoyaltyProgramInput } from "@/lib/loyalty-program";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const programUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Pending = { requestId: string; input: LoyaltyProgramInput; programId?: string };
const key = (scope: string) => `okado:loyalty-create:1111:${scope}`;

export function readPendingCreation(storage: Storage, scope: string): Pending | null {
  const raw = storage.getItem(key(scope));
  if (!raw) return null;
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Reprise indisponible");
  const record = value as Record<string, unknown>;
  const input = parseLoyaltyProgram(record.input);
  if (!input || typeof record.requestId !== "string" || !uuid.test(record.requestId) ||
      (record.programId !== undefined && (typeof record.programId !== "string" || !programUuid.test(record.programId)))) throw new Error("Reprise indisponible");
  return { requestId: record.requestId, input, ...(typeof record.programId === "string" ? { programId: record.programId } : {}) };
}

function normalized(input: LoyaltyProgramInput) {
  return JSON.stringify({ ...input, locationIds: [...input.locationIds].sort() });
}

export function preparePendingCreation(storage: Storage, scope: string, input: LoyaltyProgramInput, newId: () => string): Pending {
  const existing = readPendingCreation(storage, scope);
  if (existing) {
    if (normalized(existing.input) !== normalized(input)) throw new Error("Une création attend sa confirmation. Reprenez ses paramètres avant de créer un autre programme.");
    return existing;
  }
  const requestId = newId();
  if (!uuid.test(requestId)) throw new Error("Création indisponible");
  const pending = { requestId, input };
  storage.setItem(key(scope), JSON.stringify(pending));
  return pending;
}

export function rememberCreatedProgram(storage: Storage, scope: string, pending: Pending, programId: string) {
  if (!programUuid.test(programId)) throw new Error("Création non confirmée");
  storage.setItem(key(scope), JSON.stringify({ ...pending, programId }));
}

export function clearConfirmedCreation(storage: Storage, scope: string, programId: string) {
  if (readPendingCreation(storage, scope)?.programId === programId) storage.removeItem(key(scope));
}
