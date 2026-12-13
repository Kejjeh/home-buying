// <calc> The sums of the Home scenarios page. Everything is in today's dollars a year unless it says a month.
// D is the data build.py writes: the plan's pay, tax, spending and health cost for each year, and the places.
function bracketTax(x, br){ let t=0, floor=0; for(const [lim,rate] of br){ if(lim===null||x<=lim) return t+Math.max(0,x-floor)*rate; t+=(lim-floor)*rate; floor=lim; } return t; }
function need(D, spend){ return (spend + D.healthRet) / (1 - D.rtax) / D.swr; }
function pmt(loan, ratePct, years){ const r=ratePct/1200, n=years*12; return r ? loan*r/(1-Math.pow(1+r,-n)) : loan/n; }
function loanLeft(D, y){ let b=D.loans.balance; for(let k=D.start;k<y;k++) b=Math.max(0, b*(1+D.loans.rate)-D.loans.pay); return b; }
// What a home costs to own each year, apart from the mortgage: charges, property tax, insurance, upkeep, utilities, a car.
function ownCosts(s, value){ return 12*s.monthly + s.taxrate*value + s.ins*value + s.upkeep*value + 12*s.util + s.car; }
function cashToBuy(s, price){ const down=price*s.down, loan=(price-down)*(1+(s.ufmip||0)); const m=pmt(loan,s.rate,s.term)+s.monthly+(s.taxrate+s.ins)*price/12;
  const help=Math.max(0, Math.min(s.help, down+price*s.close-.03*price));   // a grant never covers the buyer's own 3%
  return {down, closing:price*s.close, reserve:s.reserve*m, help, total:down+price*s.close+s.reserve*m-help, month:m}; }
/* run(D, s): one scenario, year by year, the same loop as retire_model.age.
   s.mode: 'family' (the plan: stay in the shared place), 'rent' (rent alone from s.year), 'buy' (buy in s.year),
   'buyfi' (stay in the shared place, then buy outright with cash on the day work stops).
   s.year 0 with 'buy' means the first year the cash is there. Returns the age, the path and the first-year costs. */
