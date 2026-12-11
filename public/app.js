import {initMechanism} from "./mechanism.js?v=1.5";
import {levels,eras,lengths,makePrompt} from "./settings.js?v=1.5";
const $=id=>document.getElementById(id);
const source=$("source"),result=$("result"),machine=$("machine"),run=$("run");
let level="0",busy=false,epoch=0;
function fill(id,items,initial){const el=$(id);for(const [v,t] of items){const o=document.createElement("option");o.value=v;o.textContent=t;el.append(o);}el.value=initial;}
fill("era",eras,"ww1");fill("length",lengths,"normal");
for(const [i,t,description] of levels){const b=document.createElement("button");b.type="button";b.textContent=i.replace("-","−");b.title=t+" — "+description;b.setAttribute("aria-label",i+" — "+t);b.dataset.relation=Number(i)>0?"upper":Number(i)<0?"lower":"equal";b.dataset.level=i;b.addEventListener("click",()=>{level=i;refreshLevel();});$("levels").append(b);}
function refreshLevel(){for(const b of $("levels").children)b.setAttribute("aria-pressed",String(b.dataset.level===level));const current=levels.find(x=>x[0]===level);$("levelDescription").textContent=current[1];$("levelDescription").title=current[2];machine.dataset.level=level;machine.dataset.relation=Number(level)>0?"upper":Number(level)<0?"lower":"equal";$("relationText").textContent=Number(level)>0?"Bovengestelde hoedanigheid":Number(level)<0?"Ondergeschikte hoedanigheid":"Gelijkwaardige betrekking";$("levelIndicator").textContent=level.replace("-","−");}
const mechanism=initMechanism({select:$("era"),eras,isBusy:()=>busy});
function refreshEra(){mechanism.sync();}
refreshLevel();refreshEra();$("era").addEventListener("change",refreshEra);
function config(){return{level,era:$("era").value,length:$("length").value};}
function counts(){ machine.dataset.hasInput=String(Boolean(source.value.trim()));$("counter").textContent=source.value.length+" / 6000";$("outcount").textContent=result.value?result.value.trim().split(/\s+/).length+" woorden":"—";run.disabled=busy||!source.value.trim();run.setAttribute("aria-busy",String(busy));$("copy").disabled=busy||!result.value;$("download").disabled=busy||!result.value;$("prompt").disabled=busy||!source.value.trim();}
source.addEventListener("input",counts);counts();
function mobileView(view){machine.dataset.mobileView=view;$("inputTab").setAttribute("aria-pressed",String(view==="input"));$("outputTab").setAttribute("aria-pressed",String(view==="output"));}
$("inputTab").addEventListener("click",()=>mobileView("input"));$("outputTab").addEventListener("click",()=>mobileView("output"));
for(const id of ["length"]){const select=$(id);const update=()=>{select.title=select.selectedOptions[0]?.textContent||"";};select.addEventListener("change",update);update();}

const demonstrations={thanks:"Top, bedankt! Had ik zelf op de kaart kunnen zien.",review:"Kun je dit nog even nakijken?",offer:"De offerte zit erbij. Graag ondertekenen en terugsturen."};
$("demo").addEventListener("change",()=>{const choice=$("demo").value;$("demo").value="";if(!Object.hasOwn(demonstrations,choice))return;if(source.value.trim()&&!confirm("De huidige schriftuur vervangen door de demonstratietekst?"))return;source.value=demonstrations[choice];counts();source.focus();});
$("clear").addEventListener("click",()=>{source.value="";counts();source.focus();});
async function clipboard(text,button){try{await navigator.clipboard.writeText(text);const old=button.textContent;button.textContent="Gekopieerd ✓";setTimeout(()=>button.textContent=old,1600);}catch{$("error").hidden=false;$("error").textContent="Kopiëren is niet beschikbaar. Selecteer de tekst handmatig."}}
$("copy").addEventListener("click",()=>clipboard(result.value,$("copy")));
$("prompt").addEventListener("click",()=>clipboard(makePrompt(config())+"\n\n"+source.value,$("prompt")));
$("download").addEventListener("click",()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([result.value],{type:"text/plain;charset=utf-8"}));a.download="gerectificeerde-schriftuur.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
function status(state,text,stage,pct){machine.dataset.state=state;mechanism.setRunning(state==="running");$("status").textContent=text;$("stage").textContent=stage;$("progressBar").style.width=pct+"%";document.querySelector(".progress").setAttribute("aria-valuetext",stage);}
function lock(on){busy=on;for(const e of [source,$("era"),$("length"),$("demo"),$("clear"),...$("levels").children])e.disabled=on;refreshEra();counts();}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function reveal(text){if(matchMedia("(prefers-reduced-motion: reduce)").matches){result.value=text;return;}const chunks=text.match(/\S+\s*|\s+/g)||[text];const step=Math.max(1,Math.ceil(chunks.length/65));result.value="";for(let i=0;i<chunks.length;i+=step){result.value+=chunks.slice(i,i+step).join("");result.scrollTop=result.scrollHeight;await wait(22);}result.scrollTop=0;}
run.addEventListener("click",async()=>{
if(busy||!source.value.trim())return;
$("error").hidden=true;
const id=++epoch;lock(true);result.value="";counts();status("running","In bedrijf","Het taalmechanisme wordt in werking gesteld…",8);
const stages=[[1900,25,"De schriftuur passeert de chronolinguïstische sluis…"],[4200,45,"De gewenschte spelling wordt in gereedheid gebracht…"],[7200,65,"Het GPT-taalmechanisme is doende met stilistisch redres…"],[12000,82,"In afwachting van de gerectificeerde schriftuur…"]];
const timers=stages.map(([ms,p,t])=>setTimeout(()=>{if(id===epoch&&busy)status("running","In bedrijf",t,p)},ms));
try{
const response=await fetch("/api/rewrite",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...config(),text:source.value}),signal:AbortSignal.timeout(130000)});
const data=await response.json();if(!response.ok||!data.text)throw Error(data.error||"Geen schriftuur ontvangen.");
if(Number.isInteger(data.remainingToday)&&Number.isInteger(data.remainingMonth))$("quotaReadout").textContent="Resterend gezamenlijk contingent: "+data.remainingToday+" heden · "+data.remainingMonth+" deze maand";timers.forEach(clearTimeout);mobileView("output");status("running","Rectificatie","De gerectificeerde bewoordingen worden te boek gesteld…",94);await reveal(data.text);status("done","Voltooid","De schriftuur is naar bevind van zaken gerectificeerd.",100);
}catch(e){status("error","Storing","De machine behoeft nadere consideratie.",0);$("error").textContent=e.name==="TimeoutError"?"De wachttijd is verstreken. Gelieve het wederom te beproeven.":e.message;$("error").hidden=false;}
finally{timers.forEach(clearTimeout);lock(false);}
});