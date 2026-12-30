import { parseLoyaltyProgram, type LoyaltyProgramInput } from "@/lib/loyalty-program";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const programUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Pending = { requestId: string; input: LoyaltyProgramInput; programId?: string; storageKey: string; legacy?: true };
const key = (scope: string) => `okado:loyalty-create:1111:${scope}`;
const locationKey = (scope: string, locationId: string) => `${key(scope)}:${locationId}`;

function readPending(storage: Storage, storageKey: string): Pending | null {
  const raw = storage.getItem(storageKey);
  if (!raw) return null;
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Reprise indisponible");
  const record = value as Record<string, unknown>;
  const input = parseLoyaltyProgram(record.input);
  if (!input || typeof record.requestId !== "string" || !uuid.test(record.requestId) ||
      (record.programId !== undefined && (typeof record.programId !== "string" || !programUuid.test(record.programId)))) throw new Error("Reprise indisponible");
  return { storageKey, requestId: record.requestId, input, ...(typeof record.programId === "string" ? { programId: record.programId } : {}) };
}

export function readPendingCreation(storage: Storage, scope: string, locationId: string): Pending | null {
  const pending = readPending(storage, locationKey(scope, locationId));
  if (pending) return pending;

  // An old entry can only originate from one of the selected sites.
  const legacy = readPending(storage, key(scope));
  return legacy?.input.locationIds.includes(locationId) ? { ...legacy, legacy: true } : null;
}

function normalized(input: LoyaltyProgramInput) {
  return JSON.stringify({ ...input, locationIds: [...input.locationIds].sort() });
}

export function preparePendingCreation(storage: Storage, scope: string, locationId: string, input: LoyaltyProgramInput, newId: () => string): Pending {
  const existing = readPendingCreation(storage, scope, locationId);
  if (existing) {
    if (normalized(existing.input) !== normalized(input)) throw new Error("Une création attend sa confirmation. Reprenez ses paramètres avant de créer un autre programme.");
    return existing;
  }
  const requestId = newId();
  if (!uuid.test(requestId)) throw new Error("Création indisponible");
  const storageKey = locationKey(scope, locationId);
  const pending = { requestId, input };
  storage.setItem(storageKey, JSON.stringify(pending));
  return { ...pending, storageKey };
}

export function rememberCreatedProgram(storage: Storage, { storageKey, requestId, input }: Pending, programId: string) {
  if (!programUuid.test(programId)) throw new Error("Création non confirmée");
  storage.setItem(storageKey, JSON.stringify({ requestId, input, programId }));
}

export function clearConfirmedCreation(storage: Storage, scope: string, locationId: string, programId: string) {
  const pending = readPendingCreation(storage, scope, locationId);
  if (pending?.programId === programId) storage.removeItem(pending.storageKey);
}
