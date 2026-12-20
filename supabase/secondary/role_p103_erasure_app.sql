-- Run ONLY in the dedicated secondary project, after its migration is approved.
-- No password is embedded: set it separately through a secure interactive channel.
begin;
create role p103_erasure_app login noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant usage on schema p103_erasure to p103_erasure_app;
grant execute on function p103_erasure.snapshot(),p103_erasure.append(bigint,text,uuid,text,uuid,text,text,text) to p103_erasure_app;
commit;
