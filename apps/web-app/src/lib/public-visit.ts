import { createHmac, timingSafeEqual } from "node:crypto";
import { publicTokenSecret } from "./participation-token";

export function publicVisitCookieName(campaignId: string) {
  return `okado_scan_${encodeURIComponent(campaignId).slice(0, 80)}`;
}

function signVisit(campaignId: string, visitId: string) {
  return createHmac("sha256", publicTokenSecret())
    .update(JSON.stringify(["campaign-visit", campaignId, visitId])).digest("base64url");
}

export function publicVisitCookieValue(campaignId: string, visitId: string) {
  return visitId + "." + signVisit(campaignId, visitId);
}

export function publicVisitId(request: Request, campaignId: string) {
  const name = `${publicVisitCookieName(campaignId)}=`;
  const value = request.headers.get("cookie")?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(name))?.slice(name.length);
  const [visitId, signature, extra] = value?.split(".") ?? [];
  if (!visitId || !signature || extra !== undefined ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(visitId)) return undefined;
  const actual = Buffer.from(signature);
  const expected = Buffer.from(signVisit(campaignId, visitId));
  return actual.length === expected.length && timingSafeEqual(actual, expected) ? visitId : undefined;
}
