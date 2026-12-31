const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const uuidPattern = new RegExp(`^${uuid}$`, "i");
const anchorPattern = new RegExp(`^crm:(${uuid}):(${uuid})$`, "i");

export function parseManualAnchor(anchor: string | null) {
  const match = anchor && anchorPattern.exec(anchor);
  return match ? { contact: match[1], point: match[2] } : null;
}

export function parseManualEditor(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const { email,firstName,lastName,revision } = value as Record<string,unknown>;
  if (typeof email !== "string" || typeof firstName !== "string" || typeof lastName !== "string" ||
      typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) return null;
  return { email,firstName,lastName,revision };
}

export async function readManualSubmission(request: Request) {
  const length = Number(request.headers.get("content-length"));
  if (!Number.isInteger(length) || length < 1 || length > 4096 ||
    !request.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded")) return null;
  const form = await request.formData().catch(() => null);
  if (!form) return null;
  const fields = ["email", "firstName", "lastName", "requestId", "target", "revision", "confirmSplit"];
  for (const [key, value] of form) if (!fields.includes(key) || typeof value !== "string" || form.getAll(key).length !== 1) return null;
  const get = (key: string) => String(form.get(key) ?? "").trim();
  const email = get("email"), firstName = get("firstName"), lastName = get("lastName");
  const requestId = get("requestId"), target = get("target"), revision = get("revision"), confirmSplit = get("confirmSplit");
  if (!uuidPattern.test(requestId) || target.length > 1024 ||
    (target ? !/^\d{1,10}$/.test(revision) || Number(revision)>2147483647 || !["","yes","no"].includes(confirmSplit)
      : Boolean(revision || confirmSplit))) return null;
  // An older form may still send confirmSplit. Keep the SQL check mandatory.
  return { email, firstName, lastName, requestId, target, revision: target ? Number(revision) : null, confirmSplit: false };
}

export function manualJson(payload: Record<string, unknown>, status: number) {
  return Response.json(payload, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function manualSaveResponse(
  value: unknown, basePath: string, anchorFor: (value: string) => Promise<string>,
) {
  if (!value || typeof value !== "object") return manualJson({ code: "unavailable" }, 503);
  const { code, field, contact, point } = value as Record<string, unknown>;
  if ((code === "saved" || code === "duplicate") && typeof contact === "string" && uuidPattern.test(contact)
      && typeof point === "string" && uuidPattern.test(point)) {
    const token = await anchorFor(`crm:${contact}:${point}`);
    const href = `${basePath}/${encodeURIComponent(token)}${code === "saved" ? "?saved=1" : ""}`;
    return manualJson({ code, href, ...(code === "duplicate" ? { field: "email" } : {}) }, code === "saved" ? 200 : 409);
  }
  if (code === "invalid") return manualJson({ code, ...(["email", "firstName", "lastName"].includes(String(field)) ? {field} : {}) }, 422);
  if (code === "conflict" || code === "split") return manualJson({ code }, 409);
  return manualJson({ code: "unavailable" }, 404);
}
