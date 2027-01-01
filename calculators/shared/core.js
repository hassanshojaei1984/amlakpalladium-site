(()=>{'use strict';
function num(s){s=String(s??'').trim().replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632);if(/^\d{1,3}([,٬]\d{3})+([.٫]\d+)?$/.test(s))s=s.replace(/[,٬]/g,'');s=s.replace(/[٫\/]/,'.');return /^\d+(\.\d+)?$/.test(s)?Number(s):NaN}
// ابعاد متداول: طول، عرض، ارتفاع، بند (cm)، روش
const TYPES={press:['آجر فشاری',21,10,5.5,1,'mortar'],machine:['آجر ماشینی',20,10,5.5,1,'mortar'],clay:['آجر سفالی',20,10,20,1,'mortar'],cement:['بلوک سیمانی',40,20,20,1,'mortar'],light:['بلوک سبک سیمانی',50,15,20,1,'mortar'],aac:['بلوک AAC (هبلکس)',60,15,25,.3,'glue'],other:['سایر','','','',1,'mortar']};
const ORIENT={s:'راسته',h:'کله',e:'نره'};
const MIX={cs:['ماسه و سیمان',['1:0:6','1:0:5','1:0:4','1:0:3']],csl:['ماسه، سیمان و آهک (باتارد)',['1:1:6','1:2:9','1:1:4']],ready:['ملات خشک آماده بلوک‌چینی',[]],glue:['چسب مخصوص هبلکس',[]]};
function unitCalc(x,orient,T,area){const [lf,hf,t]=orient==='h'?[x.w,x.h,x.l]:orient==='e'?[x.l,x.w,x.h]:[x.l,x.h,x.w];const n=T?Math.round((T+x.j)/(t+x.j)):1,built=n*t+(n-1)*x.j;
if(n<1||(T&&Math.abs(built-T)>1+1e-9))return{err:'ضخامت دیوار با این قطعه و چیدمان سازگار نیست'};
const per=n*1e4/((lf+x.j)*(hf+x.j));return{n,built,per,count:per*area,vol:area*(built-n*t*lf*hf/((lf+x.j)*(hf+x.j)))/100}}
function mix(x,r,net,c){const geo=r.vol,use=geo*x.fill/100,extra=use*c.mw/100,total=use+extra,q={geo,use,extra,total,dry:0,cement:0,sand:0,lime:0,glue:0,ready:0,water:0};
if(x.mortar==='cs'||x.mortar==='csl'){const sum=x.parts.reduce((a,b)=>a+b),part=i=>q.dry*x.parts[i]/sum;q.dry=total*c.dry;q.cement=part(0)*c.cd;q.lime=part(1)*c.ld;q.sand=part(2);q.water=c.wc*(q.cement+q.lime)}
else if(x.mortar==='glue'){q.glueGeo=total*1000*c.ga;q.glue=x.rate?x.rate*net*(1+c.mw/100):q.glueGeo;q.water=q.glue*c.gw}
else{q.ready=x.rate?x.rate*net*(1+c.mw/100):total*c.rd;q.water=q.ready*c.rw}
return q}
window.PL={num,TYPES,ORIENT,MIX,unitCalc,mix};})();
