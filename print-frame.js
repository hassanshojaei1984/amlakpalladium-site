/* هدر و فوتر برای چاپ/PDF و خروجی CSV */
(()=>{
const BRAND='املاک پالادیوم | PALLADIUM REAL ESTATE',SITE='www.amlakpalladium.ir',NOTE='برآورد اولیه؛ جایگزین نظر کارشناسی نیست';
const today=()=>new Intl.DateTimeFormat('fa-IR').format(new Date());
window.pfCsv=rows=>[[BRAND],['گزارش',document.title],['تاریخ',today()],[],...rows,[],[NOTE],[SITE]];
let frame,body;
const bar=(a,b)=>{const d=document.createElement('div');d.className='pf-bar';for(const t of[a,b]){const s=document.createElement('span');s.textContent=t;d.append(s)}return d};
addEventListener('beforeprint',()=>{
 if(frame)return;
 const nodes=[...document.body.childNodes].filter(n=>n.nodeName!=='SCRIPT');
 frame=document.createElement('table');frame.className='print-frame';
 const cell=s=>s.insertRow().insertCell();
 cell(frame.createTHead()).append(bar(BRAND,today()));
 body=cell(frame.createTBody());
 cell(frame.createTFoot()).append(bar(SITE,NOTE));
 body.append(...nodes);document.body.prepend(frame);
});
addEventListener('afterprint',()=>{if(frame){frame.replaceWith(...body.childNodes);frame=null}});
})();
