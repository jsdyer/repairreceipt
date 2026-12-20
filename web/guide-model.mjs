const base = 'https://www.ifixit.com';
const messages = {
  missing:'Access is not configured', rejected:'Access was rejected',
  upstream:'Service unavailable', quota:'Request limit reached',
  invalid:'The response failed validation', ok:'Category records verified'
};
const clean = text => text.trim().replace(/\s+/gu,' ');
const stamp = value => value.slice(0,16).replace('T',' ')+' UTC';

export function destination(topic, model, issue) {
  const terms = [topic?.label || '',model,issue].map(clean).filter(Boolean).join(' ');
  const browse = new URL('/Device',base);
  if (topic) {
    if (!/^[A-Za-z0-9]+(?:_[A-Za-z0-9]+)*$/.test(topic.device)) throw Error();
    browse.pathname += '/'+topic.device;
  }
  const search = new URL('/Search',base);
  search.searchParams.set('query',terms);
  return {terms, browse:browse.href, search:terms ? search.href : null};
}

export function checkNotice({status,checkedAt,lastSuccessAt}, now=Date.now()) {
  if (status==='pending') return {alert:true, text:'No iFixit check has been published yet.'};
  const valid = s => typeof s==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s) &&
    new Date(s).toISOString()===s.slice(0,-1)+'.000Z';
  if (!Object.hasOwn(messages,status) || !valid(checkedAt) || Date.parse(checkedAt)>now+300000 ||
      (lastSuccessAt!==null && (!valid(lastSuccessAt) || lastSuccessAt>checkedAt)) ||
      (lastSuccessAt===checkedAt)!==(status==='ok')) throw Error();
  const stale = now-Date.parse(checkedAt)>42*3600000;
  let text = messages[status]+' · '+stamp(checkedAt)+'.';
  if (status!=='ok' && lastSuccessAt) text += ' Last passed '+stamp(lastSuccessAt)+'.';
  if (stale) text += ' The next check is overdue.';
  return {alert:status!=='ok'||stale,text};
}
