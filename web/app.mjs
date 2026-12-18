import {presets, defaults} from './config.mjs';
import {readInputs, fields, example, compare, alternatives, importedModels} from './model.mjs';

const $ = id => document.getElementById(id);
const write = (id, text) => $(id).textContent = text;
const money = new Intl.NumberFormat('en-CA', {style:'currency',currency:'CAD'});
const cad = cents => money.format(cents/100);
const span = n => n + (n === 1 ? ' year' : ' years');
const verdict = cents => cents === 0 ? 'Even to the cent' :
  (cents > 0 ? 'Repair saves ' : 'Replace saves ') + cad(Math.abs(cents));
const keys = Object.keys(fields);
let handoff = null, changed = false, report = '';

function node(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function fill(id) {
  const values = id === 'custom' ? defaults : example(id, presets);
  $('appliance').value = id;
  for (const key of keys) $(key).value = values[key] ?? '';
  $('fees').open = $('running').open = false;
  handoff = null;
  changed = false;
}

function reset(id) {
  fill(id);
  if (location.hash.includes('=')) {
    history.replaceState(null, '', location.pathname + location.search);
  }
  $('handoff').hidden = true;
  $('back-models').removeAttribute('href');
  write('import-text','');
  render();
}

function receive() {
  const fragment = location.hash;
  if (!fragment.includes('=')) return;
  handoff = importedModels(fragment);
  $('handoff').hidden = false;
  $('back-models').hidden = !handoff;
  if (!handoff) {
    $('back-models').removeAttribute('href');
    write('import-text', 'Could not read the two appliance ratings in this link. No new figures were loaded.');
    return;
  }
  const {a,b,oldKwh,newKwh,link} = handoff;
  $('oldKwh').value = oldKwh;
  $('newKwh').value = newKwh;
  write('import-text', 'From this URL (unverified) · Keep A, model ID '+a+' at '+oldKwh+
    ' kWh/year. Replace with B, model ID '+b+' at '+newKwh+' kWh/year. Prices, rates and lifespans are examples. Check both ratings before use.');
  $('back-models').href = link;
}

function scenario(a, result) {
  const choices = $('choices');
  choices.replaceChildren();
  for (const trial of alternatives(a)) {
    const button = node('button','');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(trial.years === a.years));
    button.append(node('span',span(trial.years)), node('strong',verdict(trial.saved)));
    button.onclick = () => {
      $('years').value = trial.years;
      changed = true;
      render();
      $('receipt').focus({preventScroll:true});
      $('receipt').scrollIntoView({block:'nearest'});
    };
    choices.append(button);
  }
  const limit = result.threshold;
  write('limit', limit < 0 ? 'None' : cad(limit));
  const months = result.months;
  const duration = months === null ? 'Never' : months === 0 ? 'Immediate' :
    months > 1200 ? 'Over 100 years' : months + (months === 1 ? ' month' : ' months');
  write('duration', duration);
  write('interpretation', limit < 0
    ? 'Even a free repair costs more to run than replacing over this period.'
    : limit === 0
      ? 'Only a free repair can match replacement over this period.'
      : 'A quote below '+cad(limit)+' favours repair if you get '+span(a.years)+' of use. Time is rounded up to whole months.');
}

function breakdown(a,r) {
  write('basis',span(a.years));
  const rows = [
    ['Pay today',r.quote,r.price],
    ['More new units',0,(r.units-1)*r.price],
    ['Running costs',r.oldRun,r.newRun],
    ['Cash spent',r.repair,r.cashCost],
    ['Less unused life',0,r.credit ? -r.credit : 0],
    ['Cost of use',r.repair,r.replace]
  ];
  $('rows').replaceChildren(...rows.filter((_,i) => i!==1 || r.units>1).map(([title,x,y])=>{
    const row = node('tr',''), heading = node('th',title);
    heading.scope = 'row';
    row.append(heading, node('td',cad(x)), node('td',cad(y)));
    return row;
  }));
  const items = r.units === 1 ? '' : 'That takes '+r.units+' units, each at the same installed price. ';
  write('detail','Replacement uses '+cad(r.price)+' × '+a.years+' ÷ '+a.lifespan+' = '+cad(r.used)+
    ' of new appliance life. '+items+'The '+cad(r.credit)+' unused portion is a modelling allowance. You don’t receive that money back.');
  const advantage = r.price / a.lifespan - r.annualGap * 100;
  const time = r.months === null
    ? 'The annual cost difference cannot recover this repair quote.'
    : r.quote === 0
      ? 'There is no repair charge to recover.'
      : 'Each year of repair avoids '+cad(r.price/a.lifespan)+' of new appliance cost. After running costs, '+
        (advantage<.5?'less than one cent':cad(advantage))+' per year goes toward recovering the '+cad(r.quote)+' quote. '+
        'Divide the quote by this unrounded annual amount and multiply by 12 to get months.';
  write('threshold-math','Break-even quote = '+cad(r.used)+' + '+cad(r.newRun)+' − '+cad(r.oldRun)+' = '+cad(r.threshold)+'. '+time);
  write('assumptions','Inputs in CAD · Replacement '+cad(a.price*100)+' + '+cad(a.extras*100)+' in fees − '+cad(a.rebate*100)+
    ' in credits. Per year (old / new) · '+a.oldKwh+' / '+a.newKwh+' kWh at $'+a.electricity+'/kWh, '+
    a.oldWater+' / '+a.newWater+' m³ at $'+a.water+'/m³, plus '+cad(a.oldOther*100)+' / '+cad(a.newOther*100)+' in other costs.');
  report = ['Repair Receipt · CoolCode.ca', $('label').textContent, $('selection').textContent,
    handoff ? $('import-text').textContent : '', span(a.years)+' of service · CAD',
    verdict(r.saved), ...rows.map(([title,x,y])=>title+' (repair / replace)  '+cad(x)+' / '+cad(y)),
    'Break-even repair quote  '+$('limit').textContent,'Time to break even  '+$('duration').textContent,
    ...['interpretation','detail','threshold-math','assumptions'].map(id=>$(id).textContent),
    'Assumes constant prices, no financing or downtime. Actual costs and lifetimes can vary.',
    'https://coolcode.ca/repairreceipt/'].filter(Boolean).join('\n\n');
}

