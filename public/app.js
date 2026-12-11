import {levels,eras,lengths,formats,makePrompt} from "./settings.js";
const $=id=>document.getElementById(id);
const source=$("source"),result=$("result"),machine=$("machine"),run=$("run"),code=$("code");
let level="2",busy=false,epoch=0;
function fill(id,items,initial){const el=$(id);for(const [v,t] of items){const o=document.createElement("option");o.value=v;o.textContent=t;el.append(o);}el.value=initial;}
fill("era",eras,"ww1");fill("length",lengths,"normal");fill("format",formats,"auto");
for(const [i,t] of levels){const b=document.createElement("button");b.type="button";const numeral=document.createElement("b");numeral.textContent=["I","II","III","IV"][Number(i)-1];b.append(numeral,document.createTextNode(t));b.dataset.level=i;b.addEventListener("click",()=>{level=i;refreshLevel();});$("levels").append(b);}
function refreshLevel(){for(const b of $("levels").children)b.setAttribute("aria-pressed",String(b.dataset.level===level));$("levelDescription").textContent=levels.find(x=>x[0]===level)[2];}
function refreshEra(){const idx=eras.findIndex(x=>x[0]===$("era").value);$("year").textContent=["NU","1960","1914","1875","1815"][idx];$("eraShort").textContent=eras[idx][2];machine.style.setProperty("--angle",[-110,-55,0,55,110][idx]+"deg");}
function gearPath(teeth,outer,inner){const points=[];for(let i=0;i<teeth;i++)for(let j=0;j<4;j++){const a=(i+j/4)*2*Math.PI/teeth;const r=j===1||j===2?outer:inner;points.push([Math.cos(a)*r,Math.sin(a)*r].map(x=>x.toFixed(2)).join(" "));}return "M"+points.join("L")+"Z";}
$("gear1").setAttribute("d",gearPath(14,48,41));$("gear2").setAttribute("d",gearPath(11,35,29));
refreshLevel();refreshEra();$("era").addEventListener("change",refreshEra);
function config(){return{level,era:$("era").value,length:$("length").value,format:$("format").value};}
function counts(){ $("counter").textContent=source.value.length+" / 12000";$("outcount").textContent=result.value?result.value.trim().split(/\s+/).length+" woorden":"—";run.disabled=busy||!source.value.trim();$("copy").disabled=busy||!result.value;$("download").disabled=busy||!result.value;$("prompt").disabled=busy||!source.value.trim();}
source.addEventListener("input",counts);counts();
$("sample").addEventListener("click",()=>{source.value="Top, bedankt! Had ik zelf op de kaart kunnen zien.";counts();});
$("clear").addEventListener("click",()=>{source.value="";counts();source.focus();});
async function clipboard(text,button){try{await navigator.clipboard.writeText(text);const old=button.textContent;button.textContent="Gekopieerd ✓";setTimeout(()=>button.textContent=old,1600);}catch{$("error").hidden=false;$("error").textContent="Kopiëren is niet beschikbaar. Selecteer de tekst handmatig."}}
$("copy").addEventListener("click",()=>clipboard(result.value,$("copy")));
$("prompt").addEventListener("click",()=>clipboard(makePrompt(config())+"\n\n"+source.value,$("prompt")));
$("download").addEventListener("click",()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([result.value],{type:"text/plain;charset=utf-8"}));a.download="gerectificeerde-schriftuur.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
function status(state,text,stage,pct){machine.dataset.state=state;$("status").textContent=text;$("stage").textContent=stage;$("progressBar").style.width=pct+"%";document.querySelector(".progress").setAttribute("aria-valuetext",stage);}
function lock(on){busy=on;for(const e of [source,code,$("era"),$("length"),$("format"),$("sample"),$("clear"),...$("levels").children])e.disabled=on;counts();}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function reveal(text){if(matchMedia("(prefers-reduced-motion: reduce)").matches){result.value=text;return;}const chunks=text.match(/\S+\s*|\s+/g)||[text];const step=Math.max(1,Math.ceil(chunks.length/65));result.value="";for(let i=0;i<chunks.length;i+=step){result.value+=chunks.slice(i,i+step).join("");result.scrollTop=result.scrollHeight;await wait(22);}result.scrollTop=0;}
run.addEventListener("click",async()=>{
if(busy||!source.value.trim())return;
$("error").hidden=true;
if(!code.value){$("error").textContent="Gelieve eerst de toegangscode in te voeren."; $("error").hidden=false;code.focus();return;}
const id=++epoch;lock(true);result.value="";counts();status("running","In bedrijf","Het taalmechanisme wordt in werking gesteld…",8);
const stages=[[1900,25,"De schriftuur passeert de chronolinguïstische sluis…"],[4200,45,"De gewenschte spelling wordt in gereedheid gebracht…"],[7200,65,"Het GPT-taalmechanisme is doende met stilistisch redres…"],[12000,82,"In afwachting van de gerectificeerde schriftuur…"]];
const timers=stages.map(([ms,p,t])=>setTimeout(()=>{if(id===epoch&&busy)status("running","In bedrijf",t,p)},ms));
try{
const response=await fetch("/api/rewrite",{method:"POST",headers:{"Content-Type":"application/json","X-Access-Code":code.value},body:JSON.stringify({...config(),text:source.value}),signal:AbortSignal.timeout(100000)});
const data=await response.json();if(!response.ok||!data.text)throw Error(data.error||"Geen schriftuur ontvangen.");
timers.forEach(clearTimeout);status("running","Rectificatie","De gerectificeerde bewoordingen worden te boek gesteld…",94);await reveal(data.text);status("done","Voltooid","De schriftuur is naar bevind van zaken gerectificeerd.",100);
}catch(e){status("error","Storing","De machine behoeft nadere consideratie.",0);$("error").textContent=e.name==="TimeoutError"?"De wachttijd is verstreken. Gelieve het wederom te beproeven.":e.message;$("error").hidden=false;}
finally{timers.forEach(clearTimeout);lock(false);}
});