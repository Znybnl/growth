import type { WalletAuth, WalletTransport } from "./google-wallet-adapter";

/** An association or an object existing is not proof of a save to a Google account. */
export async function savedGoogleWalletObject(objectId:string, auth:WalletAuth, transport:WalletTransport=fetch, timeoutMs=1500):Promise<boolean|null> {
 if(!/^\d+\.[0-9a-f]{64}$/.test(objectId) || !Number.isInteger(timeoutMs) || timeoutMs<1 || timeoutMs>5000) return null;
 const controller=new AbortController(); let timer:ReturnType<typeof setTimeout>|undefined;
 try {
  return await Promise.race([
   (async()=>{
    const token=await auth.accessToken(); if(!token || controller.signal.aborted) return null;
    const url=new URL(`https://walletobjects.googleapis.com/walletobjects/v1/loyaltyObject/${encodeURIComponent(objectId)}`);
    url.searchParams.set("fields","hasUsers");
    const response=await transport(url.toString(),{method:"GET",headers:{Authorization:`Bearer ${token}`},cache:"no-store",signal:controller.signal,redirect:"error"});
    if(!response.ok) return null;
    const body:unknown=await response.json();
    return body && typeof body==="object" && !Array.isArray(body) && typeof (body as {hasUsers?:unknown}).hasUsers==="boolean" ? (body as {hasUsers:boolean}).hasUsers : null;
   })(),
   new Promise<null>(resolve=>{timer=setTimeout(()=>{controller.abort();resolve(null);},timeoutMs);}),
  ]);
 } catch {return null;} finally {if(timer) clearTimeout(timer);controller.abort();}
}
