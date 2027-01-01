(()=>{'use strict';
// [جرم اسمی kg/m، رواداری ساده٪، رواداری آجدار٪] — INSO 3132:1392 جدول ۳
const S={6:[.222,8,8],8:[.395,7,8],10:[.616,5,6],12:[.888,5,6],14:[1.21,5,5],16:[1.58,5,5],18:[2,5,5],20:[2.47,5,5],22:[2.98,5,5],25:[3.85,4,4],28:[4.83,4,4],32:[6.31,4,4],36:[7.99,4,4],40:[9.87,4,4],50:[15.42,4,4]};
const tol=(d,type,basis)=>basis==='bundle'?(d<10?7:d<16?4.5:3.5):S[d][type==='plain'?1:2];
function calc({d,type,basis,len,count}){const per=d*d/162,bar=per*len,total=bar*count,nominal=S[d][0]*len*count,t=tol(d,type,basis);return{per,bar,total,nominal,t,min:nominal*(1-t/100),max:nominal*(1+t/100),perTon:1000/bar}}
const bars=(need,len,waste)=>Math.ceil(need*(1+waste/100)/len-1e-9);
const inRange=(v,r)=>v>=r.min-1e-9&&v<=r.max+1e-9;
function num(s){s=String(s).trim().replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632);if(/^\d{1,3}([,٬]\d{3})+([.٫]\d+)?$/.test(s))s=s.replace(/[,٬]/g,'');s=s.replace(/[٫\/]/,'.');return /^\d+(\.\d+)?$/.test(s)?Number(s):NaN}
if(typeof document==='undefined'){module.exports={S,tol,calc,bars,inRange,num};return}
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],f=(v,d=2)=>v.toLocaleString('fa-IR',{maximumFractionDigits:d}),kg=v=>f(v)+' کیلوگرم',toman=v=>f(v,0)+' تومان',esc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let tab='eng',text='';
$('d').innerHTML=Object.keys(S).map(d=>`<option value="${d}"${d==16?' selected':''}>${f(+d)}</option>`).join('');
$('offers').innerHTML=[1,2,3].map(i=>`<div class="offer"><input aria-label="نام فروشنده ${i}" placeholder="فروشنده ${f(i)}"><input aria-label="قیمت کیلویی ${i}" placeholder="قیمت/کیلو" inputmode="decimal"><input aria-label="وزن هر شاخه ${i}" placeholder="وزن شاخه" inputmode="decimal"></div>`).join('');
$('table').innerHTML='<tr><th>قطر</th><th>نظری kg/m</th><th>جرم اسمی</th><th>شاخه ۱۲م</th><th>شاخه در تن</th><th>ساده ±٪</th><th>آجدار ±٪</th></tr>'+Object.entries(S).map(([d,[m,p,r]])=>`<tr>${[+d,d*d/162,m,d*d/162*12,1000/(d*d/162*12),p,r].map((v,i)=>`<td>${f(v,i===4?1:3)}</td>`).join('')}</tr>`).join('');
function render(){const errors=[];
const read=(id,name,ok,optional)=>{const raw=$(id).value.trim();if(!raw&&optional)return null;const v=num(raw);if(!ok(v)){errors.push(name);return null}return v};
const d=+$('d').value,type=$('type').value,basis=tab==='buy'?$('basis').value:'bar';
const len=read('len','طول شاخه (بیشتر از صفر تا ۲۴ متر)',v=>v>0&&v<=24);
let need=null,waste=0,price=null,actual=null;
if(tab==='eng'){need=read('need','متراژ پروژه (عدد مثبت)',v=>v>0&&v<=1e7,true);waste=read('waste','درصد پرت (۰ تا ۵۰)',v=>v>=0&&v<=50)}
else{price=read('price','قیمت (عدد مثبت)',v=>v>0&&v<=1e10,true);actual=read('actual','وزن باسکول (عدد مثبت)',v=>v>0&&v<=1e9,true)}
let count=need?null:read('count','تعداد شاخه (عدد صحیح ۱ تا ۱٬۰۰۰٬۰۰۰)',v=>Number.isInteger(v)&&v>0&&v<=1e6);
const offers=[];if(tab==='buy')all('.offer').forEach((row,i)=>{const [n,p,w]=[...row.children].map(x=>x.value.trim());if(!p&&!w)return;const pv=num(p),wv=w?num(w):null;if(!(pv>0)||(w&&!(wv>0)))errors.push('پیشنهاد فروشنده '+f(i+1));else offers.push({name:n||'فروشنده '+f(i+1),p:pv,w:wv})});
$('copy').disabled=$('printBtn').disabled=!!errors.length;
if(errors.length){text='';$('report').innerHTML='<p class="err">این ورودی‌ها را اصلاح کنید: '+errors.join('، ')+'</p>';return}
if(need)count=bars(need,len,waste);
const r=calc({d,type,basis,len,count}),sections=[];
const inputs=[['نوع و قطر',(type==='plain'?'ساده ':'آجدار ')+f(d)+' میلی‌متر'],['طول × تعداد',f(len)+' متر × '+f(count,0)+' شاخه']];
if(need)inputs.push(['متراژ و پرت',f(need)+' متر، '+f(waste)+'٪']);
sections.push(['مشخصات',inputs],['وزن نظری',[['وزن هر متر',f(r.per,3)+' کیلوگرم'],['وزن هر شاخه',f(r.bar,3)+' کیلوگرم'],['وزن کل',kg(r.total)],['وزن کل به تن',f(r.total/1000,4)+' تن'],['شاخه در یک تن (تقریبی)',f(r.perTon,1)]]],
['محدوده رواداری استاندارد',[['وزن اسمی جدول',kg(r.nominal)],['رواداری','± '+f(r.t,1)+'٪'],['حداقل وزن',kg(r.min)],['حداکثر وزن',kg(r.max)]]]);
const money=[];if(price)money.push(['مبلغ با وزن نظری',toman(r.total*price)]);
if(actual){const diff=actual-r.total;sections.push(['وزن واقعی (باسکول)',[['وزن باسکول',kg(actual)],['اختلاف با نظری',(diff>0?'اضافه ':'کسری ')+kg(Math.abs(diff))],['درصد اختلاف با نظری',f(Math.abs(diff)/r.total*100)+'٪'],['درصد اختلاف با اسمی',f(Math.abs(actual/r.nominal-1)*100)+'٪'],['نتیجه',inRange(actual,r)?'داخل محدوده رواداری':'خارج از محدوده رواداری']]]);if(price)money.push(['مبلغ با وزن باسکول',toman(actual*price)])}
if(money.length)sections.push(['مبلغ',money]);
if(offers.length){const list=offers.map(o=>{const w=o.w||r.bar;return{...o,w,cost:o.p*w*count,ok:inRange(w*count,r)}}).sort((a,b)=>a.cost-b.cost),best=list.find(o=>o.ok);
sections.push(['مقایسه پیشنهادها (مبلغ کل)',list.map(o=>[o.name+(o===best?' (ارزان‌ترین مجاز)':''),toman(o.cost)+'؛ هر شاخه '+toman(o.p*o.w)+(o.ok?'':'؛ وزن خارج از رواداری')])])}
try{localStorage.setItem('palladium-estimate:rebar',JSON.stringify({kg:r.total,cost:price?Math.round(r.total*price):null}))}catch{}
$('report').innerHTML=sections.map(([h,rows])=>`<h3>${h}</h3>`+rows.map(([k,v])=>`<dl><dt>${esc(k)}</dt><dd>${v}</dd></dl>`).join('')).join('');
text=['گزارش وزن میلگرد — املاک پالادیوم',...sections.flatMap(([h,rows])=>['',h,...rows.map(([k,v])=>k+': '+v)]),'','برآورد محاسباتی؛ مبنا INSO 3132 (۱۳۹۲) — amlakpalladium.ir'].join('\n')}
all('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;all('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x===b));all('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==tab);render()});
all('[data-len]').forEach(b=>b.onclick=()=>{$('len').value=b.dataset.len;render()});
$('form').oninput=render;$('form').onsubmit=e=>e.preventDefault();
$('reset').onclick=()=>{$('form').reset();render()};
$('copy').onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText(text)}catch{const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();ok=document.execCommand('copy');t.remove()}$('copy').textContent=ok?'کپی شد':'کپی نشد';setTimeout(()=>$('copy').textContent='کپی گزارش',1500)};
$('printBtn').onclick=()=>print();
$('date').textContent=new Date().toLocaleDateString('fa-IR');
render()})();
