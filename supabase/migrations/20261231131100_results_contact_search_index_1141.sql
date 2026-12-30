-- pg-delta: transaction=false
create index concurrently leads_contact_search_trgm_1141_idx
  on public.leads using gin (public.normalize_lead_contact_search(first_name, email, redemption_code) extensions.gin_trgm_ops);
