const fs=require('fs'), path=require('path'), assert=require('assert');
const {D, ref}=JSON.parse(fs.readFileSync(path.join(__dirname,'_ref.json')));
const C=require('./calc.js');
const p=D.places.find(x=>x.id==='bx0'), plan=C.run(D, C.defaults(D,p,{mode:'family'}));
assert.strictEqual(plan.age, ref.age, 'plan age '+plan.age+' vs model '+ref.age);
assert.ok(Math.abs(plan.target-ref.target)<1, 'target');
assert.ok(Math.abs(C.pmt(160000,7.23,30)-1089.3)<1, 'payment '+C.pmt(160000,7.23,30));
// renting at the shared rent with no extras is the plan
const same=C.run(D, C.defaults(D,p,{mode:'rent', year:2027, rent:D.familyRent, util:0, car:0}));
assert.strictEqual(same.age, plan.age); assert.ok(Math.abs(same.exact-plan.exact)<1e-9);
// a dearer home never brings the age forward
const a=C.run(D, C.defaults(D,p,{year:2029})), b=C.run(D, C.defaults(D,p,{year:2029, price:p.price*2}));
assert.ok(b.exact>a.exact);
console.log('calc.js matches the model: plan age', plan.age, '(exact', plan.exact.toFixed(2)+'), target', Math.round(plan.target));
if(process.argv[2]==='table'){
  const f=x=>x==null?'  -  ':x.toFixed(1), $=x=>Math.round(x).toLocaleString();
  console.log('place | price | rent: age | buy asap: year, cash, $/mo yr1, age | buy 2030 age | buy at FI age | conv off buy asap');
  for(const p of D.places){
    const r=C.run(D,C.defaults(D,p,{mode:'rent',year:2028})), b=C.run(D,C.defaults(D,p,{})), b30=C.run(D,C.defaults(D,p,{year:2030})), fi=C.run(D,C.defaults(D,p,{mode:'buyfi'})), nc=C.run(D,C.defaults(D,p,{conv:false}));
    console.log([p.name.padEnd(36), $(p.price).padStart(9), f(r.exact), b.bought?b.bought.y:'-', b.bought?$(b.bought.cash.total):'-', b.first?$(b.first.total):'-', f(b.exact), b.age, f(b30.exact), f(fi.exact), f(nc.exact), b.last?$(b.last.equity):''].join(' | '));
  }
}