function run(D, s){
  const fam=12*D.familyRent, salt=(s.conv?D.saltConv:D.salt)[s.mode==='family'?'nyc':s.region], saltHome=D.salt.nyc;
  let a=D.netWorth, bought=null, prevA=a, out={path:[], mode:s.mode};
  const base=D.spendTarget-fam;                      // the plan's retirement spending without the shared rent
  for(let i=0;i<D.years.length;i++){
    const y=D.years[i], g=D.gross[i], real=Math.pow(1+s.appr, y-D.start), price=s.price*real;
    let moved = s.mode==='rent' ? y>=s.year : s.mode==='buy' ? (bought!==null || (s.year ? y>=s.year : false)) : false;
    if(s.mode==='buy' && bought===null){
      const c=cashToBuy(s, price), liquid=a+loanLeft(D,y)-D.cash.roth-s.locked*(y-D.start);
      out.firstCashYear = out.firstCashYear || (liquid>=c.total ? y : 0);
      if(s.year ? y>=s.year : liquid>=c.total){
        const down=price*s.down, loan=(price-down)*(1+(s.ufmip||0));
        bought={y, price, loan, pay:pmt(loan,s.rate,s.term), cash:c, short:Math.max(0,c.total-liquid)};
        a -= down + price*s.close - c.help;
        a -= (down+price*s.close)*(D.ret-s.cashReal)*s.hold;       // the down payment sat in cash for s.hold years first
        moved=true;
      }
    }
    const renting = s.mode==='buy' && !bought && s.rentFrom && y>=s.rentFrom;   // rent there first, then buy
    const st = (moved||renting) ? salt[i] : saltHome[i];
    let net=g-D.fedFica[i]-st, extra=0, tgtSpend=D.spendTarget, debt=0, detail=null;
    if(renting){ extra=12*(s.rent+s.util)+s.car-fam; }
    if(moved && s.mode==='rent'){ extra=12*(s.rent+s.util)+s.car-fam; tgtSpend=base+12*(s.rent+s.util)+s.car; }
    if(bought){
      const k=y-bought.y, infl=1+s.infl, r=s.rate/1200, n=s.term*12;
      const bal=m=> m>=n ? 0 : bought.loan*Math.pow(1+r,m)-bought.pay*(Math.pow(1+r,m)-1)/(r||1e-12);
      const b0=bal(12*k), b1=bal(12*(k+1)), paid=k<s.term ? 12*bought.pay : 0, interest=paid-(b0-b1);
      const dfl=Math.pow(infl,k+.5), value=bought.price*Math.pow(1+s.appr,k);
      const pmi = (s.mipLife || (s.down<.2 && b0>.8*bought.price)) ? s.pmi*bought.loan/dfl : 0;
      const oc=ownCosts(s,value);
      // itemizing: state and local tax (capped) plus mortgage interest, against the standard deduction
      const cap = y<=2029 ? 40000 : 10000, propTax = s.taxrate*value + (s.kind==='house'?0:.35*12*s.monthly);
      const item = Math.min(cap, st+propTax) + interest/dfl;
      const saved = Math.max(0, bracketTax(Math.max(0,g-D.fedStd),D.fed) - bracketTax(Math.max(0,g-Math.max(D.fedStd,item)),D.fed));
      const rin=12*(s.rentIn||0);                  // rent from the other units of a building you live in
      extra = paid/dfl + pmi + oc - saved - fam - rin;
      debt = b1/Math.pow(infl,k+1);
      tgtSpend = base + oc - rin;
      detail={mortgage:paid/dfl/12, charges:s.monthly, tax:s.taxrate*value/12, ins:s.ins*value/12, upkeep:s.upkeep*value/12, util:s.util, car:s.car/12, pmi:pmi/12, saved:saved/12,
              rentIn:rin/12, total:(paid/dfl+pmi+oc-saved-rin)/12, equity:value-debt, value, debt};
      if(k===0){ out.first=detail; out.dti=(paid/12+s.monthly+(s.taxrate+s.ins)*value/12)/(g/12); }
    }
    if(moved && s.mode==='rent' && !out.first) out.first={total:(12*(s.rent+s.util)+s.car)/12, rent:s.rent, util:s.util, car:s.car/12};
    const sd=s.side, sk=sd ? y-sd.year : -1;      // a share of a rental: cash out, yearly cash flow, sale
    if(sd && sk===0) a -= sd.cash;
    a = a*(1+D.ret) + net - D.spend[i] - D.health[i] - extra;
    if(sd && sk>=0 && sk<sd.flows.length){ a += sd.flows[sk]; if(sk===sd.flows.length-1) a += sd.back; }
    let tgt = need(D, tgtSpend) + debt;
    if(s.mode==='buyfi'){ const oc=ownCosts(s,price); tgt = need(D, base+oc) + price*(1+s.close); tgtSpend=base+oc; }
    out.path.push({y, a, tgt, equity: detail?detail.equity:0});
    if(a>=tgt && (s.mode!=='buy' || bought)){
      const prevT = i ? out.path[i-1].tgt : tgt, gap0=prevT-prevA, gap1=tgt-a, f = i&&gap0>0 ? gap0/(gap0-gap1) : 1;
      return Object.assign(out, {age:y-D.birth, exact:y-D.birth-1+Math.min(1,f), year:y, target:tgt, retSpend:tgtSpend, bought, last:detail, liquid:a,
        homeValue: s.mode==='buyfi'?price:(detail?detail.value:0)});
    }
    prevA=a;
  }
  return Object.assign(out, {age:null, bought});
}
function defaults(D, p, over){
  return Object.assign({mode:'buy', year:0, region:p.region, conv:false, kind:p.kind, price:p.price, monthly:p.monthly, taxrate:p.taxrate, ins:p.ins, upkeep:p.upkeep,
    rent:p.rent, util:p.util, car:p.car, close:p.close, down:p.down, reserve:p.reserve, rate:D.market.rate30, term:30, appr:.005, infl:.025, pmi:.006,
    help:0, hold:2, cashReal:.01, locked:12000, rentFrom:0}, over||{});
}
/* rental(o): a rented building held o.hold years, in today's dollars. Returns the cash to close, each year's cash flow,
   what comes back at the sale after costs, loan and tax, and the yearly return after inflation. */
