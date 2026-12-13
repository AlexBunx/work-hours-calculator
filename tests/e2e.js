// E2E в Chromium (Playwright). Запуск: node build.js && node tests/e2e.js
const {chromium}=require("playwright"),http=require("http"),fs=require("fs"),path=require("path"),assert=require("assert");
const root=path.join(__dirname,"..");
const types={".html":"text/html",".js":"text/javascript",".png":"image/png",".webmanifest":"application/json",".svg":"image/svg+xml",".jpg":"image/jpeg",".txt":"text/plain"};
const srv=http.createServer((q,r)=>{let p=path.join(root,decodeURIComponent(q.url.split("?")[0]));if(p.endsWith(path.sep))p+="index.html";
  fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{"content-type":types[path.extname(p)]||"application/octet-stream"});r.end(d)})});
const K="hours-demo-v1";
const good={rate:31,months:{"2026-12":{"1":{h:8,s:"07:00",e:"15:00"}}},onb:1};
(async()=>{
  await new Promise(r=>srv.listen(0,r));const base="http://127.0.0.1:"+srv.address().port+"/";
  const br=await chromium.launch();let fails=0;
  const check=(n,ok)=>{console.log((ok?"PASS ":"FAIL ")+n);if(!ok)fails++};
  async function page(stored){
    const ctx=await br.newContext({acceptDownloads:true}),p=await ctx.newPage(),errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    p.on("console",m=>{if(m.type()==="error")errs.push("console: "+m.text())});
    await p.addInitScript(([k,s])=>{if(s!=null&&!sessionStorage.getItem("seeded")){localStorage.setItem(k,s);sessionStorage.setItem("seeded","1")}window.confirm=()=>true},[K,stored]);
    await p.goto(base);return {p,errs,ctx};
  }
  // 1. нормальный запуск, CSP не блокирует ничего своего
  {const {p,errs,ctx}=await page(JSON.stringify(good));
   check("нормальная загрузка без ошибок/CSP-нарушений",errs.length===0);if(errs.length)console.log(errs);
   check("jsPDF загружен локально",await p.evaluate(()=>!!(window.jspdf&&window.jspdf.jsPDF)));
   const ext=await p.evaluate(()=>performance.getEntriesByType("resource").map(r=>r.name).filter(n=>!n.startsWith(location.origin)));check("нет сторонних запросов "+JSON.stringify(ext),ext.length===0);await ctx.close()}
  // 2. F1: восстановление вредоносной копии
  {const {p,ctx}=await page(JSON.stringify(good));
   const evil={rate:1,months:{"2026-12":{}},onb:1,shifts:[{s:"07:00:<img src=x onerror=window.__pwn=1>",e:"15:00"}]};
   const evilPath=path.join(fs.mkdtempSync(path.join(require("os").tmpdir(),"hrs-")),"evil.json");fs.writeFileSync(evilPath,JSON.stringify(evil));
   await p.evaluate(()=>{const d=document.querySelector("#set");if(d)d.open=true});
   await p.setInputFiles("#bkf",evilPath);await p.waitForTimeout(500);
   check("F1: скрипт из копии не выполнен",!(await p.evaluate(()=>window.__pwn)));
   check("F1: в кнопках смен нет чужой разметки",(await p.evaluate(()=>document.querySelector("#chips").innerHTML)).indexOf("<img")===-1);
   await ctx.close()}
  // 3. F1b: атрибутная инъекция в онбординге
  {const bad={rate:0,months:{},shifts:[{s:'x" onfocus="window.__attr=1" autofocus="',e:"15:00"}]};
   const {p,ctx}=await page(JSON.stringify(bad));await p.waitForTimeout(300);
   check("F1b: onfocus не внедрён",!(await p.evaluate(()=>window.__attr))&&!(await p.evaluate(()=>document.body.innerHTML.includes("onfocus"))));await ctx.close()}
  // 4. F4: повреждённые данные
  for(const s of ['{"ui":"constructor","months":{}}',"null","[]",'{"months":null}']){
   const {p,errs,ctx}=await page(s);await p.waitForTimeout(200);
   const title=await p.evaluate(()=>document.title);
   check("F4 не ломается на "+s+" (ошибок "+errs.length+")",errs.length===0&&(await p.evaluate(()=>document.querySelectorAll("#chips,#cal,.card").length))>0);
   if(errs.length)console.log(errs);await ctx.close()}
  // 5. PDF строится с jsPDF 4.x
  {const {p,errs,ctx}=await page(JSON.stringify(good));
   await p.evaluate(()=>{const d=document.querySelector("#rp");if(d)d.open=true});
   const dl=p.waitForEvent("download",{timeout:8000}).catch(()=>null);
   await p.click("#pdf",{force:true});const d=await dl;
   let ok=false,size=0;if(d){const f=await d.path();size=fs.statSync(f).size;ok=fs.readFileSync(f).slice(0,4).toString()==="%PDF"}
   check("PDF создаётся (jsPDF 4.x), "+size+" байт",ok);if(errs.length)console.log(errs);await ctx.close()}
  // 6. info/ грузится, без сторонних скриптов
  {const ctx=await br.newContext(),p=await ctx.newPage();const errs=[];p.on("pageerror",e=>errs.push(e.message));p.on("console",m=>{if(m.type()==="error")errs.push(m.text())});
   await p.goto(base+"info/");check("info/ без ошибок",errs.length===0);if(errs.length)console.log(errs);
   check("info/ без GoatCounter",!(await p.content()).includes("goatcounter"));await ctx.close()}
  // 7. CSP: внедрённый обработчик события не выполняется
  {const {p,ctx}=await page(JSON.stringify(good));
   await p.evaluate(()=>{document.body.insertAdjacentHTML("beforeend",'<img src=x onerror="window.__inl=1">')});await p.waitForTimeout(300);
   check("CSP блокирует внедрённый обработчик",!(await p.evaluate(()=>window.__inl)));await ctx.close()}
  // 8. info: язык из localStorage не ломает страницу
  {const ctx=await br.newContext(),p=await ctx.newPage();await p.addInitScript(()=>localStorage.setItem("info-lang","constructor"));
   await p.goto(base+"info/");check("info: info-lang=constructor",(await p.evaluate(()=>document.querySelector("h1").textContent.length))>0);await ctx.close()}
  // 9. слишком большой файл копии отклоняется
  {const {p,ctx}=await page(JSON.stringify(good));
   await p.setInputFiles("#bkf",{name:"big.json",mimeType:"application/json",buffer:Buffer.alloc(6*1024*1024,32)});await p.waitForTimeout(300);
   check("большой файл копии отклонён",(await p.evaluate(()=>JSON.parse(localStorage.getItem("hours-demo-v1")).rate))===31);await ctx.close()}
  // 10. юзабилити
  {const {p,errs,ctx}=await page(JSON.stringify({rate:0,months:{"2026-12":{"1":{h:8,s:"07:00",e:"15:00"}}},onb:1}));
   await p.setViewportSize({width:390,height:844});
   check("U3: подсказка про ставку видна при ставке 0",await p.isVisible("#ratehint"));
   await p.click("#ratehint");check("U3: подсказка открывает настройки",await p.evaluate(()=>document.querySelector("#set").open&&document.activeElement.id==="rate"));
   await p.evaluate(()=>{document.querySelector("#ed").open=true});
   await p.fill("#d","40");await p.fill("#h","8");await p.click("#add");
   check("U4: сообщение о неверном дне",(await p.textContent("#addmsg")).length>0);
   await p.fill("#d","5");await p.fill("#h","30");await p.click("#add");
   check("U1/U4: 30 часов отклонены с сообщением",(await p.textContent("#addmsg")).length>0&&(await p.getAttribute("#h","aria-invalid"))==="true");
   check("U5: подписи связаны с полями",await p.evaluate(()=>[...document.querySelectorAll("label[for]")].every(l=>document.getElementById(l.htmlFor))));
   check("U5: aria-label у кнопок месяцев",(await p.getAttribute("#prev","aria-label")).length>0);
   const small=await p.evaluate(()=>[...document.querySelectorAll(".lang button,#ed>summary,#set>summary")].filter(b=>b.offsetParent).map(b=>{const r=b.getBoundingClientRect();return[b.textContent.slice(0,8),Math.round(r.width),Math.round(r.height)]}).filter(x=>x[2]<44||x[1]<44));
   check("U7: зоны нажатия >=44 px "+JSON.stringify(small),small.length===0);
   check("нет ошибок",errs.length===0);await ctx.close()}
  {const {p,ctx}=await page(null);await p.setViewportSize({width:390,height:844});
   await p.waitForSelector("#onb:not([hidden])");
   for(let i=0;i<3;i++){await p.click("#onbin .p, #onbin button.p",{timeout:2000}).catch(()=>{});}
   await p.evaluate(()=>onbEnd());
   check("U2: после онбординга открыта «Запись дня»",await p.evaluate(()=>document.querySelector("#ed").open));await ctx.close()}
  await br.close();srv.close();console.log(fails?fails+" FAILED":"ALL PASSED");process.exit(fails?1:0);
})();
