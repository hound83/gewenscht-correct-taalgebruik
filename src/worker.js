import {DurableObject} from "cloudflare:workers";
import {makePrompt} from "../public/settings.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const encoder=new TextEncoder();
async function equal(a,b){const x=new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(a))),y=new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(b)));let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;}
function limit(v,fallback){const n=Number(v);return Number.isSafeInteger(n)&&n>=0&&n<=10000?n:fallback;}
export class ConversionQuota extends DurableObject {
  constructor(ctx,env){super(ctx,env);this.ctx=ctx;this.env=env;this.sql=ctx.storage.sql;this.sql.exec("CREATE TABLE IF NOT EXISTS quota (id INTEGER PRIMARY KEY, day TEXT NOT NULL, month TEXT NOT NULL, daily INTEGER NOT NULL, monthly INTEGER NOT NULL)");}
  async fetch(request){
    if(request.method!=="POST")return json({error:"Ongeldige aanvraag."},405);
    const date=new Date().toISOString().slice(0,10),month=date.slice(0,7);
    const dailyLimit=limit(this.env.DAILY_CONVERSIONS,50),monthlyLimit=limit(this.env.MONTHLY_CONVERSIONS,500);
    return this.ctx.storage.transactionSync(()=>{
      const previous=[...this.sql.exec("SELECT * FROM quota WHERE id=1")][0];
      const daily=previous?.day===date?previous.daily:0,monthly=previous?.month===month?previous.monthly:0;
      if(daily>=dailyLimit||monthly>=monthlyLimit)return json({error:monthly>=monthlyLimit?"Het maandelijkse contingent aan taalrectificaties is uitgeput.":"Het dagelijksche contingent aan taalrectificaties is uitgeput."},429);
      this.sql.exec("INSERT INTO quota (id,day,month,daily,monthly) VALUES (1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET day=excluded.day,month=excluded.month,daily=excluded.daily,monthly=excluded.monthly",date,month,daily+1,monthly+1);
      return json({remainingToday:dailyLimit-daily-1,remainingMonth:monthlyLimit-monthly-1});
    });
  }
}
export default {async fetch(request,env){
  const url=new URL(request.url);
  if(!url.pathname.startsWith("/api/"))return env.ASSETS.fetch(request);
  if(url.pathname!=="/api/rewrite")return json({error:"Onbekende bestemming."},404);
  if(request.method!=="POST")return json({error:"Gebruik POST."},405);
  if(request.headers.get("Origin")!==url.origin)return json({error:"Niet-toegestane herkomst."},403);
  if(!env.OPENAI_API_KEY||!env.ACCESS_CODE||!env.QUOTA)return json({error:"De machine behoeft nog hare geheime sleutels of quotumvoorziening."},503);
  if(!(await equal(request.headers.get("X-Access-Code")||"",env.ACCESS_CODE)))return json({error:"De toegangscode is niet juist."},401);
  let data,prompt;try{
    if(Number(request.headers.get("Content-Length"))>40000)return json({error:"De schriftuur is te omvangrijk."},413);
    const raw=await request.text();if(raw.length>40000)return json({error:"De schriftuur is te omvangrijk."},413);
    data=JSON.parse(raw);
    if(typeof data.text!=="string"||!data.text.trim()||data.text.length>6000||encoder.encode(data.text).length>12000)return json({error:"Voer ten hoogste 6000 tekens / 12000 UTF-8 bytes in."},400);
    prompt=makePrompt(data);
  }catch{return json({error:"Onjuiste invoer of instellingen."},400);}
  try{
    // One globally shared, persistent quota; reservation precedes every paid request.
    const quota=await env.QUOTA.get(env.QUOTA.idFromName("global-v1")).fetch("https://quota.internal/reserve",{method:"POST"});
    const remaining=await quota.json();if(!quota.ok)return json(remaining,quota.status);
    const model=env.OPENAI_MODEL||"gpt-6.2-sol";
    const payload={model,instructions:prompt,input:data.text,store:false,max_output_tokens:4000};
    if(/^gpt-(?:6|5)/.test(model))payload.reasoning={effort:env.OPENAI_REASONING_EFFORT||"low"};
    const upstream=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(120000)});
    if(!upstream.ok){const err=await upstream.json().catch(()=>({}));const code=err.error?.code;const safeCode=typeof code==="string"&&/^[a-z0-9_]{1,80}$/.test(code)?code:"";return json({error:"Het taalmechanisme ondervindt hinder (API "+upstream.status+(safeCode?" · "+safeCode:"")+")."},upstream.status===429?429:502);}
    const result=await upstream.json();
    const text=(result.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n").trim();
    if(!text||result.status!=="completed")return json({error:"Geen volledige schriftuur ontvangen. Probeer een kortere invoer."},502);
    return json({text,...remaining,model});
  }catch{return json({error:"De verbinding met het taalmechanisme is verbroken, of het quotum is niet beschikbaar."},502);}
}};
