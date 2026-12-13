try{if(top!==self){document.documentElement.style.display="none";top.location=self.location}}catch(e){}
const t=(k,p,l)=>{const L=I18N[l||ui];let s=L[k];if(s==null)s=I18N.en[k];if(s==null)return k;if(p)for(const q in p)s=s.split("{"+q+"}").join(p[q]);return s};
const now=new Date();let y=now.getFullYear(),m=now.getMonth();
const $=i=>document.getElementById(i);
const IOSTAB=(/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1))&&!(navigator.standalone===true||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches));
const nsv=v=>{const b=document.getElementById("nosave");if(b)b.hidden=!v};
const save=()=>{try{localStorage.setItem(K,JSON.stringify(db));nsv(false);return true}catch(e){nsv(true);return false}};
const key=()=>y+"-"+(m+1);
const cur=()=>db.months[key()]||(db.months[key()]={});
const pad=n=>String(n).padStart(2,"0");
const dl=d=>d+" "+I18N[ui].mo[m].slice(0,3).toLowerCase()+", "+I18N[ui].wdn[new Date(y,m,d).getDay()]+(isHol(d)?" · "+t("hol"):"");
const fmt=(n,l)=>{const en=(l||ui)==="en",[i,f]=(Math.round(n*100)/100).toString().split(".");return i.replace(/\B(?=(\d{3})+(?!\d))/g,en?",":(l||ui)==="es"?".":"\u00a0")+(f?(en?".":",")+f:"")};
function avgRate(){
  const c=cur();let p=0,h=0;
  for(const k in c){const e=c[k];if(e.off||e.sick||e.vac||!(e.h>0))continue;p+=pay(+k,e);h+=e.h}
  return h>0?p/h:db.rate;
}
const PRESETS={typ:{t1:8,p1:50,t2:10,p2:100,we:100,sat:0},kp:{t1:8,p1:50,t2:24,p2:100,we:100,sat:0}};
const PR=()=>Object.assign({},PRESETS.typ,db.pr||{});
const isHol=d=>hols(y).has((m+1)+"-"+d);
function pay(d,e){
  const h=e.h;if(e.off||!(h>0))return 0;
  const r=db.rate;if(e.sick)return h*avgRate()*(db.sp==null?80:db.sp)/100;if(e.vac)return db.prem?h*avgRate():0;if(!db.prem&&!db.ot)return h*r;
  const P=PR(),w=new Date(y,m,d).getDay();
  if(db.prem&&(w===0||isHol(d)||(P.sat&&w===6)))return h*r*(1+P.we/100);
  const t1=Math.max(0,P.t1),t2=Math.max(t1,P.t2);
  return Math.min(h,t1)*r+Math.min(Math.max(h-t1,0),t2-t1)*r*(1+P.p1/100)+Math.max(h-t2,0)*r*(1+P.p2/100);
}
let tUser=false; // true, если «С/До» заданы пользователем, а не подставлены из смены по умолчанию
const BRK=()=>Math.max(0,+db.brk||0);
const durH=(s,e)=>durMin(s,e,BRK())/60;
function calc(){const s=$("s").value,e=$("e").value;if(s&&e)$("h").value=durH(s,e)}
function render(){
  $("ratehint").hidden=!(db.rate<=0&&entryCount()>0);
  applyHide();
  $("mt").textContent=I18N[ui].mo[m]+" "+y;
  $("rate").value=db.rate;
  $("prem").checked=!!db.prem;$("ot").checked=!!db.ot;$("otbox").hidden=!!db.prem;
  renderPrem();
  if(document.activeElement!==$("sp"))$("sp").value=db.sp==null?80:db.sp;  const c=cur(),days=Object.keys(c).map(Number).sort((a,b)=>a-b),u=t("u");
  let th=0,sh=0,sn=0,spay=0,vh=0,vn=0,vpay=0;
  days.forEach(d=>{const e=c[d];if(e.sick){sn++;sh+=e.h;spay+=pay(d,e)}else if(e.vac){vn++;vh+=e.h;vpay+=pay(d,e)}else th+=e.h});
  const wd=days.filter(d=>!c[d].off&&!c[d].sick&&!c[d].vac).length;
  $("sd").textContent=wd;$("sdl").textContent=dayWord(wd);$("sh").textContent=fmt(th);
  $("sa").textContent=wd?fmt(th/wd):0;
  let tp=0;days.forEach(d=>tp+=pay(d,c[d]));
  $("sm").textContent=fmt(tp)+" zł";
  const pm=m?m-1:11,py=m?y:y-1,P=stats(py,pm),ch=th;
  const sg=v=>(v>0?"+":v<0?"−":"±")+fmt(Math.abs(v));
  const cmp=(P.n&&days.length)?t("cmp",{mo:I18N[ui].mo[pm].toLowerCase(),h:sg(ch-P.h),p:sg(tp-P.p)}):"";
  $("sk").textContent=[sn?t("sick_line",{n:sn,h:fmt(sh),p:fmt(spay)}):"",vn?t("vac_line",{n:vn,h:fmt(vh),p:fmt(vpay)}):"",cmp].filter(Boolean).join("\n");
  if(document.activeElement!==$("brk"))$("brk").value=BRK();
  renderYear();renderBkr();
  $("premhint").textContent=db.prem?t("premOn",{x:fmt(tp-spay-vpay-th*db.rate)}):db.ot?t("otOn",{x:fmt(tp-spay-th*db.rate)}):t("premOff");
  drawCal(c);
  const L=$("list");$("lsum").textContent=t("list_t")+" ("+days.length+")";
  if(!days.length){L.innerHTML='<div class="empty">'+t("empty")+'</div>';return}
  L.innerHTML="";
  days.forEach(d=>{
    const x=c[d],el=document.createElement("div");el.className="item"+(x.sick?" k":x.vac?" v":x.off?" o":"");
    const info=document.createElement("div");
    info.innerHTML=x.off?"<b>"+dl(d)+"</b> — <span class=\"off\">"+t("li_off")+"</span>":x.sick?"<b>"+dl(d)+"</b> — <span class=\"off\">"+t("li_sick")+"</span><br><small>"+fmt(x.h)+" "+u+" · "+"<span class=\"mny\">"+fmt(pay(d,x))+" zł</span></small>":x.vac?"<b>"+dl(d)+"</b> — <span class=\"off\">"+t("li_vac")+"</span><br><small>"+fmt(x.h)+" "+u+" · "+"<span class=\"mny\">"+fmt(pay(d,x))+" zł</span></small>":"<b>"+dl(d)+"</b> — "+fmt(x.h)+" "+u+"<br><small>"+"<span class=\"mny\">"+fmt(pay(d,x))+" zł</span></small>";
    info.onclick=()=>{selectDay(d,true);$("ed").scrollIntoView({behavior:"smooth",block:"center"})};
    const b=document.createElement("button");b.className="x";b.textContent="✕";b.setAttribute("aria-label",t("aria_del"));
    b.onclick=()=>{delete c[d];save();render()};
    el.append(info,b);L.append(el);
  });
}
function dayWord(n){const a=Math.abs(n)%100,b=a%10;
  if(ui==="en"||ui==="es")return t(n===1?"sd1":"sd");
  if(ui==="pl")return t(n===1?"sd1":"sd");
  if(b===1&&a!==11)return t("sd1");
  if(b>=2&&b<=4&&(a<12||a>14))return t("sd2");
  return t("sd")}
