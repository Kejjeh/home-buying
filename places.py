"""places: the homes and metros the Home scenarios page compares, with where each figure came from. 2026-12-13.
Prices are what was read on the date shown; refresh them before acting on any row.
Fields: id, name, group, region (tax), kind, price, monthly (co-op maintenance or condo charges+tax, $/month),
taxrate (property tax as a share of value, 0 where it is inside the monthly charge), ins (share of value a year),
upkeep (share of value a year), rent (a month, for renting alone there), util ($/month), car ($/year),
close (buyer closing costs, share of price), down (default share), reserve (months of housing cost kept after closing),
src (price source), tag."""
SE = 'StreetEasy asking prices read Dec 13, 2026'
Z = 'Zillow November 2026 market report (typical home value and rent, metro)'
PT = 'propertytaxalmanac.com county effective rate'
PLACES = [
 dict(id='bx0', name='Bronx studio co-op', group='New York City', region='nyc', kind='coop', price=137000, monthly=772, taxrate=0, ins=.003, upkeep=.005,
      rent=2100, util=210, car=0, close=.025, down=.20, reserve=12,
      src=SE + ': median of 24 studio co-ops listed under $250,000 (42 listed); maintenance is their median', tag='listings'),
 dict(id='bx1', name='Bronx one-bedroom co-op', group='New York City', region='nyc', kind='coop', price=203000, monthly=1000, taxrate=0, ins=.003, upkeep=.005,
      rent=2400, util=210, car=0, close=.025, down=.20, reserve=12,
      src=SE + ': median of 24 one-bedroom co-ops listed under $300,000 (170 listed); maintenance is their median', tag='listings'),
 dict(id='riv', name='Riverdale co-op (median sale)', group='New York City', region='nyc', kind='coop', price=383000, monthly=1350, taxrate=0, ins=.003, upkeep=.005,
      rent=2600, util=210, car=0, close=.025, down=.20, reserve=12,
      src='PropertyShark, closed condo and co-op sales Jan 1 to Nov 15, 2026 (city records); maintenance is my estimate from Riverdale listings', tag='official+assumption'),
 dict(id='qns', name='Queens condo or co-op (median sale)', group='New York City', region='nyc', kind='coop', price=406000, monthly=1050, taxrate=0, ins=.003, upkeep=.005,
      rent=2600, util=210, car=0, close=.03, down=.20, reserve=12,
      src='PropertyShark, closed condo and co-op sales Jan 1 to Nov 15, 2026 (city records); monthly charge is my estimate', tag='official+assumption'),
 dict(id='bkn', name='Brooklyn condo or co-op (median sale)', group='New York City', region='nyc', kind='condo', price=840000, monthly=1500, taxrate=0, ins=.002, upkeep=.005,
      rent=3300, util=210, car=0, close=.04, down=.20, reserve=12,
      src='PropertyShark, closed condo and co-op sales Jan 1 to Nov 15, 2026 (city records); monthly charge is my estimate', tag='official+assumption'),
 dict(id='alb', name='Albany County, NY', group='Upstate New York', region='ny', kind='house', price=360000, monthly=0, taxrate=.0245, ins=.004, upkeep=.01,
      rent=1505, util=300, car=6500, close=.04, down=.10, reserve=6,
      src='Greater Capital Association of Realtors, Albany County median sale price, January to August 2026; rent from Apartment List, December 2026 (city of Albany)', tag='official'),
 dict(id='buf', name='Buffalo, NY', group='Upstate New York', region='ny', kind='house', price=280940, monthly=0, taxrate=.022, ins=.004, upkeep=.01,
      rent=1411, util=300, car=6500, close=.04, down=.10, reserve=6, src=Z, tag='index'),
 dict(id='roc', name='Rochester, NY', group='Upstate New York', region='ny', kind='house', price=224940, monthly=0, taxrate=.0265, ins=.004, upkeep=.01,
      rent=1417, util=300, car=6500, close=.04, down=.10, reserve=6, src='Zillow home values page, January 2026 (older than the other rows)', tag='index, stale'),
 dict(id='phc', name='Philadelphia, PA (in the city, no car)', group='Other states', region='pa_phl', kind='house', price=273000, monthly=0, taxrate=.0099, ins=.004, upkeep=.01,
      rent=1290, util=250, car=0, close=.048, down=.10, reserve=6,
      src='Redfin, median sale price in the city over the three months to November 2026; rent is Apartment List\'s one-bedroom median, December 2026; tax is the city\'s 1.3998% after the $80,000 homestead exemption; closing costs include half of the 4.578% transfer tax', tag='secondary'),
 dict(id='pit', name='Pittsburgh, PA', group='Other states', region='pa_pit', kind='house', price=222524, monthly=0, taxrate=.02, ins=.004, upkeep=.01,
      rent=1490, util=300, car=6500, close=.035, down=.10, reserve=6, src=Z, tag='index'),
 dict(id='cle', name='Cleveland, OH', group='Other states', region='oh', kind='house', price=246275, monthly=0, taxrate=.0255, ins=.004, upkeep=.01,
      rent=1405, util=300, car=6500, close=.03, down=.10, reserve=6, src=Z, tag='index'),
 dict(id='sat', name='San Antonio, TX', group='Other states', region='tx', kind='house', price=269116, monthly=0, taxrate=.0175, ins=.01, upkeep=.01,
      rent=1385, util=300, car=6500, close=.03, down=.10, reserve=6, src=Z, tag='index'),
 dict(id='col', name='Columbus, OH', group='Other states', region='oh', kind='house', price=322013, monthly=0, taxrate=.0195, ins=.004, upkeep=.01,
      rent=1495, util=300, car=6500, close=.03, down=.10, reserve=6, src=Z, tag='index'),
 dict(id='chi', name='Chicago, IL', group='Other states', region='il', kind='house', price=354355, monthly=0, taxrate=.0219, ins=.005, upkeep=.01,
      rent=2097, util=300, car=6500, close=.03, down=.10, reserve=6, src=Z, tag='index'),
 dict(id='phl', name='Philadelphia area (metro, with a car)', group='Other states', region='pa_phl', kind='house', price=381125, monthly=0, taxrate=.0095, ins=.004, upkeep=.01,
      rent=1864, util=300, car=6500, close=.045, down=.10, reserve=6, src=Z + '; tax rate is the city\'s, suburbs run higher', tag='index'),
 dict(id='ral', name='Raleigh, NC', group='Other states', region='nc', kind='house', price=421387, monthly=0, taxrate=.0091, ins=.005, upkeep=.01,
      rent=1635, util=300, car=6500, close=.03, down=.10, reserve=6, src=Z, tag='index'),
]
MARKET = dict(rate30=7.23, rate15=6.51, rate_asof='2026-12-10', rate_year_ago=6.22, sonyma=6.40, sonyma_dpa=6.80,
              us_value=361117, nyc_value=726397, nyc_rent=3350, bronx_coop_median=243500, conforming_2027=855400)

