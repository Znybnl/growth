import assert from 'node:assert/strict';
import test from 'node:test';
import {assertHistoryRecoveryReady} from './crm-history-recovery-gate.mjs';

test('historical replay remains locked unless reconciliation and freshness are verified', async () => {
  const valid = {verify:async()=>({reconciled:true,freshnessDemonstrated:true})};
  for (const locked of [undefined,null,true,'false',0]) {
    await assert.rejects(() => assertHistoryRecoveryReady({locked,verifier:valid}),/locked/);
  }
  for (const evidence of [null,{}, {reconciled:true}, {freshnessDemonstrated:true}, {reconciled:true,freshnessDemonstrated:false}]) {
    await assert.rejects(() => assertHistoryRecoveryReady({locked:false,verifier:{verify:async()=>evidence}}),/locked/);
  }
  await assert.rejects(() => assertHistoryRecoveryReady({locked:false,verifier:{verify:async()=>{throw Error('private data');}}}),error => error.message === 'Historical replay is locked');
  await assertHistoryRecoveryReady({locked:false,verifier:valid});
});
