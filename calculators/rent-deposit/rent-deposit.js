(()=>{'use strict';
const app=document.getElementById('app');if(!app)return;
const KEY='palladium-rent-deposit-v5';
const digits=s=>String(s??'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
const num=s=>{const v=digits(s).replace(/[٬،,\s]/g,'').replace(/٫/g,'.');return Math.max(0,Number(v)||0)};
const fmt=n=>Math.round(Number(n)||0).toLocaleString('fa-IR');
const money=(id,label,val,help='')=>`<div class="rd-field"><label for="${id}">${label}</label><input id="${id}" type="text" inputmode="numeric" autocomplete="off" value="${fmt(val)}" aria-describedby="${id}-help"><small id="${id}-help">${help}</small></div>`;
let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')}catch{}
const s={deposit:150000000,rent:25000000,rate:30000,inc:30,newRate:30000,targetDeposit:150000000,nextDeposit:0,...saved};
app.innerHTML=`<div class="rd-v5">
<section class="rd-card rd-input-card"><div class="rd-section-head"><span class="rd-step">۱</span><div><h2>اطلاعات قرارداد فعلی</h2><p>هر دو مبلغ رهن و اجاره را وارد کنید؛ نرخ تبدیل هم کاملاً در اختیار شماست.</p></div></div>
<div class="rd-fields rd-fields-three">${money('rd-deposit','رهن فعلی (تومان)',s.deposit)}${money('rd-rent','اجاره ماهانه فعلی (تومان)',s.rent)}${money('rd-rate','نرخ تبدیل فعلی',s.rate,'اجاره ماهانه معادل هر ۱ میلیون تومان رهن')}</div>
<div class="rd-total-strip"><span>ارزش کل قرارداد بر مبنای رهن کامل</span><strong id="rd-full">—</strong><small>رهن فعلی + معادل رهنِ اجاره فعلی</small></div></section>
<section class="rd-card rd-convert-card"><div class="rd-section-head"><span class="rd-step">۲</span><div><h2>تبدیل توافق فعلی</h2><p>اسلایدر بین دو حد واقعی حرکت می‌کند: «اجاره کامل بدون رهن» تا «رهن کامل بدون اجاره».</p></div></div>
<div class="rd-range-title"><span>اجاره کامل، بدون رهن</span><b>تغییر ترکیب رهن و اجاره</b><span>رهن کامل، بدون اجاره</span></div>
<input id="rd-current-range" class="rd-main-range" type="range" min="0" max="1" step="1" value="0" aria-label="تبدیل ترکیب رهن و اجاره قرارداد فعلی">
<div class="rd-range-limits"><span id="rd-current-min">۰ رهن</span><span id="rd-current-max">— رهن کامل</span></div>
<div class="rd-pair-grid"><div class="rd-pair"><div class="rd-pair-head"><strong>رهن جدید</strong><span>مبلغ قابل ویرایش</span></div><input id="rd-target-deposit" class="rd-editable" type="text" inputmode="numeric" value="" aria-label="رهن جدید به تومان"><div class="rd-delta" id="rd-deposit-delta">—</div><small class="rd-pair-note">مبلغ قبلی در برابر مبلغ جدید</small></div>
<div class="rd-pair"><div class="rd-pair-head"><strong>اجاره ماهانه جدید</strong><span>مبلغ قابل ویرایش</span></div><input id="rd-target-rent" class="rd-editable" type="text" inputmode="numeric" value="" aria-label="اجاره ماهانه جدید به تومان"><div class="rd-delta" id="rd-rent-delta">—</div><small class="rd-pair-note">مبلغ قبلی در برابر مبلغ جدید</small></div></div>
<p class="rd-inline-help">با تغییر اسلایدر یا وارد کردن دستی هرکدام از دو مبلغ، مبلغ دیگر به‌صورت خودکار و بر اساس نرخ تبدیل بالا اصلاح می‌شود.</p></section>
<section class="rd-card rd-next-card"><div class="rd-section-head"><span class="rd-step">۳</span><div><h2>تبدیل قرارداد برای سال آینده</h2><p>درصد افزایش و نرخ تبدیل سال آینده مستقل هستند؛ سپس ترکیب جدید رهن و اجاره را انتخاب کنید.</p></div></div>
<div class="rd-fields rd-fields-two">${money('rd-increase','درصد افزایش کل قرارداد',s.inc,'مثلاً ۳۰ درصد نسبت به ارزش کل فعلی')}${money('rd-new-rate','نرخ تبدیل سال آینده',s.newRate,'اجاره ماهانه معادل هر ۱ میلیون تومان رهن')}</div>
<div class="rd-total-strip rd-next-total"><span>ارزش کل قرارداد پس از افزایش</span><strong id="rd-next-full">—</strong><small>افزایش روی ارزش کل قرارداد فعلی اعمال می‌شود.</small></div>
<div class="rd-range-title"><span>اجاره کامل، بدون رهن</span><b>ترکیب پیشنهادی سال آینده</b><span>رهن کامل، بدون اجاره</span></div>
<input id="rd-next-range" class="rd-main-range" type="range" min="0" max="1" step="1" value="0" aria-label="تبدیل ترکیب رهن و اجاره سال آینده">
<div class="rd-range-limits"><span>۰ رهن</span><span id="rd-next-max">— رهن کامل</span></div>
<div class="rd-pair-grid"><div class="rd-pair"><div class="rd-pair-head"><strong>رهن سال آینده</strong><span>مبلغ قابل ویرایش</span></div><input id="rd-next-deposit" class="rd-editable" type="text" inputmode="numeric" value="" aria-label="رهن سال آینده"><div class="rd-delta" id="rd-next-deposit-delta">—</div><small class="rd-pair-note">رهن فعلی در برابر رهن پیشنهادی</small></div>
<div class="rd-pair"><div class="rd-pair-head"><strong>اجاره ماهانه سال آینده</strong><span>مبلغ قابل ویرایش</span></div><input id="rd-next-rent" class="rd-editable" type="text" inputmode="numeric" value="" aria-label="اجاره سال آینده"><div class="rd-delta" id="rd-next-rent-delta">—</div><small class="rd-pair-note">اجاره فعلی در برابر اجاره پیشنهادی</small></div></div>
<p class="rd-inline-help">افزایش کل قرارداد ابتدا محاسبه می‌شود؛ سپس با اسلایدر یا ورود دستی، سهم رهن و اجاره سال آینده را جابه‌جا کنید.</p></section>
<div class="rd-actions no-print"><button type="button" class="rd-btn rd-primary" id="rd-save">ذخیره محاسبه</button><button type="button" class="rd-btn" id="rd-print">چاپ / ذخیره PDF</button><button type="button" class="rd-btn" id="rd-csv">خروجی Excel (CSV)</button><button type="button" class="rd-btn rd-quiet" id="rd-reset">بازنشانی</button></div>
<p class="rd-disclaimer">این ابزار برای برآورد و مذاکره است. نرخ تبدیل، درصد افزایش و مبلغ نهایی باید با توافق طرفین تعیین شود؛ نتیجه به‌تنهایی مبنای حقوقی افزایش اجاره‌بها نیست.</p>
</div><div class="rd-print-footer">املاک پالادیوم | ماشین‌حساب تبدیل رهن و اجاره | گزارش محاسباتی</div>`;
const $=id=>document.getElementById(id), val=id=>num($(id).value), put=(id,v)=>{$(id).value=fmt(v)};
let currentFull=0,nextFull=0,updating=false;
function equivalent(d,r,k){return d+(k>0?r/k*1e6:0)}
function rentFrom(full,d,k){return k>0?Math.max(0,(full-d)/1e6*k):0}
function deltaText(id,oldV,newV){const diff=newV-oldV,sign=diff>0?'+':diff<0?'−':'';$(id).innerHTML=`<span>قبلی: <b>${fmt(oldV)}</b></span><span>جدید: <b>${fmt(newV)}</b></span><strong class="${diff>0?'up':diff<0?'down':'same'}">${sign}${fmt(Math.abs(diff))} ${diff>0?'افزایش':diff<0?'کاهش':'بدون تغییر'}</strong>`}
function updateCurrent(source='range'){
 if(updating)return;updating=true;
 const d=val('rd-deposit'),r=val('rd-rent'),k=val('rd-rate');currentFull=equivalent(d,r,k);
 const max=Math.max(0,Math.round(currentFull));const range=$('rd-current-range');range.max=String(Math.max(1,max));
 let td=source==='rent'?Math.max(0,Math.min(max,currentFull-(k>0?val('rd-target-rent')/k*1e6:0))):source==='deposit'?Math.max(0,Math.min(max,val('rd-target-deposit'))):source==='init'?Math.max(0,Math.min(max,s.targetDeposit)):Math.max(0,Math.min(max,val('rd-target-deposit')));
 if(source==='init'&&!s.targetDeposit)td=d;
 const tr=rentFrom(currentFull,td,k);range.value=String(Math.round(td));if(source!=='deposit')put('rd-target-deposit',td);if(source!=='rent')put('rd-target-rent',tr);
 $('rd-full').textContent=fmt(currentFull)+' تومان';$('rd-current-min').textContent='۰ رهن';$('rd-current-max').textContent=fmt(max)+' رهن کامل';
 deltaText('rd-deposit-delta',d,td);deltaText('rd-rent-delta',r,tr);
 updating=false;updateNext(source==='init'?'init':'rebase');
}
function updateNext(mode='rebase',source='range'){
 if(updating)return;updating=true;
 const d=val('rd-deposit'),r=val('rd-rent'),k=val('rd-rate'),inc=val('rd-increase'),nk=val('rd-new-rate');
 currentFull=equivalent(d,r,k);nextFull=currentFull*(1+inc/100);
 $('rd-next-full').textContent=fmt(nextFull)+' تومان';const max=Math.max(0,Math.round(nextFull));$('rd-next-range').max=String(Math.max(1,max));$('rd-next-max').textContent=fmt(max)+' رهن کامل';
 let nd;if(mode==='init')nd=s.nextDeposit?Math.min(max,s.nextDeposit):Math.min(max,d*(1+inc/100));else if(source==='rent')nd=Math.max(0,Math.min(max,nextFull-(nk>0?val('rd-next-rent')/nk*1e6:0)));else if(source==='deposit')nd=Math.max(0,Math.min(max,val('rd-next-deposit')));else nd=Math.min(max,Math.max(0,val('rd-next-deposit')));
 const nr=rentFrom(nextFull,nd,nk);$('rd-next-range').value=String(Math.round(nd));if(source!=='deposit')put('rd-next-deposit',nd);if(source!=='rent')put('rd-next-rent',nr);
 deltaText('rd-next-deposit-delta',d,nd);deltaText('rd-next-rent-delta',r,nr);updating=false;
}
['rd-deposit','rd-rent','rd-rate'].forEach(id=>$(id).addEventListener('input',()=>updateCurrent('range')));
$('rd-current-range').addEventListener('input',()=>updateCurrent('range'));
$('rd-target-deposit').addEventListener('input',()=>updateCurrent('deposit'));
$('rd-target-rent').addEventListener('input',()=>updateCurrent('rent'));
['rd-increase','rd-new-rate'].forEach(id=>$(id).addEventListener('input',()=>updateNext('rebase')));
$('rd-next-range').addEventListener('input',()=>updateNext('rebase','range'));
$('rd-next-deposit').addEventListener('input',()=>updateNext('rebase','deposit'));
$('rd-next-rent').addEventListener('input',()=>updateNext('rebase','rent'));
$('rd-save').addEventListener('click',()=>{const ids=['rd-deposit','rd-rent','rd-rate','rd-target-deposit','rd-increase','rd-new-rate','rd-next-deposit'];const data={};ids.forEach(id=>data[id]=val(id));try{localStorage.setItem(KEY,JSON.stringify(data));$('rd-save').textContent='ذخیره شد ✓';setTimeout(()=>$('rd-save').textContent='ذخیره محاسبه',1400)}catch{$('rd-save').textContent='ذخیره‌سازی ناموفق'}});
$('rd-reset').addEventListener('click',()=>{if(confirm('ورودی‌ها به مقادیر نمونه بازگردند؟')){localStorage.removeItem(KEY);location.reload()}});
$('rd-print').addEventListener('click',()=>window.print());
$('rd-csv').addEventListener('click',()=>{const rows=[['املاک پالادیوم | گزارش تبدیل رهن و اجاره'],['عنوان','مبلغ','واحد'],['رهن فعلی',val('rd-deposit'),'تومان'],['اجاره فعلی',val('rd-rent'),'تومان در ماه'],['نرخ تبدیل فعلی',val('rd-rate'),'تومان اجاره برای هر یک میلیون رهن'],['رهن تبدیل‌شده',val('rd-target-deposit'),'تومان'],['اجاره تبدیل‌شده',val('rd-target-rent'),'تومان در ماه'],['ارزش کل فعلی',currentFull,'تومان'],['درصد افزایش سال آینده',val('rd-increase'),'درصد'],['نرخ تبدیل سال آینده',val('rd-new-rate'),'تومان اجاره برای هر یک میلیون رهن'],['رهن سال آینده',val('rd-next-deposit'),'تومان'],['اجاره سال آینده',val('rd-next-rent'),'تومان در ماه'],['ارزش کل سال آینده',nextFull,'تومان'],[],['املاک پالادیوم | گزارش محاسباتی']];const csv='\ufeff'+rows.map(row=>row.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='palladium-rent-deposit.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
// Format editable amounts as the user types without losing caret position.
app.addEventListener('blur',e=>{if(e.target.matches('input[inputmode="numeric"]'))e.target.value=fmt(num(e.target.value))},true);
['rd-deposit','rd-rent','rd-rate','rd-increase','rd-new-rate'].forEach(id=>put(id,s[id]));
updateCurrent('init');
})();
