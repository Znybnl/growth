import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {verifySyntheticSourceContract1091} from '../../scripts/contacts-source-contract-fixture-1091.mjs';

test('interfaces synthétiques #1106 : autorisation et effacement avant regroupement',async()=>{
  const db=new PGlite();
  try {
    await db.exec(await readFile(new URL('./fixtures/contacts-history-1091-synthetic.sql',import.meta.url),'utf8'));
    const migration=await readFile(new URL('../../../../supabase/migrations/20261229190000_contacts_history_read_1091.sql',import.meta.url),'utf8');
    const normalize=migration.match(/create function public\.contacts_history_email_1091\(p_value text\)[\s\S]*?end \$body\$;/i)?.[0];
    assert.ok(normalize);await db.exec(normalize);
    await verifySyntheticSourceContract1091((sql,args)=>args===undefined?db.exec(sql):db.query(sql,args));
  } finally {await db.close();}
});
