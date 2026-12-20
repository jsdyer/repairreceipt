import {destination, checkNotice} from './guide-model.mjs';

const $ = id => document.getElementById(id);
const category = $('guide-category'), model = $('guide-model'), issue = $('guide-issue');
const search = $('guide-search'), browse = $('guide-browse'), preview = $('guide-preview');
const status = $('guide-status');
let topics = new Map();
const query = () => destination(topics.get(category.value), model.value, issue.value);

function paint() {
  const {terms, browse:href} = query();
  preview.textContent = terms || 'Enter a model, symptom or part.';
  search.disabled = !terms;
  browse.href = href;
  const topic = topics.get(category.value);
  browse.textContent = topic ? 'Browse '+topic.label.toLowerCase()+' repairs at iFixit' : 'Browse all devices at iFixit';
}

function choose(clear=true) {
  if (clear) model.value = issue.value = '';
  const chips = $('guide-suggestions');
  chips.replaceChildren();
  for (const term of topics.get(category.value)?.issues ?? []) {
    const button = document.createElement('button');
    button.className = 'minor';
    button.type = 'button';
    button.textContent = term;
    button.onclick = () => { issue.value = term; paint(); };
    chips.append(button);
  }
  paint();
}

function followExample(clear=true) {
  const id = $('appliance').value;
  category.value = topics.has(id) ? id : 'custom';
  choose(clear);
}

async function read(path) {
  const response = await fetch(path,{credentials:'omit',cache:'no-cache'});
  if (!response.ok) throw Error();
  return response.json();
}

async function setup() {
  try {
    const items = await read('./guide-topics.json');
    const options = items.map(item => {
      destination(item,'','');
      if (!Array.isArray(item.issues)) throw Error();
      return new Option(item.label,item.id);
    });
    topics = new Map(items.map(item=>[item.id,item]));
    category.replaceChildren(...options, new Option('Other appliance','custom'));
    followExample(false);
  } catch {
    status.className = 'tip alert';
    status.textContent = 'Could not load the appliance list. Enter your own search terms.';
    return;
  }
  try {
    const notice = checkNotice(await read('./guide-check.json'));
    status.classList.toggle('alert', notice.alert);
    status.textContent = notice.text;
  } catch {
    status.className = 'tip alert';
    status.textContent = 'Could not verify the last iFixit category check.';
  }
}

category.onchange = () => choose();
model.oninput = issue.oninput = paint;
search.onclick = () => {
  // Keep the query out of markup, referrers and analytics until explicitly requested.
  const {search:url} = query();
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
};
$('find-guide').onclick = () => {
  $('guides').focus({preventScroll:true});
  $('guides').scrollIntoView({block:'start'});
};
$('appliance').addEventListener('change',()=>followExample());
$('reset').addEventListener('click',()=>followExample());
window.addEventListener('hashchange',()=>{
  if (location.hash.includes('=') && !$('back-models').hidden) followExample();
});
paint();
setup();
