// Manual Stripe TEST-mode browser rehearsal. Run from the repository root.

import { spawn, execFileSync } from "node:child_process";
import http from "node:http";
import path from "node:path";
import crypto from "node:crypto";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import Stripe from "stripe";
import { chromium } from "playwright";
import { createServerClient } from "@supabase/ssr";
import * as fixture from "./backend.mjs";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../../../..");
if(process.argv[2])process.loadEnvFile(process.argv[2]);
for(const f of ['.env','.env.local','.env.development','.env.development.local'])if(fs.existsSync(path.join(root,'apps/web-app',f)))throw Error('Remove application environment files from this isolated checkout before running');
const key=process.env.STRIPE_SECRET_KEY,price=process.env.STRIPE_PRICE_ID_MONTHLY;
const multicurrencyPrice = process.env.STRIPE_PRICE_ID_MONTHLY_MULTICURRENCY;
if(!/^(sk|rk)_test_/.test(key||''))throw Error('test key required');
const stripe=new Stripe(key,{apiVersion:'2026-06-24.dahlia'}),local='http://127.0.0.1:3417';
const cli=process.env.STRIPE_CLI_PATH||execFileSync(process.platform==='win32'?'where.exe':'which',['stripe'],{encoding:'utf8'}).trim().split(/\r?\n/)[0],baseEnv={};
for(const k of ['PATH','Path','SystemRoot','SYSTEMROOT','TEMP','TMP','USERPROFILE','ComSpec','PATHEXT','LOCALAPPDATA','APPDATA','HOMEDRIVE','HOMEPATH'])if(process.env[k])baseEnv[k]=process.env[k];
const cliEnv={...baseEnv,STRIPE_API_KEY:key};
const secret=execFileSync(cli,['listen','--print-secret'],{env:cliEnv,encoding:'utf8',timeout:45000,stdio:['ignore','pipe','pipe']}).match(/whsec_[A-Za-z0-9]+/)?.[0];
if(!secret)throw Error('no signing secret');
let customer,subscription,browser,children=[],servers=[],events=[],lastPaid,stage='setup';
function listen(server,port){return new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>resolve());servers.push(server)})}
function read(req){return new Promise((resolve,reject)=>{let b=[];req.on('data',x=>b.push(x));req.on('end',()=>resolve(Buffer.concat(b)));req.on('error',reject)})}
async function waitReady(){for(let i=0;i<120;i++){try{let r=await fetch(local+'/connexion');if(r.status<500)return;}catch{}await new Promise(r=>setTimeout(r,1000))}throw Error('app unavailable')}
(async()=>{try{
 const p=await stripe.prices.retrieve(price);if(p.livemode||p.unit_amount!==2000||p.currency!=='eur'||p.recurring?.interval!=='month')throw Error('invalid test price');
 if(multicurrencyPrice){
   const candidate=await stripe.prices.retrieve(multicurrencyPrice);
   if(candidate.livemode||candidate.unit_amount!==2000||candidate.currency!=='eur'||candidate.recurring?.interval!=='month')throw Error('invalid multicurrency test price');
 }
 await listen(fixture.serve(),3418);
 await listen(http.createServer(async(req,res)=>{try{
   const b=await read(req),sig=req.headers['stripe-signature'],e=stripe.webhooks.constructEvent(b,sig,secret);
   if(e.livemode||!customer||e.data.object.customer!==customer){res.writeHead(200).end();return}
   let r=await fetch(local+'/api/webhooks/stripe',{method:'POST',headers:{'stripe-signature':sig,'content-type':'application/json'},body:b});
   if(e.type==='invoice.paid'&&e.data.object.amount_paid>0)lastPaid={body:b,sig}; events.push({type:e.type,status:r.status});res.writeHead(r.status).end();
 }catch{res.writeHead(400).end()}}),3419);
 const env={...baseEnv,NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:3418',NEXT_PUBLIC_SUPABASE_ANON_KEY:'local-test-anon',
   SUPABASE_SERVICE_ROLE_KEY:'local-test-service',STRIPE_SECRET_KEY:key,STRIPE_PRICE_ID_MONTHLY:price,STRIPE_WEBHOOK_SECRET:secret,
   STRIPE_CHECKOUT_TAX_ENABLED:'true',NEXT_PUBLIC_POSTHOG_ENABLED:'false',OKADO_OPERATIONAL_LOGS_ENABLED:'false',
   NEXT_PUBLIC_APP_URL:local,OKADO_REDEMPTION_PIN_ENCRYPTION_KEY:crypto.randomBytes(32).toString('hex')};
 if(multicurrencyPrice){
   env.STRIPE_MULTICURRENCY_ENABLED='true';
   env.STRIPE_PRICE_ID_MONTHLY_MULTICURRENCY=multicurrencyPrice;
   env.STRIPE_AFFILIATE_ELIGIBLE_PRICES=JSON.stringify([multicurrencyPrice]);
 }
 const app=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'dev','--webpack','--port','3417','--hostname','127.0.0.1'],{cwd:path.join(root,'apps/web-app'),env,stdio:['ignore','ignore','pipe']});
 app.stderr.on('data', chunk => {
   const step=chunk.toString().match(/\[stripe_checkout_failed\].*step: '([a-z_]+)'/)?.[1];
   if(step) console.error('Application checkout failed at',step);
 });
 children.push(app);
 await waitReady();stage='authentication';
 let cookies=[];const auth=createServerClient('http://127.0.0.1:3418','local-test-anon',{cookieOptions:{name:'sb-okado-auth'},cookies:{getAll:()=>cookies,setAll:v=>cookies=v}});
 const login=await auth.auth.signInWithPassword({email:'billing-test@example.test',password:'synthetic'});if(login.error)throw Error('local auth failed');
 const cookie=cookies.map(x=>x.name+'='+x.value).join('; ');
 const listener=spawn(cli,['listen','--latest','--events','checkout.session.completed,customer.subscription.created,customer.subscription.updated,invoice.paid,invoice.payment_failed','--forward-to','http://127.0.0.1:3419'],{env:cliEnv,stdio:'ignore'});children.push(listener);
 stage='checkout';
 let cr=await fetch(local+'/api/stripe/checkout-session',{method:'POST',headers:{origin:local,'content-type':'application/json',cookie},body:JSON.stringify({market:'FR'})});
 let cj=await cr.json();if(!cr.ok||!cj.url)throw Error('checkout HTTP '+cr.status);
 customer=fixture.merchant.stripe_customer_id;let c=await stripe.customers.retrieve(customer);if(c.livemode||c.metadata?.merchantId!==fixture.merchant.id)throw Error('customer scope');
 const sess=(await stripe.checkout.sessions.list({customer,limit:10})).data.find(x=>x.url===cj.url);if(!sess||sess.livemode)throw Error('session scope');
 const lineItems=await stripe.checkout.sessions.listLineItems(sess.id);
 if(sess.currency!=='eur'||lineItems.data[0]?.price?.id!==(multicurrencyPrice||price))throw Error('unexpected test offer');
 stage='hosted checkout';browser=await chromium.launch({headless:true});let page=await browser.newPage({locale:'fr-FR'});await page.goto(cj.url,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForTimeout(5000);
 async function fill(sels,val){for(const f of page.frames())for(const sel of sels){let el=f.locator(sel).first();if(await el.count()&&await el.isVisible()&&await el.isEditable()){try{await el.fill(val,{timeout:4000});return true}catch{}}}return false}
 // Checkout already receives the synthetic email from its customer.
 await fill(['input[name="businessName"]','input[autocomplete="organization"]'],'Okado Test Juridique');
 for(const f of page.frames()){let el=f.locator('select[name="country"]').first();if(await el.count()&&await el.isVisible())await el.selectOption('FR')}
 await fill(['input[name="name"]','input[autocomplete="billing name"]'],'Test Sandbox');
 await fill(['input[name="addressLine1"]','input[autocomplete="billing address-line1"]'],'5 Avenue Anatole France');
 await fill(['input[name="locality"]','input[autocomplete="billing address-level2"]'],'Paris');
 await fill(['input[name="postalCode"]','input[autocomplete="billing postal-code"]'],'75007');
 await page.waitForTimeout(3000);
 for(const f of page.frames()){let el=f.getByText('Carte bancaire',{exact:true}).first();if(await el.count()&&await el.isVisible()){await el.click();break}}
 await page.waitForTimeout(3000);
 await fill(['input[name="number"]','input[name="cardnumber"]','input[autocomplete="cc-number"]'],'4242424242424242');
 await fill(['input[name="expiry"]','input[name="exp-date"]','input[autocomplete="cc-exp"]'],'1235');
 await fill(['input[name="cvc"]','input[name="cvv"]','input[autocomplete="cc-csc"]'],'123');
 await page.waitForTimeout(1000);
 let submitted=false;for(const f of page.frames()){let el=f.locator('button[type="submit"]').first();if(await el.count()&&await el.isVisible()){await el.click({timeout:15000});submitted=true;break}}
 if(!submitted)throw Error('submit unavailable'); await page.waitForTimeout(3000);
 for(let i=0;i<45;i++){let ss=await stripe.checkout.sessions.retrieve(sess.id);if(ss.status==='complete'){subscription=typeof ss.subscription==='string'?ss.subscription:ss.subscription?.id;break}await page.waitForTimeout(1000)}
 if(!subscription)throw Error('hosted checkout incomplete');
 console.log('Real test checkout completed');
 stage='trial sync';
 for(let i=0;i<40&&!fixture.merchant.stripe_subscription_id;i++)await page.waitForTimeout(1500);
 if(fixture.merchant.stripe_subscription_status!=='trialing'||fixture.tables.affiliate_commissions.length!==0)throw Error('trial sync or zero commission'); console.log('Trial synchronized without commission');
 const sub=await stripe.subscriptions.retrieve(subscription);if(sub.livemode||sub.metadata?.merchantId!==fixture.merchant.id)throw Error('subscription scope');
 console.log('Trial invoices',JSON.stringify((await stripe.invoices.list({subscription,limit:10})).data.map(i=>({paid:i.amount_paid,total:i.total,net:i.total_excluding_tax}))));
 stage='end test trial';await stripe.subscriptions.update(subscription,{trial_end:'now'},{idempotencyKey:'local-billing-test-end-'+subscription});
 for(let i=0;i<60&&!fixture.tables.affiliate_commissions.length;i++)await page.waitForTimeout(1500);
 let inv=await stripe.invoices.list({subscription,limit:10});console.log('Test invoices',JSON.stringify(inv.data.map(i=>({status:i.status,paid:i.amount_paid,total:i.total,net:i.total_excluding_tax,tax:i.total_taxes?.reduce((a,t)=>a+t.amount,0)}))));
 if(!inv.data.some(i=>i.status==='paid'&&i.amount_paid===2400&&i.total_excluding_tax===2000&&i.total_taxes?.reduce((a,t)=>a+t.amount,0)===400))throw Error('paid invoice amounts');
 let cu=await stripe.customers.retrieve(customer);if(!cu.address?.line1||cu.address.country!=='FR'||!cu.name)throw Error('customer details missing');console.log('Customer saved',JSON.stringify({name:!!cu.name,address:!!cu.address?.line1,country:cu.address?.country,taxIds:(await stripe.customers.listTaxIds(customer)).data.length}));
 console.log('Local sync',JSON.stringify({status:fixture.merchant.stripe_subscription_status,period:!!fixture.merchant.subscription_current_period_end,net:fixture.merchant.stripe_latest_invoice_excluding_tax,tax:fixture.merchant.stripe_latest_invoice_tax,total:fixture.merchant.stripe_latest_invoice_total}));
 console.log('Local commissions',JSON.stringify(fixture.tables.affiliate_commissions.map(x=>({base:x.invoice_amount_cents,commission:x.commission_amount_cents}))));
 if(!lastPaid||events.some(e=>e.status!==200)||fixture.tables.affiliate_commissions[0]?.invoice_amount_cents!==2000||fixture.tables.affiliate_commissions[0]?.commission_amount_cents!==800)throw Error('webhook or commission mismatch'); let replay=await fetch(local+'/api/webhooks/stripe',{method:'POST',headers:{'stripe-signature':lastPaid.sig,'content-type':'application/json'},body:lastPaid.body});if(!replay.ok||fixture.tables.affiliate_commissions.length!==1)throw Error('duplicate webhook'); console.log('Replay unique',fixture.tables.affiliate_commissions.length);
 for(const [k,v] of cookies.map(x=>[x.name,x.value]))await page.context().addCookies([{name:k,value:v,url:local}]);
 await page.goto(local+'/account#account-subscription',{waitUntil:'domcontentloaded',timeout:60000}); await page.getByText('Montant HT',{exact:true}).waitFor({timeout:30000});
 let accountText=await page.locator('body').innerText(); if(!accountText.includes('20,00')||!accountText.includes('4,00')||!accountText.includes('24,00'))throw Error('account amounts missing');console.log('Account display amounts verified');
 const adminSource=fs.readFileSync(path.join(root,'apps/web-app/src/lib/admin.ts'),'utf8');const fixtureAdmin=adminSource.match(/"([^" ]+@[^" ]+)"/)?.[1];if(!fixtureAdmin)throw Error('admin allowlist unavailable');fixture.user.email=fixtureAdmin;fixture.tables.merchant_users[0].email=fixtureAdmin; await page.goto(local+'/support?section=webhooks#stripe-billing',{waitUntil:'domcontentloaded',timeout:60000}); await page.getByText('Webhooks et facturation',{exact:true}).waitFor({timeout:30000}); let supportText=await page.locator('body').innerText(); if(!supportText.includes('invoice.paid'))throw Error('monitoring events missing');console.log('Supervision events verified');
 console.log('Webhook receipts',JSON.stringify(events)); if(fixture.merchant.stripe_latest_invoice_excluding_tax!==2000||fixture.merchant.stripe_latest_invoice_tax!==400||fixture.merchant.stripe_latest_invoice_total!==2400)throw Error('tax mismatch');
 }catch(e){console.error('Failed stage',stage,String(e.message).slice(0,100));process.exitCode=1}
 finally{
 if(browser)await browser.close();
 customer ||= fixture.merchant.stripe_customer_id;
 if(customer){try{let c=await stripe.customers.retrieve(customer);if(!c.livemode&&c.metadata?.merchantId===fixture.merchant.id){
   for await(const session of stripe.checkout.sessions.list({customer,limit:100}))if(!session.livemode&&session.status==='open'&&session.client_reference_id===fixture.merchant.id)await stripe.checkout.sessions.expire(session.id);
   for await(const sub of stripe.subscriptions.list({customer,status:'all',limit:100}))if(!sub.livemode&&sub.metadata?.merchantId===fixture.merchant.id&&sub.status!=='canceled')await stripe.subscriptions.cancel(sub.id);
   await stripe.customers.del(customer);
 }}catch{console.error('Test cleanup requires review');process.exitCode=1}}
 for(const c of children)c.kill();for(const s of servers)s.close();
 }
})().catch(()=>{console.error('Test setup failed');process.exitCode=1});
