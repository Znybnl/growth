import { createHash } from "node:crypto";
import { googleProjectionFromShared } from "@/lib/google-wallet-common-bridge";
import { loyaltyClass, loyaltyObject, type WalletResult } from "@/lib/google-wallet-adapter";
import { googleRotatingBarcode, type WalletClockPolicy } from "@/lib/google-wallet-rotating";
import { recoverGoogleWalletMaterial, type GoogleWalletEnvelope, type GoogleWalletKeyring } from "@/lib/google-wallet-keyring";
import type { WalletPassProjection } from "@/lib/wallet-pass-projection";
import type { WalletSyncTransport } from "@/lib/wallet-sync-worker";

type State={cardId:string;referenceDigest:string;revoked:boolean;workspace?:string;scope?:string;program?:string;brand?:{merchantId:string;name:string;logoUrl:string};projection?:WalletPassProjection} & Partial<GoogleWalletEnvelope>;
type Client={classExists(id:string):Promise<WalletResult>;objectExists(id:string):Promise<WalletResult>;insertClass(body:ReturnType<typeof loyaltyClass>):Promise<WalletResult>;insertObject(body:ReturnType<typeof loyaltyObject>):Promise<WalletResult>;updateObject(id:string,projection:ReturnType<typeof googleProjectionFromShared>):Promise<WalletResult>;expireObject(id:string):Promise<WalletResult>};
/** The shared worker owns the lease, acknowledgements and retry scheduling.
 * No write here changes state to ACTIVE on an existing provider object. */
export function googleWalletSyncTransport(deps:{issuer:string;client:Client;read(cardId:string,version:string):Promise<State|null>;keyring():GoogleWalletKeyring;policy():WalletClockPolicy;ownedLogo(url:string,merchantId:string):boolean}):WalletSyncTransport {
 if(!/^\d+$/.test(deps.issuer)) throw new Error("Wallet synchronization unavailable");
 const state=async(cardId:string,version:string,revoked:boolean,referenceDigest?:string) => {
  const value=await deps.read(cardId,version);
  if(!value || value.cardId!==cardId || value.revoked!==revoked || !/^[0-9a-f]{64}$/.test(value.referenceDigest) || (referenceDigest && value.referenceDigest!==referenceDigest)) throw new Error("Wallet synchronization unavailable");
  return value;
 };
 return {
  async synchronize(cardId,version) {
   const first=await state(cardId,version,false), objectId=`${deps.issuer}.${first.referenceDigest}`;
   if(!first.projection) throw new Error("Wallet synchronization unavailable");
   const present=await deps.client.objectExists(objectId);
   if(present.ok) {
    const current=await state(cardId,version,false,first.referenceDigest);
    if(!current.projection || !(await deps.client.updateObject(objectId,googleProjectionFromShared({version,card:current.projection}))).ok) throw new Error("Wallet synchronization unavailable");
    return;
   }
   if(present.status!==404) throw new Error("Wallet synchronization unavailable");
   const current=await state(cardId,version,false,first.referenceDigest), brand=current.brand;
   if(!current.workspace || !current.scope || !current.program || !current.version || !current.encryptedReference || !current.encryptedSecret || !current.projection || !brand || !brand.name || !brand.merchantId || !deps.ownedLogo(brand.logoUrl,brand.merchantId)) throw new Error("Wallet synchronization unavailable");
   const material=recoverGoogleWalletMaterial({workspace:current.workspace,scope:current.scope,program:current.program},{version:current.version,referenceDigest:current.referenceDigest,encryptedReference:current.encryptedReference,encryptedSecret:current.encryptedSecret},deps.keyring());
   const classId=`${deps.issuer}.${createHash("sha256").update(JSON.stringify([current.workspace,current.scope,current.program])).digest("hex")}`;
   const classBody=loyaltyClass({id:classId,issuerName:brand.name,programName:brand.name,logoUrl:brand.logoUrl});
   const found=await deps.client.classExists(classId);
   if(!found.ok) {
    if(found.status!==404) throw new Error("Wallet synchronization unavailable");
    const created=await deps.client.insertClass(classBody);
    if(!created.ok && (!(created.status===409 || created.ambiguous) || !(await deps.client.classExists(classId)).ok)) throw new Error("Wallet synchronization unavailable");
   }
   const latest=await state(cardId,version,false,first.referenceDigest);
   if(!latest.projection) throw new Error("Wallet synchronization unavailable");
   const projection=googleProjectionFromShared({version,card:latest.projection});
   const created=await deps.client.insertObject(loyaltyObject({id:objectId,classId,rotatingBarcode:googleRotatingBarcode(material.reference,material.secretHex,deps.policy()),projection}));
   if(!created.ok) {
    if(!(created.status===409 || created.ambiguous) || !(await deps.client.objectExists(objectId)).ok) throw new Error("Wallet synchronization unavailable");
    const again=await state(cardId,version,false,first.referenceDigest);
    if(!again.projection || !(await deps.client.updateObject(objectId,googleProjectionFromShared({version,card:again.projection}))).ok) throw new Error("Wallet synchronization unavailable");
   }
   await state(cardId,version,false,first.referenceDigest);
  },
  async deactivate(cardId,version) {
   const current=await state(cardId,version,true);
   const result=await deps.client.expireObject(`${deps.issuer}.${current.referenceDigest}`);
   if(!result.ok && result.status!==404) throw new Error("Wallet synchronization unavailable");
   await state(cardId,version,true,current.referenceDigest);
  },
 };
}
