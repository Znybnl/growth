import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

// Server-only primitive; currently not connected to a route or a production
// secret. Never use a contact id, search term or erasure token as a key.
const purposes = new Set(['search','anchor','export']);
const validContext = c => c && typeof c.userId === 'string' && c.userId.length > 0 && c.userId.length <= 256 &&
  typeof c.workspaceId === 'string' && c.workspaceId.length > 0 && c.workspaceId.length <= 256 &&
  typeof c.locationId === 'string' && c.locationId.length > 0 && c.locationId.length <= 256;
function material(secret,purpose,context) {
  if (!(secret instanceof Uint8Array) || secret.byteLength < 32 || !purposes.has(purpose) || !validContext(context)) throw new TypeError('Invalid private state context');
  const key=Buffer.from(hkdfSync('sha256',secret,Buffer.from('okado-contacts-1091-v1'),Buffer.from(purpose),32));
  const aad=Buffer.from(JSON.stringify(['okado-contacts-1091-v1',purpose,context.userId,context.workspaceId,context.locationId]));
  return {key,aad};
}
export function sealContactsPrivateState({secret,purpose,context,value,now=Date.now(),ttlSeconds=1800}) {
  if (typeof value !== 'string' || value.length > 256 || !Number.isSafeInteger(now) || !Number.isInteger(ttlSeconds) || ttlSeconds < 1 || ttlSeconds > 3600) throw new TypeError('Invalid private state');
  const {key,aad}=material(secret,purpose,context), iv=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',key,iv); cipher.setAAD(aad);
  const ciphertext=Buffer.concat([cipher.update(JSON.stringify({value,expires:now+ttlSeconds*1000}),'utf8'),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),ciphertext]).toString('base64url');
}
export function openContactsPrivateState({secret,purpose,context,token,now=Date.now()}) {
  try {
    if (typeof token !== 'string' || token.length > 2048 || !/^[A-Za-z0-9_-]+$/.test(token) || !Number.isSafeInteger(now)) return null;
    const bytes=Buffer.from(token,'base64url');
    if (bytes.length < 29 || bytes.toString('base64url') !== token) return null;
    const {key,aad}=material(secret,purpose,context);
    const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));
    decipher.setAAD(aad); decipher.setAuthTag(bytes.subarray(12,28));
    const state=JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString('utf8'));
    if (!state || typeof state.value !== 'string' || state.value.length > 256 || !Number.isSafeInteger(state.expires) || state.expires <= now) return null;
    return state.value;
  } catch { return null; }
}
