/** Bound the actual stream as well as the declared length before parsing JSON. */
export async function readTeamRequest(request: Request, limit = 8192): Promise<unknown> {
  const length = request.headers.get("content-length");
  if (!length || !/^\d{1,5}$/.test(length) || Number(length) < 1 || Number(length) > limit ||
      !/^application\/json(?:\s*;|\s*$)/i.test(request.headers.get("content-type") ?? "") || !request.body) throw new Error("Invalid request");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const item = await reader.read();
    if (item.done) break;
    total += item.value.byteLength;
    if (total > limit) { await reader.cancel(); throw new Error("Body too large"); }
    chunks.push(item.value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder("utf-8", { fatal:true }).decode(bytes));
}