# Philadelphia houses for sale, by neighborhood: Redfin's download of 344 active house and townhouse listings priced
# $150,000 to $450,000, read Dec 13, 2026 (Redfin caps a download at 350, so this is a sample, not every listing).
# (neighborhood, listings in the sample, median asking price, median square feet, transit note)
PHILLY = dict(n=344, median=265000, sqft=1270, sale_median=273000, hoods=[
 ('Olney', 15, 235000, 1462, 'Broad Street Line'), ('West Oak Lane', 12, 270000, 1260, 'buses; a car helps'),
 ('Kingsessing', 12, 220000, 1336, 'trolleys to Center City'), ('Mayfair', 11, 250000, 1224, 'buses; most people drive'),
 ('Port Richmond', 10, 279990, 1200, 'buses, near the El'), ('Frankford', 9, 199000, 1476, 'Market-Frankford Line'),
 ('Fox Chase', 8, 339900, 1430, 'Regional Rail; most people drive'), ('Oxford Circle', 8, 259000, 1368, 'buses; most people drive'),
 ('Cobbs Creek', 8, 275000, 1664, 'Market-Frankford Line, trolleys'), ('Brewerytown', 7, 395000, 1784, 'buses, close to Center City'),
 ('Point Breeze', 7, 269900, 1512, 'Broad Street Line, walkable')])
