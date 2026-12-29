import { connect } from "node:http2";
import type { ApplePassConfiguration } from "./apple-wallet-pass";
import type { ApplePushResult, ApplePushTransport } from "./apple-wallet-sync";

export type AppleApnsConfiguration = { environment:"sandbox"|"production"; pass:ApplePassConfiguration };
export type AppleApnsResponse = { status:number; reason?:string };
export type AppleApnsRequest = (config:AppleApnsConfiguration,token:string)=>Promise<AppleApnsResponse>;

/** Fixed Apple endpoints and certificate authentication. The payload is empty
 * as required for Wallet; an accepted push is not an update receipt. */
export function sendAppleApnsRequest(config:AppleApnsConfiguration,token:string):Promise<AppleApnsResponse> {
  return new Promise((resolve) => {
    let done=false;
    const origin=config.environment==="sandbox" ? "https://api.sandbox.push.apple.com" : "https://api.push.apple.com";
    const session=connect(origin,{cert:config.pass.signerCertificate,key:config.pass.signerKey,passphrase:config.pass.signerKeyPassphrase,minVersion:"TLSv1.2"});
    const finish=(result:AppleApnsResponse)=>{if(done)return;done=true;session.destroy();resolve(result);};
    session.setTimeout(10_000,()=>finish({status:0}));
    session.on("error",()=>finish({status:0}));
    try {
      const request=session.request({":method":"POST",":path":`/3/device/${token}`,"apns-topic":config.pass.passTypeIdentifier,"content-type":"application/json"});
      let status=0,body="";
      request.setEncoding("utf8");
      request.on("response",headers=>{status=Number(headers[":status"] || 0);});
      request.on("data",(chunk:string)=>{if(body.length<4096) body+=chunk.slice(0,4096-body.length);});
      request.on("end",()=>{let reason:string|undefined;try {const value:unknown=JSON.parse(body);if(value && typeof value==="object" && typeof (value as {reason?:unknown}).reason==="string") reason=(value as {reason:string}).reason;} catch {} finish({status,reason});});
      request.on("error",()=>finish({status:0}));
      request.end("{}");
    } catch { finish({status:0}); }
  });
}

/** Injecting request permits complete local simulation without network use. */
export function appleApnsTransport(config:AppleApnsConfiguration,request:AppleApnsRequest=sendAppleApnsRequest):ApplePushTransport {
  return {async send(token):Promise<ApplePushResult> {
    if (!/^[0-9a-f]{32,512}$/i.test(token)) return "invalid-token";
    let result:AppleApnsResponse;
    try { result=await request(config,token); } catch { return "retry"; }
    if (result.status===200) return "accepted";
    if (result.status===410 && result.reason==="Unregistered") return "invalid-token";
    // BadDeviceToken can mean a sandbox/production mismatch: never discard it
    // automatically. Configuration and transient errors remain retryable.
    return "retry";
  }};
}
