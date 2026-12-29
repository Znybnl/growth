begin;
do $$ begin
  if exists (select 1 from public.loyalty_identity_contacts_1058) then
    raise exception 'Rollback refusé : des liaisons existent ; préserver les droits et préparer une procédure validée.';
  end if;
end $$;
-- Restore the consumer from 20261221130000_loyalty_identity_1049.sql before
-- dropping the table. Stop here until the exact function definition is restored.
do $$ begin
  raise exception 'Rollback manuel requis : restaurer la fonction de vérification avant suppression de la table';
end $$;
rollback;
