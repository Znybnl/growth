// Validate only presentation parameters. Authorization and tenant selection
// must come from the server session, never from these query parameters.
export function parseContactsQuery(params) {
  if (!(params instanceof URLSearchParams)) throw new TypeError('Invalid contacts query');
  const allowed = new Set(['q', 'source', 'marketing', 'sort', 'page', 'per_page']);
  for (const [key] of params) {
    if (!allowed.has(key) || params.getAll(key).length !== 1) throw new TypeError('Invalid contacts query');
  }
  const q = (params.get('q') ?? '').trim();
  const source = params.get('source') ?? 'all';
  const marketing = params.get('marketing') ?? 'all';
  const sort = params.get('sort') ?? 'recent';
  const rawPage = params.get('page') ?? '1';
  const rawSize = params.get('per_page') ?? '25';
  if (q.length > 100 || /[\u0000-\u001f\u007f]/u.test(q)) throw new TypeError('Invalid contacts query');
  if (!['all', 'game', 'loyalty', 'import', 'manual'].includes(source)) throw new TypeError('Invalid contacts query');
  if (!['all', 'allowed', 'not_allowed', 'unknown', 'opposed', 'unreachable'].includes(marketing)) throw new TypeError('Invalid contacts query');
  if (!['recent', 'first', 'participations', 'gains', 'name'].includes(sort)) throw new TypeError('Invalid contacts query');
  if (!/^[1-9]\d{0,4}$/.test(rawPage) || !['25', '50', '100'].includes(rawSize)) throw new TypeError('Invalid contacts query');
  return {q, source, marketing, sort, page: Number(rawPage), perPage: Number(rawSize)};
}