function applyLang(){
  $("prev").setAttribute("aria-label",t("aria_prev"));$("next").setAttribute("aria-label",t("aria_next"));$("clr").setAttribute("aria-label",t("aria_del"));
  if($("pdfmsg").querySelector("a"))$("pdfmsg").textContent="";
  document.documentElement.lang=ui;
  document.title=t("title")+TITLE_SUFFIX;
  document.querySelectorAll("[data-i]").forEach(el=>{el.textContent=t(el.dataset.i)});
  document.querySelectorAll("[data-ph]").forEach(el=>{el.placeholder=t(el.dataset.ph)});
  document.querySelectorAll("#lang button").forEach(b=>b.classList.toggle("on",b.dataset.l===ui));
  if(!db.lang)$("rl").value=ui;
  render();
}
const flash=(id,k)=>{$(id).textContent=t(k);setTimeout(()=>{$(id).textContent=t($(id).dataset.i)},1800)};
document.querySelectorAll("#lang button").forEach(b=>{b.onclick=()=>{ui=b.dataset.l;db.ui=ui;save();applyLang()}});
$("s").oninput=()=>{tUser=true;calc()};$("e").oninput=()=>{tUser=true;calc()};
const dim=()=>new Date(y,m+1,0).getDate();
const nextDay=d=>Math.min(d+1,dim());
function selectDay(d,load){$("ed").open=true;$("d").value=d;const x=cur()[d];if(load&&x&&!x.off){$("s").value=x.s||"";$("e").value=x.e||"";$("h").value=x.h;tUser=!!(x.s&&x.e)}render()}
const err=k=>{const m=$("addmsg");m.textContent=t(k);clearTimeout(err.t);err.t=setTimeout(()=>{m.textContent=""},2500)};
function commit(o){const d=parseInt($("d").value);if(!(d>=1&&d<=dim())){err("err_day");return}cur()[d]=o;save();selectDay(nextDay(d));syncShift()}
let qt=0;
function quick(s,e,h){const n=Date.now();if(n-qt<500)return;qt=n;$("s").value=s;$("e").value=e;$("h").value=h;commit({h:h,s:s,e:e})}

