/* Palladium project calculator engine. All monetary inputs are TOMAN. Estimates only. */
(function(root){'use strict';
const n=(v)=>{if(typeof v==='string')v=v.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,\s]/g,'').replace(/٫/g,'.');const x=Number(v);return Number.isFinite(x)?x:0;};
const sum=(o,keys)=>keys.reduce((a,k)=>a+n(o[k]),0);
function irr(f){const npv=r=>f.reduce((a,v,i)=>a+v/Math.pow(1+r,i),0),roots=[];let p=-.9,pv=npv(p);for(let k=1;k<=1900;k++){const r=-.9+k/1000,y=npv(r);if(Number.isFinite(pv)&&pv*y<0){let lo=p,hi=r,l=pv;for(let j=0;j<80;j++){const m=(lo+hi)/2,fm=npv(m);if(l*fm<=0)hi=m;else{lo=m;l=fm}}roots.push((lo+hi)/2)}p=r;pv=y}return roots.length===1?roots[0]:null}
function calculateProject(input,boqTotal=0){const x={};['landArea','coverage','density','floors','basements','sellableRatio','landPrice','acquisition','unitCost','structure','masonry','mep','finish','equipment','excavation','permit','design','utilities','legal','management','contingency','inflation','duration','salePrice','commercialPrice','commercialArea','marketing','sellTax','presale','discount','loan','loanRate','loanFee','ownerShare','builderShare','discountRate'].forEach(k=>x[k]=n(input&&input[k]));Object.keys(input||{}).forEach(k=>{if(!(k in x))x[k]=n(input[k])});x.costMode=String((input&&input.costMode)||'unit');const landArea=Math.max(0,x.landArea),foot=landArea*Math.max(0,x.coverage)/100,above=landArea*Math.max(0,x.density)/100,basementTotal=foot*Math.max(0,x.basements),gross=above+basementTotal,sellable=above*Math.max(0,x.sellableRatio)/100,nonSellableAbove=Math.max(0,above-sellable),aboveFloorAverage=x.floors>0?above/x.floors:0,footprintFloorCapacity=foot*Math.max(0,x.floors),footprintUtilization=footprintFloorCapacity?above/footprintFloorCapacity*100:0;
let direct=0; if(x.costMode==='stages') direct=sum(x,['structure','masonry','mep','finish','equipment','excavation']);else if(x.costMode==='boq')direct=Math.max(0,n(boqTotal));else direct=Math.max(0,gross*n(x.unitCost));
const indirect=sum(x,['permit','design','utilities','legal','management']);const contingency=direct*Math.max(0,x.contingency)/100;const midInfl=(Math.pow(1+Math.max(0,x.inflation)/100,Math.max(0,x.duration)/2)-1);const escalated=(direct+contingency+indirect)*(1+midInfl);const landTotal=Math.max(0,x.landPrice)+Math.max(0,x.acquisition);const loanInterest=Math.max(0,x.loan)*Math.max(0,x.loanRate)/100*Math.max(0,x.duration)/24;const finance=loanInterest+Math.max(0,x.loanFee);const saleCosts=Math.max(0,x.marketing)+Math.max(0,x.sellTax)/100*(sellable*Math.max(0,x.salePrice)+Math.max(0,x.commercialArea)*Math.max(0,x.commercialPrice));const totalCost=escalated+landTotal+finance+saleCosts;const revenue=sellable*Math.max(0,x.salePrice)+Math.max(0,x.commercialArea)*Math.max(0,x.commercialPrice);const presaleIncome=sellable*Math.max(0,x.salePrice)*Math.max(0,Math.min(100,x.presale))/100*(1-Math.max(0,Math.min(100,x.discount))/100);const profit=revenue-totalCost;const roi=totalCost?profit/totalCost*100:0;const margin=revenue?profit/revenue*100:0;const area=sellable+Math.max(0,x.commercialArea),t=Math.max(0,x.sellTax)/100,breakEven=area&&t<1?(totalCost-t*revenue)/(area*(1-t)):0;const shareTotal=Math.max(0,x.ownerShare)+Math.max(0,x.builderShare);const ownerProfit=shareTotal?profit*Math.max(0,x.ownerShare)/shareTotal:0;const builderProfit=shareTotal?profit*Math.max(0,x.builderShare)/shareTotal:0;const discountRate=Math.max(0,x.discountRate)/100;const npv=profit/Math.pow(1+discountRate,Math.max(0,x.duration)/12);const geometryWarnings=[];if(above>footprintFloorCapacity+0.01)geometryWarnings.push('زیربنای مبتنی بر تراکم از ظرفیت حاصل‌ضرب سطح اشغال و تعداد طبقات بیشتر است؛ ضوابط و تعاریف تراکم باید کنترل شود.');if(x.basements>0&&landArea>0)geometryWarnings.push('مساحت زیرزمین در این برآورد برابر سطح اشغال فرض شده و محدودیت‌های رمپ، نورگیر و ضوابط پارکینگ لحاظ نشده است.');
return {x,foot,above,aboveFloorAverage,footprintFloorCapacity,footprintUtilization,basementTotal,gross,sellable,nonSellableAbove,direct,indirect,contingency,midInfl,escalated,landTotal,loanInterest,finance,saleCosts,totalCost,revenue,presaleIncome,profit,roi,margin,breakEven,ownerProfit,builderProfit,npv,geometryWarnings};}
function calculateCashFlow(p){
  const duration=Math.max(1,Math.floor(n(p.duration)));
  const monthly=new Map((p.monthlySchedule||[]).map(z=>[n(z.month),z]));
  const loans=new Map((p.loanSchedule||[]).map(z=>[n(z.month),z]));
  const presales=new Map((p.presaleSchedule||[]).map(z=>[n(z.month),z]));
  const caps=new Map((p.capitalSchedule||[]).map(z=>[n(z.month),z]));
  const manualLoanPlan=(p.loanSchedule||[]).length>0;
  const zeroLoan=loans.get(0)||{};
  const zeroDraw=manualLoanPlan?n(zeroLoan.draw):(n(p.drawMonth)===0?n(p.loan):0);
  const zeroPrincipal=manualLoanPlan?n(zeroLoan.principal):0;
  let debt=Math.max(0,zeroDraw-zeroPrincipal);
  let cum=zeroDraw-n(p.landTotal)-zeroPrincipal;
  let peak=Math.max(0,-cum);
  let totalIn=zeroDraw,totalOut=Math.max(0,n(p.landTotal))+zeroPrincipal,totalDrawn=zeroDraw,presaleTotal=0;
  let ownerCapital=0,builderCapital=0,ownerCapitalOutstanding=0,builderCapitalOutstanding=0;
  const rows=[],flows=[cum];
  const presaleSum=[...presales].reduce((a,[m,z])=>a+(m>=1&&m<=duration?n(z.amount):0),0),spread=Math.max(0,n(p.totalRevenue)-presaleSum),feeMonth=Math.min(duration,Math.max(1,n(p.drawMonth)));
  const capitalReturnOwner=Array(duration+1).fill(0),capitalReturnBuilder=Array(duration+1).fill(0);
  const profitDistributionOwner=Array(duration+1).fill(0),profitDistributionBuilder=Array(duration+1).fill(0);
  const eq={landValue:n(p.landValue),ownerCash:0,builderCash:0,ownerAllocated:n(p.ownerAllocatedValue),builderAllocated:n(p.builderAllocatedValue)};
  let ownerNet=-eq.landValue+eq.ownerAllocated,builderNet=eq.builderAllocated;
  for(let m=1;m<=duration;m++){
    const custom=monthly.get(m)||{},loan=loans.get(m)||{},pre=presales.get(m)||{};
    const costSpan=Math.max(1,n(p.costEnd||duration)-n(p.costStart||1)+1);
    const revenueSpan=Math.max(1,n(p.revenueEnd||duration)-n(p.revenueStart||1)+1);
    const cost=custom.cost!==undefined?n(custom.cost):(m>=n(p.costStart||1)&&m<=n(p.costEnd||duration)?n(p.totalCosts)/costSpan:0);
    const revenue=custom.revenue!==undefined?n(custom.revenue):(m>=n(p.revenueStart||1)&&m<=n(p.revenueEnd||duration)?spread/revenueSpan:0);
    const otherIn=n(custom.otherIn),otherOut=n(custom.otherOut);
    const draw=manualLoanPlan?n(loan.draw):(m===n(p.drawMonth)?n(p.loan):0);
    const principal=manualLoanPlan?n(loan.principal):(m>n(p.graceMonths)?Math.min(debt,n(p.loan)/Math.max(1,n(p.repayMonths))):0);
    const interest=(debt+draw)*Math.max(0,n(p.loanRate))/1200+(m===feeMonth?Math.max(0,n(p.loanFee)):0);
    debt=Math.max(0,debt+draw-principal);
    const presale=presales.size?n(pre.amount):0;
    const inflow=revenue+otherIn+presale+draw;
    const outflow=cost+otherOut+interest+principal;
    const net=inflow-outflow;
    cum+=net;peak=Math.max(peak,-cum);totalIn+=inflow;totalOut+=outflow;totalDrawn+=draw;presaleTotal+=presale;
    const cap=caps.get(m)||{},ownerAdd=Math.max(0,n(cap.owner)),builderAdd=Math.max(0,n(cap.builder));
    ownerCapital+=ownerAdd;builderCapital+=builderAdd;ownerCapitalOutstanding+=ownerAdd;builderCapitalOutstanding+=builderAdd;
    let available=Math.max(0,net);const outstanding=ownerCapitalOutstanding+builderCapitalOutstanding;
    if(available>0&&outstanding>0){
      const ownerDue=available*ownerCapitalOutstanding/outstanding;
      capitalReturnOwner[m]=Math.min(ownerCapitalOutstanding,ownerDue);
      capitalReturnBuilder[m]=Math.min(builderCapitalOutstanding,available-capitalReturnOwner[m]);
      const returned=capitalReturnOwner[m]+capitalReturnBuilder[m];
      ownerCapitalOutstanding-=capitalReturnOwner[m];builderCapitalOutstanding-=capitalReturnBuilder[m];available-=returned;
    }
    const share=n(p.ownerShare)+n(p.builderShare)||100;
    if(available>0){profitDistributionOwner[m]=available*n(p.ownerShare)/share;profitDistributionBuilder[m]=available-profitDistributionOwner[m];}
    ownerNet+=capitalReturnOwner[m]+profitDistributionOwner[m]-ownerAdd;
    builderNet+=capitalReturnBuilder[m]+profitDistributionBuilder[m]-builderAdd;
    flows.push(net);
    rows.push({month:m,projectCost:cost,revenue,otherIn,otherOut,draw,interest,principal,net,closing:debt});
  }
  const projectFlows=[-n(p.landTotal),...rows.map(r=>r.revenue+r.otherIn-r.projectCost-r.otherOut)];
  const discountMonthly=Math.pow(1+Math.max(0,n(p.discountRate))/100,1/12)-1;
  const projectNpv=projectFlows.reduce((a,v,i)=>a+v/Math.pow(1+discountMonthly,i),0);
  const irrMonthly=irr(flows);
  const alloc=eq.ownerAllocated+eq.builderAllocated;
  eq.ownerCash=ownerCapital;eq.builderCash=builderCapital;
  eq.ownerContribution=eq.landValue+eq.ownerCash;eq.builderContribution=eq.builderCash;
  const contributionTotal=eq.ownerContribution+eq.builderContribution;
  eq.ownerContributionShare=contributionTotal?eq.ownerContribution/contributionTotal*100:null;
  eq.builderContributionShare=contributionTotal?eq.builderContribution/contributionTotal*100:null;
  eq.ownerAllocationShare=alloc?eq.ownerAllocated/alloc*100:null;
  eq.builderAllocationShare=alloc?eq.builderAllocated/alloc*100:null;
  eq.ownerValueGap=eq.ownerAllocated-eq.ownerContribution;
  eq.builderValueGap=eq.builderAllocated-eq.builderContribution;
  eq.totalValueGap=alloc-contributionTotal;
  return {rows,flows,capitalReturnOwner,capitalReturnBuilder,profitDistributionOwner,profitDistributionBuilder,
    npv:flows.reduce((a,v,i)=>a+v/Math.pow(1+discountMonthly,i),0),projectNpv,
    irrAnnual:irrMonthly===null?null:Math.pow(1+irrMonthly,12)-1,totalIn,totalOut,endingDebt:debt,totalDrawn,
    peakFundingNeed:peak,presaleTotal,ownerNet,builderNet,ownerCapitalOutstanding,builderCapitalOutstanding,
    manualLoanPlan,equityAnalysis:eq};
}
root.PalladiumProjectEngine={calculateProject,calculateCashFlow};
})(typeof window!=='undefined'?window:globalThis);