# First-time buyer programs. status: 'fits' | 'over' | 'after' | 'ny'. Figures marked secondary need a check with the agency.
PROGRAMS = [
 dict(id='khl', name='PHFA Keystone Home Loan', who='Pennsylvania Housing Finance Agency', gives='A 30-year fixed first mortgage with 3% to 5% down. It is the door to the help below.', limit=147200, price=730600,
      catch='Needs a 660 credit score. The first-time buyer rule is waived in Philadelphia.', fit='fits', src='https://www.phfa.org/programs/', tag='secondary: limits effective July 1, 2026, from a lender guide'),
 dict(id='kfit', name='PHFA K-FIT', who='Pennsylvania Housing Finance Agency', gives='5% of the price as a second loan at 0% with no payments; a tenth is forgiven each year for 10 years.', limit=147200, price=730600, pct=.05,
      catch='You repay what is left if you sell, refinance or move out early. No more than $50,000 in the bank after closing.', fit='fits', src='https://www.phfa.org/programs/assistance.aspx', tag='secondary'),
 dict(id='kdate', name='PHFA K-DATE', who='Pennsylvania Housing Finance Agency', gives='5% of the price (8% on loans up to $150,000) at 0% with no payments, due when you sell, refinance or pay off.', limit=147200, price=730600, pct=.05,
      catch='Not forgiven; it comes out of the sale. Needs homebuyer counseling.', fit='fits', src='https://www.phfa.org/programs/assistance.aspx', tag='secondary'),
 dict(id='kadv', name='PHFA Keystone Advantage', who='Pennsylvania Housing Finance Agency', gives='4% of the price up to $6,000 at 0%, repaid monthly over 10 years.', limit=147200, price=730600, cap=6000,
      catch='A loan you repay, about $50 a month.', fit='fits', src='https://www.phfa.org/programs/assistance.aspx', tag='secondary'),
 dict(id='mcc', name='Mortgage Credit Certificate', who='Pennsylvania Housing Finance Agency', gives='A federal tax credit for part of the mortgage interest, up to $2,000 every year you live there.', limit=147200, price=730600,
      catch='Must be asked for when the loan is made. Part can be taken back if you sell within 9 years at a gain after your income has risen.', fit='fits', src='https://www.phfa.org/programs/mcc.aspx', tag='secondary'),
 dict(id='pfh', name='Philly First Home', who='City of Philadelphia (PHDC)', gives='A grant of up to $10,000 or 6% of the price, forgiven after 15 years.', limit=85900, price=None,
      catch='Income limit for one person is $85,900.', fit='over', src='https://phdcphila.org/residents/home-buyers-and-renters/philly-first-home/', tag='secondary'),
 dict(id='hx', name='Philadelphia homestead exemption', who='City of Philadelphia', gives='$80,000 off the assessed value, about $1,120 a year less property tax.', limit=None, price=None,
      catch='Apply once you own and live in the house. Already counted in the figures here.', fit='after', src='https://www.phila.gov/services/payments-assistance-taxes/payment-plans-and-assistance-programs/real-estate-tax-assistance-programs/get-the-homestead-exemption/', tag='official'),
 dict(id='roth', name='Roth IRA first-home rule', who='IRS', gives='Your contributions come out with no tax or penalty; up to $10,000 of earnings too once the account is five years old.', limit=None, price=None,
      catch='Money taken out stops growing for retirement. The plan here leaves it alone.', fit='fits', src='https://www.irs.gov/publications/p590b', tag='official'),
 dict(id='hf', name='NYC HomeFirst', who='New York City (HPD)', gives='Up to $100,000 toward the down payment, forgiven after 10 to 15 years.', limit=142560, price=661000,
      catch='Only for a home in the five boroughs.', fit='ny', src='https://www.nyc.gov/site/hpd/services-and-information/homefirst-down-payment-assistance-program.page', tag='official'),
 dict(id='sonyma', name='SONYMA loans', who='New York State', gives='A 30-year loan at 6.40% (6.80% with its down payment help) with as little as 3% down.', limit=172000, price=795000,
      catch='Only for a home in New York State.', fit='ny', src='https://hcr.ny.gov/current-rates', tag='official rates; income limit secondary'),
]
