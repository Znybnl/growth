import { parseContactsQuery } from "@/lib/contacts-query.mjs";

export async function readContactsFilter(request: Request) {
  const limit = 4096;
  const length = request.headers.get("content-length");
  if ((length !== null && (!/^\d{1,4}$/.test(length) || Number(length) > limit)) ||
      request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/x-www-form-urlencoded" ||
      !request.body) throw new TypeError("Invalid contacts form");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0, body = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) throw new TypeError("Invalid contacts form");
      body += decoder.decode(value, { stream: true });
    }
    return parseContactsQuery(new URLSearchParams(body + decoder.decode()));
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
}
