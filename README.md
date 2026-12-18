# Repair Receipt

[Compare a repair with a new appliance](https://coolcode.ca/repairreceipt/) · By Jeffrey Dyer

<!-- coolcode:guide -->
Try the refrigerator example. A $240 repair adds four years. A $1,200 replacement lasts ten years and saves $30 in electricity each year. That puts the break-even repair quote at $360. Change the quote to $400, then try five extra years. The cheaper option changes. The receipt shows cash spending separately from the value of the new appliance’s remaining life.
<!-- /coolcode:guide -->

## Bring your own quote

Select **My own appliance** for an empty comparison. Enter after-tax repair and purchase prices in Canadian dollars, years gained by repairing, and expected years of use from a replacement. The quote covers the cost still to be paid. Count an already-paid fee only if the choice affects whether you recover it. Add removal, delivery and installation if excluded from the new price, then enter applicable credits. Do not count trade-in proceeds twice.

Use your own utility bill and comparable usage. [Natural Resources Canada’s EnerGuide label guide](https://natural-resources.canada.ca/energy-efficiency/product-energy-ratings/energuide/reading-label-energuide) explains annual kWh. Multiply annual kWh by the variable price per kWh, excluding unavoidable fixed charges. Convert cents per kWh to dollars by dividing by 100. Multiply litres per cycle by annual cycles and divide by 1,000 for annual cubic metres. Include any variable sewer rate in the water price. Other annual costs can cover fuel, filters or service. Leave unneeded costs at zero. The tool makes no tariff, model-life or savings claims about particular products.

Choose one of the trial lifetimes to use it in the comparison. Print a receipt or download it as text before changing examples. Check repair and manufacturer warranties and published recalls separately.

## How the calculation works

The comparison period is the extra service life you enter for the repaired appliance. Both choices provide the same length of service. Call it **Y** years. Let **Q** be the repair quote, **P** the new price plus fees less credits and **L** the lifespan of a new unit.

- **Old and new annual running costs** each equal kWh × electricity rate + m³ × water rate + other annual costs.
- **Repair cost** equals Q + Y × old annual cost.
- **Replacement cost of use** equals P × Y ÷ L + Y × new annual cost. This is straight-line allocation of service, even if several units are needed. It assumes the same installed price, credits, life and running costs for every future new unit.
- **Cash spent on replacement** includes all new appliances needed, rounding Y ÷ L up to the next whole unit, plus running costs. The value of unused life is an accounting allowance. It produces no cash refund or guaranteed resale value.
- **Break-even quote** equals replacement cost of use less the old unit’s running costs over Y. A negative result means even a free repair costs more over the period.
- **Time to break even** is 12 × Q ÷ (P ÷ L + new annual cost − old annual cost) months, rounded up. A positive quote cannot break even if the denominator is zero or negative. A free repair breaks even immediately unless its yearly disadvantage is positive.
- **Sensitivity** tests half, exactly and one and a half times the extra years, to hundredths of a year, within the allowed range. These are scenarios with no assigned probabilities.

For the fictional refrigerator, 600 kWh and 400 kWh at $0.15/kWh cost $90 and $60 a year. Repair costs $240 + $360 = $600. Replacement uses $480 of appliance life plus $240 of electricity, for $720. It costs $1,440 in cash and has $720 of unused service. The repair needs 32 months. At two years the replacement is cheaper by $60. At six years repair saves $300.

The model rounds the consumed purchase value and both running totals to cents, then adds them to make the displayed totals reconcile. Time uses unrounded annual figures. No inflation, discounting, financing, downtime, unexpected failures or future resale is modelled. Actual life and consumption can vary. All bundled prices, lifetimes, usage and rates are fictional, including those left in place when importing ratings.

## Privacy and linked ratings

No account, personal record store, backend, API key or scheduled collection is required. The calculator reads the fields in this tab. It never adds prices or other edits to a URL or to browser storage. The site’s standard aggregate counter operates independently of the form. Downloaded and printed copies are under your control.

[Appliance Plate](https://coolcode.ca/applianceplate/) can pass the public identifiers of two models and their published annual kWh in a URL fragment. Only the four fields `a`, `b`, `oldKwh` and `newKwh` are accepted. Example format with illustrative values:

    #a=2359704&b=4005825&oldKwh=552&newKwh=389.25

A is the unit to keep and B the replacement. Ratings from the link are unverified and can be edited. The back link uses the model IDs only and always points to Appliance Plate. No label is fetched by this tool. A fragment may remain in browser history. Select a new example or reset to clear the import. Invalid or extra parameters never populate the fields.

## Expand or customize

Edit [web/config.mjs](web/config.mjs). Every preset needs a distinct ID, a display name and the four main inputs. Add this object inside the presets array to include an additional appliance:

```js
{id: 'mixer', name: 'Stand mixer', quote: 50, price: 300, years: 3, lifespan: 9}
```

That example produces $50 in savings without usage costs. Missing secondary inputs use the defaults in the same file. For other examples set extras, rebate, oldKwh, newKwh, electricity, oldWater, newWater, water, oldOther and newOther as appropriate. The first entry is the reset example and should remain the refrigerator for linked ratings. The ID custom is reserved. Keep the figures marked as examples.

Limits in the same file constrain each price or annual expense to $1 million, usage to one million units, rates to $1,000 per unit and lifetimes to 0.01–100 years. Money and years accept up to two decimals, usage three and rates six. Review arithmetic precision and the incoming ratings contract if increasing limits. Update the examples, guides and tests together. No dated data refresh is needed. Review links and method text when changing the label references.

## Test, build and publish

Use Node 24 and Python 3.12. The standard-library builder works offline. Install the browser test dependencies once for local checks.

```sh
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

For an existing Chromium binary, set CHROMIUM_PATH to the absolute executable path. The smoke test serves the build at the project subpath. The generated dist and browser-checks directories are ignored. Deploy through the Pages workflow on main after checking the tests, identity and diff. Confirm the [public calculator](https://coolcode.ca/repairreceipt/) works at phone and desktop widths. Apply the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) to update the catalogue, guide, operations inventory, public registry, site and sitemap. This application needs no recurring workflow or external credentials.
