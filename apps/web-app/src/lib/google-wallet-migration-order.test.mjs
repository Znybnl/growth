import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdir} from 'node:fs/promises';
const dir=new URL('../../../../supabase/migrations/',import.meta.url);
test('ordre et unicité des migrations Wallet P1-15 et P1-16',async()=>{
 const files=await readdir(dir);const selected=files.filter(name=>/^2026122[56]/.test(name));
 const versions=selected.map(name=>name.split('_')[0]);assert.equal(new Set(versions).size,versions.length,'Collision de version dans les migrations Wallet et Fidélité P1-13');
 const order=['20261225100000_wallet_cards_1076.sql','20261225110000_wallet_projection_1076.sql','20261225160000_wallet_issue_1076.sql','20261225170000_wallet_resolve_1076.sql','20261225180000_wallet_revoke_1076.sql','20261225190000_wallet_sync_1076.sql','20261225200000_wallet_checkout_context_1076.sql','20261225210000_google_wallet_material_1077.sql','20261225220000_wallet_checkout_scan_1076.sql','20261225230000_google_wallet_material_guard_1077.sql','20261226000000_google_wallet_checkout_1077.sql','20261226010000_apple_wallet_reference_1076.sql','20261226020000_google_wallet_checkout_route_1077.sql','20261226030000_google_wallet_customer_1077.sql','20261226040000_google_wallet_sync_1077.sql','20261226100000_apple_wallet_updates_1076.sql','20261226110000_apple_wallet_push_1076.sql','20261226120000_wallet_schedule_1076.sql'];
 for(const name of order)assert.ok(files.includes(name),name);
 assert.deepEqual(order,[...order].sort());
});
