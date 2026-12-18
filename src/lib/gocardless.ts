import { createHmac,timingSafeEqual } from "node:crypto";
import { type CoachingPlan } from './pricing.ts';
import { isDvotionPlan, type DvotionPlan } from './dvotion-pricing.ts';
import { getPaymentPlan } from './client-pricing.ts';
import { referralName } from './referrals.ts';
export function subscriptionCheckoutReady(){ return Boolean(gcConfig() && process.env.GOCARDLESS_WEBHOOK_SECRET && process.env.PAYMENT_EVENTS_INGEST_KEY); }
export function gcConfig(){
 const token=process.env.GOCARDLESS_ACCESS_TOKEN;
 const environment=process.env.GOCARDLESS_ENVIRONMENT;
 if(!token||!['live','sandbox'].includes(environment||''))return null;
 return {token,base:environment==='live'?'https://api.gocardless.com':'https://api-sandbox.gocardless.com'};
}
export async function gcRequest(path:string,method="GET",body?:unknown,idempotencyKey?:string){
 const config=gcConfig();if(!config)throw new Error("GoCardless is not configured");
 const response=await fetch(`${config.base}${path}`,{method,headers:{Authorization:`Bearer ${config.token}`,"GoCardless-Version":"2015-07-06","Content-Type":"application/json",...(idempotencyKey?{"Idempotency-Key":idempotencyKey}:{})},body:body?JSON.stringify(body):undefined,cache:"no-store",signal:AbortSignal.timeout(15000)});
 const result=await response.json();
 if(!response.ok){
  const conflict=result.error?.links?.conflicting_resource_id;
  if(response.status===409&&conflict&&/^\/(billing_requests|billing_request_flows|subscriptions)$/.test(path))return gcRequest(`${path}/${encodeURIComponent(conflict)}`);
  console.error("GoCardless request failed",response.status,result.error?.type,result.error?.request_id);
  throw new Error("GoCardless is temporarily unavailable");
 }
 return result;
}
export function signBillingSession(id:string,secret:string){return `${id}.${createHmac("sha256",secret).update(id).digest("hex")}`;}
export function verifyBillingSession(value:string|undefined,secret:string){
 if(!value)return null;const parts=value.split('.');if(parts.length!==2)return null;const [id,sig]=parts;if(!/^BRQ[A-Z0-9]+$/.test(id||'')||!/^([a-f0-9]{64})$/.test(sig||''))return null;
 const expected=createHmac("sha256",secret).update(id).digest();return timingSafeEqual(Buffer.from(sig,"hex"),expected)?id:null;
}
export type BillingRequest = {id:string;status:string;metadata?:Record<string,string>;mandate_request?:{links?:{mandate?:string};metadata?:Record<string,string>}};
export function billingRequestPayload(plan?:CoachingPlan | DvotionPlan,referredBy='') {
 const dvotion=isDvotionPlan(plan);
 const metadata:Record<string,string>=plan?
  {source:dvotion?'dvotion-website':'cgp-website',plan_id:plan.id,amount:String(plan.amount),...(dvotion?{dvotion_service:plan.dvotionSlug}:{})}:
  {source:'cgp-website'};
 return {mandate_request:{currency:'GBP',scheme:'bacs',...(plan&&referredBy&&!dvotion?{metadata:{referred_by:referredBy}}:{})},metadata};
}
export function billingReferral(billing:BillingRequest,subscriptionId:string) {
 const referredBy=referralName(billing.mandate_request?.metadata?.referred_by);
 if(!referredBy||!subscriptionForBillingRequest(billing)||!/^SB[A-Z0-9]+$/.test(subscriptionId))return null;
 return {referred_by:referredBy,billing_request_id:billing.id,subscription_id:subscriptionId,plan_id:billing.metadata!.plan_id,reward_percent:50,reward_months:1,status:'needs_review'};
}
export function subscriptionForBillingRequest(billing:BillingRequest){
 const plan=getPaymentPlan(billing.metadata?.plan_id);const mandate=billing.mandate_request?.links?.mandate;
 const dvotion=isDvotionPlan(plan);
 const source=dvotion?'dvotion-website':'cgp-website';
 if(billing.status!=='fulfilled'||!plan||plan.kind!=='monthly'||billing.metadata?.source!==source||billing.metadata?.amount!==String(plan.amount)||!mandate||!/^MD[A-Z0-9]+$/.test(mandate))return null;
 if(dvotion&&billing.metadata?.dvotion_service!==plan.dvotionSlug)return null;
 const name=dvotion?`CG Performance | DVOTION | ${plan.serviceName} | ${plan.label}`:`CG Performance | ${plan.coaching} | ${plan.label}`;
 return {amount:plan.amount,currency:'GBP',name,interval_unit:'monthly',interval:1,...(dvotion&&plan.privateCheckout&&plan.paymentCount===2?{count:2}:{}),links:{mandate},metadata:{source,plan_id:plan.id,billing_request:billing.id,...(dvotion?{dvotion_service:plan.dvotionSlug}:{})}};
}
export async function ensureSubscription(billing:BillingRequest){
 const subscriptions=subscriptionForBillingRequest(billing);if(!subscriptions)return null;
 const existing=await gcRequest(`/subscriptions?mandate=${encodeURIComponent(subscriptions.links.mandate)}&limit=100`);
 const previous=existing.subscriptions?.find((s:{metadata?:Record<string,string>})=>s.metadata?.billing_request===billing.id);
 if(previous)return previous;
 const result=await gcRequest('/subscriptions','POST',{subscriptions},`cgp-subscription-${billing.id}`);
 return result.subscriptions;
}