$("clr").onclick=()=>{const d=parseInt($("d").value);if(cur()[d]){delete cur()[d];save();render()}};
$("d").oninput=()=>render();
function drawCal(c){
  const u=t("u"),el=$("cal"),sel=parseInt($("d").value),first=(new Date(y,m,1).getDay()+6)%7,n=dim();
  const td=(now.getFullYear()===y&&now.getMonth()===m)?now.getDate():0;
  el.innerHTML="";
  [1,2,3,4,5,6,0].forEach(w=>{const h=document.createElement("div");h.className="wh"+(w===0||w===6?" we":"");h.textContent=I18N[ui].wdn[w];el.append(h)});
  for(let i=0;i<first;i++)el.append(document.createElement("div"));
  for(let d=1;d<=n;d++){
    const x=c[d],w=new Date(y,m,d).getDay(),b=document.createElement("button");
    let cls="cd",sm="";
    if(x){if(x.off){cls+=" o";sm=t("cs_off")}else if(x.sick){cls+=" k";sm=t("cs_sick")}else if(x.vac){cls+=" v";sm=t("cs_vac")}else{cls+=" w";sm=fmt(x.h)}}
    else if(w===0||w===6)cls+=" we";
    if(isHol(d))cls+=" hd";
    if(d===td)cls+=" td";if(d===sel)cls+=" sel";
    b.className=cls;b.innerHTML=d+(sm?"<small>"+sm+"</small>":"");
    b.onclick=()=>selectDay(d,true);el.append(b);
  }
  $("sel").textContent=sel>=1&&sel<=n?dl(sel):"";
  $("clr").parentNode.style.display=c[sel]?"":"none";
  renderChips();
  $("setv").textContent=fmt(db.rate)+" zł/"+u+" · "+(db.prem?"umowa o pracę":"umowa zlecenie"+(db.ot?" + nadg.":""));
}
let tx=null;const cc=$("calcard");
cc.addEventListener("touchstart",e=>{tx=e.touches[0].clientX},{passive:true});
cc.addEventListener("touchend",e=>{if(tx==null)return;const dx=e.changedTouches[0].clientX-tx;tx=null;if(Math.abs(dx)>70)(dx<0?$("next"):$("prev")).click()},{passive:true});
const hv=()=>{const v=parseFloat($("h").value);return v>0&&v<=24?v:8};
$("add").onclick=()=>{const h=parseFloat($("h").value);if(!(h>0&&h<=24)){err("err_hours");$("h").setAttribute("aria-invalid","true");return}$("h").removeAttribute("aria-invalid");const fs=$("s").value,fe=$("e").value,match=fs&&fe&&(tUser||Math.abs(durH(fs,fe)-h)<0.01);
  commit({h:h,s:match?fs:"",e:match?fe:""})};
