"""build: writes index.html, the "Home scenarios" page (when and where Josh can own a home, and what each choice does to
the retirement age). 2026-12-13. Pay, spending, tax and the target come from retire-at-42/model/retire_model.py; today's
net worth from home/live.json (the dashboard's newest line); prices from places.py. src/calc.js holds the sums and
test_calc.js holds them to the Python model's answer for the plan (run by this script).
The page saves what Josh types (fund readings, saved listings, program status) inside its own HTML. Before republishing,
read the live page, save the JSON in its <script id="state"> to a file and pass it: python3 build.py state.json
Run: python3 build.py [state.json]   then publish index.html over the existing artifact."""
import os, sys, json, subprocess, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'retire-at-42', 'model'))
import retire_model as m
from places import PLACES, MARKET, PHILLY, PROGRAMS
sys.path.insert(0, os.path.join(HERE, '..', 'home'))
from numbers import _checkins
ORDER = ['Philadelphia', 'Other states', 'Upstate New York', 'New York City co-ops, for comparison']
for p in PLACES:
    if p['id'] == 'phc': p['group'] = 'Philadelphia'
    if p['group'] == 'New York City': p['group'] = ORDER[3]
PLACES.sort(key=lambda p: ORDER.index(p['group']))

I = m.INPUTS; L = m.TAX_LAW
live = json.load(open(os.path.join(HERE, '..', 'home', 'live.json')))
if live['model'] != m.MODEL_VERSION: print('NOTE: the dashboard line was made with model', live['model'], 'not', m.MODEL_VERSION)
NW, SPEND, PAY, ASOF = live['netWorth'], live['spend'], live['pay'], live['date']
plan = m.fi_age(NW, SPEND, PAY, as_of=ASOF, mc=False)
START = plan['start_year']; YEARS = list(range(START, 2085))
steps, ex = m.PATHS['airam_promo'](PAY)
def gross(y): return max(m.interp(steps, y) * 1e3, PAY * 1.02 ** (y - 2027))
b = dict(m.HONEST, now=SPEND)

def fed_fica(g):
    return (m.bracket_tax(max(0.0, g - L['fed_std']), L['fed']) + L['ss_rate'] * min(g, L['ss_base']) + L['medicare'] * g
            + L['addl_medicare'] * max(0.0, g - L['addl_from']))
def ny_state(g): return m._ny_tax(max(0.0, g - L['ny_std']), g, L)
def ny_misc(g): return min(g * L['pfl_rate'], L['pfl_cap']) + L['dbl']
def nyc_city(g): return m.tax_dollars(g) - fed_fica(g) - ny_state(g) - ny_misc(g)
# Other states, 2026 law as an estimate (flat rates; check before relying on a row): state income tax, then local wage tax.
STATE = dict(pa_pit=(lambda g: .0307 * g, lambda g: .03 * g), pa_phl=(lambda g: .0307 * g, lambda g: .03735 * g),
             oh=(lambda g: .0275 * max(0, g - 26050), lambda g: .025 * g), il=(lambda g: .0495 * max(0, g - 2850), lambda g: 0),
             nc=(lambda g: .0399 * max(0, g - 12750), lambda g: 0), tx=(lambda g: 0, lambda g: 0))
def salt(region, g, conv):
    """State and local income tax. conv: New York still taxes the wages of someone working from home in another state for
    a New York employer (the 'convenience of the employer' rule); the home state credits it, so the bill is the larger."""
    if region == 'nyc': return ny_state(g) + nyc_city(g) + ny_misc(g)
    if region == 'ny': return ny_state(g) + ny_misc(g)
    s, loc = STATE[region]
    return (max(s(g), ny_state(g)) if conv else s(g)) + loc(g)
REGIONS = ['nyc', 'ny'] + list(STATE)
G = [gross(y) for y in YEARS]
DATA = dict(
    built=datetime.date.today().isoformat(), model=m.MODEL_VERSION, asOf=ASOF, birth=m.BIRTH_YEAR, start=START, years=YEARS,
    netWorth=NW, spendNow=SPEND, payNow=PAY, spendTarget=I['spend_target'], planAge=plan['age'], planTarget=plan['target_assets'],
    gross=[round(g) for g in G], fedFica=[round(fed_fica(g)) for g in G],
    salt={r: [round(salt(r, g, False)) for g in G] for r in REGIONS},
    saltConv={r: [round(salt(r, g, True)) for g in G] for r in REGIONS},
    spend=[round(m.sp_year(I['spend_target'], y, b, START)) for y in YEARS], health=[m.own_h(y) for y in YEARS],
    ret=I['ret_real'] - I['drag'], swr=I['swr'], rtax=I['rtax'], healthRet=I['health_retired'],
    fed=L['fed'], fedStd=L['fed_std'], familyRent=1210, loans=dict(balance=25754, rate=.044, pay=I['loan_month'] * 12),
    cash=dict(spendable=8739, roth=6010, taxable=1303, owed=6718, loans=25754),
    places=PLACES, market=MARKET, philly=PHILLY, programs=PROGRAMS, investMonth=_checkins()[0])
assert abs(G[0] * (1 - m.tax(G[0])) - (G[0] - fed_fica(G[0]) - salt('nyc', G[0], False))) < 1, 'tax split is off'
json.dump(dict(D=DATA, ref=dict(age=plan['age'], target=m.need(I['spend_target'], None, b))), open(os.path.join(HERE, 'src', '_ref.json'), 'w'))
r = subprocess.run(['node', os.path.join(HERE, 'src', 'test_calc.js')], capture_output=True, text=True)
print(r.stdout.strip())
if r.returncode: raise SystemExit('calc.js disagrees with the Python model:\n' + r.stderr[-2000:])
s = subprocess.run(['node', '-e', "const fs=require('fs'),C=require('./calc.js'),{D}=JSON.parse(fs.readFileSync('_ref.json'));const p=D.places.find(x=>x.id==='phc'),r=C.run(D,C.defaults(D,p,{}));"
                    "console.log(JSON.stringify({place:p.name,price:p.price,cash:Math.round(r.bought.cash.total),year:r.bought.y,age:r.age,exact:+r.exact.toFixed(1),month:Math.round(r.first.total),built:D.built}))"],
                   capture_output=True, text=True, cwd=os.path.join(HERE, 'src'))
open(os.path.join(HERE, 'summary.json'), 'w').write(s.stdout)   # read by home/build.py for the age key
if '--keep' not in sys.argv: os.remove(os.path.join(HERE, 'src', '_ref.json'))
rd = lambda f: open(os.path.join(HERE, 'src', f), encoding='utf8').read()
J = lambda x: json.dumps(x).replace('<', '\\u003c')
head, css, body = rd('head.html').strip(), rd('style.css'), rd('body.html')
state = '{}'
for a in sys.argv[1:]:
    if a.endswith('.json'): state = J(json.load(open(a)))          # carry over what the live page has saved
code = 'var HEAD = ' + J(head) + ', BODY = ' + J(body) + ';\n' + rd('calc.js').split('// </calc>')[0] + '// </calc>\n' + rd('app.js')
assert '</script' not in code.lower(), 'the code holds a closing script tag'
page = ('<!DOCTYPE html>\n<html lang="en"><head>' + head + '<style id="css">' + css + '</style></head><body><div id="app"></div>'
        '<script type="application/json" id="state">' + state + '</script><script type="application/json" id="data">' + J(DATA) + '</script>'
        '<script id="code">' + code + '</script></body></html>')
open(os.path.join(HERE, 'index.html'), 'w', encoding='utf8').write(page)
print('wrote index.html', len(page), 'bytes')
