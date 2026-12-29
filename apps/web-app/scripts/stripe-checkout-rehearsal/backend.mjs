// Loopback-only test double. No production or remote database access.

import http from "node:http";
import crypto from "node:crypto";
const now=()=>new Date().toISOString();
const user={id:'00000000-0000-4000-8000-000000000001',email:'billing-test@example.test',aud:'authenticated',role:'authenticated',
 app_metadata:{merchant_user_id:'test-user',provider:'email'},user_metadata:{},created_at:now()};
const token=[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'test'].join('.');
const session={access_token:token,refresh_token:'local-test-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const merchant={id:'test-merchant-'+crypto.randomUUID(),workspace_id:'test-workspace',billing_user_id:'test-user',company_name:'Okado Test Juridique',city:'Paris',onboarding_completed:true,location_status:'active',stripe_sync_version:0};
const workspace={id:merchant.workspace_id,name:'Test Workspace'};
const membership={
 id:'test-membership',merchant_user_id:'test-user',workspace_id:workspace.id,role:'owner',status:'active',
 workspace,locations:[{merchant_id:merchant.id,merchant}],location_count:[{count:1}],
};
const tables={
 merchants:[merchant,{id:'test-affiliate',workspace_id:'test-aff-workspace',company_name:'Test Affiliate'}],
 merchant_users:[{id:'test-user',merchant_id:merchant.id,first_name:'Test',last_name:'Sandbox',email:user.email,merchant}],
 merchant_user_billing:[{user_id:'test-user',stripe_sync_version:0,trial_start_date:now(),trial_end_date:new Date(Date.now()+30*86400000).toISOString()}],
 merchant_workspaces:[workspace],merchant_workspace_memberships:[membership],
 stripe_billing_events:[],affiliate_commissions:[],stripe_affiliate_reversals:[]
};
const checkoutAttempts = new Map();
function filters(rows,q){return rows.filter(row=>{for(let [k,v] of q){if(v.startsWith('eq.')&&String(row[k])!==v.slice(3))return false;if(v.startsWith('in.(')&&!v.slice(4,-1).split(',').includes(String(row[k])))return false}return true})}
function rpc(name,b){
 if(name==='reserve_stripe_checkout_attempt'){
   if(!checkoutAttempts.has(b.p_workspace_id)) checkoutAttempts.set(b.p_workspace_id,{
     attempt_id:b.p_attempt_id,expires_at:new Date(Date.now()+45*60*1000).toISOString(),
     checkout_params:b.p_checkout_params,
   });
   return checkoutAttempts.get(b.p_workspace_id);
 }
 if(name==='get_stripe_billing_monitoring'){let rows=tables.stripe_billing_events.map(e=>({...e,company_name:merchant.company_name,merchant_id:merchant.id,received_at:now(),processed_at:now()}));return {rows,total:rows.length,review:rows.filter(e=>e.status==='review').length}}
 if(name==='get_support_monitoring'||name==='get_brevo_event_monitoring')return {rows:[],total:0,page:1,stats:{}};
 if(name==='claim_stripe_billing_event'){let e=tables.stripe_billing_events.find(e=>e.id===b.p_id);if(!e||!['received','retry'].includes(e.status))return false;Object.assign(e,{status:'processing',lease_token:b.p_token,attempts:(e.attempts||0)+1});return true}
 if(name==='sync_stripe_merchant_billing'){let m=merchant,u=tables.merchant_user_billing[0];if(m.id!==b.p_merchant||m.stripe_customer_id!==b.p_customer||m.billing_user_id!==b.p_user||m.stripe_sync_version!==b.p_merchant_version||u.stripe_sync_version!==b.p_user_version)return false;
 Object.assign(m,b.p_fields,{stripe_sync_version:m.stripe_sync_version+1,subscription_current_period_end:b.p_period});Object.assign(u,{trial_start_date:b.p_start,trial_end_date:b.p_end,subscription_current_period_end:b.p_period,stripe_sync_version:u.stripe_sync_version+1});return true}
 if(name==='record_stripe_affiliate_paid_invoice'){let a=tables.affiliate_commissions;if(a.some(x=>x.stripe_invoice_id===b.p_invoice_id))return null;
 let id=crypto.randomUUID();a.push({id,stripe_invoice_id:b.p_invoice_id,affiliate_merchant_id:'test-affiliate',invoice_amount_cents:b.p_amount_cents,commission_amount_cents:Math.round(b.p_amount_cents*.4),status:'pending'});return id}
 if(name==='record_stripe_affiliate_reversal')return null;
 throw Error('unsupported rpc '+name)
}
function serve(){return http.createServer(async(req,res)=>{try{
 let u=new URL(req.url,'http://127.0.0.1'),buf=[];for await(const c of req)buf.push(c);let raw=Buffer.concat(buf),body=raw.length?JSON.parse(raw):{};
 function send(x,status=200,headers={}){res.writeHead(status,{'content-type':'application/json',...headers});res.end(JSON.stringify(x))}
 if(u.pathname==='/auth/v1/user')return send(user);
 if(u.pathname==='/auth/v1/token')return send(session);
 if(!u.pathname.startsWith('/rest/v1/'))return send({},404);
 let table=u.pathname.slice('/rest/v1/'.length);
 if(table.startsWith('rpc/'))return send(rpc(table.slice(4),body));
 let rows=tables[table];if(!rows)return send({message:'unknown table'},404);
 let found=filters(rows,u.searchParams);
 if(req.method==='POST'){let a=Array.isArray(body)?body:[body];found=[];for(let row of a){let existing=rows.find(x=>x.id&&x.id===row.id);if(existing){if(!(req.headers.prefer||'').includes('ignore-duplicates'))Object.assign(existing,row);found.push(existing)}else{let r={status:'received',attempts:0,...row};rows.push(r);found.push(r)}}}
 if(req.method==='PATCH'){for(let r of found)Object.assign(r,body)}
 let out=found.map(r=>table==='merchant_users'&&u.searchParams.get('select')?.includes('merchant:')?{...r,merchant}:r);
 let single=(req.headers.accept||'').includes('application/vnd.pgrst.object');
 if(single&&out.length!==1)return send({code:'PGRST116',message:'single row expected'},406);
 const headers = req.headers.prefer?.includes('count=exact')
   ? {'content-range':out.length ? `0-${out.length-1}/${out.length}` : '*/0'}
   : {};
 return send(single?out[0]:out,200,headers);
 }catch{res.writeHead(500).end()}})}
export {serve,tables,merchant,user,session};