$("h").oninput=()=>{const v=parseFloat($("h").value),a=$("s").value,b=$("e").value;if(a&&b&&!tUser&&Math.abs(durH(a,b)-v)>=0.01){$("s").value="";$("e").value=""}};
$("off").onclick=()=>commit({h:0,s:"",e:"",off:1});
$("prem").onchange=()=>{db.prem=$("prem").checked;save();render()};
$("ot").onchange=()=>{db.ot=$("ot").checked?1:0;if(db.ot&&!db.pr){db.prp="typ";db.pr=Object.assign({},PRESETS.typ)}save();render()};
$("sick").onclick=()=>commit({h:hv(),s:"",e:"",sick:1});
$("sp").oninput=()=>{const v=parseFloat($("sp").value);if(v>=0&&v<=100){db.sp=v;save();render()}};
$("vac").onclick=()=>commit({h:hv(),s:"",e:"",vac:1});$("rate").oninput=()=>{const v=parseFloat($("rate").value);if(v>=0&&v<=100000){db.rate=v;save();render();}};
const EYE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 12S5.5 4.5 12 4.5 22.5 12 22.5 12 18.5 19.5 12 19.5 1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3.2"/></svg>',EYE_OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5a9.6 9.6 0 0 1 1.4-.1c6.5 0 10.5 7.1 10.5 7.1a17 17 0 0 1-3.2 3.9M6.6 6.7A17 17 0 0 0 1.5 12S5.5 19.5 12 19.5c1.7 0 3.2-.5 4.5-1.2"/><path d="M9.9 9.9a3.2 3.2 0 0 0 4.2 4.2"/></svg>';
function applyHide(){document.body.classList.toggle("hide",!!db.hide);$("eye").innerHTML=db.hide?EYE_OFF:EYE}
function toggleHide(){db.hide=db.hide?0:1;save();applyHide()}
$("eye").onclick=toggleHide;$("sm").parentNode.onclick=toggleHide;
$("mt").onclick=()=>{const n=new Date();y=n.getFullYear();m=n.getMonth();$("d").value=n.getDate();render()};
$("prev").onclick=()=>{m--;if(m<0){m=11;y--}$("d").value=Math.min(parseInt($("d").value)||1,dim());render()};
$("next").onclick=()=>{m++;if(m>11){m=0;y++}$("d").value=Math.min(parseInt($("d").value)||1,dim());render()};


const DEF_SH=[{s:"07:00",e:"15:00"},{s:"07:00",e:"17:00"}];
const SH=()=>Array.isArray(db.shifts)?db.shifts.filter(validShift).slice(0,4):DEF_SH;
const shH=x=>(!x.s||!x.e)?0:durH(x.s,x.e);
const shTxt=v=>v.replace(/^0(\d)/,"$1");
function renderChips(){
  const el=$("chips"),u=t("u");el.innerHTML="";
  SH().filter(x=>shH(x)>0).forEach(x=>{const b=document.createElement("button"),h=shH(x);
    b.textContent=shTxt(x.s)+"–"+shTxt(x.e);const sm=document.createElement("small");sm.textContent=fmt(h)+" "+u;b.append(document.createElement("br"),sm);
    b.onclick=()=>quick(x.s,x.e,h);el.append(b)});
  el.style.display=el.children.length?"":"none";
}
function syncShift(){const x=SH()[0];tUser=false;if(x&&shH(x)>0){$("s").value=x.s;$("e").value=x.e;$("h").value=shH(x)}}
function renderShifts(){
  const L=$("shl");if(L.contains(document.activeElement))return;L.innerHTML="";
  SH().forEach((x,i)=>{const r=document.createElement("div");r.className="shr";
    const a=document.createElement("input"),b=document.createElement("input"),x2=document.createElement("button");
    a.type=b.type="time";a.value=x.s;b.value=x.e;x2.className="x";x2.textContent="✕";x2.setAttribute("aria-label",t("aria_del"));
    const upd=()=>{const S=SH().slice();S[i]={s:a.value,e:b.value};db.shifts=S;save();renderChips();if(i===0)syncShift()};
    a.onchange=upd;b.onchange=upd;
    x2.onclick=()=>{const S=SH().slice();S.splice(i,1);db.shifts=S;save();renderShifts();renderChips()};
    r.append(a,b,x2);L.append(r)});
  $("shadd").style.display=SH().length>=4?"none":"";
}
$("shadd").onclick=()=>{const S=SH().slice();if(S.length>=4)return;S.push({s:"08:00",e:"16:00"});db.shifts=S;save();renderShifts();renderChips()};
const PF=["t1","p1","t2","p2","we"];
function renderPrem(){
  $("prbox").hidden=!(db.prem||db.ot);$("wbox").hidden=!db.prem;const P=PR();
  $("prs").value=db.prp||"typ";
  PF.forEach(k=>{const el=$("p"+k);if(document.activeElement!==el)el.value=(k==="t2"&&P.t2>=24)?"":P[k]});
  $("psat").checked=!!P.sat;
}
$("prs").onchange=()=>{const v=$("prs").value;db.prp=v;if(PRESETS[v])db.pr=Object.assign({},PRESETS[v]);save();render()};
PF.forEach(k=>{$("p"+k).oninput=()=>{const raw=$("p"+k).value,v=parseFloat(raw);if((!(v>=0)||v>100000)&&!(k==="t2"&&raw===""))return;
  db.pr=Object.assign(PR(),{[k]:(k==="t2"&&raw==="")?24:v});db.prp="own";save();render()}});
