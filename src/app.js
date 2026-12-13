
const $=id=>document.getElementById(id), usd=x=>(x<0?'-':'')+'$'+Math.round(Math.abs(x)).toLocaleString('en-US'), one=x=>x.toFixed(1);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
$('app').innerHTML='<main>'+BODY+'</main>';
const D=JSON.parse($('data').textContent);
const P=Object.fromEntries(D.places.map(p=>[p.id,p])), LS='home-buying-v1';
const PCT=['down','taxrate','ins','upkeep','close','appr','infl'], NUM=['price','rate','monthly','rent','help','util','car','reserve','locked'];
// ---- saved state: lives in the page itself (script#state); the browser keeps a copy of unsaved changes
let S={}; try{ S=JSON.parse($('state').textContent)||{}; }catch(e){}
let dirtyFlag=false;
try{ const l=JSON.parse(localStorage.getItem(LS)||'null'); if(l&&(l.t||0)>(S.t||0)){ S=l; dirtyFlag=!!l.unsaved; } }catch(e){}
S=Object.assign({t:0, fund:{place:'phc', monthly:1868, apy:3.5, by:'', over:{}}, log:[], listings:[], progs:{}, scen:{place:'phc', mode:'buy', year:0, over:{}},
  chk:{label:'', place:'phc', year:0, debt:Math.round(D.loans.pay/12)}}, S);
for(const k of ['fund','scen','chk']) if(!P[S[k].place]) S[k].place='phc';
let st=S.scen, artifact=null;
if(window.claude&&window.claude.use) window.claude.use('artifact').then(a=>{ artifact=a; },()=>{});
function local(){ try{ localStorage.setItem(LS,JSON.stringify(Object.assign({},S,{unsaved:dirtyFlag}))); }catch(e){} }
function keep(){ local(); }
function dirty(){ S.t=Date.now(); dirtyFlag=true; $('savebar').hidden=false; $('savemsg').textContent='You have changes that are not saved yet.'; local(); }
function doc(s){ const J=x=>JSON.stringify(x).replace(/</g,'\\u003c');
  return '<!DOCTYPE html>\n<html lang="en"><head>'+HEAD+'<style id="css">'+$('css').textContent+'</style></head><body><div id="app"></div><script type="application/json" id="state">'+J(s)+'<\/script><script type="application/json" id="data">'+$('data').textContent+'<\/script><script id="code">'+$('code').textContent+'<\/script></body></html>'; }
