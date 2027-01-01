(()=>{
const $=i=>document.getElementById(i);
const en=v=>String(v).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫\/]/g,'.').replace(/[^0-9.]/g,'');
const num=v=>parseFloat(en(v))||0, fa=n=>Math.round(n).toLocaleString('fa-IR');
const names=['حق‌الزحمه کارشناسی ملک','هماهنگی با طرفین جهت بازدید از ملک','هزینه بازدید و معرفی ملک','بررسی هویت طرفین','مذاکره و توافق بر شرایط قرارداد','تنظیم و تکمیل اطلاعات قرارداد','ثبت اطلاعات قرارداد در سامانه','پیگیری دریافت کد رهگیری','تهیه تصاویر و معرفی ملک','مشاوره قیمت‌گذاری ملک','',''];
names.forEach(n=>{const d=document.createElement('div');d.className='svc';
d.innerHTML='<label><input type="checkbox">'+(n||'<input type="text" placeholder="سایر خدمت (عنوان)" aria-label="عنوان خدمت دیگر">')+'</label><input inputmode="numeric" placeholder="مبلغ (تومان)" aria-label="مبلغ خدمت به تومان"><select aria-label="پرداخت‌کننده"><option value="h">هر دو (نصف)</option><option value="l">موجر</option><option value="t">مستأجر</option></select>';
d.dataset.n=n;$('svcs').append(d)});
const row=(a,b)=>{const tr=$('inv').insertRow();tr.insertCell().textContent=a;tr.insertCell().textContent=b};
function calc(){
 const sale=$('mode').value==='sale', A=sale?'فروشنده':'موجر', B=sale?'خریدار':'مستأجر';
 const show=(ids,on)=>ids.forEach(i=>$(i).closest('label').style.display=on?'':'none');show(['dep','rent','conv','rate'],!sale);show(['price','ps','pb'],sale);
 $('ll').closest('label').firstChild.textContent='نام '+A;$('tn').closest('label').firstChild.textContent='نام '+B;
 document.querySelectorAll('.svc select').forEach(x=>{x.options[1].text=A;x.options[2].text=B});
 const rentSide=(num($('rent').value)+num($('dep').value)*num($('conv').value)/100)*num($('rate').value)/100*10;
 const sa=sale?num($('price').value)*num($('ps').value)/100*10:rentSide, sb=sale?num($('price').value)*num($('pb').value)/100*10:rentSide, v=num($('vat').value)/100;
 let l=0,t=0;const items=[];
 document.querySelectorAll('.svc').forEach(d=>{const c=d.querySelector('[type=checkbox]'),title=d.dataset.n||d.querySelector('[type=text]').value.trim()||'سایر خدمات',a=num(d.querySelector('[inputmode=numeric]').value)*10,w=d.querySelector('select').value;
  if(!c.checked)return;items.push([title,a?fa(a)+' ریال':'ارائه شد']);l+=w==='l'?a:w==='h'?a/2:0;t+=w==='t'?a:w==='h'?a/2:0});
 $('inv').textContent='';const r=x=>fa(x)+' ریال';
 const money=sale?[['قیمت معامله',fa(num($('price').value))+' تومان'],['درصد فروشنده',(num($('ps').value)).toLocaleString('fa-IR',{maximumFractionDigits:6})+'٪'],['درصد خریدار',(num($('pb').value)).toLocaleString('fa-IR',{maximumFractionDigits:6})+'٪']]:[['ودیعه',fa(num($('dep').value))+' تومان'],['اجاره',fa(num($('rent').value))+' تومان']];
 const total=sa+sb+l+t;
 [['تاریخ',new Date().toLocaleDateString('fa-IR')],['نوع معامله',sale?'خرید و فروش':'رهن و اجاره'],['شماره قرارداد',$('no').value],['ملک',$('pr').value],[A,$('ll').value],[B,$('tn').value],...money,['کل حق دلالی',r(sa+sb)],['سهم '+A,r(sa)],['سهم '+B,r(sb)],...items,['مالیات و عوارض',r(total*v)],['جمع کل',r(total*(1+v))],['قابل پرداخت '+A,r((sa+l)*(1+v))],['قابل پرداخت '+B,r((sb+t)*(1+v))]].forEach(x=>row(...x));
 out.innerHTML=document.querySelector('.inv').innerHTML.replace(/ id="inv"/,'').replace('امضای موجر','امضای '+A).replace('امضای مستأجر','امضای '+B);
}
const out=document.createElement('div');out.id='pinv';document.body.append(out);
const group=e=>{const el=e.target;if(el.matches('#dep,#rent,#price,.svc [inputmode=numeric]')){const x=en(el.value).replace(/\./g,'');el.value=x?Number(x).toLocaleString('en-US'):''}};
const main=$('main');main.addEventListener('input',e=>{group(e);calc()});main.addEventListener('change',calc);
$('print').addEventListener('click',()=>print());calc();
})();