$("psat").onchange=()=>{db.pr=Object.assign(PR(),{sat:$("psat").checked?1:0});db.prp="own";save();render()};
async function saveFile(blob,fn){
  const file=new File([blob],fn,{type:blob.type});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:fn});return true}}
  catch(e){if(e&&e.name==="AbortError")return false}
  const u=URL.createObjectURL(blob),an=document.createElement("a");an.href=u;an.download=fn;document.body.append(an);an.click();an.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
  return true;
}
$("bks").onclick=async()=>{const d=new Date();
  const ok=await saveFile(new Blob([JSON.stringify(db)],{type:"application/json"}),"godziny-kopia-"+d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+".json");
  if(ok){db.bkAt=Date.now();save();renderBkr()}};
$("bkl").onclick=()=>$("bkf").click();
$("bkf").onchange=async()=>{const f=$("bkf").files[0];$("bkf").value="";if(!f)return;
  if(f.size>5*1024*1024){flash("bkmsg","bk_bad");return}
  let o=null,raw=null;try{raw=JSON.parse(await f.text());o=sanitize(raw)}catch(e){}
  if(!o){flash("bkmsg","bk_bad");return}
  const cnt=x=>{let n=0;for(const k in x.months)if(x.months[k]&&typeof x.months[k]==="object")n+=Object.keys(x.months[k]).length;return n};
  const a=cnt(db),b=cnt(o),drop=Math.max(0,cnt(raw)-b);
  if(!confirm(t("bk_confirm")+"\n\n"+t("bk_cnt",{a:a,b:b})+(b===0&&a>0?"\n"+t("bk_empty"):"")+(drop?"\n"+t("bk_drop",{x:drop}):"")))return;
  try{localStorage.setItem(K+"-prev",JSON.stringify(db))}catch(e){}
  const prev=db;db=o;if(!save()){db=prev;flash("bkmsg","bk_quota");return}if(Object.hasOwn(I18N,db.ui))ui=db.ui;
  $("rn").value=db.name||"";$("rl").value=db.lang||ui;renderShifts();applyLang();flash("bkmsg","bk_ok")};

