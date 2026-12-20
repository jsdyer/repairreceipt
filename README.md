# Repair Receipt

[Compare a repair with a new appliance](https://coolcode.ca/repairreceipt/) · By Jeffrey Dyer

<!-- coolcode:guide -->
Try the refrigerator example. A $240 repair adds four years. A $1,200 replacement lasts ten years and saves $30 in electricity each year. That puts the break-even repair quote at $360. Change the quote to $400, then try five extra years. The cheaper option changes. Use the guide finder to look up a model and symptom on iFixit without sending your quote.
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

The calculator works without an account or API key. It never adds prices or utility inputs to a URL or to browser storage. The site’s standard aggregate counter operates independently of the form. Downloaded and printed copies are under your control.

[Appliance Plate](https://coolcode.ca/applianceplate/) can pass the public identifiers of two models and their published annual kWh in a URL fragment. Only the four fields `a`, `b`, `oldKwh` and `newKwh` are accepted. Example format with illustrative values:

    #a=2359704&b=4005825&oldKwh=552&newKwh=389.25

A is the unit to keep and B the replacement. Ratings from the link are unverified and can be edited. The back link uses the model IDs only and always points to Appliance Plate. No label is fetched by this tool. A fragment may remain in browser history. Select a new example or reset to clear the import. Invalid or extra parameters never populate the fields.

## Find a guide before accepting a quote

[Open the guide finder](https://coolcode.ca/repairreceipt/#guides). Choose a category and enter a brand or model and the problem or part. Use the suggested terms or type your own. Choose **Other appliance** to search beyond the presets. Switching the calculator example also switches the guide category. Changing the guide category clears the search fields and leaves the calculator alone.

The search preview stays local until you choose **Search iFixit**. That opens an external search with exactly those terms. They can appear in browser history and iFixit logs. Leave out serial numbers and personal details. The separate browse link opens the appliance category without sending the model or symptom. The original pages on iFixit identify contributors, repair steps, parts, tools and safety warnings. Check the precise model, warranty and scope of labour before comparing a guide with a quote. The calculator never assumes guide availability, a successful repair or a parts price.

### Daily category check

The noncommercial [iFixit Developers API](https://www.ifixit.com/Developers) checks whether the public category records for the hand-selected browse destinations still resolve. The daily check uses one fixed-host GET per category to the [wiki endpoint](https://www.ifixit.com/api-docs) at `/api/2.0/wikis/CATEGORY/{device}`. It checks the namespace, title and ID in memory and stops on the first error. No user inputs participate. A successful check confirms a response for those categories only. It cannot establish specific search results, compatibility or key validity if the endpoint permits anonymous reads.

[iFixit’s API terms](https://www.ifixit.com/Info/Terms_of_Use) cover noncommercial community use under CC BY-NC-SA 3.0 and limit response retention to 24 hours. We discard responses immediately. We publish no API content, excerpts, guide directory, images or derivative dataset. Our browse destinations and suggestions are independently selected. The [saved check](https://coolcode.ca/repairreceipt/guide-check.json) stores a fixed result code, UTC attempt time and last successful time only. The [admin status](https://coolcode.ca/repairreceipt/api-health.json) adds the binding name. Neither file contains credentials.

## Expand or customize

Edit [web/config.mjs](web/config.mjs). Every preset needs a distinct ID, a display name and the four main inputs. Add this object inside the presets array to include an additional appliance:

```js
{id: 'mixer', name: 'Stand mixer', quote: 50, price: 300, years: 3, lifespan: 9}
```

That example produces $50 in savings without usage costs. Missing secondary inputs use the defaults in the same file. For other examples set extras, rebate, oldKwh, newKwh, electricity, oldWater, newWater, water, oldOther and newOther as appropriate. The first entry is the reset example and should remain the refrigerator for linked ratings. The ID custom is reserved. Keep the figures marked as examples.

Limits in the same file constrain each price or annual expense to $1 million, usage to one million units, rates to $1,000 per unit and lifetimes to 0.01–100 years. Money and years accept up to two decimals, usage three and rates six. Review arithmetic precision and the incoming ratings contract if increasing limits. Update the examples, guides and tests together. Review links and method text when changing the label references.

To add another guide category, verify its public iFixit device page and edit [web/guide-topics.json](web/guide-topics.json). Give it a unique lowercase `id` that matches a calculator preset if applicable, a short `label`, the exact underscore-separated `device` slug after `/Device/`, and one to six original `issues` suggestions. The collector caps the list at 20 categories to bound requests. Recheck rate limits and test a manual refresh when changing coverage. The check date applies to the configuration used at the time.

Set the raw `IFIXIT_API_KEY` in [repository Actions secrets](https://github.com/jsdyer/repairreceipt/settings/secrets/actions). The collector sends it only in the Bearer header. Never put it in a URL, project file or client script. The [Pages workflow](https://github.com/jsdyer/repairreceipt/actions/workflows/pages.yml) checks daily at 09:17 UTC and on the first main deployment. Main pushes reuse a successful check under 24 hours old. After changing the key or category list, select **Run workflow** on main to force a fresh check. Verify the UTC times and status on both links above. Pull requests build offline. A failed provider check preserves the calculator, browse links and last successful timestamp. The site shows the failure, and a separate workflow job flags it after deployment. After 42 hours the page warns that the check is overdue.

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

For an existing Chromium binary, set CHROMIUM_PATH to the absolute executable path. The smoke test serves the build at the project subpath. The generated dist and browser-checks directories are ignored. Deploy through the Pages workflow on main after checking the tests, identity and diff. Confirm the [public calculator](https://coolcode.ca/repairreceipt/) works at phone and desktop widths. Apply the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) to update the catalogue, guide, operations inventory, public registry, site and sitemap. Regenerate the schedule guard with `python3 scripts/add_schedule_guard.py --repository jsdyer/repairreceipt .github/workflows/pages.yml` if the scheduled workflow name changes.
