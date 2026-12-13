// Хранилище: загрузка, проверка и очистка данных. Всё, что приходит из localStorage
// или из файла копии, считается недоверенным и проходит через sanitize().
const K="__STORAGE_KEY__";
const HHMM=/^([01]\d|2[0-3]):[0-5]\d$/;
const validShift=x=>!!x&&typeof x==="object"&&HHMM.test(x.s)&&HHMM.test(x.e);
const MONTH_KEY=/^\d{4}-(1[0-2]|[1-9])$/;
const DAY_KEY=/^([1-9]|[12]\d|3[01])$/;
const PRESET_IDS=["typ","kp","own"];
const num=(v,lo,hi)=>typeof v==="number"&&Number.isFinite(v)&&v>=lo&&v<=hi;
const flag=v=>v?1:0;

function sanitizeEntry(e){
  if(!e||typeof e!=="object"||Array.isArray(e))return null;
  const o={};
  if(num(e.h,0,24))o.h=e.h;else if(!(e.off||e.sick||e.vac))return null;else o.h=0;
  if(typeof e.s==="string"&&HHMM.test(e.s))o.s=e.s;
  if(typeof e.e==="string"&&HHMM.test(e.e))o.e=e.e;
  if(e.off)o.off=1;if(e.sick)o.sick=1;if(e.vac)o.vac=1;
  return o;
}

// Возвращает чистую копию данных или null, если это не данные приложения.
function sanitize(raw){
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
  if(!raw.months||typeof raw.months!=="object"||Array.isArray(raw.months))return null;
  const db={rate:num(raw.rate,0,100000)?raw.rate:0,months:{}};
  for(const mk of Object.keys(raw.months)){
    if(!MONTH_KEY.test(mk))continue;
    const src=raw.months[mk];if(!src||typeof src!=="object"||Array.isArray(src))continue;
    const out={};
    for(const dk of Object.keys(src)){
      if(!DAY_KEY.test(dk))continue;
      const e=sanitizeEntry(src[dk]);if(e)out[dk]=e;
    }
    db.months[mk]=out;
  }
  if(typeof raw.ui==="string"&&Object.hasOwn(I18N,raw.ui))db.ui=raw.ui;
  if(typeof raw.lang==="string"&&Object.hasOwn(I18N,raw.lang))db.lang=raw.lang;
  if(typeof raw.name==="string")db.name=raw.name.slice(0,100);
  if("prem"in raw)db.prem=flag(raw.prem);
  if("ot"in raw)db.ot=flag(raw.ot);
  if("hide"in raw)db.hide=flag(raw.hide);
  if("onb"in raw)db.onb=flag(raw.onb);
  if(num(raw.sp,0,100))db.sp=raw.sp;
  if(num(raw.brk,0,600))db.brk=raw.brk;
  if(num(raw.bkAt,0,8.64e15))db.bkAt=raw.bkAt;
  if(num(raw.bkSn,0,8.64e15))db.bkSn=raw.bkSn;
  if(typeof raw.prp==="string"&&PRESET_IDS.includes(raw.prp))db.prp=raw.prp;
  if(raw.pr&&typeof raw.pr==="object"&&!Array.isArray(raw.pr)){
    const p={};for(const k of ["t1","p1","t2","p2","we"])if(num(raw.pr[k],0,100000))p[k]=raw.pr[k];
    if("sat"in raw.pr)p.sat=flag(raw.pr.sat);
    db.pr=p;
  }
  if(Array.isArray(raw.shifts))db.shifts=raw.shifts.filter(validShift).slice(0,4).map(x=>({s:x.s,e:x.e}));
  return db;
}

let db={rate:0,months:{}},loadFailed=false;
try{
  const r=localStorage.getItem(K);
  if(r){const c=sanitize(JSON.parse(r));if(c)db=c;else loadFailed=true}
}catch(e){loadFailed=true}
if(loadFailed){try{const r=localStorage.getItem(K);
  if(r){const ks=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(K+"-broken"))ks.push(k)}
    if(!ks.some(k=>localStorage.getItem(k)===r)){if(ks.length>=3)localStorage.removeItem(ks.sort()[0]);localStorage.setItem(K+"-broken-"+Date.now(),r)}}}catch(e){}}
const detect=()=>{const n=((navigator.languages&&navigator.languages[0])||navigator.language||"en").toLowerCase();const c=n.slice(0,2);return ["ru","uk","be","en","es"].includes(c)?c:"pl"};
let ui=Object.hasOwn(I18N,db.ui)?db.ui:detect();