function stats(Y,M){
  const c=db.months[Y+"-"+(M+1)];let h=0,p=0,n=0;
  if(!c||!Object.keys(c).length)return{h,p,n};
  const oy=y,om=m;y=Y;m=M;
  try{for(const k in c){const e=c[k];if(e.off)continue;n++;if(!e.sick&&!e.vac)h+=e.h||0;p+=pay(+k,e)}}finally{y=oy;m=om}
  return{h,p,n};
}
function renderYear(){
  const L=$("ylist");L.innerHTML="";let H=0,P=0,any=0;const u=t("u");
  for(let M=0;M<12;M++){const S=stats(y,M);if(!S.n)continue;any++;H+=S.h;P+=S.p;
    const r=document.createElement("div");r.className="yr";
    r.innerHTML="<span>"+I18N[ui].mo[M]+"</span><span>"+fmt(S.h)+" "+u+" · <span class=\"mny\">"+fmt(S.p)+" zł</span></span>";
    r.onclick=()=>{m=M;$("d").value=Math.min(parseInt($("d").value)||1,dim());render();window.scrollTo({top:0,behavior:"smooth"})};L.append(r)}
  $("ysum").textContent=t("yr_t",{y:y});
  if(!any){L.innerHTML='<div class="empty">'+t("empty")+'</div>';return}
  const r=document.createElement("div");r.className="yr";
  r.innerHTML="<span>"+t("total")+"</span><span>"+fmt(H)+" "+u+" · <span class=\"mny\">"+fmt(P)+" zł</span></span>";L.append(r);
}
const DAY=864e5;
function entryCount(){let n=0;for(const k in db.months)n+=Object.keys(db.months[k]).length;return n}
function renderBkr(){
  const T=Date.now(),need=entryCount()>=(IOSTAB?1:8)&&(!db.bkAt||T-db.bkAt>30*DAY)&&!(db.bkSn>T);
  $("bkr").hidden=!need;
}
$("bkrs").onclick=()=>$("bks").click();
$("bkrl").onclick=()=>{db.bkSn=Date.now()+7*DAY;save();renderBkr()};
$("brk").oninput=()=>{const v=parseFloat($("brk").value);if(v>=0&&v<=600){db.brk=v;save();calc();renderChips()}};

