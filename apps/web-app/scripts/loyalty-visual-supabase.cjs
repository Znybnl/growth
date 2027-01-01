// CI-only synthetic PostgREST response. Never intercept a non-fixture target.
if (process.env.CI === 'true' && process.env.OKADO_LOYALTY_E2E === 'true' &&
    process.env.NEXT_PUBLIC_SUPABASE_URL === 'http://127.0.0.1:65432' &&
    process.env.SUPABASE_SERVICE_ROLE_KEY === 'synthetic-service-role-only') {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.origin !== 'http://127.0.0.1:65432') return originalFetch(input, init);
    if (request.method === 'GET' && url.pathname === '/rest/v1/customer_scopes' && url.searchParams.get('id') === 'eq.00000000-0000-4000-8000-000000000001' && url.searchParams.get('status') === 'eq.active') {
      return Response.json({ display_name: 'Commerce de recette', legal_controller_label: 'Maison des fleurs', privacy_notice_url: 'https://www.okado.app/confidentialite', customer_scope_locations: [{ valid_from: '2020-01-01T00:00:00Z', valid_until: null, merchants: { company_name: 'Maison des fleurs', location_status: 'active' } }] });
    }
    if (request.method !== 'POST' || url.pathname !== '/rest/v1/rpc/loyalty_pilot_public_scope_1066') {
      return Response.json({ message: 'Unexpected synthetic request' }, { status: 404 });
    }
    const args = await request.json();
    return Response.json(args.p_scope === '00000000-0000-4000-8000-000000000001' && args.p_read_only === false);
  };
}
