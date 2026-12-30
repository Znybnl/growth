function normalizeContactSearch(value: string) {
  return value.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[‐‑‒–—−]/g, "-")
    .replaceAll("œ", "oe")
    .replaceAll("æ", "ae");
}

export function contactSearchPattern(query: string) {
  const term = normalizeContactSearch(query.trim());
  // The SQL search field separates its values with U+001F.
  if (!term || /[\u0000\u001f]/.test(term)) return "$.";
  return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function matchesContactSearch(query: string, ...values: (string | null | undefined)[]) {
  const term = normalizeContactSearch(query.trim());
  return Boolean(term) && values.some(value => normalizeContactSearch(value ?? "").includes(term));
}
