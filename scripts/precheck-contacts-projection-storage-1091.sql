select to_regclass('public.contacts_projection_groups_1091') is null as groups_absent,
       to_regclass('public.contacts_projection_sources_1091') is null as sources_absent,
       to_regclass('public.contacts_projection_receipts_1091') is null as receipts_absent,
       to_regclass('public.contacts_projection_state_1091') is null as state_absent;
