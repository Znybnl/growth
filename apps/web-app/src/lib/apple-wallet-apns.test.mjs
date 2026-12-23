import {test} from 'node:test';
import assert from 'node:assert/strict';
import {appleApnsTransport} from './apple-wallet-apns.ts';

test('APNs simulation handles acceptance, unregistration and transient errors',async()=>{
 const config={environment:'sandbox',pass:{passTypeIdentifier:'pass.synthetic'}}, token='a'.repeat(64), calls=[];
 let response={status:200};
 const push=appleApnsTransport(config,async(c,t)=>{calls.push([c,t]);return response;});
 assert.equal(await push.send(token),'accepted');assert.equal(calls.length,1);
 response={status:410,reason:'Unregistered'};assert.equal(await push.send(token),'invalid-token');
 response={status:400,reason:'BadDeviceToken'};assert.equal(await push.send(token),'retry');
 response={status:503};assert.equal(await push.send(token),'retry');
 assert.equal(await push.send('malformed'),'invalid-token');assert.equal(calls.length,4);
 const offline=appleApnsTransport(config,async()=>{throw Error('network error')});assert.equal(await offline.send(token),'retry');
});
