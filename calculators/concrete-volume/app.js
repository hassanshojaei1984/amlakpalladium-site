(()=>{'use strict';
function num(s){s=String(s??'').trim().replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632);if(/^\d{1,3}([,٬]\d{3})+([.٫]\d+)?$/.test(s))s=s.replace(/[,٬]/g,'');s=s.replace(/[٫\/]/,'.');return /^\d+(\.\d+)?$/.test(s)?Number(s):NaN}
const KEY='palladium-concrete-v1',$=id=>document.getElementById(id==='reset'?'cc-reset':id),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),fa=v=>typeof v==='number'?v.toLocaleString('fa-IR',{maximumFractionDigits:2}):v;
const inp=(k,label,v,mode='decimal')=>`<label>${label}<input data-k="${k}" value="${esc(v)}" inputmode="${mode}"></label>`;
const opt=(list,v)=>list.map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${t}</option>`).join('');
// هر عضو: [عنوان، ورودی‌ها [کلید، نام، پیش‌فرض، بدون‌تبدیل‌واحد]، حجم m³، فرمول]
const LWH=(a,b,c)=>[['L','طول',a],['W','عرض',b],['H','ارتفاع / ضخامت',c]],VOID=['O','کسر بازشو (m²)','0',1];
const box=d=>d.L*d.W*d.H;
const T={pad:['فونداسیون منفرد',LWH(2,2,.5),box,'طول × عرض × ارتفاع'],strip:['فونداسیون نواری',LWH(20,.5,.6),box,'طول کل × عرض × ارتفاع'],raft:['رادیه',LWH(10,8,.6),box,'طول × عرض × ضخامت'],
rcol:['ستون مستطیلی / مربعی',LWH(.4,.4,3),box,'ضلع × ضلع × ارتفاع'],ccol:['ستون دایره‌ای',[['D','قطر',.4],['H','ارتفاع',3]],d=>Math.PI/4*d.D*d.D*d.H,'π ÷ ۴ × قطر² × ارتفاع'],
beam:['تیر / شناژ',LWH(5,.3,.4),box,'طول × عرض × ارتفاع'],slab:['سقف / دال توپر',[...LWH(5,4,.2),VOID],d=>(d.L*d.W-d.O)*d.H,'(طول × عرض − بازشو) × ضخامت'],
floor:['کف‌سازی / بتن مگر',LWH(5,4,.1),box,'طول × عرض × ضخامت'],wall:['دیوار بتنی',[['L','طول',5],['H','ارتفاع',3],['W','ضخامت',.2],VOID],d=>(d.L*d.H-d.O)*d.W,'(طول × ارتفاع − بازشو) × ضخامت'],
stair:['پله بتنی',[['n','تعداد پله','10',1],['r','ارتفاع پله',.18],['g','کف پله',.3],['W','عرض پله',1.2],['t','ضخامت دال شیب‌دار',.15]],d=>d.n*d.g*d.r/2*d.W+d.n*Math.hypot(d.g,d.r)*d.t*d.W,'مثلث پله‌ها + دال شیب‌دار (پاگرد جداگانه)'],
taper:['قطعه با ابعاد متغیر (شیب‌دار)',[['a','طول پایین',2],['b','عرض پایین',2],['c','طول بالا',1],['e','عرض بالا',1],['H','ارتفاع',.5]],d=>d.H/6*(d.a*d.b+d.c*d.e+(d.a+d.c)*(d.b+d.e)),'ارتفاع ÷ ۶ × (سطح پایین + سطح بالا + ۴ × سطح میانی)'],
area:['شکل دلخواه (سطح × ضخامت)',[['A','سطح مقطع یا پلان (m²)','10',1],['H','ضخامت / طول',.2]],d=>d.A*d.H,'سطح × ضخامت']};
const U={m:[1,'متر'],cm:[.01,'سانتی‌متر'],mm:[.001,'میلی‌متر']};
// [کلید، عنوان، پیش‌فرض، کمینه، بیشینه، گروه]
const P=[['C','عیار سیمان (kg/m³)','300',50,700,'grade'],['wc','نسبت آب به سیمان W/C','0.5',.25,1,'grade volume'],['sf','سهم ماسه از سنگدانه ٪','40',20,70,'grade'],['air','هوای بتن ٪','2',0,10,'grade'],['sgc','چگالی ذرات سیمان (t/m³)','3.15',2.8,3.3,'grade weight'],['sga','چگالی ذرات سنگدانه (t/m³)','2.65',2.3,3,'grade weight'],
['mc','سیمان طرح (kg/m³)','350',50,700,'weight'],['ms','ماسه خشک طرح (kg/m³)','750',100,1500,'weight'],['mg','شن خشک طرح (kg/m³)','1100',100,1800,'weight'],['mw','آب طرح (لیتر/m³)','175',80,300,'weight'],
['rc','نسبت حجمی سیمان','1',.1,10,'volume'],['rs','نسبت حجمی ماسه','2',.1,20,'volume'],['rg','نسبت حجمی شن','4',.1,30,'volume'],['k','ضریب حجم خشک به بتن','1.54',1.3,1.8,'volume'],['cd','چگالی انبوهی سیمان (kg/m³)','1440',1100,1700,'volume'],
['sd','چگالی انبوهی ماسه (kg/m³)','1600',1200,1900,'base'],['gd','چگالی انبوهی شن (kg/m³)','1500',1200,1900,'base'],['sm','رطوبت ماسه ٪','0',0,15,'base'],['sa','جذب آب ماسه ٪','0',0,8,'base'],['gm','رطوبت شن ٪','0',0,10,'base'],['ga','جذب آب شن ٪','0',0,8,'base'],['bag','وزن کیسه سیمان (kg)','50',1,100,'base'],['waste','پرت کلی بتن ٪','5',0,50,'base'],
['pc','قیمت هر کیسه سیمان','',0,1e12,'price'],['ps','قیمت ماسه (هر m³)','',0,1e12,'price'],['pg','قیمت شن (هر m³)','',0,1e12,'price'],['pw','قیمت آب (هر m³)','',0,1e12,'price'],['ad','مقدار افزودنی (٪ وزن سیمان)','0',0,10,'price'],['pa','قیمت افزودنی (هر kg)','',0,1e12,'price'],['trans','حمل مصالح (مبلغ کل)','',0,1e13,'price'],['labor','ساخت و اختلاط (هر m³)','',0,1e12,'price'],['pr','قیمت بتن آماده (هر m³)','',0,1e12,'price'],['rtrans','حمل بتن آماده (کل)','',0,1e13,'price'],['pump','پمپ (کل)','',0,1e13,'price']];
const METHOD={grade:'بر اساس عیار (حجم مطلق)',weight:'طرح اختلاط وزنی (kg/m³)',volume:'نسبت حجمی سیمان : ماسه : شن'};
const newM=(type='pad')=>({type,name:'',count:'1',unit:'m',waste:'',d:Object.fromEntries(T[type][1].map(f=>[f[0],''+f[2]]))});
const fresh=()=>({members:[newM()],method:'grade',supply:'site',p:Object.fromEntries(P.map(x=>[x[0],x[2]]))});
const valid=s=>s&&s.p&&METHOD[s.method]&&Array.isArray(s.members)&&s.members.every(m=>T[m.type]&&m.d&&U[m.unit]);
let S=fresh(),tables=[];
try{const s=JSON.parse(localStorage.getItem(KEY));if(valid(s))S=s}catch{}
function member(m,i){const [label,fields,vol]=T[m.type],d={},count=num(m.count),waste=m.waste.trim()?num(m.waste):null;let err='';
for(const [k,t,,raw] of fields){const v=num(m.d[k]);d[k]=v*(raw?1:U[m.unit][0]);if(!(k==='O'?v>=0:v>0)||d[k]>1e6)err='«'+t+'» نامعتبر است'}
if(!err&&!(Number.isInteger(count)&&count>0&&count<=1e5))err='تعداد باید عدد صحیح مثبت باشد';if(!err&&m.type==='stair'&&!Number.isInteger(d.n))err='تعداد پله باید صحیح باشد';
if(!err&&waste!==null&&!(waste>=0&&waste<=50))err='درصد پرت عضو باید ۰ تا ۵۰ باشد';const one=err?0:vol(d);if(!err&&!(one>0))err='حجم صفر یا منفی است (بازشو را بررسی کنید)';
return{err,label,title:m.name.trim()||label+' '+fa(i+1),one,count,v:one*count,waste}}
// مصالح خشک یک مترمکعب بتن
function mix(method,p){let c,s,g,w,warn='';
if(method==='grade'){c=p.C;w=c*p.wc;const agg=(1-c/(p.sgc*1000)-w/1000-p.air/100)*p.sga*1000;s=agg*p.sf/100;g=agg-s;if(agg<=0)return{err:'عیار و W/C بیش از حجم یک مترمکعب است'}}
else if(method==='weight'){c=p.mc;s=p.ms;g=p.mg;w=p.mw;const y=c/(p.sgc*1000)+(s+g)/(p.sga*1000)+w/1000;if(Math.abs(y-1)>.05)warn='حجم مطلق طرح واردشده '+fa(y)+' مترمکعب است، نه ۱؛ ارقام طرح را کنترل کنید.'}
else{const sum=p.rc+p.rs+p.rg;c=p.k*p.rc/sum*p.cd;s=p.k*p.rs/sum*p.sd;g=p.k*p.rg/sum*p.gd;w=c*p.wc}
const water=w-s*(p.sm-p.sa)/100-g*(p.gm-p.ga)/100;if(water<0)return{err:'رطوبت سنگدانه بیش از آب طرح است'};return{c,s,g,w,water,warn}}
function draw(open){$('cc-list').innerHTML=S.members.map((m,i)=>`<details class="panel cc-m" data-i="${i}"${i===open?' open':''}><summary><b></b><span></span></summary><div class="cc-g"><label>نوع عضو<select data-k="type">${opt(Object.entries(T).map(([k,v])=>[k,v[0]]),m.type)}</select></label>${inp('name','نام عضو',m.name,'text')}${inp('count','تعداد مشابه',m.count,'numeric')}<label>واحد ابعاد<select data-k="unit">${opt(Object.entries(U).map(([k,v])=>[k,v[1]]),m.unit)}</select></label>${T[m.type][1].map(([k,t,,raw])=>`<label>${t}${raw?'':' ('+U[m.unit][1]+')'}<input data-d="${k}" value="${esc(m.d[k])}" inputmode="decimal"></label>`).join('')}${inp('waste','پرت این عضو ٪ (خالی = کلی)',m.waste)}</div><div class="cc-row"><button type="button" data-a="dup">تکثیر</button><button type="button" data-a="del">حذف</button></div></details>`).join('');update()}
function drawSet(){const field=g=>P.filter(x=>x[5].split(' ').includes(g)).map(([k,t])=>`<label>${t}<input data-p="${k}" value="${esc(S.p[k])}" inputmode="decimal"></label>`).join('');
$('cc-set').innerHTML=`<div class="cc-g"><label>روش محاسبه مصالح<select data-s="method">${opt(Object.entries(METHOD),S.method)}</select></label><label>روش تأمین<select data-s="supply">${opt([['site','ساخت در کارگاه'],['ready','بتن آماده']],S.supply)}</select></label></div>${S.method==='grade'?'<div class="cc-row">'+[150,250,300,350,400].map(v=>`<button type="button" data-c="${v}">عیار ${fa(v)}</button>`).join('')+'</div>':''}<div class="cc-g">${field(S.method)}${field('base')}</div><h3>قیمت‌ها (تومان)</h3><div class="cc-g">${field('price')}</div>`}
function update(){const errors=[],p={},used=x=>['base','price',S.method].some(g=>x.split(' ').includes(g));
for(const [k,t,,lo,hi,gr] of P){const raw=S.p[k].trim();p[k]=raw?num(raw):0;if(used(gr)&&!(gr==='price'&&!raw)&&!(raw&&p[k]>=lo&&p[k]<=hi))errors.push(t+': مقدار نامعتبر')}
const M=S.members.map(member);M.forEach(m=>m.err&&errors.push(m.title+': '+m.err));if(!M.length)errors.push('حداقل یک عضو اضافه کنید');
document.querySelectorAll('.cc-m').forEach((el,i)=>{el.querySelector('b').textContent=M[i].title;el.querySelector('summary span').textContent=M[i].err||fa(M[i].v)+' m³'});
const x=errors.length?null:mix(S.method,p);if(x?.err)errors.push(x.err);
document.querySelectorAll('[data-out],#cc-save').forEach(b=>b.disabled=!!errors.length);
if(errors.length){tables=[];$('cc-report').innerHTML=errors.map(e=>`<p class="cc-err">${esc(e)}</p>`).join('');try{localStorage.removeItem(HOOK)}catch{}return}
const R=M.map((m,i)=>{const w=m.waste??p.waste;return{...m,w,vw:m.v*(1+w/100),type:S.members[i].type}}),sum=(a,k)=>a.reduce((s,y)=>s+y[k],0),V=sum(R,'v'),Vw=sum(R,'vw');
const q={c:x.c*Vw,s:x.s*Vw*(1+p.sm/100),g:x.g*Vw*(1+p.gm/100),water:x.water*Vw},sm=x.s*Vw/p.sd,gm=x.g*Vw/p.gd,bags=Math.ceil(q.c/p.bag-1e-9),add=q.c*p.ad/100;
const money=(n,price)=>price?Math.round(n*price):'—',rows=[['سیمان',q.c,'kg','—'],['کیسه سیمان',bags,'کیسه',money(bags,p.pc)],['ماسه (وزن)',q.s,'kg','—'],['ماسه (حجم)',sm,'m³',money(sm,p.ps)],['شن (وزن)',q.g,'kg','—'],['شن (حجم)',gm,'m³',money(gm,p.pg)],['آب اختلاط (تقریبی)',q.water,'لیتر',money(q.water/1000,p.pw)],...(add?[['افزودنی',add,'kg',money(add,p.pa)]]:[])];
const extra=[['حمل مصالح',p.trans],['ساخت و اختلاط',Math.round(p.labor*Vw)]].filter(r=>r[1]);
const miss={site:[['pc','سیمان'],['ps','ماسه'],['pg','شن'],...(add?[['pa','افزودنی']]:[])].filter(k=>!p[k[0]]).map(k=>k[1]),ready:p.pr?[]:['بتن آماده']};
const total={site:rows.reduce((s,r)=>s+(typeof r[3]==='number'?r[3]:0),0)+extra.reduce((s,r)=>s+r[1],0),ready:Math.round(p.pr*Vw+p.rtrans+p.pump)};
const cmp=['site','ready'].map(k=>[k==='site'?'ساخت در کارگاه':'بتن آماده',miss[k].length?'ناقص: قیمت '+miss[k].join('، '):total[k],miss[k].length?'—':Math.round(total[k]/V)]);
const G={};R.forEach(m=>{const g=G[m.type]||=[m.label,0,0,0];g[1]+=m.count;g[2]+=m.v;g[3]+=m.vw});
const sel=S.supply,full=!miss[sel].length;
tables=[['خلاصه پروژه',['شرح','مقدار'],[['تعداد ردیف عضو',R.length],['حجم خالص بتن m³',V],['پرت بتن m³',Vw-V],['حجم با پرت m³',Vw],['روش مصالح',METHOD[S.method]],['روش تأمین',sel==='site'?'ساخت در کارگاه':'بتن آماده'],['هزینه روش انتخابی (تومان)',full?total[sel]:'ناقص: قیمت '+miss[sel].join('، ')],['هزینه هر m³ خالص (تومان)',full?Math.round(total[sel]/V):'—']]],
['ریز اعضا',['عضو','نوع','ابعاد','تعداد','حجم هر عدد m³','حجم m³','پرت ٪','با پرت m³','سیمان kg'],R.map((m,i)=>[m.title,m.label,T[m.type][1].map(f=>f[1].split(' (')[0]+' '+S.members[i].d[f[0]]).join('، ')+' ['+U[S.members[i].unit][1]+']',m.count,m.one,m.v,m.w,m.vw,x.c*m.vw])],
['جمع هر گروه',['گروه','تعداد','حجم m³','با پرت m³'],Object.values(G)],
['مصالح (با پرت)'+(sel==='ready'?' — فقط برای مقایسه؛ خرید مصالح لازم نیست':''),['قلم','مقدار','واحد','هزینه تومان'],rows],
...(extra.length?[['هزینه‌های کارگاهی',['قلم','تومان'],extra]]:[]),
['مقایسه بتن آماده و ساخت در کارگاه',['روش','هزینه کل','هر m³'],cmp],
['فرمول‌ها و فرضیات',['شرح'],[...[...new Set(R.map(m=>m.type))].map(k=>[T[k][0]+': '+T[k][3]]),[S.method==='grade'?'حجم سنگدانه = ۱ − سیمان ÷ چگالی − آب ÷ ۱۰۰۰ − هوا':S.method==='weight'?'مقدار هر قلم = رقم طرح (kg/m³) × حجم با پرت':'حجم خشک هر جزء = '+fa(p.k)+' × سهم حجمی؛ وزن = حجم × چگالی انبوهی'],['آب = آب طرح − آب آزاد سنگدانه (رطوبت − جذب). '+fa(x.water)+' لیتر در m³، تقریبی.'],['این ارقام طرح اختلاط مصوب نیستند؛ عیار، مقاومت را تضمین نمی‌کند و طرح نهایی با آزمایش مصالح و تأیید فنی تعیین می‌شود.'],...(x.warn?[[x.warn]]:[])]]];
$('cc-report').innerHTML=tables.map(([t,h,r])=>`<h3>${t}</h3><div class="cc-scroll"><table><tr>${h.map(y=>`<th>${y}</th>`).join('')}</tr>${r.map(y=>`<tr>${y.map(z=>`<td>${esc(fa(z))}</td>`).join('')}</tr>`).join('')}</table></div>`).join('');
// خروجی پایدار برای اتصال به سیستم متره؛ صفحه به هیچ ابزار دیگری وابسته نیست
try{localStorage.setItem(HOOK,JSON.stringify({version:1,updated:new Date().toISOString(),volume:V,volumeWithWaste:Vw,cementKg:q.c,sandKg:q.s,gravelKg:q.g,waterL:q.water,supply:sel,cost:full?total[sel]:null}))}catch{}}
const HOOK='palladium-estimate:concrete';

const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
function redraw(open=0){drawSet();draw(open)}
const list=$('cc-list');
list.oninput=e=>{const t=e.target,i=+t.closest('[data-i]').dataset.i,m=S.members[i];if(t.dataset.d)m.d[t.dataset.d]=t.value;
else if(t.dataset.k==='type'){Object.assign(m,newM(t.value),{name:m.name,count:m.count,waste:m.waste});save();return draw(i)}
else if(t.dataset.k==='unit'){for(const [k,,,raw] of T[m.type][1]){const v=num(m.d[k]);if(!raw&&v>=0)m.d[k]=''+Math.round(v*U[m.unit][0]/U[t.value][0]*1e6)/1e6}m.unit=t.value;save();return draw(i)}else m[t.dataset.k]=t.value;save();update()};
list.onclick=e=>{const a=e.target.dataset.a;if(!a)return;const i=+e.target.closest('[data-i]').dataset.i;if(a==='dup')S.members.splice(i+1,0,structuredClone(S.members[i]));else{if(!confirm('این عضو حذف شود؟'))return;S.members.splice(i,1)}save();draw(a==='dup'?i+1:-1)};
$('cc-set').oninput=e=>{const t=e.target;if(t.dataset.p){S.p[t.dataset.p]=t.value;save();update()}else{S[t.dataset.s]=t.value;save();drawSet();update()}};
$('cc-set').onclick=e=>{if(e.target.dataset.c){S.p.C=e.target.dataset.c;save();drawSet();update()}};
$('cc-add').onclick=()=>{S.members.push(newM());save();draw(S.members.length-1)};
$('reset').onclick=()=>{if(!confirm('کل پروژه پاک شود؟'))return;S=fresh();save();redraw()};
$('cc-save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='palladium-concrete-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('cc-load').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const s=JSON.parse(await f.text());if(!valid(s))throw 0;s.p={...fresh().p,...s.p};S=s;save();redraw()}catch{alert('فایل پروژه معتبر نیست.')}e.target.value=''};
const today=new Date().toLocaleDateString('fa-IR');$('cc-date').textContent=today;
const lines=()=>[['املاک پالادیوم — گزارش حجم بتن و مصالح'],[today],...tables.flatMap(([t,h,rows])=>[[],[t],h,...rows]),[],['amlakpalladium.ir'],['برآورد محاسباتی؛ جایگزین طرح اختلاط مصوب نیست.']];
const cell=x=>{if(typeof x==='number')return Math.round(x*1000)/1000;let s=String(x);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
document.querySelectorAll('[data-out]').forEach(b=>b.onclick=async()=>{const k=b.dataset.out;if(k==='print')return print();
if(k==='csv'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines().map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='palladium-concrete.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return}
const text=lines().map(r=>r.map(fa).join('\t')).join('\n');let ok=true;try{await navigator.clipboard.writeText(text)}catch{const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();ok=document.execCommand('copy');t.remove()}b.textContent=ok?'کپی شد':'کپی نشد';setTimeout(()=>b.textContent='کپی نتایج',1500)});
redraw()})();
