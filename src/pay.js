// Чистые функции без доступа к DOM и состоянию: можно тестировать в Node.
const t2m=x=>{const[a,b]=x.split(":").map(Number);return a*60+b};
const durMin=(s,e,brk)=>{let d=t2m(e)-t2m(s);if(d<=0)d+=1440;if(d>brk)d-=brk;return d};
function easter(Y){const a=Y%19,b=Math.floor(Y/100),c=Y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,q=Math.floor((a+11*h+22*l)/451),n=h+l-7*q+114;return new Date(Y,Math.floor(n/31)-1,n%31+1)}
const HC={};
function hols(Y){
  if(HC[Y])return HC[Y];
  const S=new Set(["1-1","1-6","5-1","5-3","8-15","11-1","11-11","12-25","12-26"]);
  if(Y>=2025)S.add("12-24");
  const E=easter(Y);[0,1,49,60].forEach(o=>{const D=new Date(E.getFullYear(),E.getMonth(),E.getDate()+o);S.add((D.getMonth()+1)+"-"+D.getDate())});
  return HC[Y]=S;
}
