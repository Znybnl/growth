-- Read-only aggregate inventory for business_logs.
-- Output contains counts, allowlisted JSON key labels/depths, and timestamp bounds only.
-- Never add selected values, samples, IDs, emails, codes, or PINs to this query.
with recursive payload_tree(created_at, node, key_name, depth) as (
  select b.created_at, b.payload, null::text, 0
  from public.business_logs b
  where jsonb_typeof(b.payload) in ('object', 'array')

  union all

  select parent.created_at, child.value, child.key, parent.depth + 1
  from payload_tree parent
  cross join lateral (
    select item.key, item.value
    from jsonb_each(case when jsonb_typeof(parent.node) = 'object' then parent.node else '{}'::jsonb end) item
    union all
    select null::text as key, item.value
    from jsonb_array_elements(case when jsonb_typeof(parent.node) = 'array' then parent.node else '[]'::jsonb end) item
  ) child
  where jsonb_typeof(parent.node) in ('object', 'array')
), payload_keys as (
  select created_at,
         case lower(key_name)
           when 'email' then 'payload-key:email'
           when 'emailaddress' then 'payload-key:emailaddress'
           when 'recipientemail' then 'payload-key:recipientemail'
           when 'leademail' then 'payload-key:leademail'
           when 'leadid' then 'payload-key:leadid'
           when 'playerid' then 'payload-key:playerid'
           when 'userid' then 'payload-key:userid'
           when 'merchantuserid' then 'payload-key:merchantuserid'
           when 'operatoruserid' then 'payload-key:operatoruserid'
           when 'firstname' then 'payload-key:firstname'
           when 'lastname' then 'payload-key:lastname'
           when 'fullname' then 'payload-key:fullname'
           when 'playername' then 'payload-key:playername'
           when 'customername' then 'payload-key:customername'
           when 'phone' then 'payload-key:phone'
           when 'phonenumber' then 'payload-key:phonenumber'
           when 'ip' then 'payload-key:ip'
           when 'ipaddress' then 'payload-key:ipaddress'
           when 'clientip' then 'payload-key:clientip'
           when 'remoteaddress' then 'payload-key:remoteaddress'
           when 'useragent' then 'payload-key:useragent'
           when 'redemptioncode' then 'payload-key:redemptioncode'
           when 'pin' then 'payload-key:pin'
           when 'merchantpin' then 'payload-key:merchantpin'
           when 'redemptionpin' then 'payload-key:redemptionpin'
           when 'pinhash' then 'payload-key:pinhash'
           when 'redemptionpinhash' then 'payload-key:redemptionpinhash'
           when 'password' then 'payload-key:password'
           when 'token' then 'payload-key:token'
           when 'accesstoken' then 'payload-key:accesstoken'
           when 'refreshtoken' then 'payload-key:refreshtoken'
           when 'previewtoken' then 'payload-key:previewtoken'
           when 'secret' then 'payload-key:secret'
           when 'apikey' then 'payload-key:apikey'
           when 'authorization' then 'payload-key:authorization'
           when 'idempotencykey' then 'payload-key:idempotencykey'
           when 'forcereason' then 'payload-key:forcereason'
           when null then 'payload-key:array-item'
           else 'payload-key:other'
         end || ':depth:' || depth::text as category
  from payload_tree
  where depth > 0
), payload_strings as (
  select created_at, node #>> '{}' as text_value
  from payload_tree
  where jsonb_typeof(node) = 'string'
), column_inventory as (
  select 'column:lead_id' as category, count(*) filter (where lead_id is not null)::bigint as row_count,
         min(created_at) filter (where lead_id is not null) as earliest_at,
         max(created_at) filter (where lead_id is not null) as latest_at
  from public.business_logs
  union all
  select 'column:email', count(*) filter (where email is not null),
         min(created_at) filter (where email is not null), max(created_at) filter (where email is not null)
  from public.business_logs
  union all
  select 'column:redemption_code', count(*) filter (where redemption_code is not null),
         min(created_at) filter (where redemption_code is not null), max(created_at) filter (where redemption_code is not null)
  from public.business_logs
  union all
  select 'column:summary_nonnull', count(*) filter (where summary is not null),
         min(created_at) filter (where summary is not null), max(created_at) filter (where summary is not null)
  from public.business_logs
  union all
  select 'column:payload_nonempty', count(*) filter (where payload <> '{}'::jsonb),
         min(created_at) filter (where payload <> '{}'::jsonb), max(created_at) filter (where payload <> '{}'::jsonb)
  from public.business_logs
), text_pattern_inventory as (
  select 'summary:email-like' as category,
         count(*) filter (where summary ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}')::bigint as row_count,
         min(created_at) filter (where summary ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}') as earliest_at,
         max(created_at) filter (where summary ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}') as latest_at
  from public.business_logs
  union all
  select 'summary:redemption-code-like',
         count(*) filter (where summary ~* '(OK-[A-Z0-9]{8}|SORA-[A-F0-9]{8})'),
         min(created_at) filter (where summary ~* '(OK-[A-Z0-9]{8}|SORA-[A-F0-9]{8})'),
         max(created_at) filter (where summary ~* '(OK-[A-Z0-9]{8}|SORA-[A-F0-9]{8})')
  from public.business_logs
  union all
  select 'payload:string-email-like',
         count(*) filter (where text_value ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}'),
         min(created_at) filter (where text_value ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}'),
         max(created_at) filter (where text_value ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}')
  from payload_strings
  union all
  select 'payload:string-redemption-code-like',
         count(*) filter (where text_value ~* '(OK-[A-Z0-9]{8}|SORA-[A-F0-9]{8})'),
         min(created_at) filter (where text_value ~* '(OK-[A-Z0-9]{8}|SORA-[A-F0-9]{8})'),
         max(created_at) filter (where text_value ~* '(OK-[A-Z0-9]{8}|SORA-[A-F0-9]{8})')
  from payload_strings
)
select category, row_count, earliest_at, latest_at from column_inventory
union all
select category, count(*)::bigint, min(created_at), max(created_at)
from payload_keys
group by category
union all
select category, row_count, earliest_at, latest_at from text_pattern_inventory
order by category;
