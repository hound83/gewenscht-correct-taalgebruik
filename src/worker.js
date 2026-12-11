import {makePrompt} from "../public/settings.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
async function equal(a,b){const enc=new TextEncoder();const x=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(a))),y=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(b)));let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;}
export default {async fetch(request,env){
const url=new URL(request.url);
if(!url.pathname.startsWith("/api/"))return env.ASSETS.fetch(request);
if(url.pathname!=="/api/rewrite")return json({error:"Onbekende bestemming."},404);
if(request.method!=="POST")return json({error:"Gebruik POST."},405);
if(request.headers.get("Origin")!==url.origin)return json({error:"Niet-toegestane herkomst."},403);
if(!env.OPENAI_API_KEY||!env.ACCESS_CODE)return json({error:"De machine behoeft nog hare geheime sleutels."},503);
if(!(await equal(request.headers.get("X-Access-Code")||"",env.ACCESS_CODE)))return json({error:"De toegangscode is niet juist."},401);
let data,prompt;try{const raw=await request.text();if(raw.length>36000)return json({error:"De schriftuur is te omvangrijk."},413);data=JSON.parse(raw);if(typeof data.text!=="string"||!data.text.trim()||data.text.length>12000)throw Error();prompt=makePrompt(data);}catch{return json({error:"Onjuiste invoer of instellingen."},400);}
try{
const upstream=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:env.OPENAI_MODEL||"gpt-4.1-mini",instructions:prompt,input:data.text,store:false,max_output_tokens:4000}),signal:AbortSignal.timeout(90000)});
if(!upstream.ok)return json({error:"Het taalmechanisme ondervindt hinder (API "+upstream.status+")."},upstream.status===429?429:502);
const result=await upstream.json();
const text=(result.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n").trim();
if(!text||result.status!=="completed")return json({error:"Geen volledige schriftuur ontvangen. Probeer een kortere invoer."},502);
return json({text});
}catch{return json({error:"De verbinding met het taalmechanisme is verbroken."},502);}
}};
