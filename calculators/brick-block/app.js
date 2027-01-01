(()=>{'use strict';
const {num,TYPES,ORIENT,unitCalc}=window.PL;
const int=(v,max)=>Number.isInteger(v)&&v>0&&v<=max;
const KEY='palladium-brick-v1',$=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),fa=v=>typeof v==='number'?v.toLocaleString('fa-IR',{maximumFractionDigits:2}):v;
const inp=(k,label,v,mode='decimal')=>`<label>${label}<input data-k="${k}" value="${esc(v)}" inputmode="${mode}"></label>`;
const opt=(list,v)=>list.map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${t}</option>`).join('');
const newMat=(type='clay')=>{const [,l,w,h,j,method]=TYPES[type];return{type,unit:'cm',l:''+l,w:''+w,h:''+h,j:''+j,method,waste:'5',price:'',pack:'',glue:'',ok:false}};
const newWall=()=>({name:'',L:'5',H:'3',count:'1',T:'',mat:'0',orient:'s',o:[]});
const fresh=()=>({mats:[newMat()],walls:[newWall()]});
let S=fresh(),tables=[];
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.mats.length&&s.walls.every(w=>Array.isArray(w.o)))S=s}catch{}
const mName=i=>TYPES[S.mats[i].type][0]+' ('+fa(i+1)+')';
function mat(m){const k=m.unit==='mm'?.1:1,[l,w,h,j]=[m.l,m.w,m.h,m.j].map(x=>num(x)*k),waste=num(m.waste),price=m.price.trim()?num(m.price):0,pack=m.pack.trim()?num(m.pack):0,glue=m.glue.trim()?num(m.glue):0;
const err=![l,w,h].every(x=>x>0&&x<=200)?'ابعاد قطعه را کامل و درست وارد کنید':!(j>=0&&j<=5)?'بند باید ۰ تا ۵ سانتی‌متر باشد':!(waste>=0&&waste<=100&&price>=0&&(pack===0||int(pack,1e6))&&glue>=0)?'پرت، قیمت، ظرفیت پالت یا مصرف چسب نامعتبر است':'';
return{l,w,h,j,waste,price,pack,glue,err}}
// چیدمان: [طول نما، ارتفاع نما، عمق]
const up=v=>Math.ceil(v-1e-9);
function buy(exact,x){const net=up(exact),final=up(exact*(1+x.waste/100));return{net,extra:final-net,final,packs:x.pack?up(final/x.pack):'—',cost:x.price?final*x.price:'—'}}
function drawMats(){$('mats').innerHTML=S.mats.map((m,i)=>`<fieldset class="box" data-i="${i}"><legend>${mName(i)}</legend><div class="g"><label>نوع<select data-k="type">${opt(Object.entries(TYPES).map(([k,v])=>[k,v[0]]),m.type)}</select></label><label>واحد ابعاد<select data-k="unit">${opt([['cm','سانتی‌متر'],['mm','میلی‌متر']],m.unit)}</select></label>${inp('l','طول قطعه',m.l)}${inp('w','عرض (ضخامت) قطعه',m.w)}${inp('h','ارتفاع قطعه',m.h)}${inp('j','ضخامت بند',m.j)}<label>روش اجرا<select data-k="method">${opt([['mortar','ملات'],['glue','چسب (بند نازک)']],m.method)}</select></label>${m.method==='glue'?inp('glue','مصرف چسب طبق برگه محصول (kg/m²)',m.glue):''}${inp('waste','درصد پرت',m.waste)}${inp('price','قیمت هر عدد (تومان)',m.price)}${inp('pack','تعداد در هر پالت / بسته',m.pack,'numeric')}</div><label><input type="checkbox" data-k="ok" style="width:auto;min-height:22px"${m.ok?' checked':''}> ابعاد را با محصول خریداری‌شده تطبیق دادم</label>${S.mats.length>1?'<div class="row"><button type="button" data-a="delM">حذف مصالح</button></div>':''}</fieldset>`).join('')}
function drawWalls(openI=S.walls.length-1){$('walls').innerHTML=S.walls.map((w,i)=>`<details class="box wall" data-i="${i}"${i===openI?' open':''}><summary><b></b><span></span></summary><div class="g">${inp('name','نام دیوار',w.name,'text')}${inp('L','طول (متر)',w.L)}${inp('H','ارتفاع (متر)',w.H)}${inp('count','تعداد دیوار مشابه',w.count,'numeric')}<label>مصالح<select data-k="mat">${opt(S.mats.map((m,k)=>[''+k,mName(k)]),w.mat)}</select></label><label>چیدمان<select data-k="orient">${opt(Object.entries(ORIENT),w.orient)}</select></label><label>ضخامت دیوار (cm)<input data-k="T" value="${esc(w.T)}" placeholder="خودکار: یک لایه" inputmode="decimal"></label></div><h3>بازشوها</h3>${w.o.map((o,j)=>`<div class="or" data-j="${j}">${[['w','عرض (م)'],['h','ارتفاع (م)'],['n','تعداد']].map(([k,t])=>`<input data-k="${k}" aria-label="${t}" placeholder="${t}" value="${esc(o[k])}" inputmode="decimal">`).join('')}<button type="button" data-a="delO">حذف</button></div>`).join('')}${w.o.length?'<small>عرض (م)، ارتفاع (م)، تعداد</small>':''}<div class="row"><button type="button" data-a="addO">+ در / پنجره</button><button type="button" data-a="dup">تکثیر</button><button type="button" data-a="del">حذف دیوار</button></div></details>`).join('');update()}
function update(){const M=S.mats.map(mat),errors=[],title=i=>S.walls[i].name.trim()||'دیوار '+fa(i+1);
const W=S.walls.map((w,i)=>{const L=num(w.L),H=num(w.H),c=num(w.count),T=w.T.trim()?num(w.T):0,x=M[w.mat],o=w.o.map(o=>[num(o.w),num(o.h),num(o.n)]);let err='',r={};const gross=L*H*c,open=o.reduce((s,[a,b,n])=>s+a*b*n,0)*c,net=gross-open;
if(!(L>0&&L<=1000&&H>0&&H<=100&&int(c,10000)&&(!w.T.trim()||T>0&&T<=100)))err='طول، ارتفاع، تعداد یا ضخامت نامعتبر است';else if(o.some(([a,b,n])=>!(a>0&&b>0&&a<=L&&b<=H&&int(n,1000)))||net<-1e-9)err='بازشو نامعتبر یا بزرگ‌تر از دیوار است';else if(x.err)err=mName(+w.mat)+': '+x.err;else{r=unitCalc(x,w.orient,T,net);err=r.err||''}
if(err)errors.push(title(i)+': '+err);return{...r,i,m:+w.mat,x,gross,open,net,err}});
if(!W.length)errors.push('حداقل یک دیوار اضافه کنید');
document.querySelectorAll('.wall').forEach((el,i)=>{el.querySelector('b').textContent=title(i);el.querySelector('summary span').textContent=W[i].err||fa(up(W[i].count))+' عدد خالص'});
document.querySelectorAll('[data-out]').forEach(b=>b.disabled=!!errors.length);
if(errors.length){tables=[];$('report').innerHTML=errors.map(e=>`<p class="err">${esc(e)}</p>`).join('');return}
const sum=(a,k)=>a.reduce((s,x)=>s+x[k],0),used=S.mats.map((m,k)=>({m,k,x:M[k],list:W.filter(w=>w.m===k)})).filter(u=>u.list.length),B=used.map(u=>({...u,...buy(sum(u.list,'count'),u.x)})),groups={},cost=B.reduce((s,b)=>s+(b.x.price?b.cost:0),0),net=sum(W,'net');
W.forEach(w=>{const s=S.walls[w.i],key=[w.m,w.built,s.orient].join('|'),g=groups[key]||=[mName(w.m),w.built,ORIENT[s.orient],0,0];g[3]+=w.net;g[4]+=w.count});
tables=[['جمع کل پروژه',['شرح','مقدار'],[['مساحت ناخالص m²',sum(W,'gross')],['مساحت بازشوها m²',sum(W,'open')],['مساحت خالص m²',net],['حجم بند (ملات/چسب) m³',sum(W,'vol')],...(cost?[['هزینه مصالح قیمت‌دار (تومان)',cost]]:[])]],
['مقدار خرید',['مصالح','ابعاد cm','خالص','پرت','نهایی','پالت','هزینه تومان','وضعیت'],B.map(b=>[mName(b.k),[b.x.l,b.x.w,b.x.h].map(fa).join('×'),b.net,b.extra,b.final,b.packs,b.cost,b.m.ok?'ابعاد تأییدشده':'برآورد اولیه'])],
['تفکیک مصالح و ضخامت',['مصالح','ضخامت cm','چیدمان','سطح خالص','تعداد خالص'],Object.values(groups).map(g=>[...g.slice(0,4),up(g[4])])],
['ریز دیوارها',['دیوار','مصالح','ناخالص','بازشو','خالص','تعداد در m²','تعداد خالص','بند m³'],W.map(w=>[title(w.i),mName(w.m),w.gross,w.open,w.net,w.per,up(w.count),w.vol])]];
const glue=used.filter(u=>u.m.method==='glue');
if(glue.length)tables.push(['چسب',['مصالح','مقدار'],glue.map(u=>[mName(u.k),u.x.glue?fa(u.list.reduce((s,w)=>s+w.net*w.n,0)*u.x.glue)+' کیلوگرم':'مصرف برگه فنی وارد نشده؛ وزن چسب محاسبه نمی‌شود'])]);
if(S.mats.length>1)tables.push(['مقایسه برای کل سطح خالص (یک لایه، راسته)',['مصالح','ضخامت cm','در m²','نهایی با پرت','هزینه تومان'],S.mats.map((m,k)=>{if(M[k].err)return[mName(k),'—','—','—','—'];const r=unitCalc(M[k],'s',0,net),b=buy(r.count,M[k]);return[mName(k),r.built,r.per,b.final,b.cost]})]);
$('report').innerHTML=tables.map(([t,h,rows])=>`<h3>${t}</h3><div class="scroll"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${esc(fa(x))}</td>`).join('')}</tr>`).join('')}</table></div>`).join('')}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
function redraw(open){drawMats();drawWalls(open)}
$('mats').oninput=e=>{const k=e.target.dataset.k,m=S.mats[e.target.closest('[data-i]').dataset.i];
if(k==='type'){Object.assign(m,newMat(e.target.value),{waste:m.waste})}else if(k==='ok')m.ok=e.target.checked;else{if(k==='unit'&&m.unit!==e.target.value){const f=e.target.value==='mm'?10:.1;for(const d of ['l','w','h','j']){const v=num(m[d]);if(v>=0)m[d]=''+Math.round(v*f*1000)/1000}}m[k]=e.target.value;if('lwhj'.includes(k))m.ok=false}
save();if(['type','unit','method'].includes(k))redraw();else{if('lwhj'.includes(k))e.target.closest('[data-i]').querySelector('[data-k=ok]').checked=false;update()}};
$('mats').onclick=e=>{if(e.target.dataset.a!=='delM')return;const k=+e.target.closest('[data-i]').dataset.i;if(!confirm('این مصالح حذف شود؟'))return;S.mats.splice(k,1);S.walls.forEach(w=>{const m=+w.mat;w.mat=''+(m===k?0:m>k?m-1:m)});save();redraw()};
$('addM').onclick=()=>{S.mats.push(newMat('aac'));save();redraw()};
$('walls').oninput=e=>{const k=e.target.dataset.k,w=S.walls[e.target.closest('[data-i]').dataset.i],row=e.target.closest('[data-j]');(row?w.o[row.dataset.j]:w)[k]=e.target.value;save();update()};
$('walls').onclick=e=>{const a=e.target.dataset.a;if(!a)return;const i=+e.target.closest('[data-i]').dataset.i,w=S.walls[i];let open=i;
if(a==='addO')w.o.push({w:'1',h:'2',n:'1'});if(a==='delO')w.o.splice(e.target.closest('[data-j]').dataset.j,1);
if(a==='dup'){S.walls.splice(i+1,0,structuredClone(w));open=i+1}if(a==='del'){if(!confirm('این دیوار حذف شود؟'))return;S.walls.splice(i,1);open=-1}save();drawWalls(open)};
$('add').onclick=()=>{S.walls.push(newWall());save();drawWalls()};
$('reset').onclick=()=>{if(!confirm('کل پروژه پاک شود؟'))return;S=fresh();save();redraw()};
const today=new Date().toLocaleDateString('fa-IR');$('date').textContent=today;
const lines=()=>[['املاک پالادیوم — گزارش متره آجر و بلوک'],[today],...tables.flatMap(([t,h,rows])=>[[],[t],h,...rows]),[],['amlakpalladium.ir'],['برآورد محاسباتی؛ با نقشه اجرایی و پیمان تطبیق دهید.']];
const cell=x=>{if(typeof x==='number')return Math.round(x*1000)/1000;let s=String(x);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
document.querySelectorAll('[data-out]').forEach(b=>b.onclick=async()=>{const k=b.dataset.out;if(k==='print')return print();
if(k==='csv'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines().map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='palladium-brick-block.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return}
const text=lines().map(r=>r.map(fa).join('\t')).join('\n');let ok=true;try{await navigator.clipboard.writeText(text)}catch{const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();ok=document.execCommand('copy');t.remove()}b.textContent=ok?'کپی شد':'کپی نشد';setTimeout(()=>b.textContent='کپی نتایج',1500)});
redraw(0)})();
