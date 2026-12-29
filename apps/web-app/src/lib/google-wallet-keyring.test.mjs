import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareGoogleWalletMaterial, recoverGoogleWalletMaterial } from "./google-wallet-keyring.ts";
import { walletReferenceDigest } from "./google-wallet-rotating.ts";
const scope = {workspace: "fixture-workspace", scope: "fixture-scope", program: "fixture-program"};
const keys = {v1: Buffer.alloc(32, 1), v2: Buffer.alloc(32, 2)};
const keyring = {activeVersion: "v1", getKey: version => keys[version]};
test("chiffre le matériel et le récupère uniquement dans son périmètre", () => {
 const envelope = prepareGoogleWalletMaterial(scope, keyring);
 const material = recoverGoogleWalletMaterial(scope, envelope, keyring);
 assert.equal(walletReferenceDigest(material.reference), envelope.referenceDigest);
 assert.equal(material.secretHex.length, 64);
 assert.equal(JSON.stringify(envelope).includes(material.secretHex), false);
 assert.equal(JSON.stringify(envelope).includes(material.reference), false);
 for (const other of [{...scope,workspace:"other"},{...scope,scope:"other"},{...scope,program:"other"}]) assert.throws(() => recoverGoogleWalletMaterial(other,envelope,keyring));
 assert.throws(() => recoverGoogleWalletMaterial(scope,{...envelope,encryptedSecret:envelope.encryptedReference},keyring));
});
test("clés versionnées : ancienne lecture possible, absence et substitution refusées", () => {
 const old = prepareGoogleWalletMaterial(scope,keyring);
 const rotated = {...keyring,activeVersion:"v2"};
 const fresh = prepareGoogleWalletMaterial(scope,rotated);
 assert.equal(fresh.version,"v2"); assert.ok(recoverGoogleWalletMaterial(scope,old,rotated));
 assert.throws(() => recoverGoogleWalletMaterial(scope,old,{...rotated,getKey:()=>undefined}));
 assert.throws(() => recoverGoogleWalletMaterial(scope,{...old,version:"v2"},rotated));
 assert.throws(() => prepareGoogleWalletMaterial(scope,{activeVersion:"missing",getKey:()=>undefined}));
});
