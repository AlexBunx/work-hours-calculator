// Сборка единого index.html из src/. Запуск: node build.js [--personal]
// Публичная сборка хранит данные под ключом hours-demo-v1, личная под hours-v1.
const fs=require("fs"),path=require("path");
const personal=process.argv.includes("--personal");
const r=f=>fs.readFileSync(path.join(__dirname,"src",f),"utf8");
const key=personal?"hours-v1":"hours-demo-v1";
const order=["i18n.js","pay.js","storage.js","app.js"];
const script=order.map(r).join("\n").replace("__STORAGE_KEY__",key);
const crypto=require("crypto");
const sha=c=>"'sha256-"+crypto.createHash("sha256").update(c,"utf8").digest("base64")+"'";
let out=r("template.html").replace("/*@STYLES*/",()=>r("styles.css")).replace("/*@SCRIPT*/",()=>script);
// CSP без unsafe-inline для скриптов: подставляем хеш единственного встроенного скрипта
const inl=h=>{const m=h.match(/<script>([\s\S]*?)<\/script>/);if(!m)throw new Error("inline script not found");return m[1]};
out=out.replace("'sha256-PLACEHOLDER'",()=>sha(inl(out)));
const infoP=path.join(__dirname,"info","index.html");let info=fs.readFileSync(infoP,"utf8");
info=info.replace(/script-src 'sha256-[^']*'/,()=>"script-src "+sha(inl(info)));
fs.writeFileSync(infoP,info);
fs.writeFileSync(path.join(__dirname,process.argv.find(a=>a.startsWith("--out="))?.slice(6)||"index.html"),out);
console.log("built",key,out.length,"bytes");
