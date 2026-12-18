import {defaults, limits} from './config.mjs';

export const fields = {
  quote: ['Repair quote', 'money'], price: ['Replacement price', 'money'],
  years: ['Extra years after repair', 'life'], lifespan: ['New appliance life', 'life'],
  extras: ['Replacement fees', 'money'], rebate: ['Rebate or trade-in', 'money'],
  electricity: ['Electricity rate', 'rate'], oldKwh: ['Old appliance kWh', 'usage'],
  newKwh: ['New appliance kWh', 'usage'], water: ['Water rate', 'rate'],
  oldWater: ['Old appliance water use', 'usage'], newWater: ['New appliance water use', 'usage'],
  oldOther: ['Other costs after repair', 'money'], newOther: ['Other costs if new', 'money']
};

export function readInputs(raw) {
  const values = {}, errors = {};
  for (const [key, [label, type]] of Object.entries(fields)) {
    const text = String(raw[key] ?? '').trim();
    const n = Number(text);
    const precision = type === 'rate' ? 6 : type === 'usage' ? 3 : 2;
    const minimum = type === 'life' ? .01 : 0;
    if (!text || !/^(?:\d+\.?\d*|\.\d+)$/.test(text) || n < minimum || n > limits[type]) {
      errors[key] = label + ' must be a number from ' + minimum + ' to ' + limits[type] + '.';
    } else if ((text.split('.')[1] || '').length > precision) {
      errors[key] = label + ' can have up to ' + precision + ' decimal places.';
    } else {
      values[key] = n;
    }
  }
  if (!Object.keys(errors).length && netPrice(values) < 0) {
    errors.rebate = 'Rebate or trade-in cannot exceed the replacement price and fees.';
  }
  return {values, errors};
}

export function example(id, choices) {
  const preset = choices.find(item => item.id === id);
  if (!preset) throw new RangeError('Unknown appliance');
  const {values, errors} = readInputs({...defaults, ...preset});
  if (Object.keys(errors).length) throw new RangeError(Object.values(errors)[0]);
  return values;
}

// Input prices have at most two decimals. Round receipt lines once to whole cents.
const cents = amount => Math.round(amount * 100);
const netPrice = a => cents(a.price) + cents(a.extras) - cents(a.rebate);

// Cost of annual utilities in billionths of a dollar. Quantities have up to
// three places, rates up to six. BigInt keeps half-cent boundaries deterministic.
function annual(a, side) {
  const usage = key => BigInt(Math.round(a[side + key] * 1000));
  const rate = key => BigInt(Math.round(a[key] * 1e6));
  return usage('Kwh') * rate('electricity') + usage('Water') * rate('water')
       + BigInt(cents(a[side + 'Other'])) * 10000000n;
}

export function compare(a) {
  const span = Math.round(a.years * 100), life = Math.round(a.lifespan * 100);
  const quote = cents(a.quote), price = netPrice(a);
  const units = Math.ceil(span / life);
  const used = Math.round(price * span / life);
  const credit = units * price - used;
  const oldAnnual = annual(a, 'old'), newAnnual = annual(a, 'new');
  const running = amount => Number((amount * BigInt(span) + 500000000n) / 1000000000n);
  const oldRun = running(oldAnnual), newRun = running(newAnnual);
  const repair = quote + oldRun, replace = used + newRun;
  const threshold = replace - oldRun;
  // Exact ratio, in months. The displayed crossing rounds upward to a full month.
  const advantage = BigInt(price) * 1000000000n + (newAnnual - oldAnnual) * BigInt(life);
  const required = BigInt(quote) * 120000000n * BigInt(life);
  const months = advantage < 0n || (advantage === 0n && quote)
    ? null : quote === 0 ? 0 : Number((required + advantage - 1n) / advantage);
  return {
    quote, price, units, used, credit, oldRun, newRun, repair, replace, threshold,
    saved: replace - repair, cashCost: units * price + newRun, months,
    annualGap: Number(oldAnnual - newAnnual) / 1e9
  };
}

export function alternatives(a) {
  const years = [Math.max(.01, a.years/2), a.years, Math.min(limits.life, a.years*1.5)];
  return [...new Set(years.map(y => Math.round(y*100)/100))].map(y => ({
    years: y, ...compare({...a, years: y})
  }));
}

// A pasted fragment can be edited by anyone. Accept only the published shape
// and always construct the source link locally, never from a supplied URL.
export function importedModels(fragment) {
  if (fragment.length > 180 || !fragment.startsWith('#') || fragment.split('&').length !== 4) return null;
  const params = new URLSearchParams(fragment.slice(1));
  const keys = ['a', 'b', 'oldKwh', 'newKwh'];
  if ([...params].length !== keys.length || !keys.every(k => params.getAll(k).length === 1)) return null;
  const {a, b, oldKwh, newKwh} = Object.fromEntries(params);
  if (a === b || ![a,b].every(v => /^\d{1,15}$/.test(v))) return null;
  if (![oldKwh,newKwh].every(v => /^\d{1,7}(?:\.\d{1,3})?$/.test(v) && +v > 0 && +v <= limits.usage)) return null;
  return {a,b,oldKwh:+oldKwh,newKwh:+newKwh,link:'https://coolcode.ca/applianceplate/#a='+a+'&b='+b+'&similar=0'};
}
