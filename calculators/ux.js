(()=>{'use strict';
const digits=s=>String(s??'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
const rawNumber=s=>digits(s).replace(/[٬،,\s]/g,'').replace(/٫/g,'.');
const grouped=s=>{let v=rawNumber(s);if(!v||v==='-'||v==='.')return v;let sign='';if(v[0]==='-'){sign='-';v=v.slice(1)}let p=v.split('.');let integer=p[0].replace(/\D/g,'');let decimal=p.length>1?p.slice(1).join('').replace(/\D/g,''):null;let pretty=(integer||'0').replace(/\B(?=(\d{3})+(?!\d))/g,'٬');return sign+pretty+(decimal!==null?'٫'+decimal:'')};
const digitCount=s=>(digits(s).match(/\d/g)||[]).length;
function formatLive(el){if(!el||el.dataset.grouping==='off'||el.matches('[type=range], [type=checkbox], [type=radio]'))return;let before=el.value, pos=el.selectionStart??before.length, left=digitCount(before.slice(0,pos));let next=grouped(before);if(next!==before){el.value=next;let p=0,n=0;while(p<next.length&&n<left){if(/\d/.test(digits(next[p])))n++;p++}if(/[.٫]$/.test(before.slice(0,pos))){const k=next.indexOf('٫');if(k>=0)p=k+1}try{el.setSelectionRange(p,p)}catch{}}}
function prepareNumeric(el){if(!el||el.dataset.numericReady)return;if(el.type==='number'){el.dataset.originalType='number';el.type='text';el.inputMode='decimal'}if(el.classList.contains('money')||el.classList.contains('numeric-formatted')||el.dataset.originalType==='number'||el.hasAttribute('data-numeric')){el.dataset.numericReady='1';el.setAttribute('autocomplete','off');formatLive(el)}}
function normalizeDate(el){let v=digits(el.value).trim().replace(/[.\-\\]/g,'/').replace(/\s/g,'');if(/^\d{8}$/.test(v))v=v.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1/$2/$3');el.value=v}
function jalaliValid(v){let m=digits(v).match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);if(!m)return false;let y=+m[1],mo=+m[2],d=+m[3];let leap=[1,5,9,13,17,22,26,30].includes(y%33);return y>=1200&&y<=1600&&mo>=1&&mo<=12&&d>=1&&d<=(mo<=6?31:mo<=11?30:leap?30:29)}
function prepareDates(scope=document){scope.querySelectorAll('input.jalali,input.jalali-date,input[data-date-format="jalali"]').forEach(el=>{el.inputMode='numeric';el.autocomplete='off';el.placeholder=el.placeholder||'۱۴۰۵/۰۱/۰۱';el.title='تاریخ شمسی با جداکننده /؛ نمونه: ۱۴۰۵/۰۱/۰۱';normalizeDate(el)})}
function hint(i){const box=i.closest('.field');if(!box||(!box.querySelector('label')?.textContent.includes('تومان')&&!i.dataset.money))return;let h=box.querySelector('.words');if(!h){h=document.createElement('small');h.className='words';box.append(h)}h.textContent=window.tomanWords?window.tomanWords(Number(rawNumber(i.value))):''}
window.tomanWords=n=>{n=Math.round(n);if(!(n>=1000)||!Number.isFinite(n))return'';const p=[];for(const[v,u]of[[1e9,' میلیارد'],[1e6,' میلیون'],[1e3,' هزار'],[1,'']]){const q=Math.floor(n/v);n%=v;if(q)p.push(q.toLocaleString('fa-IR')+u)}return p.join(' و ')+' تومان'};
document.querySelectorAll('input').forEach(el=>{prepareNumeric(el);});prepareDates();
document.addEventListener('focusin',e=>{const i=e.target;if(!i.matches('input'))return;prepareNumeric(i);if(i.matches('.jalali,.jalali-date,[data-date-format="jalali"]')){i.inputMode='numeric';normalizeDate(i)}});
document.addEventListener('input',e=>{const i=e.target;if(!i.matches('input'))return;if(i.matches('.jalali,.jalali-date,[data-date-format="jalali"]')){normalizeDate(i);i.classList.toggle('invalid-date',!!i.value&&!jalaliValid(i.value));}else if(i.dataset.numericReady||i.classList.contains('money')||i.classList.contains('numeric-formatted')||i.dataset.originalType==='number'||i.type==='number'){prepareNumeric(i);formatLive(i);i.classList.remove('invalid');}hint(i)});
document.addEventListener('focusout',e=>{const i=e.target;if(!i.matches('input'))return;if(i.matches('.jalali,.jalali-date,[data-date-format="jalali"]')){normalizeDate(i);i.classList.toggle('invalid-date',!!i.value&&!jalaliValid(i.value));}else if(i.dataset.numericReady||i.classList.contains('money')||i.classList.contains('numeric-formatted'))formatLive(i);hint(i)});
const style=document.createElement('style');style.textContent='.invalid-date{border-color:#b42318!important;box-shadow:0 0 0 2px rgba(180,35,24,.15)!important}input[data-numeric-ready="1"]{font-variant-numeric:tabular-nums}';document.head.append(style);
const tabs=[...document.querySelectorAll('.calc-tabs button,.tabs button')],main=document.querySelector('.calculator-main main,main');if(tabs.length&&main){const nav=document.createElement('div');nav.className='stepnav no-print';for(const[t,d]of[['مرحله قبل',-1],['مرحله بعد',1]]){const b=document.createElement('button');b.type='button';b.className='btn'+(d>0?' primary':'');b.textContent=t;b.onclick=()=>{const k=tabs.findIndex(x=>x.classList.contains('active'))+d;if(tabs[k]){tabs[k].click();tabs[k].parentElement.scrollIntoView({behavior:'smooth'})}};nav.append(b)}main.append(nav)}
})();

/* ورود آسان تاریخ شمسی (درج خودکار /) و اعداد اعشاری */
window.addEventListener('input',e=>{const el=e.target;if(!el||!el.matches||!el.matches('input'))return;
 if(el.matches('.jalali,.jalali-date,[data-date-format="jalali"]')){
  if(el.selectionStart!==el.value.length)return;
  const v=el.value.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[.\-\\,،]/g,'/').replace(/[^0-9/]/g,'').replace(/\/{2,}/g,'/');
  const src=v.split('/'),out=[];let carry='';
  for(let i=0;i<3&&(i<src.length||carry);i++){const s=carry+(src[i]||''),L=i?2:4;out.push(s.slice(0,L));carry=s.slice(L)}
  let r=out.join('/');
  if(!String(e.inputType).startsWith('delete')&&out.length&&out.length<3&&out[out.length-1].length===(out.length===1?4:2))r+='/';
  el.value=r;return}
 if((el.inputMode==='decimal'||el.dataset.originalType==='number')&&/^[,،\/٫]$/.test(e.data||'')&&el.type==='text'){const i=el.selectionStart-1;el.setRangeText('.',i,i+1,'end')}
},true);