function rental(o){
  const loan=o.price*(1-o.down), pay=pmt(loan,o.rate,o.term), r=o.rate/1200, n=o.term*12;
  const bal=m=> m>=n ? 0 : loan*Math.pow(1+r,m)-pay*(Math.pow(1+r,m)-1)/(r||1e-12);
  const gross=12*o.rent*o.units, depr=.8*o.price/27.5;
  const year=k=>{ const dfl=Math.pow(1+o.infl,k+.5), value=o.price*Math.pow(1+o.appr,k);
    const vac=gross*o.vac, rep=gross*o.rep, mgmt=o.mgmt*(gross-vac), tax=o.taxrate*value, ins=o.ins*value, lic=o.license*o.units;
    const noi0=gross-vac-rep-mgmt-tax-ins-lic, debt=k<o.term?12*pay/dfl:0, interest=(12*pay-(bal(12*k)-bal(12*k+12)))/dfl;
    const birt=o.birt ? .00141*(gross-vac)+.0571*Math.max(0,noi0-interest-depr/dfl) : 0;
    return {gross,vac,rep,mgmt,tax,ins,lic,birt,noi:noi0-birt,debt,cf:noi0-birt-debt}; };
  const H=o.hold, dH=Math.pow(1+o.infl,H), value=o.price*Math.pow(1+o.appr,H), flows=[];
  for(let k=0;k<H;k++) flows.push(year(k).cf);
  const taxSale=(.25*depr*Math.min(H,27.5)+.1807*Math.max(0,value*dH-o.price))/dH, back=value*(1-o.sell)-bal(12*H)/dH-taxSale, cash=o.price*(o.down+o.close);
  const npv=q=>{ let v=-cash; for(let k=0;k<H;k++) v+=flows[k]/Math.pow(1+q,k+.5); return v+back/Math.pow(1+q,H); };
  let lo=-.95, hi=1; for(let i=0;i<60;i++){ const m=(lo+hi)/2; npv(m)>0 ? lo=m : hi=m; }
  const y1=year(0);
  return {loan, pay, cash, reserve:o.reserve*(pay+(o.taxrate+o.ins)*o.price/12), flows, back, irr:lo, y1, cap:y1.noi/o.price, taxSale, value};
}
/* backtest(H, o): the same building bought at the end of each past year and held o.hold years, in the dollars of the time.
   H holds yearly series: hpi (prices), rent (rent index), rate (30-year mortgage), sp (index fund return, %).
   o.live: the owners live in one unit (FHA terms) and would otherwise rent a unit like it; else both units are rented out.
   o.taxrate and o.homestead: the property tax rate and the value exempt for an owner who lives there (Philadelphia's when left out).
   The index fund side puts the same cash in the fund: the cash to close, and every dollar the building costs beyond the alternative. */
function backtest(H, o){
  const out=[], last=H.last;
  for(let Y=H.first; Y<last; Y++){
    const N=Math.min(o.hold, last-Y), price0=o.price*H.hpi[Y]/H.hpi[last], rentAt=y=>o.rent*H.rent[y]/H.rent[last];
    let rate=H.rate[Y]+(o.live?0:o.prem), bal=price0*(1-o.down)*(1+(o.live?o.ufmip:0)), left=360, low=rate;
    const cash0=price0*(o.down+o.close), depr=.8*price0*(o.live?.5:1)/27.5, flows=[-cash0];
    let fundAlt=cash0, fundOwn=0, value=price0, paidIn=0;
    for(let t=1;t<=N;t++){ const y=Y+t, sp=H.sp[y]/100, rent=rentAt(y);
      const mkt=H.rate[y]+(o.live?0:o.prem); if(mkt<=rate-1){ rate=mkt; bal*=1+o.refi; left=360; low=Math.min(low,rate); }
      const r=rate/1200, pay=bal*r/(1-Math.pow(1+r,-left)); let interest=0;
      const b0=bal; for(let m=0;m<12;m++){ const i=bal*r; interest+=i; bal-=pay-i; } left-=12;
      value=price0*H.hpi[y]/H.hpi[Y];
      const tax=(o.taxrate==null?.013998:o.taxrate)*Math.max(0,value-(o.live?(o.homestead==null?80000:o.homestead):0)), ins=o.ins*value, upkeep=o.rep*24*rent, mip=o.live?o.mip*b0:0, units=o.live?1:2, lic=69*units;
      const collected=12*rent*units*(1-o.vac), share=o.live?.5:1;
      const taxable=collected-share*(tax+ins+upkeep+interest)-lic-depr, incomeTax=o.taxRate*taxable;      // a loss saves tax
      const cost=12*pay+mip+tax+ins+upkeep+lic-collected+incomeTax, diff=cost-(o.live?12*rent:0);
      fundAlt=fundAlt*(1+sp)+Math.max(0,diff)*(1+sp/2); fundOwn=fundOwn*(1+sp)+Math.max(0,-diff)*(1+sp/2);
      paidIn+=diff; flows.push(-diff); }
    const net=value*(1-o.sell), gain=Math.max(0,net-price0)*(o.live?.5:1), taxSale=.1807*gain+.25*depr*N, sale=net-bal-taxSale;
    flows[N]+=sale;
    const npv=q=>flows.reduce((v,f,k)=>v+f/Math.pow(1+q,k),0); let lo=-.99, hi=5; for(let i=0;i<80;i++){ const m=(lo+hi)/2; npv(m)>0?lo=m:hi=m; }
    let g=1; for(let t=1;t<=N;t++) g*=1+H.sp[Y+t]/100;
    out.push({year:Y, n:N, full:N===o.hold, price:price0, rent:rentAt(Y), yield:24*rentAt(Y)/price0, rate:H.rate[Y]+(o.live?0:o.prem), low, cash:cash0, paidIn,
      own:sale+fundOwn, alt:fundAlt, sale, irr:lo, sp:Math.pow(g,1/N)-1, value});
  }
  return out;
}
// </calc>
if(typeof module!=='undefined') module.exports={backtest, rental, run, defaults, need, pmt, cashToBuy, ownCosts, loanLeft};