$('save').onclick=()=>{
  if(!artifact){ $('savemsg').textContent='Saved in this browser only. Open the page on claude.ai to save it for every device.'; return; }
  $('savemsg').textContent='Saving.'; dirtyFlag=false; local();
  artifact.publish(doc(S)).then(()=>{ $('savebar').hidden=true; },()=>{ dirtyFlag=true; local(); $('savemsg').textContent='Not saved just now. Your changes are kept in this browser; try Save again.'; });
};
if(dirtyFlag) $('savebar').hidden=false;
const today=new Date(), ymd=d=>d.toISOString().slice(0,10), monthName=d=>d.toLocaleDateString('en-US',{month:'long',year:'numeric'});
const placeOptions=()=>[...new Set(D.places.map(p=>p.group))].map(g=>`<optgroup label="${esc(g)}">`+D.places.filter(p=>p.group===g).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')+'</optgroup>').join('');
const yearOptions=first=>`<option value="0">${first}</option>`+Array.from({length:16},(_,i)=>`<option value="${D.start+i}">${D.start+i}</option>`).join('');
const kpi=(key,v,d,main)=>`<div class="kpi${main?' main':''}"><span class="k">${key}</span><span class="v">${v}</span><span class="d">${d}</span></div>`;

// ---- tabs
const TABS=['fund','checker','cities','landlord','programs','report'];
function route(){ const h=(location.hash||'').slice(1), t=TABS.includes(h)?h:'fund';
  for(const x of TABS) $('v-'+x).classList.toggle('on',x===t);
  for(const a of $('tabs').querySelectorAll('a')) a.getAttribute('href')==='#'+t ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'); }
window.addEventListener('hashchange',route);

// ---- cities and scenarios (the first version of this page)
const GLOBAL=['rate','appr','infl','conv','locked'];
function scen(pid, extra){ const g={}; for(const k of GLOBAL) if(k in st.over) g[k]=st.over[k];
  return defaults(D, P[pid], Object.assign(g, pid===st.place?st.over:{}, extra||{})); }
const plan=run(D, defaults(D, D.places[0], {mode:'family'}));
const later=r=> r.age==null ? 'never' : (r.exact-plan.exact>=0?'+':'')+one(r.exact-plan.exact)+' yrs';

function fill(){
  const s=scen(st.place,{mode:st.mode, year:st.year});
  for(const k of NUM) $(k).value=+(+s[k]).toFixed(2);
  for(const k of PCT) $(k).value=+(s[k]*100).toFixed(2);
  $('conv').checked=s.conv; $('place').value=st.place; $('mode').value=st.mode; $('year').value=st.year;
  const buy=st.mode==='buy', rent=st.mode==='rent';
  $('year').disabled=!(buy||rent); if(rent&&!st.year){ st.year=2028; $('year').value=2028; }
}
function draw(){
  const s=scen(st.place,{mode:st.mode, year:st.year}), r=run(D,s), p=P[st.place];
  const k=[], add=(key,v,d,main)=>k.push(`<div class="kpi${main?' main':''}"><span class="k">${key}</span><span class="v">${v}</span><span class="d">${d}</span></div>`);
  add('Stop working at', r.age==null?'never':r.age, r.age==null?'the savings never reach the target':`${later(r)} against the plan's ${plan.age}`, true);
  if(st.mode==='buy'&&r.bought){ const b=r.bought;
    add('You buy in', b.y, s.year? (b.short>0?`<span class="pill bad">${usd(b.short)} short that year</span>`:'<span class="pill good">cash is there</span>') : 'the first year the cash is there');
    add('Cash needed', usd(b.cash.total), `${usd(b.cash.down)} down, ${usd(b.cash.closing)} closing, ${usd(b.cash.reserve)} kept back`+(b.cash.help?`, less ${usd(b.cash.help)} grant`:''));
    add('Cost a month, year one', usd(r.first.total), `housing is ${Math.round(r.dti*100)}% of pay `+(r.dti<=.28?'<span class="pill good">under 28%</span>':'<span class="pill warn">over 28%</span>'));
    add('Home equity when you stop', usd(r.last.equity), `on top of ${usd(r.liquid)} of savings`);
  } else if(st.mode==='buy'){ add('You buy in','never','the cash is never there on these figures'); }
  else if(st.mode==='rent'){ add('Cost a month', usd(r.first?r.first.total:0), `against ${usd(D.familyRent)} now`); add('Savings needed to stop', usd(r.target||0), `the plan needs ${usd(plan.target)}`); }
  else if(st.mode==='buyfi'&&r.age!=null){ add('You pay in cash', usd(r.homeValue*(1+s.close)), `in ${r.year}, with closing costs`); add('Savings left after', usd(r.liquid-r.homeValue*(1+s.close)), `for ${usd(r.retSpend)} a year of spending`); }
  else add('Savings needed to stop', usd(plan.target), `for ${usd(D.spendTarget)} a year`);
  $('kpis').innerHTML=k.join('');
  const f=r.first, rows=[];
  if(f&&st.mode==='buy'){ const line=(a,b,c)=>rows.push(`<tr><td>${a}</td><td class="n">${usd(b)}</td><td><small>${c||''}</small></td></tr>`);
    line('Mortgage', f.mortgage, `${usd(r.bought.loan)} at ${s.rate}% over 30 years; inflation shrinks it every year`);
    if(f.charges) line(s.kind==='coop'?'Maintenance':'Common charges and tax', f.charges, s.kind==='coop'?'includes the building\'s property tax and usually heat':'');
    if(f.tax) line('Property tax', f.tax); line('Insurance', f.ins); line('Upkeep', f.upkeep); line('Utilities', f.util);
    if(f.car) line('Car', f.car, 'you would need one'); if(f.pmi) line('Mortgage insurance', f.pmi, 'until the loan is under 80% of the price');
    if(f.saved) line('Income tax saved by itemizing', -f.saved, 'mortgage interest and state tax; smaller from 2030 when the state tax cap drops');
    rows.push(`<tr><td><strong>All in, a month</strong></td><td class="n"><strong>${usd(f.total)}</strong></td><td><small>renting alone there: ${usd(s.rent+s.util+s.car/12)}; the shared place: ${usd(D.familyRent)}</small></td></tr>`);
    $('costs').innerHTML='<thead><tr><th>First year, a month</th><th class="n">$</th><th></th></tr></thead><tbody>'+rows.join('')+'</tbody>';
  } else $('costs').innerHTML='';
  $('costs').parentNode.style.display=rows.length?'':'none';
  $('rnote').textContent='Price source: '+p.src+'.';
  table(); keep();
}
function table(){
  const lo=42, hi=62, pos=x=>Math.max(0,Math.min(100,(x-lo)/(hi-lo)*100));
  let h='<thead><tr><th>Place</th><th class="n">Price</th><th class="n">Cash to buy</th><th class="n">Can buy</th><th class="n">A month, year one</th><th class="n">Rent alone from 2028</th><th class="n">Buy when the cash is there</th><th class="n">Buy with cash when you stop</th><th>Age if you buy<div class="axis"><span>'+lo+'</span><span>'+(lo+hi)/2+'</span><span>'+hi+'</span></div></th></tr></thead><tbody>', g='';
  h+=`<tr><td>Stay in the shared place (the plan)</td><td class="n"></td><td class="n"></td><td class="n"></td><td class="n">${usd(D.familyRent)}</td><td class="n"></td><td class="n"></td><td class="n"></td><td><div class="bar" title="The plan: ${one(plan.exact)}"><i style="width:${pos(plan.exact)}%"></i><b style="left:${pos(plan.exact)}%"></b></div></td></tr>`;
  for(const p of D.places){
    if(p.group!==g){ g=p.group; h+=`<tr class="grp"><td colspan="9">${esc(g)}</td></tr>`; }
    const b=run(D,scen(p.id,{mode:'buy',year:0})), r=run(D,scen(p.id,{mode:'rent',year:2028})), f=run(D,scen(p.id,{mode:'buyfi'}));
    const age=x=>x.age==null?'never':one(x.exact);
    h+=`<tr data-id="${p.id}"${p.id===st.place?' class="pick"':''}><td>${esc(p.name)}</td><td class="n">${usd(scen(p.id).price)}</td><td class="n">${b.bought?usd(b.bought.cash.total):''}</td><td class="n">${b.bought?b.bought.y:'never'}</td><td class="n">${b.first?usd(b.first.total):''}</td><td class="n">${age(r)}</td><td class="n"><strong>${age(b)}</strong></td><td class="n">${age(f)}</td><td><div class="bar" title="${esc(p.name)}: stop at ${age(b)}, ${later(b)} against the plan"><i style="width:${b.age==null?100:pos(b.exact)}%"></i><b style="left:${pos(plan.exact)}%"></b></div></td></tr>`;
  }
  $('all').innerHTML=h+'</tbody>';
}
function words(){
  const R=(id,o)=>run(D,defaults(D,P[id],o||{})), b0=R('bx0'), b1=R('bx1'), r1=R('bx1',{mode:'rent',year:2028}), r0=R('bx0',{mode:'rent',year:2028});
  const q=R('qns'), bk=R('bkn'), alb=R('alb'), albr=R('alb',{mode:'rent',year:2028}), pit=R('pit'), pitf=R('pit',{mode:'buyfi'}), rocf=R('roc',{mode:'buyfi'}), f0=R('bx0',{mode:'buyfi'}), f1=R('bx1',{mode:'buyfi'}), hf=R('bx1',{help:60000});
  const ph=R('phc'), phr=R('phc',{mode:'rent',year:2028}), phcar=R('phc',{car:6500}), phny=R('phc',{conv:true});
  const cheap=D.places.filter(p=>p.kind==='house'&&p.id!=='phc').map(p=>R(p.id)).filter(x=>x.age!=null).map(x=>x.exact), lo=Math.min(...cheap), hi=Math.max(...cheap);
  const phrb=R('phc',{rentFrom:2028});
  $('answer').innerHTML=`<h2>The plan in short</h2><ul>
   <li><strong>The house:</strong> Philadelphia, at about the city's median of ${usd(P.phc.price)}. It needs about <strong>${usd(ph.bought.cash.total)}</strong> in cash (10% down, closing costs and six months of costs kept back) and costs about ${usd(ph.first.total)} a month all in.</li>
   <li><strong>When:</strong> about <strong>${ph.bought.y}</strong> if the plan's savings start in January and retirement accounts are left alone. Today you have about ${usd(D.cash.spendable)} to spend and a net worth of ${usd(D.netWorth)}.</li>
   <li><strong>What it costs you:</strong> you stop working at <strong>${ph.age}</strong> instead of ${plan.age}. Renting in Philadelphia from 2028 and then buying gives ${phrb.age}. With a car it is ${phcar.age}.</li>
   <li><strong>Help you fit today:</strong> Pennsylvania's K-FIT loan is 5% of the price, about ${usd(P.phc.price*.05)}, forgiven over ten years. See Programs.</li></ul>`;
  $('findings').innerHTML=[
   `Owning a small Bronx co-op beats renting alone by about ${one(r0.exact-b0.exact)} years (studio) to ${one(r1.exact-b1.exact)} years (one-bedroom) of working life. The rent you would pay alone never ends, so the savings target rises to cover it; a co-op's maintenance (${usd(P.bx0.monthly)} to ${usd(P.bx1.monthly)} a month at the median listing) is a much smaller bill to carry into retirement.`,
   `Against the plan (staying in the shared place for good), the studio costs ${one(b0.exact-plan.exact)} years and the one-bedroom ${one(b1.exact-plan.exact)}. Most of that is the monthly gap over $1,210 while you work, not the down payment.`,
   `The middle of the Queens market (${usd(P.qns.price)}) needs ${usd(q.bought.cash.total)} and stops you at ${q.age}; the Brooklyn median (${usd(P.bkn.price)}) needs ${usd(bk.bought.cash.total)}, cannot be bought before ${bk.bought.y} and stops you at ${bk.age}. Price is the lever: each extra $100,000 of home costs roughly two to three years.`,
   `Albany looks natural because your client is there, and renting there (about ${usd(P.alb.rent)}) stops you at ${albr.age}, better than renting alone in the city. Buying the county's median house (${usd(P.alb.price)}) stops you at ${alb.age}: the property tax alone is about ${usd(P.alb.price*P.alb.taxrate/12)} a month. Leaving the city saves about ${usd(D.salt.nyc[0]-D.salt.ny[0])} a year of city income tax, which a car uses up.`,
   `Philadelphia works because three things line up: a one-bedroom rents for about ${usd(P.phc.rent)} against $2,400 here, the median home is ${usd(P.phc.price)}, and you can live there without a car. Pennsylvania and the city's wage tax together come to about ${usd(D.salt.pa_phl[0])} a year on your pay against ${usd(D.salt.nyc[0])} for New York State and City. Two things undo it: a car (buying then stops you at ${phcar.age}, not ${ph.age}) and New York still taxing your pay (${phny.age}).`,
   `The mortgage rate is ${D.market.rate30}% (Freddie Mac, week of December 10), up from ${D.market.rate_year_ago}% a year ago. On the Bronx one-bedroom a rate of 6% changes the answer by about ${one(R('bx1').exact-R('bx1',{rate:6}).exact)} years, so waiting for lower rates is not worth much at these prices; the price and the maintenance matter more.`,
   `A HomeFirst grant of $60,000 on the one-bedroom would let you buy in ${hf.bought.y} instead of ${b1.bought.y} and stop ${one(b1.exact-hf.exact)} years sooner. It is free money if you qualify and would stay 15 years, and your pay only fits under its limit for about two more years.`,
   `If you can wait, buying outright when you stop adds ${one(f0.exact-plan.exact)} years for a Bronx studio and ${one(f1.exact-plan.exact)} for the one-bedroom, with no mortgage, no board ratios and the choice of any city or country.`
  ].map(x=>'<li>'+x+'</li>').join('');
  $('exact').textContent=one(plan.exact); $('asof').textContent=new Date(D.asOf+'T12:00').toLocaleDateString('en-US',{month:'long',day:'numeric'});
  const S=[['30-year mortgage rate '+D.market.rate30+'%, 15-year '+D.market.rate15+'%','Freddie Mac Primary Mortgage Market Survey, week of December 10, 2026','official','https://www.freddiemac.com/pmms'],
   ['Bronx co-op asking prices and maintenance','StreetEasy, 48 live listings read December 13, 2026','listings','https://streeteasy.com/for-sale/bronx'],
   ['Bronx co-op median sale $243,500, third quarter 2026','Hudson Gateway Association of Realtors, via Milton Coste','secondary','https://miltoncoste.com/reports/bronx-q3-2026'],
   ['Condo and co-op median sales by borough and neighborhood','PropertyShark, city records January 1 to November 15, 2026','secondary of official','https://www.propertyshark.com/Real-Estate-Reports/2026/12/03/NYC-house-prices-vs-condos-and-co-ops/'],
   ['Citywide asking price $995,000; break-even 14.5 years','StreetEasy October 2026, via QNS','secondary','https://qns.com/2026/11/queens-jumps-asking-price-homes-rent-october-2026/'],
   ['Metro home values and rents','Zillow November 2026 market report','index','https://www.zillow.com/research/november-2026-market-report/'],
   ['Albany County median sale $360,000 (January to August 2026)','Greater Capital Association of Realtors','official','https://gcar.com/wp-content/uploads/Albany-County-96.pdf'],
   ['Albany rent $1,505','Apartment List, December 2026','index','https://www.apartmentlist.com/rent-report/ny/albany'],
   ['Property tax rates by county','Property Tax Almanac','secondary','https://propertytaxalmanac.com/counties/'],
   ['Philadelphia median sale $280,000, third quarter 2026','JG Real Estate market report','secondary','https://jg-realestate.com/blog/philadelphia-real-estate-market-report-q3-2026/'],
   ['Philadelphia one-bedroom rent $1,290','Apartment List, December 2026','index','https://www.apartmentlist.com/rent-report/pa/philadelphia'],
   ['Philadelphia wage tax 3.735%, property tax 1.3998% with an $80,000 homestead exemption, transfer tax 4.578%','City of Philadelphia','official','https://www.phila.gov/services/payments-assistance-taxes/property-taxes/real-estate-tax'],
   ['New York\'s rule for remote workers','Matter of Zelinsky, Appellate Division, July 2, 2026','official','https://www.nycourts.gov/reporter/current/3dseries/2026/2026_04251.shtml'],
   ['HomeFirst rules and limits','NYC Housing Preservation and Development','official','https://www.nyc.gov/site/hpd/services-and-information/homefirst-down-payment-assistance-program.page'],
   ['SONYMA rates','New York State Homes and Community Renewal','official','https://hcr.ny.gov/current-rates'],
   ['2027 conforming loan limit $855,400','Federal Housing Finance Agency','official','https://www.fhfa.gov/news/news-release/fhfa-announces-conforming-loan-limit-for-2027'],
   ['Pay, tax, spending, returns and the target','Retirement model '+D.model+'; net worth from the dashboard, '+D.asOf,'yours',''],
   ['Insurance, upkeep, utilities, car, closing costs, co-op monthly charges outside the Bronx, other states\' tax rates','My estimates; change them under More assumptions','assumption','']];
  $('sources').innerHTML='<thead><tr><th>Figure</th><th>Source</th><th>Kind</th></tr></thead><tbody>'+S.map(([a,b,c,u])=>`<tr><td>${esc(a)}</td><td>${u?`<a href="${u}">${esc(b)}</a>`:esc(b)}</td><td><small>${c}</small></td></tr>`).join('')+'</tbody>';
}

$('place').innerHTML=placeOptions();
$('year').innerHTML=yearOptions('When the cash is there');
function pick(id){ const g={}; for(const k of GLOBAL) if(k in st.over) g[k]=st.over[k]; st.place=id; st.over=g; fill(); draw(); }
$('place').onchange=e=>pick(e.target.value);
$('mode').onchange=e=>{ st.mode=e.target.value; if(st.mode==='buy') st.year=0; fill(); draw(); };
$('year').onchange=e=>{ st.year=+e.target.value; draw(); };
for(const k of NUM) $(k).oninput=e=>{ if(e.target.value!==''){ st.over[k]=+e.target.value; draw(); } };
for(const k of PCT) $(k).oninput=e=>{ if(e.target.value!==''){ st.over[k]=+e.target.value/100; draw(); } };
$('conv').onchange=e=>{ st.over.conv=e.target.checked; draw(); };
$('reset').onclick=()=>{ st.over={}; fill(); draw(); };
$('all').onclick=e=>{ const tr=e.target.closest('tr[data-id]'); if(tr){ pick(tr.dataset.id); $('place').scrollIntoView({behavior:'smooth',block:'center'}); } };
function hoods(){ const H=D.philly; $('ph_n').textContent=H.n;
  $('hoods').innerHTML='<thead><tr><th>Neighborhood</th><th class="n">Listings</th><th class="n">Median asking</th><th class="n">Square feet</th><th class="n">Cash to buy</th><th class="n">A month, year one</th><th class="n">Stop working at</th><th>Getting around</th></tr></thead><tbody>'+
   [['All '+H.n+' listings',H.n,H.median,H.sqft,'']].concat(H.hoods).map(([n,c,price,sq,tr])=>{ const r=run(D,defaults(D,P.phc,{price})); 
     return `<tr><td>${esc(n)}</td><td class="n">${c}</td><td class="n">${usd(price)}</td><td class="n">${sq.toLocaleString('en-US')}</td><td class="n">${r.bought?usd(r.bought.cash.total):''}</td><td class="n">${r.first?usd(r.first.total):''}</td><td class="n">${r.age==null?'never':one(r.exact)}</td><td><small>${esc(tr)}</small></td></tr>`; }).join('')+'</tbody>'; }

// ---- house fund
function fundScen(){ const f=S.fund; return defaults(D,P[f.place],f.over); }
function latest(){ const l=S.log.slice().sort((a,b)=>a.d<b.d?-1:1); return l.length?l[l.length-1]:null; }
function fundFill(){ const f=S.fund, s=fundScen(); $('f_place').value=f.place; $('f_price').value=Math.round(s.price); $('f_down').value=+(s.down*100).toFixed(1); $('f_close').value=+(s.close*100).toFixed(1);
  $('f_reserve').value=s.reserve; $('f_help').value=s.help; $('f_monthly').value=f.monthly; $('f_apy').value=f.apy; $('f_by').value=f.by||''; if(!$('l_date').value) $('l_date').value=ymd(today); }
function fundDraw(){
  const f=S.fund, s=fundScen(), c=cashToBuy(s,s.price), last=latest(), have=last?last.amt:0, i=f.apy/1200;
  let bal=have, n=0; while(bal<c.total&&n<600&&(f.monthly>0||i>0)){ bal=bal*(1+i)+f.monthly; n++; } const never=bal<c.total;
  const when=new Date(today.getFullYear(), today.getMonth()+n, 1), days=Math.round((when-today)/864e5);
  const buyYear=Math.max(D.start, when.getFullYear()), r=run(D,Object.assign({},s,{mode:'buy',year:buyYear}));
  let k=kpi('Cash needed', usd(c.total), `for a ${usd(s.price)} house`, true);
  k+=kpi('Set aside', usd(have), last?`read ${last.d}`:'no reading yet');
  k+=kpi('Funded by', never?'never':monthName(when), never?'raise the monthly amount':(n?`${n} months, ${days} days from today`:'you are there'));
  if(f.by){ const [y,m]=f.by.split('-').map(Number), N=(y-today.getFullYear())*12+(m-1-today.getMonth());
    if(N>0){ const g=Math.pow(1+i,N), need=(c.total-have*g)*(i?i/(g-1):1/N); k+=kpi('To buy by '+monthName(new Date(y,m-1,1)), usd(Math.max(0,need)), need<=f.monthly?'<span class="pill good">your amount covers it</span>':`<span class="pill warn">${usd(need-f.monthly)} more a month</span>`); }
    else k+=kpi('Buy-by date','passed','pick a later month'); }
  k+=kpi('Stop working at', r.age==null?'never':r.age, r.age==null?'':`buying in ${buyYear}; the plan without a house is ${plan.age}`);
  $('f_kpis').innerHTML=k;
  const pct=c.total?Math.min(100,have/c.total*100):0;
  $('f_meter').innerHTML=`<i style="width:${pct}%"></i>`; $('f_meter').title=`${usd(have)} of ${usd(c.total)}`;
  $('f_meternote').textContent=`${usd(have)} of ${usd(c.total)} set aside, ${Math.round(pct)}%. ${usd(Math.max(0,c.total-have))} to go.`;
  $('f_break').innerHTML='<thead><tr><th>The cash you need</th><th class="n">$</th><th></th></tr></thead><tbody>'+
   [['Down payment',c.down,`${+(s.down*100).toFixed(1)}% of the price`+(s.down<.2?'; under 20% adds mortgage insurance':'')],['Closing costs',c.closing,P[f.place].region==='pa_phl'?'includes half of Philadelphia\'s 4.578% transfer tax':'title, lender fees and taxes'],
    ['Kept back after closing',c.reserve,`${s.reserve} months of mortgage, tax and insurance (${usd(c.month)} a month)`]].concat(c.help?[['Help from a program',-c.help,'cannot cover your own 3%']]:[]).concat([['Total',c.total,'']])
   .map(([a,b,d],j,arr)=>`<tr><td>${j===arr.length-1?'<strong>'+a+'</strong>':a}</td><td class="n">${j===arr.length-1?'<strong>'+usd(b)+'</strong>':usd(b)}</td><td><small>${d}</small></td></tr>`).join('')+'</tbody>';
  const left=D.investMonth-f.monthly;
  $('f_split').innerHTML='<thead><tr><th>Your '+usd(D.investMonth)+' a month</th><th class="n">$</th><th></th></tr></thead><tbody>'+
   `<tr><td>House fund</td><td class="n">${usd(f.monthly)}</td><td><small>a savings account, not stocks: you need it within a few years</small></td></tr>`+
   `<tr><td>Left for investing</td><td class="n">${usd(left)}</td><td><small>${left>=1000?'covers the Roth IRA ($625) and the HSA ($375) in full':left>=0?'under the $1,000 a month the Roth IRA and HSA take':'the fund is taking more than the whole target'}</small></td></tr></tbody>`;
  $('f_note').textContent='The retirement age assumes the plan\'s savings and puts everything beyond the Roth IRA and HSA toward the house until you buy. Prices are held at today\'s level; add about 3% a year if you expect them to rise. Price source: '+P[f.place].src+'.';
  const l=S.log.slice().sort((a,b)=>a.d<b.d?1:-1);
  $('log').innerHTML=l.length?'<thead><tr><th>Date</th><th class="n">Balance</th><th>Note</th><th></th></tr></thead><tbody>'+l.map(x=>`<tr><td>${esc(x.d)}</td><td class="n">${usd(x.amt)}</td><td>${esc(x.note||'')}</td><td><button class="small" data-del="${x.id}" type="button">Remove</button></td></tr>`).join('')+'</tbody>'
    :'<tbody><tr><td>No readings yet. Open a savings account for the fund, then add its balance here.</td></tr></tbody>';
}
$('f_place').innerHTML=placeOptions(); 
$('f_place').onchange=e=>{ S.fund.place=e.target.value; S.fund.over={}; fundFill(); fundDraw(); dirty(); };
for(const [id,key,div] of [['f_price','price',1],['f_down','down',100],['f_close','close',100],['f_reserve','reserve',1],['f_help','help',1]])
  $(id).oninput=e=>{ if(e.target.value!==''){ S.fund.over[key]=+e.target.value/div; fundDraw(); dirty(); } };
$('f_monthly').oninput=e=>{ S.fund.monthly=+e.target.value||0; fundDraw(); dirty(); };
$('f_apy').oninput=e=>{ S.fund.apy=+e.target.value||0; fundDraw(); dirty(); };
$('f_by').onchange=e=>{ S.fund.by=e.target.value; fundDraw(); dirty(); };
$('l_add').onclick=()=>{ const d=$('l_date').value, amt=+$('l_amt').value; if(!d||$('l_amt').value===''||amt<0) return; S.log.push({id:Date.now().toString(36), d, amt, note:$('l_note').value.trim()}); $('l_amt').value=''; $('l_note').value=''; fundDraw(); dirty(); };
$('log').onclick=e=>{ const b=e.target.closest('[data-del]'); if(b){ S.log=S.log.filter(x=>x.id!==b.dataset.del); fundDraw(); dirty(); } };

// ---- listing checker
function chkScen(c, price){ const p=P[c.place], pr=price||c.price||p.price;
  const tax = c.tax!=null&&c.tax!=='' ? +c.tax : (p.region==='pa_phl' ? Math.max(0,pr-80000)*.013998 : p.taxrate*pr), ins = c.ins!=null&&c.ins!=='' ? +c.ins : p.ins*pr;
  const o={price:pr, taxrate:tax/pr, ins:ins/pr, monthly:(+c.hoa||0)+(p.kind==='house'?0:p.monthly), mode:'buy', year:+c.year||0, appr:0};
  if(c.down!=null&&c.down!=='') o.down=+c.down/100; if(c.rate!=null&&c.rate!=='') o.rate=+c.rate; if(c.help) o.help=+c.help;
  return defaults(D,p,o); }
function chkCalc(c, price){ const s=chkScen(c,price), r=run(D,s), loan=s.price*(1-s.down), pay=pmt(loan,s.rate,s.term), pmi=s.down<.2?s.pmi*loan/12:0;
  const y=r.bought?r.bought.y:(s.year||D.start), income=D.gross[Math.max(0,D.years.indexOf(y))]/12, tax=s.taxrate*s.price/12, ins=s.ins*s.price/12;
  const piti=pay+tax+ins+s.monthly+pmi, debt=+c.debt||0, cc=cashToBuy(s,s.price);
  return {s,r,loan,pay,pmi,tax,ins,piti,income,front:piti/income,back:(piti+debt)/income,cc,y}; }
function maxPrice(c, test){ let lo=20000, hi=3e6; for(let i=0;i<40;i++){ const m=(lo+hi)/2; test(chkCalc(c,m)) ? lo=m : hi=m; } return lo; }
const ratio=(x,a,b)=>`<span class="pill ${x<=a?'good':x<=b?'warn':'bad'}">${Math.round(x*100)}%</span>`;
function chkFill(){ const c=S.chk, p=P[c.place], s=chkScen(c); $('c_label').value=c.label||''; $('c_place').value=c.place; $('c_year').value=c.year||0;
  $('c_price').value=Math.round(s.price); $('c_down').value=+(s.down*100).toFixed(1); $('c_rate').value=s.rate; $('c_tax').value=c.tax??''; $('c_ins').value=c.ins??''; $('c_hoa').value=c.hoa||0; $('c_help').value=c.help||0; $('c_debt').value=c.debt||0; }
function chkDraw(){
  const c=S.chk, x=chkCalc(c), {s,r}=x;
  let k=kpi('Payment a month', usd(x.piti), 'mortgage, tax, insurance'+(s.monthly?', fees':'')+(x.pmi?', mortgage insurance':''), true);
  k+=kpi('Housing share of pay', ratio(x.front,.28,.33), `lenders like 28% or less; your pay ${usd(x.income)} a month in ${x.y}`);
  k+=kpi('All debt share of pay', ratio(x.back,.36,.45), 'lenders like 36% or less and stop near 45%');
  k+=kpi('Cash to close', usd(x.cc.down+x.cc.closing-x.cc.help), `${usd(x.cc.total)} with ${s.reserve} months kept back`);
  k+=kpi('Stop working at', r.age==null?'never':r.age, r.bought?`buying in ${r.bought.y}`+(r.bought.short>0?`; <span class="pill bad">${usd(r.bought.short)} short that year</span>`:''):'the cash is never there');
  $('c_kpis').innerHTML=k;
  const f=r.first, rows=[], line=(a,b,d)=>rows.push(`<tr><td>${a}</td><td class="n">${usd(b)}</td><td><small>${d||''}</small></td></tr>`);
  line('Mortgage', x.pay, `${usd(x.loan)} at ${s.rate}% over 30 years`); line('Property tax', x.tax, P[c.place].region==='pa_phl'&&(c.tax==null||c.tax==='')?'1.3998% after the $80,000 homestead exemption':''); line('Insurance', x.ins);
  if(s.monthly) line('Association fee', s.monthly); if(x.pmi) line('Mortgage insurance', x.pmi, 'until the loan is under 80% of the price');
  rows.push(`<tr><td><strong>What the lender counts</strong></td><td class="n"><strong>${usd(x.piti)}</strong></td><td></td></tr>`);
  if(f){ line('Upkeep', f.upkeep, '1% of the price a year, set aside'); line('Utilities', f.util); if(f.car) line('Car', f.car); if(f.saved) line('Income tax saved by itemizing', -f.saved);
    rows.push(`<tr><td><strong>What it really costs you</strong></td><td class="n"><strong>${usd(f.total)}</strong></td><td><small>the shared place is ${usd(D.familyRent)}</small></td></tr>`); }
  $('c_costs').innerHTML='<thead><tr><th>A month, first year</th><th class="n">$</th><th></th></tr></thead><tbody>'+rows.join('')+'</tbody>';
  const m28=maxPrice(c,z=>z.front<=.28), m36=maxPrice(c,z=>z.back<=.36);
  $('c_note').textContent=`On these terms the most a lender's usual ratios allow is about ${usd(Math.round(Math.min(m28,m36)/1000)*1000)} (the 28% housing test and the 36% all-debt test). What you can afford and still stop working in your mid-40s is much less; see the table below.`;
  $('c_ladder').innerHTML='<thead><tr><th class="n">Price</th><th class="n">Payment a month</th><th class="n">Housing share of pay</th><th class="n">Cash needed</th><th class="n">Can buy</th><th class="n">Stop working at</th></tr></thead><tbody>'+
    [175,200,225,250,275,300,350,400,450].map(t=>{ const z=chkCalc(Object.assign({},c,{tax:'',ins:'',year:0}),t*1000); return `<tr><td class="n">${usd(t*1000)}</td><td class="n">${usd(z.piti)}</td><td class="n">${ratio(z.front,.28,.33)}</td><td class="n">${usd(z.cc.total)}</td><td class="n">${z.r.bought?z.r.bought.y:'never'}</td><td class="n"><strong>${z.r.age==null?'never':one(z.r.exact)}</strong></td></tr>`; }).join('')+'</tbody>';
  $('c_list').innerHTML=S.listings.length?'<thead><tr><th>Listing</th><th class="n">Price</th><th class="n">Payment a month</th><th class="n">Housing share</th><th class="n">Cash needed</th><th class="n">Stop working at</th><th></th></tr></thead><tbody>'+
    S.listings.map(L=>{ const z=chkCalc(L); return `<tr><td>${esc(L.label||'Unnamed')}<br><small>${esc(P[L.place].name)}</small></td><td class="n">${usd(z.s.price)}</td><td class="n">${usd(z.piti)}</td><td class="n">${ratio(z.front,.28,.33)}</td><td class="n">${usd(z.cc.total)}</td><td class="n"><strong>${z.r.age==null?'never':one(z.r.exact)}</strong></td><td><span class="rowb"><button class="small" data-load="${L.id}" type="button">Open</button><button class="small" data-rm="${L.id}" type="button">Remove</button></span></td></tr>`; }).join('')+'</tbody>'
    :'<tbody><tr><td>Nothing saved yet. Check a listing above and save it.</td></tr></tbody>';
}
$('c_place').innerHTML=placeOptions(); $('c_year').innerHTML=yearOptions('When the cash is there');
$('c_place').onchange=e=>{ Object.assign(S.chk,{place:e.target.value, price:null, tax:'', ins:'', down:null}); chkFill(); chkDraw(); keep(); };
$('c_year').onchange=e=>{ S.chk.year=+e.target.value; chkDraw(); keep(); };
$('c_label').oninput=e=>{ S.chk.label=e.target.value; keep(); };
for(const [id,key] of [['c_price','price'],['c_down','down'],['c_rate','rate'],['c_tax','tax'],['c_ins','ins'],['c_hoa','hoa'],['c_help','help'],['c_debt','debt']])
  $(id).oninput=e=>{ S.chk[key]=e.target.value===''?'':+e.target.value; if(key==='price'&&!S.chk.price) S.chk.price=null; chkDraw(); keep(); };
$('c_save').onclick=()=>{ const c=Object.assign({},S.chk,{price:chkScen(S.chk).price}); if(c.id&&S.listings.some(L=>L.id===c.id)) S.listings=S.listings.map(L=>L.id===c.id?c:L); else { c.id=Date.now().toString(36); S.chk.id=c.id; S.listings.push(c); } chkDraw(); dirty(); };
$('c_clear').onclick=()=>{ S.chk={label:'', place:S.chk.place, year:0, debt:Math.round(D.loans.pay/12)}; chkFill(); chkDraw(); keep(); };
$('c_list').onclick=e=>{ const o=e.target.closest('[data-load]'), r=e.target.closest('[data-rm]');
  if(o){ S.chk=Object.assign({},S.listings.find(L=>L.id===o.dataset.load)); chkFill(); chkDraw(); $('c_label').scrollIntoView({behavior:'smooth',block:'center'}); }
  if(r){ S.listings=S.listings.filter(L=>L.id!==r.dataset.rm); chkDraw(); dirty(); } };

// ---- programs
const STAT=['Not checked','Looks like I qualify','Does not fit','Counselor or lender contacted','Using it'];
function progs(){ const price=fundScen().price, pass=lim=>{ const i=D.gross.findIndex(g=>g>lim); return i<0?null:D.years[i]; };
  $('p_window').innerHTML=`Your 2027 pay is about ${usd(D.payNow)} with the bonus and side income. Pennsylvania's programs allow up to $147,200 for one or two people in Philadelphia, and the plan's raises pass that in about <strong>${pass(147200)}</strong>, so buying before then keeps the help. Amounts are worked out on the House fund's price of ${usd(price)}.`;
  $('progs').innerHTML='<thead><tr><th>Program</th><th>What it gives</th><th class="n">On your house</th><th>Do you fit</th><th>The catch</th><th>Status</th><th>Your note</th></tr></thead><tbody>'+D.programs.map(g=>{
    const amt=g.pct?g.pct*price:g.cap?Math.min(g.cap,.04*price):null, y=g.limit?pass(g.limit):null, s=S.progs[g.id]||{};
    const fit=g.fit==='over'?'<span class="pill bad">Pay is over the limit</span>':g.fit==='ny'?'<span class="pill warn">New York homes only</span>':g.fit==='after'?'<span class="pill info">After you buy</span>'
      :g.limit?(D.payNow<=g.limit?`<span class="pill good">Yes, until about ${y||'later'}</span>`:'<span class="pill bad">Pay is over the limit</span>'):'<span class="pill good">Yes</span>';
    return `<tr><td class="wrap"><a href="${g.src}">${esc(g.name)}</a><br><small>${esc(g.who)}</small></td><td class="wrap">${esc(g.gives)}</td><td class="n">${amt?usd(amt):''}</td><td>${fit}${g.limit?`<br><small>limit ${usd(g.limit)}</small>`:''}</td><td class="wrap"><small>${esc(g.catch)} [${esc(g.tag)}]</small></td>`+
      `<td><select data-ps="${g.id}" aria-label="Status of ${esc(g.name)}">${STAT.map((t,i)=>`<option value="${i}"${(s.s||0)===i?' selected':''}>${t}</option>`).join('')}</select></td><td><input data-pn="${g.id}" type="text" maxlength="120" value="${esc(s.n||'')}" aria-label="Note on ${esc(g.name)}" style="min-width:150px"></td></tr>`; }).join('')+'</tbody>'; }
$('progs').onchange=e=>{ const a=e.target.dataset; if(a.ps){ (S.progs[a.ps]=S.progs[a.ps]||{}).s=+e.target.value; dirty(); } if(a.pn){ (S.progs[a.pn]=S.progs[a.pn]||{}).n=e.target.value; dirty(); } };

// ---- landlord: a rental with friends, or a duplex you live in (the tab is built here, not in BODY)
const LL={duplex:{n:350, median:339000, p25:259888, p75:445000, beds:4, built:1925},
  zips:[['19121','North Philadelphia by Temple',51,435000],['19140','Hunting Park, Nicetown',28,289000],['19139','West Philadelphia',22,305000],['19143','Kingsessing, Cedar Park',16,359000],
        ['19134','Port Richmond, Kensington',14,400000],['19144','Germantown',13,339000],['19124','Frankford',11,250000],['19120','Olney',10,249900]],
  rent2:1493, rent2z:1695, rent1:1290, invPrem:.875, license:69, mills:.00141, birtNet:.0571, fha2:711900};
S.ll=Object.assign({kind:'group', price:LL.duplex.median, rent:1500, units:2, partners:3, down:25, rate:'', mgmt:true, vac:7, rep:16, hold:10, year:2029}, S.ll||{});
(function(){
  const a=document.createElement('a'); a.href='#landlord'; a.textContent='Landlord'; $('tabs').insertBefore(a, $('tabs').querySelector('a[href="#programs"]'));
  const v=document.createElement('div'); v.className='view'; v.id='v-landlord';
  v.innerHTML=`<section class="answer" id="l_answer"></section>
<section>
  <h2>Landlord checker</h2>
  <p class="sub">A two to four unit building in Philadelphia, two ways: bought with friends as a rental, or bought by you alone to live in one unit and rent the rest. Prices are Redfin's ${LL.duplex.n} active two to four unit listings priced $150,000 to $600,000 (median ${usd(LL.duplex.median)}, typically four bedrooms, built ${LL.duplex.built}), read December 13, 2026.</p>
  <div class="grid">
    <div class="card"><div class="fields">
      <label class="wide" for="l_kind">Setup<select id="l_kind"><option value="group">Rental with friends (nobody lives there)</option><option value="live">I live in one unit and rent the rest</option></select></label>
      <label for="l_price">Price, $<input id="l_price" type="number" step="1000" min="0"></label>
      <label for="l_units">Units in the building<input id="l_units" type="number" step="1" min="1" max="4"></label>
      <label for="l_rent">Rent for each unit, $ a month<input id="l_rent" type="number" step="25" min="0"></label>
      <label for="l_partners">Owners, you included<input id="l_partners" type="number" step="1" min="1" max="10"></label>
      <label for="l_down">Down payment, %<input id="l_down" type="number" step="0.5" min="3.5" max="100"></label>
      <label for="l_rate">Mortgage rate, %<input id="l_rate" type="number" step="0.01" min="0"></label>
      <label for="l_vac">Empty and unpaid, % of rent<input id="l_vac" type="number" step="1" min="0" max="50"></label>
      <label for="l_rep">Repairs and replacements, % of rent<input id="l_rep" type="number" step="1" min="0" max="60"></label>
      <label for="l_year">Buy in<select id="l_year"></select></label>
      <label for="l_hold">Sell after, years<input id="l_hold" type="number" step="1" min="3" max="30"></label>
      <label class="wide" for="l_mgmt" style="flex-direction:row;align-items:center;gap:8px"><input id="l_mgmt" type="checkbox" style="width:auto"> Pay a property manager 9% of rent</label>
    </div><p class="note" id="l_ratenote"></p></div>
    <div style="display:flex;flex-direction:column;gap:14px;min-width:0"><div class="kpis" id="l_kpis"></div><div class="tablewrap"><table id="l_year1"></table></div></div>
  </div>
</section>
<section><h2 id="l_h_even">What would have to change to break even</h2><div class="tablewrap"><table id="l_even"></table></div><p class="note" id="l_evennote"></p></section>
<section><h2>Buy signal</h2><p class="sub">Whether buying this building with one friend is likely to beat leaving the money in an index fund over ten years, on careful terms (7% of rent lost to empty months, 14% for repairs, no manager, rents up 3% a year, a 7.3% cost to sell). Green needs a margin of $20,000 each for the work and the risk. The reasoning and the outlook for rates, prices and stocks are in the report <a href="https://claude.ai/artifact/DAQw7N3J3nyVshtQNaXJzX">When buying in Philadelphia makes sense again</a>.</p>
  <div class="grid"><div class="card"><div class="fields">
    <label for="s_rate">Mortgage rate today, %<input id="s_rate" type="number" step="0.01" min="0"></label>
    <label for="s_g">Prices rise, % a year<input id="s_g" type="number" step="0.5" min="-5" max="10"></label>
    <label class="wide" for="s_sp">Index fund returns, % a year<input id="s_sp" type="number" step="0.5" min="0" max="15"></label>
  </div><p class="note">Uses the price and rent typed above. Update the rate from Freddie Mac's weekly survey and the rent and price from a real listing; the signal changes as you type.</p></div>
  <div class="tablewrap"><table id="l_sig"></table></div></div></section>
<section><h2>How it would have gone: every purchase year since 2000</h2><p class="sub" id="l_histsub"></p><div class="tablewrap"><table id="l_hist"></table></div><div class="prose" id="l_histnote"></div></section>
<section><h2>The same deal across the city</h2><p class="sub">Median asking price of two to four unit buildings by ZIP code in the Redfin sample, on the terms typed above. Small counts. Cheaper areas also rent for less, so set the last column, the rent each unit would need for the building to pay its own way, against real rents on that block.</p><div class="tablewrap"><table id="l_zips"></table></div></section>
<section><h2 id="l_h_met">The same deal in 101 US metro areas</h2><p class="sub" id="l_metsub"></p>
  <div class="grid" style="margin-bottom:10px"><label for="m_sort">Sort by<select id="m_sort"><option value="adv">Today's signal, living there</option><option value="advR">Today's signal, pure rental</option><option value="yield">Rent as % of price</option><option value="wins">Wins in the history</option><option value="price">Price, lowest first</option><option value="name">Name</option></select></label>
  <label for="m_find">Find a metro or state<input id="m_find" type="text" placeholder="for example TX or Pittsburgh"></label></div>
  <div class="tablewrap" style="max-height:640px;overflow:auto"><table id="l_metros"></table></div><div class="prose" id="l_metnote"></div></section>
<section class="prose"><h2>What Philadelphia asks of a landlord</h2><ul>
  <li><strong>Rental license:</strong> $${LL.license} a unit every year, and none for a unit you live in. Without it and a Certificate of Rental Suitability handed to the tenant, you cannot legally collect rent or evict.</li>
  <li><strong>Lead certificate:</strong> buildings from before 1978 must be certified lead-safe or lead-free before they are rented. The typical building in this sample dates from ${LL.duplex.built}.</li>
  <li><strong>Business taxes:</strong> renting counts as a business. You need a Commercial Activity License and a yearly Business Income and Receipts Tax return: $1.41 on each $1,000 of rent plus 5.71% of taxable profit. The $100,000 exemption that used to spare small landlords ended with tax year 2025. The Net Profits Tax can apply on top, with a credit for most of the BIRT paid; it is left out here.</li>
  <li><strong>Property tax:</strong> 1.3998% of the assessed value, with no homestead exemption on a building you do not live in.</li>
  <li><strong>Transfer tax:</strong> 4.578% of the price each time the building changes hands, usually split between buyer and seller. It is in the closing costs here and again when you sell.</li>
  <li><strong>Your own taxes:</strong> while you live in New York, New York taxes your share of the profit as well and gives a credit for Pennsylvania's tax. A group that owns together files a partnership return each year and hands each owner a K-1.</li></ul></section>
<section class="prose"><h2>Owning with friends: what goes wrong, and what to write down first</h2><ul>
  <li><strong>The loan is personal.</strong> Ordinary mortgages are made to people, not to an LLC. Each friend on the loan owes the whole payment if the others stop, and the whole payment counts against each of you when you later ask for a mortgage of your own. That could push your own house back.</li>
  <li><strong>An LLC protects less than people think.</strong> It shields your other assets from a tenant's lawsuit, which good insurance also does. A loan made to an LLC is a commercial loan: 20% to 25% down, a rate above the one used here, and each owner still signs a personal guarantee. Moving a building into an LLC after buying it with an ordinary mortgage can let the lender call the loan.</li>
  <li><strong>The operating agreement is the real protection.</strong> Before any offer, agree in writing: who puts in how much and owns what share; who does the work and whether they are paid; how much sits in reserve and what happens when a roof or a boiler needs more money than is there; which decisions need everyone; how a share is valued and bought out; who gets first refusal; what happens on a death, a divorce, a lost job or a move; and the date you will sell unless everyone agrees to stay.</li>
  <li><strong>Exits are the hard part.</strong> A third of a duplex cannot be sold on the open market. If one friend needs out and the others cannot buy the share, the building is sold on that friend's timing, with about 7% of the price gone in agent fees and transfer tax.</li>
  <li><strong>It can cost you your own purchase.</strong> Your share of the cash comes out of the house fund, and some first-time buyer help is closed to people who already own property. Ask a PHFA lender before you sign anything.</li></ul>
  <p class="note">This is arithmetic on public prices and rents, not legal, tax or investment advice. A real-estate lawyer and an accountant should see the agreement and the numbers before anyone signs. Nothing was applied for or booked.</p></section>
<section class="prose"><h2>Sources and assumptions</h2><ul>
  <li>Prices: Redfin, ${LL.duplex.n} active two to four unit listings in Philadelphia, $150,000 to $600,000, December 13, 2026 (Redfin caps a download at 350, so a sample). Middle half: ${usd(LL.duplex.p25)} to ${usd(LL.duplex.p75)}.</li>
  <li>Rents: two-bedroom median ${usd(LL.rent2)} (Apartment List, December 2026) and average asking ${usd(LL.rent2z)} (Zumper, December 12, 2026); one-bedroom ${usd(LL.rent1)}. Zumper's asking rents by area: Germantown $1,295, Cobbs Creek $1,350, North Philadelphia West $1,558, Kensington $1,697, Fishtown $2,250.</li>
  <li>Loans: Freddie Mac's 30-year rate of <span id="l_mkt"></span>% for a home you live in; rentals price 0.5 to 1 point higher and need 25% down on two to four units (The Mortgage Reports, December 2026). FHA: 3.5% down, 1.75% upfront insurance added to the loan and 0.55% a year (the yearly figure is the standard one since 2023; confirm with a lender), 2027 two-unit limit at least $${LL.fha2.toLocaleString('en-US')}; three and four unit buildings must also pass FHA's test that 75% of all the rents covers the payment.</li>
  <li>City rules and taxes: phila.gov pages for the rental license, the Business Income and Receipts Tax and the fiscal 2026 tax changes.</li>
  <li>My assumptions, change them above: 7% of rent lost to empty months and unpaid rent; 16% of rent for repairs and replacing roofs, heaters and kitchens in a hundred-year-old building; insurance 0.6% of value; prices rising 0.5% a year above inflation and rents with inflation; selling costs 7.3%; tax when you sell of 25% on the depreciation and about 18% on the gain. Yearly income tax on the rent is left out because depreciation covers most of the profit. The index fund figure is the retirement model's return after inflation and fees.</li></ul></section>`;
  $('v-programs').parentNode.insertBefore(v, $('v-programs'));
})();
const HIST={first:2000, last:2026,
  // FHFA all-transactions house price index, Philadelphia metropolitan division, fourth quarter (2026: third quarter)
  hpi:{2000:117.81,2001:129.81,2002:144.14,2003:160.13,2004:186.84,2005:215.89,2006:229.11,2007:233.02,2008:227.78,2009:220.81,2010:220.19,2011:212.55,2012:211.47,2013:212.86,2014:218.71,2015:223.61,2016:235.49,2017:247.98,2018:262.80,2019:278.61,2020:296.06,2021:333.54,2022:358.01,2023:368.10,2024:388.71,2025:410.03,2026:422.97},
  // BLS consumer price index, rent of primary residence, Philadelphia-Camden-Wilmington, yearly average (2026: January to September)
  rent:{2000:190.917,2001:196.917,2002:203.317,2003:211.058,2004:220.442,2005:228.683,2006:237.250,2007:247.534,2008:255.159,2009:258.682,2010:259.761,2011:262.590,2012:269.270,2013:274.766,2014:280.885,2015:288.390,2016:290.156,2017:295.613,2018:302.349,2019:309.839,2020:317.601,2021:324.496,2022:342.413,2023:368.656,2024:392.861,2025:409.549,2026:426.071},
  // Freddie Mac 30-year fixed rate, yearly average (2025 and 2026 worked out from the weekly figures)
  rate:{2000:8.05,2001:6.97,2002:6.54,2003:5.83,2004:5.84,2005:5.87,2006:6.41,2007:6.34,2008:6.03,2009:5.04,2010:4.69,2011:4.45,2012:3.66,2013:3.98,2014:4.17,2015:3.85,2016:3.65,2017:3.99,2018:4.54,2019:3.94,2020:3.11,2021:2.96,2022:5.34,2023:6.81,2024:6.72,2025:6.60,2026:6.60},
  // S&P 500 total return, % a year (2026: to December 11)
  sp:{2001:-11.89,2002:-22.10,2003:28.68,2004:10.88,2005:4.91,2006:15.79,2007:5.49,2008:-37.00,2009:26.46,2010:15.06,2011:2.11,2012:16.00,2013:32.39,2014:13.69,2015:1.38,2016:11.96,2017:21.83,2018:-4.38,2019:31.49,2020:18.40,2021:28.71,2022:-18.11,2023:26.29,2024:25.02,2025:17.88,2026:4.37}};
const BEST={hold:10, ufmip:.0175, mip:.0055, close:.04, prem:.75, refi:.015, ins:.006, rep:.10, vac:.05, taxRate:.25, sell:.063};
function llHist(x){
  const rows=backtest(HIST, Object.assign({}, BEST, {price:x.price, rent:x.rent, live:x.live, down:x.live?.035:.25})), pc=v=>(v*100).toFixed(1)+'%';
  const full=rows.filter(r=>r.full), won=full.filter(r=>r.own>r.alt).length, part=rows.filter(r=>!r.full), wonP=part.filter(r=>r.own>r.alt).length, nowYield=24*x.rent/x.price;
  $('l_histsub').innerHTML=(x.live
    ? 'You and one friend buy this building at the end of each year, live together in one unit and rent the other, on the best terms two owner-occupants can get: an FHA loan with 3.5% down at that year\'s average rate, refinanced each time rates fell a full point, no manager, and a negotiated sale after ten years. The other path: you rent a unit like it and put the same cash, and every dollar the building costs beyond rent, into an S&P 500 index fund.'
    : 'You and one friend buy this building at the end of each year and rent out both units, on the best terms a rental gets: 25% down at that year\'s average rate plus 0.75, refinanced each time rates fell a full point, no manager, and a negotiated sale after ten years. The other path puts the same cash into an S&P 500 index fund.')
    +` Today's price of ${usd(x.price)} and rent of ${usd(x.rent)} are walked back with Philadelphia's price and rent indexes. Dollars are those of the time; each column is one owner's half.`;
  $('l_hist').innerHTML='<thead><tr><th>Bought, end of</th><th class="n">Price then</th><th class="n">Rent a unit</th><th class="n">Rent as % of price</th><th class="n">Loan rate, then lowest</th><th class="n">Cash in, each</th><th class="n">Held</th><th class="n">You end with: building</th><th class="n">Index fund</th><th class="n">Return a year: building</th><th class="n">Index fund</th><th>Ahead</th></tr></thead><tbody>'+
    rows.map(r=>`<tr><td>${r.year}${r.full?'':' <small>so far</small>'}</td><td class="n">${usd(r.price)}</td><td class="n">${usd(r.rent)}</td><td class="n">${pc(r.yield)}</td><td class="n">${r.rate.toFixed(2)}%${r.low<r.rate?', '+r.low.toFixed(2)+'%':''}</td><td class="n">${usd(r.cash/2)}</td><td class="n">${r.n} yr</td><td class="n">${usd(r.own/2)}</td><td class="n">${usd(r.alt/2)}</td><td class="n">${r.irr<-.9?'':pc(r.irr)}</td><td class="n">${pc(r.sp)}</td><td><span class="pill ${r.own>r.alt?'good':'bad'}">${r.own>r.alt?'Building':'Index fund'}</span></td></tr>`).join('')+
    `<tr><td><strong>Today</strong></td><td class="n">${usd(x.price)}</td><td class="n">${usd(x.rent)}</td><td class="n"><strong>${pc(nowYield)}</strong></td><td class="n">${(D.market.rate30+(x.live?0:BEST.prem)).toFixed(2)}%</td><td class="n">${usd(x.price*((x.live?.035:.25)+BEST.close)/2)}</td><td colspan="6"><small>not known yet; see the forward numbers above</small></td></tr></tbody>`;
  const ys=full.map(r=>r.yield), lo=Math.min(...ys), hi=Math.max(...ys), late=rows.filter(r=>r.year>=2022);
  $('l_histnote').innerHTML=`<ul><li><strong>The record:</strong> the building came out ahead of the index fund in ${won} of ${full.length} complete ten-year holds${part.length?`, and is ahead so far in ${wonP} of the ${part.length} that are still running`:''}.</li>`+
    `<li><strong>Why it worked then:</strong> buyers in those years started with a year's rent on both units worth ${pc(lo)} to ${pc(hi)} of the price, and then mortgage rates fell from about 8% to about 3%, so every refinancing cut the payment. Rent paid the loan down while prices rose.</li>`+
    `<li><strong>Why today is different:</strong> the same rent is ${pc(nowYield)} of today's price, at or below the bottom of that range, and the loan costs about ${D.market.rate30}%. The purchases since 2022 are the closest match to now: ${late.map(r=>`${r.year} ${r.own>r.alt?'ahead':'behind'}`).join(', ')}. A repeat of the past needs rates to fall again or rents to jump.</li>`+
    `<li><strong>How favorable the terms are:</strong> 5% of rent lost to empty months, 10% for repairs, no manager, today's low FHA insurance (0.55% a year; it was up to 1.35% in 2013), today's homestead exemption in every year, rental losses used at a 25% tax rate, a 4% agent fee plus transfer tax on the sale, and no tax on the half you lived in. Refinancing is done with hindsight. Each of these flatters the building.</li>`+
    `<li><strong>What the method cannot see:</strong> the price index covers the whole Philadelphia metropolitan division, not city duplexes, and the rent index follows sitting tenants, so a real block could have done much better or worse. It assumes a lender said yes each year and that two friends stayed partners, and housemates, for ten years. The index fund is not taxed here; selling it in a taxable account would take about a sixth of its gain.</li>`+
    `<li><strong>Sources:</strong> prices, FHFA all-transactions index for the Philadelphia division (FRED series ATNHPIUS37964Q); rents, BLS consumer price index for rent of primary residence, Philadelphia-Camden-Wilmington (CUURA102SEHA); rates, Freddie Mac's yearly average 30-year rate (MORTGAGE30US); index fund, S&P 500 total return by year, 2026 to December 11.</li></ul>`;
}
const CARE=Object.assign({}, BEST, {rep:.14, vac:.07, sell:.073, close:.048}), MARGIN=20000;
function fwdAdv(x, live, rate, g, sp, over){ const H={first:0, last:10, hpi:{}, rent:{}, rate:{}, sp:{}};
  for(let k=0;k<=10;k++){ H.hpi[k]=Math.pow(1+g,k); H.rent[k]=Math.pow(1.03,k); H.rate[k]=rate; H.sp[k]=sp*100; }
  const o=Object.assign({}, CARE, {live, down:live?.035:.25, price:x.price*H.hpi[10], rent:x.rent*H.rent[10]}, over||{}), r=backtest(H,o)[0];
  if(over&&over.rent0!=null){ o.rent=over.rent0*H.rent[10]; return (()=>{ const q=backtest(H,o)[0]; return (q.own-q.alt)/2; })(); }
  return (r.own-r.alt)/2; }
function llSignal(x){ const G=S.ll.sig=Object.assign({rate:'', g:2, sp:7}, S.ll.sig||{}), rate=G.rate!==''&&G.rate!=null?+G.rate:D.market.rate30, g=(+G.g||0)/100, sp=(+G.sp||0)/100;
  if(document.activeElement!==$('s_rate')) $('s_rate').value=rate; if(document.activeElement!==$('s_g')) $('s_g').value=G.g; if(document.activeElement!==$('s_sp')) $('s_sp').value=G.sp;
  const line=(name,live)=>{ const adv=fwdAdv(x,live,rate,g,sp), pill=adv>=MARGIN?'<span class="pill good">Green: buy case holds</span>':adv>=0?'<span class="pill warn">Amber: too close to call</span>':'<span class="pill bad">Red: index fund ahead</span>';
    const need=fwdAdv(x,live,2,g,sp)<MARGIN?null:solve(r=>MARGIN-fwdAdv(x,live,r,g,sp),2,12), rentNeed=solve(q=>fwdAdv(x,live,rate,g,sp,{rent0:q})-MARGIN,200,8000);
    return `<tr><td>${name}</td><td>${pill}</td><td class="n">${adv<0?'-':'+'}${usd(Math.abs(adv))}</td><td class="n">${need==null?'none':need.toFixed(2)+'%'}</td><td class="n">${usd(rentNeed)}</td><td class="n">${(24*rentNeed/x.price*100).toFixed(1)}%</td></tr>`; };
  $('l_sig').innerHTML='<thead><tr><th>With one friend</th><th>Signal</th><th class="n">Building less index fund, each, after 10 years</th><th class="n">Green at a rate of</th><th class="n">or at a rent per unit of</th><th class="n">which is this share of the price a year</th></tr></thead><tbody>'+
    line('A duplex you both live in',true)+line('A rental nobody lives in',false)+
    `<tr><td colspan="6"><small>Today: rate ${rate}%, rent on both units ${(24*x.rent/x.price*100).toFixed(1)}% of the price a year. For a one-family house to live in, the rate matters little; the Cities tab shows it is the price that decides.<br>Rule of thumb, from a decision tree fitted to 8,000 runs of this sum: rent on both units above about 10.7% of the price a year is mostly Green; below that with a rate above about 6% it is mostly Red. The rule agrees with the sum 82% of the time, so trust the row above when they differ. <a href="https://claude.ai/artifact/CMthNeZs1fuaVtKyvQwxFa#tree">How the rule was found (Methods lab)</a>.</small></td></tr></tbody>`; }
// ---- other metros: the same sum for 101 metro areas (data read December 13, 2026)
// name,state|Zillow typical home value, $ thousand (Oct 2026)|Zillow observed rent (Oct 2026)|live-in wins of 17|median gap each, $ thousand|rental wins of 17|median gap|price fall, 2005-07 high to 2009-12 low, %|price growth a year 2016-26, %|rent growth a year 2016-26, %
const METROS="New York,NY|730|3450|15|85|12|25|20|5.1|4.2;Los Angeles,CA|949|2913|12|54|10|27|37|6.1|4.3;Chicago,IL|356|2123|10|10|9|1|34|5.1|4.5;Dallas,TX|355|1647|17|50|16|23|10|5.1|3.9;Houston,TX|301|1622|17|52|17|29|10|4|2.8;Washington,DC|568|2379|13|67|12|16|27|3.9|3.3;Philadelphia,PA|385|1884|15|44|12|15|18|5.7|4.4;Miami,FL|479|2652|14|59|13|33|52|6.4|5.6;Atlanta,GA|373|1828|11|34|9|4|34|6.4|5.5;Boston,MA|724|2945|13|70|13|30|21|5.4|4;Phoenix,AZ|439|1717|9|25|8|-4|54|6.2|5.7;San Francisco,CA|1126|3438|13|24|11|5|32|3.8|3.4;Riverside,CA|580|2522|13|69|11|32|52|6.6|6.3;Detroit,MI|262|1497|11|49|10|22|49|6.3|5.4;Seattle,WA|712|2225|10|10|8|-1|34|5.9|4.3;Minneapolis,MN|383|1733|11|28|9|14|31|4.6|3.8;San Diego,CA|927|2936|11|41|10|6|38|5.8|5.4;Tampa,FL|356|1975|11|27|10|14|49|6.5|6;Denver,CO|551|1884|13|59|12|24|12|4.4|3.3;Baltimore,MD|396|1916|13|43|9|17|24|3.9|3.7;St. Louis,MO|272|1416|11|14|9|4|18|5.4|5;Orlando,FL|381|1908|10|17|9|5|54|6.2|5.2;Charlotte,NC|378|1713|14|29|13|11|19|6.8|5;San Antonio,TX|272|1402|17|33|17|19|9|4|2.7;Portland,OR|535|1799|14|21|12|7|28|4.1|3.7;Sacramento,CA|571|2282|10|35|9|13|51|4.6|5.4;Pittsburgh,PA|226|1478|17|51|17|33|-1|4.4|4.3;Cincinnati,OH|304|1540|13|21|11|7|16|6.4|5.6;Austin,TX|409|1584|13|16|8|0|8|3.6|2.7;Las Vegas,NV|419|1723|9|35|8|-5|63|6.7|5.3;Kansas City,MO|323|1514|17|28|15|15|13|6.6|5.4;Columbus,OH|326|1523|13|25|11|10|15|6.7|5.1;Cleveland,OH|249|1417|10|10|7|-4|22|6.5|5.6;San Jose,CA|1529|3811|12|80|10|11|31|6.2|3.3;Nashville,TN|447|1787|17|56|17|36|13|6.1|4.1;Virginia Beach,VA|371|1878|13|38|10|23|18|5|5.7;Providence,RI|520|2145|10|6|7|-18|28|6.8|6.8;Jacksonville,FL|349|1661|9|4|8|-4|40|6.1|5.1;Milwaukee,WI|382|1501|9|3|6|-11|22|6.2|4.6;Oklahoma City,OK|242|1370|17|30|16|18|1|5.1|4.1;Raleigh,NC|426|1658|9|6|8|-4|13|5.5|4.2;Memphis,TN|242|1400|15|35|16|15|22|6.2|4.8;Richmond,VA|390|1694|13|23|11|7|20|6|5.4;Louisville,KY|277|1359|16|21|14|9|8|5.7|4.8;New Orleans,LA|255|1565|12|11|4|-10|12|1.3|3.4;Salt Lake City,UT|554|1637|13|24|13|10|27|6.8|4.7;Hartford,CT|397|1957|9|2|7|-27|20|6.2|5.4;Buffalo,NY|284|1444|17|34|17|20|-2|6.9|5.5;Birmingham,AL|259|1407|17|22|16|11|17|5.2|4.4;Rochester,NY|279|1523|17|20|16|11|4|6.6|5.3;Grand Rapids,MI|352|1705|16|46|15|27|20|7.2|5.9;Tucson,AZ|335|1490|9|8|8|0|42|5.9|5.8;Urban Honolulu,HI|860|2976|14|85|8|-2|15|3.6|3.8;Tulsa,OK|251|1363|17|18|14|10|5|5.8|4.7;Fresno,CA|404|1977|12|28|10|29|53|6.1|6.5;Worcester,MA|473|2088|9|3|6|-11|33|6.6|6.5;Omaha,NE|304|1389|12|15|10|3|9|6.2|4.8;Bridgeport,CT|685|2800|5|-32|4|-89|26|5.5|5.1;Greenville,SC|310|1550|17|34|17|19|8|6.3|5;Bakersfield,CA|360|1801|13|35|13|27|55|6.2|6.2;Albany,NY|370|1681|11|16|9|2|9|5.8|4.7;Knoxville,TN|362|1710|17|20|16|17|9|8.1|6.9;New Haven,CT|403|1997|9|1|7|-29|29|6.7|5.7;El Paso,TX|233|1486|17|23|14|13|13|5.7|5.1;Allentown,PA|363|1809|12|24|10|3|21|6.4|5.6;Oxnard,CA|870|2920|9|25|5|-36|39|4.6|4.9;Columbia,SC|252|1560|17|23|16|14|11|5.9|5.6;North Port,FL|406|2081|10|23|9|9|50|4.7|5;Charleston,SC|432|2039|16|22|13|13|27|6|5.9;Greensboro,NC|259|1390|15|14|11|4|13|6.4|6;Stockton,CA|518|2416|9|100|10|52|64|4.9|5.6;Cape Coral,FL|336|1795|9|13|8|-12|58|4.1|5.2;Colorado Springs,CO|442|1740|10|21|8|-3|12|5.4|5.2;Little Rock,AR|228|1205|17|15|12|4|4|4.2|4.1;Lakeland,FL|294|1791|15|30|13|15|49|6.5|5.6;Akron,OH|238|1294|12|15|10|4|16|6.4|5.7;Des Moines,IA|290|1274|17|29|16|13|9|4.6|3;Springfield,MA|371|1988|13|27|11|4|15|5.8|5.9;Ogden,UT|505|1646|14|18|12|8|19|7.6|5.9;Madison,WI|440|1850|17|28|15|18|11|6|4.5;Winston-Salem,NC|276|1495|14|7|9|1|11|6.7|6.2;Deltona,FL|330|1750|10|10|9|7|52|6.2|5.8;Provo,UT|533|1779|13|29|13|20|30|6.7|4.9;Toledo,OH|201|1248|17|31|16|20|19|6.1|5.2;Durham,NC|398|1666|10|9|8|-2|14|6.1|4.6;Augusta,GA|248|1469|17|24|16|17|11|6.2|5.6;Palm Bay,FL|342|1885|10|23|9|5|54|6.3|6.1;Harrisburg,PA|306|1473|14|17|10|7|6|5.5|5.1;Spokane,WA|409|1488|12|12|9|10|23|7.6|6.7;Scranton,PA|233|1353|17|21|14|9|8|6.1|6;Chattanooga,TN|317|1486|17|12|11|6|13|6.4|5.4;Modesto,CA|462|2051|9|60|9|21|65|5.6|6.2;Portland,ME|530|2262|14|39|11|26|17|7.1|5.8;Youngstown,OH|172|1057|16|15|12|7|19|7|5.9;Lansing,MI|244|1307|12|24|11|10|25|6.3|6;Fayetteville,AR|362|1549|13|19|12|6|23|7.5|5.4;Fayetteville,NC|253|1437|16|11|11|4|3|6.2|6.1;Lexington,KY|323|1573|15|14|11|5|6|6.5|5.6;Pensacola,FL|306|1711|11|4|9|3|32|6.7|6.3;Santa Rosa,CA|781|2644|9|16|5|-55|45|3.1|3.9;Reno,NV|569|2061|9|23|8|-5|57|6.2|6.5";
// effective property tax, % of value: PropertyShark 2026 (from the Census survey) where listed, the rest approximate; metro figures override the state's
const M_TAX={NJ:2.11,IL:2.01,CT:1.81,NH:1.66,VT:1.59,NY:1.55,TX:1.49,NE:1.49,WI:1.42,IA:1.39,OH:1.31,AL:.38,HI:.27,NV:.47,AZ:.48,CO:.48,SC:.48,ID:.49,DE:.50,TN:.50,UT:.52,WV:.53,AR:.55,LA:.55,WY:.57,AK:1.04,CA:.68,FL:.74,GA:.77,IN:.71,KS:1.26,KY:.74,ME:1.05,MD:.95,MA:1.04,MI:1.24,MN:.99,MS:.70,MO:.84,MT:.69,NC:.63,ND:.94,OK:.77,OR:.78,PA:1.35,RI:1.23,SD:1.01,VA:.74,WA:.76,DC:.57,NM:.67},
  M_TAXM={'Buffalo,NY':2.2,'Rochester,NY':2.65,'Albany,NY':2.45,'Pittsburgh,PA':2.0,'Cleveland,OH':2.55,'Columbus,OH':1.95,'Chicago,IL':2.19,'San Antonio,TX':1.75,'Dallas,TX':1.8,'Houston,TX':1.8,'Austin,TX':1.8,'Raleigh,NC':.91,'Milwaukee,WI':1.9,'Detroit,MI':1.6,'Hartford,CT':2.0,'New York,NY':1.2,'Philadelphia,PA':1.3998},
  // average home insurance premium on a $300,000 dwelling, by state (Insurify, December 1, 2026)
  M_INS={AK:1296,AL:3444,AR:3444,AZ:2148,CA:2064,CO:3108,CT:2004,DE:1284,FL:6252,GA:2496,HI:1452,IA:2532,ID:1728,IL:2532,IN:2184,KS:3996,KY:3240,LA:4908,MA:1968,MD:1932,ME:1236,MI:2196,MN:2604,MO:2808,MS:3336,MT:2484,NC:3192,ND:2640,NE:3744,NH:1200,NJ:1272,NM:3132,NV:1308,NY:1404,OH:1704,OK:5268,OR:1356,PA:1308,RI:2352,SC:2748,SD:2616,TN:3072,TX:4308,UT:1524,VA:1668,VT:996,WA:1404,WI:1524,WV:1596,WY:1680,DC:1200};
// three paths from the outlook report, by purchase year 2027 to 2031: mortgage rate, price level and rent level against today
const SCEN=[{name:'Slow thaw', rate:[7.2,6.9,6.6,6.5,6.4], pg:[.01,.01,.01,.01,.01], rg:[.035,.035,.035,.035,.035]},
  {name:'Recession', rate:[7.2,6.2,5.8,6.0,6.2], pg:[0,-.04,-.04,.02,.02], rg:[.02,0,0,.03,.03]},
  {name:'Inflation sticks', rate:[7.6,8.0,8.0,7.6,7.3], pg:[0,0,0,0,0], rg:[.045,.045,.045,.045,.045]}];
const M_LIST=METROS.split(';').map(r=>{ const p=r.split('|'), st=p[0].split(',')[1], tax=(M_TAXM[p[0]]||M_TAX[st])/100;
  return {key:p[0], name:p[0].replace(',',', '), st, price:Math.round(.889*p[1])*1000, rent:Math.round(.805*p[2]), tax, ins:M_INS[st]/300000*1.4, hl:+p[3], hlg:+p[4], hr:+p[5], hrg:+p[6], drop:+p[7], pg:+p[8], rgw:+p[9],
    over:{taxrate:tax, ins:M_INS[st]/300000*1.4, homestead:p[0]==='Philadelphia,PA'?80000:0}}; });
function mGreenYear(m, live, sc, g, sp){ let pl=1, rl=1; for(let k=0;k<5;k++){ pl*=1+sc.pg[k]; rl*=1+sc.rg[k];
    if(fwdAdv({price:m.price*pl, rent:m.rent*rl}, live, sc.rate[k], g, sp, m.over)>=MARGIN) return 2027+k; } return null; }
function mCalc(rate, g, sp){ return M_LIST.map(m=>{ const adv=fwdAdv(m,true,rate,g,sp,m.over), advR=fwdAdv(m,false,rate,g,sp,m.over);
  const need=adv>=MARGIN&&fwdAdv(m,true,12,g,sp,m.over)>=MARGIN?99:fwdAdv(m,true,2,g,sp,m.over)<MARGIN?null:solve(r=>MARGIN-fwdAdv(m,true,r,g,sp,m.over),2,12);
  return Object.assign({adv, advR, need, yield:24*m.rent/m.price, yrs:SCEN.map(sc=>adv>=MARGIN?0:mGreenYear(m,true,sc,g,sp)), yrsR:SCEN.map(sc=>advR>=MARGIN?0:mGreenYear(m,false,sc,g,sp))}, m); }); }
function llMetros(){ const G=S.ll.sig||{}, rate=G.rate!==''&&G.rate!=null?+G.rate:D.market.rate30, g=(G.g==null?2:+G.g||0)/100, sp=(G.sp==null?7:+G.sp||0)/100;
  const all=mCalc(rate,g,sp), phl=all.find(m=>m.key==='Philadelphia,PA'), sort=$('m_sort').value, q=$('m_find').value.trim().toLowerCase();
  const by={adv:(a,b)=>b.adv-a.adv, advR:(a,b)=>b.advR-a.advR, yield:(a,b)=>b.yield-a.yield, wins:(a,b)=>b.hl-a.hl||b.hr-a.hr||b.adv-a.adv, price:(a,b)=>a.price-b.price, name:(a,b)=>a.name.localeCompare(b.name)}[sort];
  const rank=all.slice().sort((a,b)=>b.adv-a.adv); rank.forEach((m,i)=>m.rank=i+1);
  const rows=all.slice().sort(by).filter(m=>!q||m.name.toLowerCase().includes(q)), pc=(v,d)=>(v*100).toFixed(d==null?1:d)+'%';
  const pill=a=>a>=MARGIN?'<span class="pill good">Green</span>':a>=0?'<span class="pill warn">Amber</span>':'<span class="pill bad">Red</span>', money=a=>(a<0?'-':'+')+usd(Math.abs(a));
  const yr=y=>y===0?'now':y==null?'after 2031':y, flags=m=>[m.tax>=.018?'high property tax':'', m.ins>=.01?'costly insurance':'', m.drop>=30?`prices fell ${m.drop}% after 2006`:'', m.price>LL.fha2?'above the basic FHA limit':''].filter(Boolean).join('; ');
  $('l_metros').innerHTML='<thead><tr><th>#</th><th>Metro area</th><th class="n">Two-unit price, estimated</th><th class="n">Rent a unit</th><th class="n">Rent as % of price</th><th class="n">Property tax</th><th class="n">Insurance</th><th class="n">History: living there, wins of 17</th><th class="n">Pure rental, wins of 17</th><th>Today, living there</th><th class="n">Building less index fund, each</th><th class="n">Green at a rate of</th><th class="n">Turns green: slow thaw</th><th class="n">Recession</th><th class="n">Inflation sticks</th><th>Today, pure rental</th><th class="n">Rental turns green: slow thaw</th><th>Watch for</th></tr></thead><tbody>'+
    rows.map(m=>`<tr${m===phl?' style="font-weight:600"':''}><td class="n">${m.rank}</td><td>${m.name}</td><td class="n">${usd(m.price)}</td><td class="n">${usd(m.rent)}</td><td class="n">${pc(m.yield)}</td><td class="n">${pc(m.tax,2)}</td><td class="n">${pc(m.ins,2)}</td><td class="n">${m.hl}</td><td class="n">${m.hr}</td><td>${pill(m.adv)}</td><td class="n">${money(m.adv)}</td><td class="n">${m.need==null?'none':m.need===99?'any':m.need.toFixed(2)+'%'}</td><td class="n">${yr(m.yrs[0])}</td><td class="n">${yr(m.yrs[1])}</td><td class="n">${yr(m.yrs[2])}</td><td>${pill(m.advR)} <small>${money(m.advR)}</small></td><td class="n">${yr(m.yrsR[0])}</td><td><small>${flags(m)}</small></td></tr>`).join('')+
    (rows.length?'':'<tr><td colspan="18">No metro matches.</td></tr>')+'</tbody>';
  const green=all.filter(m=>m.adv>=MARGIN).length, amber=all.filter(m=>m.adv>=0&&m.adv<MARGIN).length, ahead=rank.filter(m=>m.rank<phl.rank), solid=ahead.filter(m=>m.hl>=15&&m.drop<30&&m.ins<.01);
  $('l_metsub').innerHTML=`Two owners who live in one unit, careful terms, a rate of ${rate}%, prices up ${(g*100).toFixed(1)}% a year, rents up 3% and the index fund at ${(sp*100).toFixed(1)}% (the three figures typed in the Buy signal box above). Today ${green} of ${all.length} metro areas are Green and ${amber} are Amber. Philadelphia ranks ${phl.rank}; ${ahead.length} rank above it.`;
  $('l_metnote').innerHTML=`<ul><li><strong>What a city needs to work sooner than Philadelphia:</strong> rent on both units above about 11% of the price a year, a property tax bill near or under 1.4% of value, insurance under about 0.7%, and a price history without a boom and a bust. Each extra point of rent-to-price is worth about $20,000 each over ten years; each extra point of property tax costs about $24,000 each.</li>`+
    `<li><strong>Above Philadelphia today and steady in the past</strong> (won at least 15 of 17 past ten-year holds, no fall of 30% after 2006, insurance under 1%): ${solid.length?solid.slice(0,14).map(m=>`${m.name} (${money(m.adv)})`).join(', '):'none at these settings'}.</li>`+
    `<li><strong>How the estimate is made:</strong> every metro uses Philadelphia's two ratios, because no public source gives two-unit prices and rents for every metro. The two-unit price is 0.889 times Zillow's typical home value and the rent of one unit is 0.805 times Zillow's observed rent; both ratios make the Philadelphia row match the Redfin sample used above (it lands within about 1%). Where duplexes are rare or dear compared with houses, as in New York, Boston and coastal California, the real building costs more than shown and the result is worse than shown. Check real listings before trusting any row.</li>`+
    `<li><strong>The history columns:</strong> the purchase-year test above, run for each metro with its own Zillow price series since 2000 and its own Zillow rent series since 2015. Before 2015 rents follow the BLS rent index for the metro's region (Northeast, Midwest, South or West), so early years are rough. Favorable terms, the same loan rates and index fund returns for everyone, today's tax and insurance rates in every year. Philadelphia wins 15 of 17 here against 17 of 17 in the table above because Zillow's price series rose less in the 2000s than the FHFA index used there.</li>`+
    `<li><strong>Turns green:</strong> the first purchase year from 2027 to 2031 in which the signal is Green on each path of the outlook report. Slow thaw: rates of ${SCEN[0].rate.join(', ')}%, prices up 1% a year, rents up 3.5%. Recession: rates of ${SCEN[1].rate.join(', ')}%, prices down 4% in 2028 and again in 2029, rents flat in those two years. Inflation sticks: rates of ${SCEN[2].rate.join(', ')}%, flat prices, rents up 4.5%. The paths are judgment, not forecasts, and are applied to every metro alike.</li>`+
    `<li><strong>What the columns miss:</strong> state income tax, landlord and tenant law, local licence fees (Philadelphia's are used everywhere), flood and wind cover beyond the state average, and whether the local economy is growing. Insurance is the state average premium on a $300,000 home times 1.4 for a two-unit building. Property tax is the state's effective rate, or the metro's where one was found, with no homestead exemption outside Philadelphia. FHA's basic two-unit limit for 2027 is $${LL.fha2.toLocaleString('en-US')}; dearer areas have higher limits.</li>`+
    `<li><strong>Sources:</strong> Zillow Home Value Index and Observed Rent Index by metro (October 2026), BLS regional rent indexes, PropertyShark's 2026 effective property tax by state, Insurify's December 2026 home insurance averages. This is arithmetic on public data, not advice from a licensed adviser.</li></ul>`; }
function llX(){ const L=S.ll, live=L.kind==='live', rate=L.rate!==''&&L.rate!=null ? +L.rate : +(D.market.rate30+(live?0:LL.invPrem)).toFixed(2);
  const units=Math.max(1,Math.min(4,+L.units||2));
  return {live, rate, price:+L.price||LL.duplex.median, units, rented:live?units-1:units, rent:+L.rent||0, down:(+L.down||0)/100, partners:live?1:Math.max(1,+L.partners||1),
    vac:(+L.vac||0)/100, rep:(+L.rep||0)/100, mgmt:L.mgmt?.09:0, hold:Math.max(3,+L.hold||10), year:+L.year||D.start+1}; }
function llRental(x, over){ return rental(Object.assign({price:x.price, units:x.rented, rent:x.rent, down:x.down, rate:x.rate, term:30, close:.048, vac:x.vac, rep:x.rep, mgmt:x.mgmt,
  taxrate:.013998, ins:.006, license:LL.license, birt:true, appr:.005, infl:.025, hold:x.hold, sell:.073, reserve:6}, over||{})); }
function llSide(x, R){ const n=x.partners; return {year:x.year, cash:R.cash/n, flows:R.flows.map(f=>f/n), back:R.back/n}; }
function llLive(x, over){ const rin=x.rented*(x.rent*(1-x.vac-x.rep)-LL.license/12);
  return defaults(D,P.phc,Object.assign({price:x.price, year:x.year, down:x.down, rate:x.rate, taxrate:Math.max(0,x.price-80000)*.013998/x.price, ins:.006, upkeep:.01, pmi:x.down<.1?.0055:.006,
    ufmip:x.down<.1?.0175:0, mipLife:x.down<.1, reserve:3, rentIn:rin}, over||{})); }
function solve(f, lo, hi){ for(let i=0;i<50;i++){ const m=(lo+hi)/2; f(m)<0 ? lo=m : hi=m; } return (lo+hi)/2; }
function llFill(){ const L=S.ll, x=llX(); $('l_kind').value=L.kind; $('l_price').value=x.price; $('l_units').value=x.units; $('l_rent').value=x.rent; $('l_partners').value=L.partners; $('l_partners').disabled=x.live;
  $('l_down').value=L.down; $('l_rate').value=x.rate; $('l_vac').value=L.vac; $('l_rep').value=L.rep; $('l_year').value=x.year; $('l_hold').value=x.hold; $('l_hold').disabled=x.live; $('l_mgmt').checked=!!L.mgmt; $('l_mgmt').disabled=x.live; }
function llDraw(){
  const x=llX(), plan=run(D,defaults(D,P.phc,{mode:'family'})), own=run(D,defaults(D,P.phc,{})), ageT=r=>r.age==null?'never':one(r.exact);
  const row=(a,b,c)=>`<tr><td>${a}</td><td class="n">${b}</td><td class="n">${c==null?'':c}</td></tr>`;
  $('l_mkt').textContent=D.market.rate30;
  let k='', ans='';
  if(!x.live){
    const R=llRental(x), n=x.partners, y=R.y1, side=llSide(x,R), withPlan=run(D,defaults(D,P.phc,{mode:'family', side})), withOwn=run(D,defaults(D,P.phc,{side}));
    const grow=Math.pow(1+D.ret,x.hold), endIdx=R.cash*grow, endRent=R.back+R.flows.reduce((t,f,i)=>t+f*Math.pow(1+D.ret,x.hold-i-.5),0);
    $('l_ratenote').textContent=`A rental loan: the rate starts at the market's ${D.market.rate30}% plus ${LL.invPrem} for a building nobody lives in. Lenders want 25% down on two to four units and about six months of payments in reserve (${usd(R.reserve)} here, on top of the cash to close).`;
    k=kpi('Your share of the cash', usd(R.cash/n), `${usd(R.cash)} to close, split ${n} way${n>1?'s':''}`, true);
    k+=kpi('Your cash flow a month', usd(y.cf/12/n), y.cf<0?'you each pay in, every month, in year one':'after every cost and the mortgage');
    k+=kpi('Return a year', (R.irr*100).toFixed(1)+'%', `after inflation, selling in year ${x.hold}; the index fund plan assumes ${(D.ret*100).toFixed(1)}%`);
    k+=kpi('Stop working at', ageT(withPlan), `the plan without it: ${one(plan.exact)}`);
    $('l_year1').innerHTML='<thead><tr><th>Year one, the whole building</th><th class="n">A year</th><th class="n">A month</th></tr></thead><tbody>'+
      [['Rent if always full',y.gross],['Empty months and unpaid rent',-y.vac],['Repairs and replacements',-y.rep],['Property manager',-y.mgmt],['Property tax',-y.tax],['Insurance',-y.ins],['Rental licenses',-y.lic],['City business tax',-y.birt]]
        .filter(r=>r[1]).map(r=>row(r[0],usd(r[1]),usd(r[1]/12))).join('')+
      `<tr><td><strong>Left before the mortgage</strong></td><td class="n"><strong>${usd(y.noi)}</strong></td><td class="n">${usd(y.noi/12)}</td></tr>`+
      row(`Mortgage, ${usd(R.loan)} at ${x.rate}%`,usd(-y.debt),usd(-y.debt/12))+
      `<tr><td><strong>Cash flow</strong></td><td class="n"><strong>${usd(y.cf)}</strong></td><td class="n"><strong>${usd(y.cf/12)}</strong></td></tr>`+
      row('Yield on the price before the mortgage',(R.cap*100).toFixed(1)+'%','')+
      row(`After ${x.hold} years: sale, less costs, loan and tax`,usd(R.back),'')+
      row(`Your share then, with the yearly cash kept in the index fund`,usd(endRent/n),'')+
      row(`The same ${usd(R.cash/n)} left in the index fund`,usd(endIdx/n),'')+'</tbody>';
    const cf=o=>llRental(x,o).y1.cf, rentEven=solve(r=>cf({rent:r}),200,8000), priceEven=solve(p=>-cf({price:p}),20000,x.price*3), rateEven=cf({rate:.01})>0?solve(r=>-cf({rate:r}),.01,15):null, cashEven=cf({down:1})>0?solve(d=>cf({down:d}),0,1):null;
    $('l_h_even').textContent=y.cf<0?'What would have to change to break even':'How much room the deal has';
    $('l_even').innerHTML='<thead><tr><th>Change one thing</th><th class="n">Now</th><th class="n">Break-even</th></tr></thead><tbody>'+
      row('Rent for each unit, a month',usd(x.rent),usd(rentEven))+row('Price of the building',usd(x.price),usd(priceEven))+row('Mortgage rate',x.rate+'%',rateEven==null?'not at any rate':rateEven.toFixed(2)+'%')+row('Down payment',Math.round(x.down*100)+'%',cashEven==null?'not even with no loan':Math.round(cashEven*100)+'%')+'</tbody>';
    $('l_evennote').textContent='Break-even means the rent covers every cost and the mortgage in year one, with nothing left over. A building that only breaks even still has to beat the index fund through its price rising and the loan being paid down.';
    $('l_zips').innerHTML='<thead><tr><th>ZIP</th><th>Area</th><th class="n">Listings</th><th class="n">Median price</th><th class="n">Your cash in</th><th class="n">Your cash flow a month</th><th class="n">Return a year</th><th class="n">Rent needed per unit</th></tr></thead><tbody>'+
      LL.zips.map(z=>{ const o={price:z[3]}, r=llRental(x,o); return `<tr><td>${z[0]}</td><td>${z[1]}</td><td class="n">${z[2]}</td><td class="n">${usd(z[3])}</td><td class="n">${usd(r.cash/n)}</td><td class="n">${usd(r.y1.cf/12/n)}</td><td class="n">${(r.irr*100).toFixed(1)}%</td><td class="n">${usd(solve(q=>llRental(x,{price:z[3],rent:q}).y1.cf,200,8000))}</td></tr>`; }).join('')+'</tbody>';
    const lose=y.cf<0, beat=R.irr>D.ret;
    ans=`<h2>${lose?'Yes: at today\'s prices and rates a typical Philadelphia rental loses money every month':'On these numbers the building pays its own way'}</h2><ul>`+
      `<li>A ${usd(x.price)} ${x.units}-unit building renting at ${usd(x.rent)} a unit brings in ${usd(y.noi)} a year after costs, a ${(R.cap*100).toFixed(1)}% yield. The loan costs ${x.rate}%. ${R.cap*100<x.rate?'When the loan costs more than the building yields, borrowing makes the return worse, not better.':'The building yields more than the loan costs, so borrowing helps.'}</li>`+
      `<li>Your share: ${usd(R.cash/n)} in, then ${y.cf<0?usd(-y.cf/12/n)+' a month paid in':usd(y.cf/12/n)+' a month out'}. Selling in year ${x.hold} gives about ${(R.irr*100).toFixed(1)}% a year after inflation, against ${(D.ret*100).toFixed(1)}% assumed for your index funds. ${beat?'That beats the index fund, with far more work and risk in one building.':'After '+x.hold+' years you would have about '+usd((endIdx-endRent)/n)+' less than by leaving the money invested.'}</li>`+
      `<li>Retirement moves from ${one(plan.exact)} to <strong>${ageT(withPlan)}</strong> if you stay in the shared place, and from ${ageT(own)} to <strong>${ageT(withOwn)}</strong> if you also buy your own house.</li>`+
      `<li>Living in one unit yourself is a different deal: 3.5% down, the lower rate, and the rent pays part of your housing. Switch the setup below to see it.</li></ul>`;
  } else {
    const s=llLive(x), r=run(D,s), f=r.first||{}, cc=cashToBuy(s,s.price), rentAlone=run(D,defaults(D,P.phc,{mode:'rent',year:x.year}));
    const loan=s.price*(1-s.down)*(1+(s.ufmip||0)), piti=pmt(loan,s.rate,s.term)+(s.taxrate+s.ins)*s.price/12+s.pmi*loan/12, test=x.units>=3 ? .75*x.units*x.rent>=piti : null;
    $('l_ratenote').textContent=`A loan for a home you live in: the market's ${D.market.rate30}%, and with under 10% down an FHA loan (3.5% down, insurance of 1.75% added to the loan and 0.55% a year for the life of the loan). You must move in within 60 days and live there at least a year. Hold years and the manager do not apply here.`;
    k=kpi('Cash to buy', usd(cc.total), `${usd(cc.down)} down, ${usd(cc.closing)} closing, ${usd(cc.reserve)} reserve`, true);
    k+=kpi('Your housing a month', usd(f.total||0), `after ${usd(s.rentIn)} of rent; renting a one-bedroom costs ${usd(P.phc.rent+P.phc.util)}`);
    k+=kpi('Bought in', r.bought?r.bought.y:'never', r.bought&&r.bought.short>0?`short by ${usd(r.bought.short)} that year`:'the year typed, if the cash is there');
    k+=kpi('Stop working at', ageT(r), `one-family house: ${ageT(own)}; the plan: ${one(plan.exact)}`);
    $('l_year1').innerHTML='<thead><tr><th>Year one, your side</th><th class="n">A month</th><th></th></tr></thead><tbody>'+
      [['Mortgage',f.mortgage],['Mortgage insurance',f.pmi],['Property tax, after the homestead exemption',f.tax],['Insurance',f.ins],['Upkeep of the building',f.upkeep],['Your utilities',f.util],['Tax saved by itemizing',-f.saved],
       [`Rent from ${x.rented} unit${x.rented>1?'s':''}, after empty months, repairs and the license`,-f.rentIn]].filter(q=>q[1]).map(q=>row(q[0],usd(q[1]),'')).join('')+
      `<tr><td><strong>Your housing cost</strong></td><td class="n"><strong>${usd(f.total||0)}</strong></td><td></td></tr>`+
      row('A one-family house at the city median',usd(own.first?own.first.total:0),'')+row('Renting a one-bedroom, with utilities',usd(P.phc.rent+P.phc.util),'')+
      (test==null?'':row('FHA test for three and four units: 75% of all rents covers the payment',test?'passes':'fails',''))+'</tbody>';
    const tot=o=>{ const q=run(D,llLive(x,o)); return q.first?q.first.total:9e9; }, target=P.phc.rent+P.phc.util;
    const rentEven=solve(q=>{ const xx=Object.assign({},x,{rent:q}); const z=run(D,llLive(xx)); return target-(z.first?z.first.total:9e9); },0,8000);
    $('l_h_even').textContent='What it takes to match renting a one-bedroom';
    $('l_even').innerHTML='<thead><tr><th>Change one thing</th><th class="n">Now</th><th class="n">To cost what renting costs</th></tr></thead><tbody>'+
      row('Rent for each rented unit, a month',usd(x.rent),usd(rentEven))+row('Your housing cost a month',usd(f.total||0),usd(target))+'</tbody>';
    $('l_evennote').textContent='Unlike rent, part of each payment pays down a loan on a building you own. The retirement age above already counts that, along with the cash tied up in the down payment.';
    $('l_zips').innerHTML='<thead><tr><th>ZIP</th><th>Area</th><th class="n">Listings</th><th class="n">Median price</th><th class="n">Cash to buy</th><th class="n">Your housing a month</th><th class="n">Bought in</th><th class="n">Stop working at</th></tr></thead><tbody>'+
      LL.zips.map(z=>{ const ss=llLive(x,{price:z[3], taxrate:Math.max(0,z[3]-80000)*.013998/z[3]}), q=run(D,ss); return `<tr><td>${z[0]}</td><td>${z[1]}</td><td class="n">${z[2]}</td><td class="n">${usd(z[3])}</td><td class="n">${usd(cashToBuy(ss,z[3]).total)}</td><td class="n">${q.first?usd(q.first.total):''}</td><td class="n">${q.bought?q.bought.y:'never'}</td><td class="n">${ageT(q)}</td></tr>`; }).join('')+'</tbody>';
    const d=(f.total||0)-(own.first?own.first.total:0);
    ans=`<h2>Living in one unit costs you about ${usd(f.total||0)} a month, ${d<0?usd(-d)+' less than':usd(d)+' more than'} a one-family house</h2><ul>`+
      `<li>A ${usd(s.price)} ${x.units}-unit building with ${Math.round(s.down*1000)/10}% down needs ${usd(cc.total)} in cash. The other unit${x.rented>1?'s bring':' brings'} in ${usd(s.rentIn)} a month after empty months, repairs and the license.</li>`+
      `<li>Retirement: <strong>${ageT(r)}</strong>, against ${ageT(own)} for the one-family house, ${ageT(rentAlone)} for renting a one-bedroom in Philadelphia, and ${one(plan.exact)} for the plan in the shared place.</li>`+
      `<li>That age counts on the rent still coming in after you stop working, with the loan paid off out of savings on that day. Two empty months a year instead of one, or a tenant who stops paying, moves it back.</li><li>The price of that: you are the landlord next door, a hundred-year-old building is yours to fix, and the rent stops when the unit is empty.</li></ul>`;
  }
  $('l_kpis').innerHTML=k; $('l_answer').innerHTML=ans; llHist(x); llSignal(x); llMetros();
}
$('l_year').innerHTML=Array.from({length:12},(_,i)=>`<option value="${D.start+i}">${D.start+i}</option>`).join('');
$('l_kind').onchange=e=>{ const live=e.target.value==='live'; Object.assign(S.ll,{kind:e.target.value, down:live?3.5:25, rate:'', mgmt:!live}); llFill(); llDraw(); dirty(); };
for(const id of ['price','units','rent','partners','down','rate','vac','rep','hold']) $('l_'+id).oninput=e=>{ S.ll[id]=e.target.value===''?'':+e.target.value; llDraw(); dirty(); };
$('l_year').onchange=e=>{ S.ll.year=+e.target.value; llDraw(); dirty(); };
$('l_mgmt').onchange=e=>{ S.ll.mgmt=e.target.checked; llDraw(); dirty(); };
for(const id of ['rate','g','sp']) $('s_'+id).oninput=e=>{ (S.ll.sig=S.ll.sig||{})[id]=e.target.value===''?'':+e.target.value; llSignal(llX()); llMetros(); dirty(); };
$('m_sort').onchange=llMetros; $('m_find').oninput=llMetros;

words(); fill(); draw(); hoods(); fundFill(); fundDraw(); chkFill(); chkDraw(); progs(); llFill(); llDraw(); route();
