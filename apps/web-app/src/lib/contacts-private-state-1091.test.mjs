import assert from 'node:assert/strict';
import test from 'node:test';
import { openContactsPrivateState,sealContactsPrivateState } from './contacts-private-state-1091.mjs';

test('opaque state is confidential, scoped, authenticated and expires', () => {
  const secret=Buffer.alloc(32,7), context={userId:'synthetic-user',workspaceId:'synthetic-workspace',locationId:'synthetic-site'};
  const args={secret,purpose:'search',context,now:100000,value:'synthetic@example.test',ttlSeconds:60};
  const token=sealContactsPrivateState(args);
  assert.ok(!token.includes(args.value));
  assert.equal(openContactsPrivateState({...args,token,now:159999}),args.value);
  assert.equal(openContactsPrivateState({...args,token,now:160000}),null);
  assert.equal(openContactsPrivateState({...args,token,purpose:'anchor'}),null);
  assert.equal(openContactsPrivateState({...args,token,context:{...context,locationId:'other-site'}}),null);
  assert.equal(openContactsPrivateState({...args,token,context:{...context,userId:'other-user'}}),null);
  assert.equal(openContactsPrivateState({...args,token,secret:Buffer.alloc(32,8)}),null);
  const bytes=Buffer.from(token,'base64url'); bytes[bytes.length-1]^=1;
  assert.equal(openContactsPrivateState({...args,token:bytes.toString('base64url')}),null);
  assert.equal(openContactsPrivateState({...args,token:`${token}!`}),null);
  assert.throws(()=>sealContactsPrivateState({...args,secret:Buffer.alloc(8)}));
});
