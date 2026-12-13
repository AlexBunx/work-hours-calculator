const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const src=f=>fs.readFileSync(path.join(__dirname,"..","src",f),"utf8");
function load(stored){
  const store=new Map(stored?[["k",stored]]:[]);
  const ctx={localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,v)},navigator:{language:"pl"}};
  vm.createContext(ctx);
  vm.runInContext([src("i18n.js"),src("pay.js"),src("storage.js").replace("__STORAGE_KEY__","k"),
    "this.api={sanitize,validShift,t2m,durMin,hols,easter,get db(){return db},get loadFailed(){return loadFailed},get ui(){return ui}}"].join("\n"),ctx);
  return ctx.api;
}
const good={rate:31,months:{"2026-12":{"1":{h:8,s:"07:00",e:"15:00"},"2":{h:0,off:1}}},shifts:[{s:"07:00",e:"15:00"}],ui:"ru"};

test("durMin: смена, ночь, перерыв",()=>{
  const a=load();
  assert.equal(a.durMin("07:00","15:00",0),480);
  assert.equal(a.durMin("22:00","06:00",0),480);
  assert.equal(a.durMin("07:00","15:00",30),450);
});
test("праздники Польши",()=>{
  const a=load();
  const h=a.hols(2026);
  for(const d of ["1-1","1-6","5-1","5-3","8-15","11-1","11-11","12-25","12-26","12-24","4-6","4-5"])assert.ok(h.has(d),d);
  assert.ok(!h.has("3-3"));
});
test("sanitize принимает корректные данные",()=>{
  const a=load();const c=a.sanitize(JSON.parse(JSON.stringify(good)));
  assert.equal(c.rate,31);assert.equal(c.ui,"ru");assert.equal(c.months["2026-12"]["1"].h,8);
});
test("F1: HTML в сменах отбрасывается",()=>{
  const a=load();
  const c=a.sanitize({months:{},shifts:[{s:"07:00:<img src=x onerror=alert(1)>",e:"15:00"},{s:'x" onfocus="1',e:"15:00"},{s:"07:00",e:"15:00"}]});
  assert.deepEqual(JSON.parse(JSON.stringify(c.shifts)),[{s:"07:00",e:"15:00"}]);
});
test("F4: мусор не ломает загрузку",()=>{
  const a=load();
  for(const bad of [null,[],"x",42,{months:null},{months:[]},{}])assert.equal(a.sanitize(bad),null);
  for(const ui of ["constructor","__proto__","toString"])assert.equal(a.sanitize({months:{},ui}).ui,undefined);
  const c=a.sanitize({months:{"bad":{},"2026-1":{"99":{h:8},"5":{h:99},"6":{h:"8"},"7":{h:8}}},rate:-5});
  assert.equal(c.rate,0);assert.deepEqual(Object.keys(c.months),["2026-1"]);assert.deepEqual(Object.keys(c.months["2026-1"]),["7"]);
});
test("загрузка: повреждённые данные не ломают, копия сохраняется",()=>{
  for(const s of ["null","[]",'{"ui":"constructor","months":null}',"{oops"]){
    const a=load(s);assert.ok(a.loadFailed);assert.equal(a.db.rate,0);assert.ok(a.ui);
  }
  const a=load(JSON.stringify(good));assert.ok(!a.loadFailed);assert.equal(a.ui,"ru");
});
