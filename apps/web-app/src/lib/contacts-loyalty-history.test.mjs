import assert from 'node:assert/strict';
import test from 'node:test';
import {mergeContactsLoyaltyHistory} from './contacts-loyalty-history.ts';

test('complete authorized loyalty events merge chronologically with stable pagination',()=>{
  const history=[{id:'legacy:a',kind:'legacy',source:'game',createdAt:'2026-01-01T10:00:00Z'}];
  const base={history,historyTotal:1,rows:[{id:'crm:fixture',sources:1}]};
  const loyalty={programs:[],timelineIncomplete:false,events:[
    {id:'loyalty-stamp:fixture',kind:'loyalty_stamp',at:'2026-02-01T10:00:00Z',reward:null},
    {id:'loyalty-reward:fixture',kind:'loyalty_reward',at:'2026-03-01T10:00:00Z',reward:'Fictif'},
    {id:'loyalty-redemption:fixture',kind:'loyalty_redemption',at:'2026-04-01T10:00:00Z',reward:'Fictif'}]};
  const first=mergeContactsLoyaltyHistory(base,loyalty,1,2),second=mergeContactsLoyaltyHistory(base,loyalty,2,2);
  assert.equal(first.historyTotal,4);assert.deepEqual(first.history.map(x=>x.kind),['loyalty_redemption','loyalty_reward']);
  assert.deepEqual(second.history.map(x=>x.kind),['loyalty_stamp','legacy']);
  assert.equal(mergeContactsLoyaltyHistory({...base,historyTotal:101},loyalty,1,25),null);
  assert.equal(mergeContactsLoyaltyHistory(base,{...loyalty,timelineIncomplete:true},1,25),null);
  assert.equal(mergeContactsLoyaltyHistory(base,{...loyalty,events:[loyalty.events[0],loyalty.events[0]]},1,25),null);
  assert.equal(mergeContactsLoyaltyHistory(base,{...loyalty,events:[{...loyalty.events[0],at:'invalid'}]},1,25),null);
});
