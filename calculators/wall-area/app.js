(()=>{'use strict';
function num(s){s=String(s??'').trim().replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632);if(/^\d{1,3}([,٬]\d{3})+([.٫]\d+)?$/.test(s))s=s.replace(/[,٬]/g,'');s=s.replace(/[٫\/]/,'.');return /^\d+(\.\d+)?$/.test(s)?Number(s):NaN}
const int=(v,max)=>Number.isInteger(v)&&v>0&&v<=max;
function parse(w){const L=num(w.L),H=num(w.H),count=num(w.count),o=w.o.map(x=>({type:x.type,w:num(x.w),h:num(x.h),n:num(x.n)}));let err='';
if(!(L>0&&L<=1000&&H>0&&H<=100&&int(count,10000)))err='طول، ارتفاع یا تعداد دیوار نامعتبر است';
else if(o.some(x=>!(x.w>0&&x.h>0&&int(x.n,1000))))err='ابعاد یا تعداد یک بازشو نامعتبر است';
else if(o.some(x=>x.w>L||x.h>H))err='یک بازشو از دیوار بزرگ‌تر است';
else if(o.reduce((s,x)=>s+x.w*x.h*x.n,0)>L*H+1e-9)err='مجموع بازشوها از مساحت دیوار بیشتر است';
return{L,H,count,o,err}}
// rule: {t:آستانه m², inc: خود آستانه هم کسر نشود}
function wallCalc(p,rule={t:0}){const gross=p.L*p.H*p.count;let open=0,ded=0;for(const x of p.o){const a=x.w*x.h,sum=a*x.n*p.count;open+=sum;if(!(rule.t>0&&(rule.inc?a<=rule.t+1e-9:a<rule.t-1e-9)))ded+=sum}return{gross,open,ded,net:gross-ded}}
function opCalc(list,rule,sides,waste,price){const base=list.reduce((s,p)=>s+wallCalc(p,rule).net,0)*sides;return{base,final:base*(1+waste/100),cost:price?base*price:0}}
if(typeof document==='undefined'){module.exports={num,parse,wallCalc,opCalc};return}
const KEY='palladium-wall-v1',$=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),fa=v=>typeof v==='number'?v.toLocaleString('fa-IR',{maximumFractionDigits:2}):v;
const newWall=()=>({name:'',group:'',note:'',L:'5',H:'3',count:'1',o:[]}),newOp=(name,on=false,rule='full')=>({name,on,rule,sides:'1',waste:'5',price:'',t:'1'});
const fresh=()=>({walls:[newWall()],ops:[newOp('گچ‌کاری',true),newOp('سفیدکاری'),newOp('اندود'),newOp('رنگ‌آمیزی'),newOp('صفحه گچی روکش‌دار / سیمانی الیافی',false,'board')]});
let S=fresh(),tables=[];
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.walls&&s.walls.every(w=>Array.isArray(w.o))&&s.ops)S=s}catch{}
const inp=(k,label,v,mode='decimal')=>`<label>${label}<input data-k="${k}" value="${esc(v)}" inputmode="${mode}"></label>`;
const opt=(list,v)=>list.map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${t}</option>`).join('');
function drawWalls(openI=S.walls.length-1){$('walls').innerHTML=S.walls.map((w,i)=>`<details class="box wall" data-i="${i}"${i===openI?' open':''}><summary><b></b><span></span></summary><div class="g">${inp('name','نام دیوار',w.name,'text')}${inp('group','طبقه / فضا',w.group,'text')}${inp('L','طول (متر)',w.L)}${inp('H','ارتفاع (متر)',w.H)}${inp('count','تعداد دیوار مشابه',w.count,'numeric')}${inp('note','توضیحات',w.note,'text')}</div><h3>بازشوها (در هر دیوار)</h3>${w.o.length?'<small>نوع، عرض (م)، ارتفاع (م)، تعداد</small>':''}${w.o.map((o,j)=>`<div class="or" data-j="${j}"><select data-k="type" aria-label="نوع بازشو">${opt(['در','پنجره','نورگیر','دریچه','سایر'].map(x=>[x,x]),o.type)}</select>${[['w','عرض'],['h','ارتفاع'],['n','تعداد']].map(([k,t])=>`<input data-k="${k}" aria-label="${t}" placeholder="${t}" value="${esc(o[k])}" inputmode="decimal">`).join('')}<button type="button" data-a="delO">حذف</button></div>`).join('')}<div class="row"><button type="button" data-a="addO">+ بازشو</button><button type="button" data-a="dup">تکثیر دیوار</button><button type="button" data-a="del">حذف دیوار</button></div></details>`).join('');update()}
function drawOps(){$('ops').innerHTML=S.ops.map((o,i)=>`<fieldset data-i="${i}"><legend><label><input type="checkbox" data-k="on"${o.on?' checked':''}>${o.name}</label></legend><div class="g"${o.on?'':' hidden'}><label>وجه اجرا<select data-k="sides">${opt([['1','یک‌رو'],['2','دورو']],o.sides)}</select></label>${inp('waste','درصد پرت',o.waste)}${inp('price','قیمت اجرای هر م² (تومان)',o.price)}<label>روش کسر بازشو<select data-k="rule">${opt([['full','کسر کامل (هندسی)'],['board','فهرست‌بها: صفحات، زیر ۰٫۲۵ م² کسر نشود'],['custom','ضابطه دلخواه / پیمان']],o.rule)}</select></label><span${o.rule==='custom'?'':' hidden'}>${inp('t','بازشوی تا این مساحت (م²) کسر نشود',o.t)}</span></div></fieldset>`).join('')}
function update(){const P=S.walls.map(parse),errors=[],title=i=>S.walls[i].name.trim()||'دیوار '+fa(i+1);
document.querySelectorAll('.wall').forEach((el,i)=>{el.querySelector('b').textContent=title(i);el.querySelector('summary span').textContent=P[i].err||'خالص: '+fa(wallCalc(P[i]).net)+' م²'});
P.forEach((p,i)=>p.err&&errors.push(title(i)+': '+p.err));
const ops=S.ops.filter(o=>o.on).map(o=>{const sides=+o.sides,waste=num(o.waste),price=o.price.trim()?num(o.price):0,t=o.rule==='custom'?num(o.t):o.rule==='board'?.25:0;if(!(waste>=0&&waste<=100&&price>=0&&t>=0&&t<=100))errors.push(o.name+': پرت (۰ تا ۱۰۰)، قیمت یا آستانه نامعتبر است');return{...o,sides,waste,price,r:{t,inc:o.rule==='custom'}}});
if(!S.walls.length)errors.push('حداقل یک دیوار اضافه کنید');
document.querySelectorAll('[data-out]').forEach(b=>b.disabled=!!errors.length);
if(errors.length){tables=[];$('report').innerHTML=errors.map(e=>`<p class="err">${esc(e)}</p>`).join('');return}
const W=P.map(p=>wallCalc(p)),sum=(a,k)=>a.reduce((s,x)=>s+x[k],0),net=sum(W,'net');
const R=ops.map(o=>({...o,...opCalc(P,o.r,o.sides,o.waste,o.price)})),groups={};
S.walls.forEach((w,i)=>{const g=w.group.trim()||'بدون گروه',x=groups[g]||=[g,0,0,0,0];x[1]+=W[i].gross;x[2]+=W[i].open;x[3]+=W[i].net;x[4]+=W[i].net*2});
tables=[['جمع کل پروژه (متر مربع)',['شرح','مقدار'],[['مساحت ناخالص',sum(W,'gross')],['مساحت بازشوها',sum(W,'open')],['خالص یک‌رو',net],['خالص دورو',net*2],...(R.some(o=>o.price)?[['هزینه کل اجرا (تومان)',sum(R,'cost')]]:[])]]];
if(R.length)tables.push(['برآورد اجرا',['عملیات','وجه','متره پایه م²','پرت ٪','با پرت م²','هزینه تومان'],[...R.map(o=>[o.name,o.sides,o.base,o.waste,o.final,o.price?o.cost:'—']),...(R.some(o=>o.price)?[['جمع هزینه','','','','',sum(R,'cost')]]:[])]]);
const warn=R.map(o=>[o.name+': '+(o.rule==='full'?'کسر کامل هندسی؛ ضابطه رسمی ویژه این عملیات در این ابزار احراز نشده و خودکار اعمال نمی‌شود.':o.rule==='board'?'بازشوی کمتر از ۰٫۲۵ م² کسر نشده (ویژه صفحات گچی/سیمانی)؛ با فهرست‌بهای سال پیمان تطبیق دهید.':'بازشوی تا '+fa(o.r.t)+' م² طبق ضابطه دلخواه شما کسر نشده است.')]);
if(warn.length)tables.push(['روش کسر بازشو',['توضیح'],warn]);
tables.push(['جمع به تفکیک طبقه / فضا',['گروه','ناخالص','بازشو','خالص یک‌رو','خالص دورو'],Object.values(groups)],
['ریز دیوارها',['دیوار','گروه','طول','ارتفاع','تعداد','ناخالص','بازشو','خالص','دورو','توضیحات'],P.map((p,i)=>[title(i),S.walls[i].group,p.L,p.H,p.count,W[i].gross,W[i].open,W[i].net,W[i].net*2,S.walls[i].note])]);
const openings=P.flatMap((p,i)=>p.o.map(x=>[title(i),x.type,x.w,x.h,x.n,x.w*x.h*x.n*p.count]));
if(openings.length)tables.push(['ریز بازشوها',['دیوار','نوع','عرض','ارتفاع','تعداد در هر دیوار','مساحت کل'],openings]);
$('report').innerHTML=tables.map(([t,h,rows])=>`<h3>${t}</h3><div class="scroll"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${esc(fa(x))}</td>`).join('')}</tr>`).join('')}</table></div>`).join('')}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
$('walls').oninput=e=>{const k=e.target.dataset.k,w=S.walls[e.target.closest('[data-i]').dataset.i],row=e.target.closest('[data-j]');(row?w.o[row.dataset.j]:w)[k]=e.target.value;save();update()};
$('walls').onclick=e=>{const a=e.target.dataset.a;if(!a)return;const i=+e.target.closest('[data-i]').dataset.i,w=S.walls[i];let open=i;
if(a==='addO')w.o.push({type:'در',w:'1',h:'2',n:'1'});if(a==='delO')w.o.splice(e.target.closest('[data-j]').dataset.j,1);
if(a==='dup'){S.walls.splice(i+1,0,structuredClone(w));open=i+1}if(a==='del'){if(!confirm('این دیوار حذف شود؟'))return;S.walls.splice(i,1);open=-1}save();drawWalls(open)};
$('ops').oninput=e=>{const k=e.target.dataset.k,i=e.target.closest('[data-i]').dataset.i;S.ops[i][k]=k==='on'?e.target.checked:e.target.value;save();if(k==='on'||k==='rule')drawOps();update()};
$('add').onclick=()=>{S.walls.push(newWall());save();drawWalls()};
$('reset').onclick=()=>{if(!confirm('همه دیوارها پاک شوند؟'))return;S=fresh();save();drawOps();drawWalls()};
const today=new Date().toLocaleDateString('fa-IR');$('date').textContent=today;
const lines=()=>[['املاک پالادیوم — گزارش متره دیوار'],[today],...tables.flatMap(([t,h,rows])=>[[],[t],h,...rows]),[],['amlakpalladium.ir'],['برآورد محاسباتی؛ با نقشه اجرایی و پیمان تطبیق دهید.']];
const cell=x=>{if(typeof x==='number')return Math.round(x*1000)/1000;let s=String(x);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
document.querySelectorAll('[data-out]').forEach(b=>b.onclick=async()=>{const k=b.dataset.out;if(k==='print')return print();
if(k==='csv'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines().map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='palladium-wall-area.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return}
const text=lines().map(r=>r.map(fa).join('\t')).join('\n');let ok=true;try{await navigator.clipboard.writeText(text)}catch{const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();ok=document.execCommand('copy');t.remove()}b.textContent=ok?'کپی شد':'کپی نشد';setTimeout(()=>b.textContent='کپی نتایج',1500)});
drawOps();drawWalls(0)})();
