import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appleServiceKeys, appleServiceToken, verifyAppleServiceToken } from './apple-wallet-service-auth.ts';

test('service credentials are scoped to a card and retain their original key version',()=>{
 const env={APPLE_WALLET_SERVICE_ACTIVE_KEY_VERSION:'new',APPLE_WALLET_SERVICE_KEYS_JSON:JSON.stringify({old:Buffer.alloc(32,1).toString('base64url'),new:Buffer.alloc(32,2).toString('base64url')})};
 const keys=appleServiceKeys(env), card='00000000-0000-4000-8000-000000000001', other='00000000-0000-4000-8000-000000000002';
 const token=appleServiceToken(card,'old',keys);
 assert.equal(verifyAppleServiceToken(card,`ApplePass ${token}`,'old',keys),true);
 assert.equal(verifyAppleServiceToken(other,`ApplePass ${token}`,'old',keys),false);
 assert.equal(verifyAppleServiceToken(card,`ApplePass ${token}`,'new',keys),false);
 assert.equal(verifyAppleServiceToken(card,`Bearer ${token}`,'old',keys),false);
 assert.equal(verifyAppleServiceToken(card,`ApplePass ${token}x`,'old',keys),false);
 assert.throws(()=>appleServiceKeys({}),/unavailable/);
});