function render() {
  const custom = $('appliance').value === 'custom';
  write('label',custom ? 'My appliance' : $('appliance').selectedOptions[0].textContent);
  write('selection', custom ? 'Enter prices and lifespans. Running costs start at zero.' :
    changed || handoff ? 'Edited example · Check every figure, including running costs.' :
      'Fictional example · Change any figure to try your own quote.');
  write('print-note',(custom ? 'Personal estimate' : changed || handoff ? 'Edited example' : 'Fictional example')+
    ' · Constant prices, no financing or downtime.');
  const raw = Object.fromEntries(keys.map(k=>[k,$(k).value]));
  const {values:a, errors} = readInputs(raw);
  const invalid = Object.keys(errors);
  for (const key of keys) {
    $('issue-'+key)?.remove();
    $(key).setAttribute('aria-invalid', String(Boolean(errors[key]) && (changed || raw[key]!=='')));
    if (errors[key] && invalid[0] === key && changed) {
      const issue = node('small', errors[key]);
      issue.id = 'issue-'+key;
      issue.className = 'issue';
      const pair = $(key).closest('.pair') || $(key).closest('label');
      pair.after(issue);
      $(key).setAttribute('aria-describedby',issue.id);
    }
    else $(key).removeAttribute('aria-describedby');
  }
  for (const id of ['result','math','sensitivity','jump']) $(id).hidden = invalid.length > 0;
  $('error').hidden = !invalid.length;
  if (invalid.length) {
    write('error', custom && !changed ? 'Enter the four figures to compare costs.' : errors[invalid[0]]);
    for (const key of invalid) {
      const detail = $(key).closest('details');
      if (detail) detail.open = true;
    }
    write('run-note',''); write('fee-note',''); report='';
    return;
  }
  const r = compare(a);
  write('fee-note',cad(r.price)+' installed');
  write('run-note',r.annualGap === 0 ? 'Equal running costs' :
    cad(Math.abs(r.annualGap)*100)+(r.annualGap>0?' less':' more')+' per year if new');
  write('period','Cost of use over '+span(a.years));
  write('verdict',verdict(r.saved));
  write('jump',verdict(r.saved)+' · See receipt ↓');
  write('repair-total',cad(r.repair));
  write('replace-total',cad(r.replace));
  const peak = Math.max(r.repair,r.replace,1);
  $('repair-bar').style.width = r.repair/peak*100+'%';
  $('replace-bar').style.width = r.replace/peak*100+'%';
  write('upfront','Pay today · '+cad(r.quote)+' to repair or '+cad(r.price)+' to replace. '+
    'The comparison spreads each new purchase over '+span(a.lifespan)+'.');
  scenario(a,r);
  breakdown(a,r);
}

for (const {id,name} of presets) $('appliance').add(new Option(name,id));
$('appliance').add(new Option('My own appliance · start blank','custom'));
$('appliance').onchange = () => reset($('appliance').value);
$('reset').onclick = () => reset(presets[0].id);
for (const key of keys) $(key).oninput = () => { changed = true; render(); };
$('print').onclick = () => window.print();
$('jump').onclick = () => {
  $('receipt').focus({preventScroll:true});
  $('receipt').scrollIntoView({block:'start'});
};
$('save').onclick = () => {
  if (!report) return;
  const blob = new Blob([report+'\n'], {type:'text/plain;charset=utf-8'});
  const anchor = document.createElement('a');
  anchor.href = URL.createObjectURL(blob);
  anchor.download = 'repair-receipt.txt';
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(anchor.href), 30000);
};
fill(presets[0].id);
receive();
render();
window.addEventListener('hashchange', () => {
  if (location.hash.includes('=')) {
    if (importedModels(location.hash)) fill(presets[0].id);
    receive();
    render();
  }
});
