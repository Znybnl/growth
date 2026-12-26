import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectedGoogleWalletProgram} from './google-wallet-selection.ts';
test('choix de programme valide, y compris après retrait ou changement du périmètre',()=>{
 assert.equal(selectedGoogleWalletProgram([{id:'a'}],''),'a');
 assert.equal(selectedGoogleWalletProgram([{id:'a'},{id:'b'}],'b'),'b');
 assert.equal(selectedGoogleWalletProgram([{id:'a'},{id:'c'}],'b'),'');
 assert.equal(selectedGoogleWalletProgram([],'b'),'');
});
