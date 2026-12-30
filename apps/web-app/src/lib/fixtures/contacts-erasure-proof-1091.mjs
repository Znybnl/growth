import {createHmac} from 'node:crypto';
import {loadErasureGuard} from '../crm-history-erasure-guard.mjs';

// EXCLUSIVELY SYNTHETIC: models the #1043 token contract for integration
// tests. It provides no durable witness, restore lock or production coverage.
export function fixtureSourceToken(key,workspaceId,scopeId,sourceId) {
  return createHmac('sha256',key).update(JSON.stringify(['okado-p103-v1','source',workspaceId,scopeId.toLowerCase(),sourceId]),'utf8').digest('hex');
}
export function fixtureTokenKeyId(key) {
  return createHmac('sha256',key).update('okado-p103-token-key-v1').digest('hex');
}
export function createSyntheticCoverage({journal,protectedHead,integrityKey,tokenKey,coveredSegments}) {
  const guard=loadErasureGuard({journal,protectedHead,integrityKey});
  if (!guard || !(tokenKey instanceof Uint8Array) || tokenKey.byteLength<32 || protectedHead.tokenKeyId!==fixtureTokenKeyId(tokenKey) || !(coveredSegments instanceof Set)) return null;
  return Object.freeze({
    state({workspaceId,locationId,sourceId}) {
      if (![workspaceId,locationId,sourceId].every(value=>typeof value==='string' && value.length>0)) return 'hold';
      if (!coveredSegments.has(JSON.stringify([workspaceId,locationId]))) return 'hold';
      const erased=guard.entries.some(entry=>entry.workspaceId===workspaceId &&
        fixtureSourceToken(tokenKey,entry.workspaceId,entry.scopeId,sourceId)===entry.sourceToken);
      return erased?'erased':'candidate';
    },
  });
}
