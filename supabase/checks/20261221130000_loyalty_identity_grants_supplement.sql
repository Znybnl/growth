-- Read-only supplement for P1-07. Run after the original postflight.
-- Fails on unexpected direct grants, inherited public-role privileges, or
-- missing/extra service_role privileges; prints no customer data.
do $$
declare obj record; acl record; privilege text; expected boolean;
begin
  for obj in
    select c.oid, c.relname as name, c.relowner as owner_id,
           coalesce(c.relacl, acldefault('r', c.relowner)) as permissions
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in ('loyalty_identities','loyalty_challenges','loyalty_sessions') and c.relkind = 'r'
  loop
    for acl in select * from aclexplode(obj.permissions) loop
      if acl.grantee <> obj.owner_id and
         (acl.grantee = 0 or acl.grantee <> (select oid from pg_roles where rolname = 'service_role')
          or acl.privilege_type not in ('SELECT','INSERT','UPDATE','DELETE') or acl.is_grantable) then
        raise exception 'Unexpected table ACL on %: grantee %, privilege %', obj.name, acl.grantee, acl.privilege_type;
      end if;
    end loop;
    foreach privilege in array array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
      if has_table_privilege('anon', obj.oid, privilege) or has_table_privilege('authenticated', obj.oid, privilege) then
        raise exception 'Unexpected effective % privilege on %', privilege, obj.name;
      end if;
      expected := privilege in ('SELECT','INSERT','UPDATE','DELETE');
      if has_table_privilege('service_role', obj.oid, privilege) <> expected then
        raise exception 'Unexpected service_role % privilege on %', privilege, obj.name;
      end if;
    end loop;
  end loop;
  if (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in ('loyalty_identities','loyalty_challenges','loyalty_sessions') and c.relkind='r') <> 3 then
    raise exception 'Missing P1-07 table';
  end if;
  for obj in
    select p.oid, p.oid::regprocedure::text as name, p.proowner as owner_id,
           coalesce(p.proacl, acldefault('f', p.proowner)) as permissions
    from pg_proc p where p.oid in (to_regprocedure('public.issue_loyalty_challenge(uuid,uuid,text,text)'), to_regprocedure('public.consume_loyalty_challenge(uuid,uuid,text,text)'))
  loop
    for acl in select * from aclexplode(obj.permissions) loop
      if acl.grantee <> obj.owner_id and
         (acl.grantee = 0 or acl.grantee <> (select oid from pg_roles where rolname = 'service_role') or acl.privilege_type <> 'EXECUTE' or acl.is_grantable) then
        raise exception 'Unexpected function ACL on %: grantee %', obj.name, acl.grantee;
      end if;
    end loop;
    if has_function_privilege('anon',obj.oid,'EXECUTE') or has_function_privilege('authenticated',obj.oid,'EXECUTE') or not has_function_privilege('service_role',obj.oid,'EXECUTE') then
      raise exception 'Unexpected effective function privileges on %', obj.name;
    end if;
  end loop;
  if to_regprocedure('public.issue_loyalty_challenge(uuid,uuid,text,text)') is null or to_regprocedure('public.consume_loyalty_challenge(uuid,uuid,text,text)') is null then
    raise exception 'Missing P1-07 function';
  end if;
end $$;