let ob=0;
function onbDraw(){
  const I=$("onbin"),N=4,dots='<div class="dots">'+Array.from({length:N},(_,i)=>'<i class="'+(i===ob?"on":"")+'"></i>').join("")+'</div>';
  const top='<div class="top"><button id="obb"'+(ob?"":' style="visibility:hidden"')+'>'+t("ob_back")+'</button><button id="obs">'+t("ob_skip")+'</button></div>';
  let h="";
  if(ob===0)h='<img src="icon-180.png" alt="" width="72" height="72" style="border-radius:16px;margin-top:16px"><h2 style="margin-top:4px">'+t("ob1_t")+'</h2><p>'+t("ob1_p")+'</p><label style="margin-top:10px">'+t("ob_lang")+'</label><div class="lng">'+["pl","ru","uk","be","en","es"].map(l=>'<button data-l="'+l+'" class="'+(l===ui?"on":"")+'">'+({pl:"Polski",ru:"Русский",uk:"Українська",be:"Беларуская",en:"English",es:"Español"})[l]+'</button>').join("")+'</div><button class="p" id="obn">'+t("ob_next")+'</button>';
  if(ob===1)h='<h2>'+t("ob2_t")+'</h2><button class="opt'+(db.prem?"":" on")+'" data-p="0"><b>Umowa zlecenie</b><small>'+t("ob2_ad")+'</small></button><button class="opt'+(db.prem?" on":"")+'" data-p="1"><b>Umowa o pracę</b><small>'+t("ob2_bd")+'</small></button>';
  if(ob===2)h='<h2>'+t("ob3_t")+'</h2><p>'+t("ob3_p")+'</p><div class="rate"><input id="obr" type="number" inputmode="decimal" step="0.5" placeholder="31" style="width:100%;font-size:24px;height:56px" value="'+(db.rate>0?db.rate:"")+'"><span style="font-size:20px">zł</span></div><p class="ph">'+t("disc")+'</p><button class="p" id="obn">'+t("ob_next")+'</button>';
  if(ob===3){const x=SH()[0]||DEF_SH[0];
    h='<h2>'+t("ob4_t")+'</h2><p>'+t("ob4_p")+'</p><div class="row" style="margin:0"><div><label>'+t("lbl_from")+'</label><input id="obf" type="time" value="'+x.s+'"></div><div><label>'+t("lbl_to")+'</label><input id="obt" type="time" value="'+x.e+'"></div></div><div class="rate"><label style="margin:0">'+t("brk")+'</label><input id="obk" type="number" inputmode="numeric" step="5" min="0" value="'+BRK()+'"></div><p id="obh"></p><p class="ph">'+t("inst")+'</p><button class="p" id="obn">'+t("ob_done")+'</button>'}
  I.innerHTML=top+h+dots;
  $("obs").onclick=onbEnd;
  if(ob)$("obb").onclick=()=>{ob--;onbDraw()};
  I.querySelectorAll(".lng button").forEach(b=>b.onclick=()=>{ui=b.dataset.l;db.ui=ui;save();onbDraw()});
  I.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{db.prem=b.dataset.p==="1"?1:0;if(db.prem&&!db.pr){db.prp="typ";db.pr=Object.assign({},PRESETS.typ)}save();ob++;onbDraw()});
  if(ob===2){const r=$("obr");setTimeout(()=>r.focus(),50);r.oninput=()=>{const v=parseFloat(r.value);if(v>=0){db.rate=v;save()}}}
  if(ob===3){const f=$("obf"),e=$("obt"),k=$("obk");
    const upd=()=>{const v=parseFloat(k.value);db.brk=v>=0&&v<600?v:0;if(f.value&&e.value)db.shifts=[{s:f.value,e:e.value}];save();
      $("obh").textContent=f.value&&e.value?t("ob4_h",{h:fmt(durH(f.value,e.value))}):""};
    f.onchange=e.onchange=upd;k.oninput=upd;upd()}
  const n=$("obn");if(n)n.onclick=()=>{if(ob<N-1){ob++;onbDraw()}else onbEnd()};
}
function onbEnd(){db.onb=1;save();syncShift();$("ed").open=true;$("onb").hidden=true;document.body.style.overflow="";renderShifts();applyLang()}
function onbStart(){ob=0;$("onb").hidden=false;document.body.style.overflow="hidden";onbDraw()}
$("rn").value=db.name||"";$("rl").value=db.lang||ui;
$("rn").oninput=()=>{db.name=$("rn").value;save()};
$("rl").onchange=()=>{db.lang=$("rl").value;save()};
$("pdf").onclick=async()=>{
  const rl=$("rl").value,L=I18N[rl],c=cur(),days=Object.keys(c).map(Number).filter(d=>!c[d].off).sort((a,b)=>a-b),msg=$("pdfmsg");
  if(!days.length){msg.textContent=t("pdf_empty");return}
  if(!window.jspdf){msg.textContent=t("pdf_nolib");return}
  msg.textContent=t("pdf_busy");
  const S=3,pages=[];let cv,x;
  const F=(sz,b)=>{x.font=(b?"600 ":"400 ")+sz*S+"px -apple-system,Helvetica,Arial,sans-serif"};
  const T=(s,px,py,al)=>{x.textAlign=al||"left";x.fillText(s,px*S,py*S)};
  const LN=(py,col)=>{x.fillStyle=col;x.fillRect(40*S,py*S,515*S,S)};
  const head=hy=>{F(11,1);x.fillStyle="#000";
    T(t("p_date",null,rl),40,hy);T(t("p_day",null,rl),140,hy);T(t("p_from",null,rl),230,hy);T(t("p_to",null,rl),300,hy);T(t("p_hours",null,rl),555,hy,"right");
    LN(hy+6,"#999");F(11);return hy+26};
  const newPage=(first,bare)=>{cv=document.createElement("canvas");cv.width=595*S;cv.height=842*S;x=cv.getContext("2d");pages.push(cv);
    x.fillStyle="#fff";x.fillRect(0,0,cv.width,cv.height);
    if(first){x.fillStyle="#000";F(20,1);T(t("p_title",null,rl),40,60);
      F(12);x.fillStyle="#444";T(t("p_per",null,rl)+": "+L.mo[m]+" "+y,40,86);
      const nm=$("rn").value.trim();if(nm)T(t("p_nm",null,rl)+": "+nm,40,104);
      return head(140)}
    return bare?60:head(60)};
  const sc=days.filter(d=>c[d].sick).length,vcn=days.filter(d=>c[d].vac).length,need=16+40+(sc?20:0)+(vcn?20:0);
  let sim=140+26,brk=-1;
  days.forEach(()=>{if(sim>790)sim=60+26;sim+=20});
  if(sim+need>800&&days.length>3)brk=days.length-3;
  let py=newPage(true);
  let th=0,wk=0,sk=0,skh=0,vc=0,vch=0;
  days.forEach((d,di)=>{
    if(py>790||di===brk)py=newPage(false);
    const e=c[d];
    if(e.vac||e.sick){x.fillStyle=e.sick?"#fde2e2":"#dbeafe";x.fillRect(40*S,(py-14)*S,515*S,19*S)}
    x.fillStyle="#000";
    T(pad(d)+"."+pad(m+1)+"."+y,40,py);
    T(L.wdn[new Date(y,m,d).getDay()],140,py);
    if(e.vac){F(11,1);x.fillStyle="#1e40af";T(t("p_vac",null,rl),230,py);F(11);x.fillStyle="#000";T(fmt(e.h,rl),555,py,"right");vc++;vch+=e.h}
    else if(e.sick){F(11,1);x.fillStyle="#b91c1c";T(t("p_sick",null,rl),230,py);F(11);x.fillStyle="#000";T(fmt(e.h,rl),555,py,"right");sk++;skh+=e.h}
    else{T(e.s||"",230,py);T(e.e||"",300,py);T(fmt(e.h,rl),555,py,"right");th+=e.h;wk++}
    LN(py+6,"#e5e5e5");py+=20;
  });
  if(py+need>800)py=newPage(false,true);
  const fy=py+16;
  F(12,1);x.fillStyle="#000";T(t("p_wd",null,rl)+": "+wk,40,fy);T(t("p_th",null,rl)+": "+fmt(th,rl),40,fy+20);let ly=fy+40;
  if(sk){T(t("p_skd",null,rl)+": "+sk+" ("+fmt(skh,rl)+" "+t("u",null,rl)+")",40,ly);ly+=20}
  if(vc)T(t("p_vacd",null,rl)+": "+vc+" ("+fmt(vch,rl)+" "+t("u",null,rl)+")",40,ly);
  const pdf=new window.jspdf.jsPDF({unit:"pt",format:"a4"});
  pages.forEach((p,n)=>{if(n)pdf.addPage();pdf.addImage(p.toDataURL("image/jpeg",0.92),"JPEG",0,0,595.28,841.89)});
  const blob=pdf.output("blob"),fn="hours-"+y+"-"+pad(m+1)+".pdf";
  const file=new File([blob],fn,{type:"application/pdf"});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:fn});msg.textContent="";return}}
  catch(e){if(e&&e.name==="AbortError"){msg.textContent="";return}}
  const u=URL.createObjectURL(blob),an=document.createElement("a");an.href=u;an.download=fn;document.body.append(an);an.click();an.remove();
  msg.textContent="";const l=document.createElement("a");l.href=u;l.target="_blank";l.rel="noopener";l.textContent=t("open_pdf");l.style.color="var(--ac)";msg.append(l);
};
$("d").value=now.getDate();syncShift();calc();renderShifts();applyLang();
$("iosw").hidden=!IOSTAB;
try{localStorage.setItem(K+"-probe","1");localStorage.removeItem(K+"-probe")}catch(e){nsv(true)}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
if(!db.onb){if(entryCount()||db.rate>0){db.onb=1;save()}else onbStart()}
if(loadFailed){const b=document.createElement("div");b.className="card";b.style.cssText="color:var(--mut);font-size:14px";b.textContent=t("bad_data");document.body.prepend(b)}
$("ratehint").onclick=()=>{$("set").open=true;$("rate").focus()};
$("ratehint").onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();$("ratehint").click()}};
try{if(localStorage.getItem(K+"-ed")==="1")$("ed").open=true}catch(e){}
$("ed").addEventListener("toggle",()=>{try{localStorage.setItem(K+"-ed",$("ed").open?"1":"0")}catch(e){}});

addEventListener("storage",e=>{if(e.key!==K||e.storageArea!==localStorage||!e.newValue)return;
  try{const c=sanitize(JSON.parse(e.newValue));if(!c)return;db=c;if(Object.hasOwn(I18N,db.ui))ui=db.ui;$("rn").value=db.name||"";$("rl").value=db.lang||ui;renderShifts();applyLang()}catch(x){}});
