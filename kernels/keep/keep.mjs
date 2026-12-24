// keep.mjs — what a review may put into the shared record (vendor/store), and the pages a saved line is checked against. The record keeps one book for each matter, in this browser, and only what a person saves.
// Sovereign Law runs the same review and Sovereign Compliance reads with the same reader, so both take this file as it is.
//   matterFor(typed, sample, isSample)  → the matter whose record the files in hand belong to, or '' when nobody has named it. The page opens with the sample's brief, so the sample's name counts only for the sample's files
//   linesOf(review)                     → the lines for the record's prove()     review: { matter, findings, actions, bundle, product }     product: whose run it is, this page's when it is not said
//        findings: what the review called, each with the lines it stands on; actions: what a person did with a call, by document (receipt.mjs status)
//   pagesOf(bundle)                     → [{ where, text }] every page the review read
//   askable(review)                     → { pages, apart }     the pages a question may be put to, and how many documents are left out     review: { bundle, findings, actions }
//        left out: a document called privileged, one where privilege is in doubt, one a person sent up, and one with no call yet. A person's own call, by name, settles it either way
// What never goes in, whatever is on the screen: a document called privileged, any call but key and responsive, a call a person overturned or sent up, and a line whose page is not in the bundle.
// A page's words are put together when they are asked for: a bundle may hold a hundred thousand pages.
// Pure and total: hostile input never throws.
const str = (x) => (typeof x === 'string' ? x : '');
const arr = (x) => (Array.isArray(x) ? x : []);
const prop = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const tidy = (x) => str(x).replace(/\s+/g, ' ').trim();
const CALLED = new Map([['key', 'key'], ['responsive', 'responsive']]);
const TAKEN_BACK = new Set(['overturn', 'defer']);
const CLEAR = new Set(['key', 'responsive', 'not-relevant']);
const wordsOf = (page) => arr(prop(page, 'lines')).map(str).join('\n');
const placeOf = (doc, page) => `${str(prop(doc, 'name'))}, page ${Number(prop(page, 'n'))}`;

export function matterFor(typed, sample, isSample) {
  const name = tidy(typed);
  return name === tidy(sample) && isSample !== true ? '' : name;
}

export function linesOf(review) {
  const docs = new Map(arr(prop(prop(review, 'bundle'), 'docs')).map((d) => [prop(d, 'id'), d])), actions = prop(review, 'actions'), matter = tidy(prop(review, 'matter')), product = tidy(prop(review, 'product')) || 'Defensible', out = [];
  for (const f of arr(prop(review, 'findings'))) {
    const called = CALLED.get(prop(f, 'call')), id = prop(f, 'doc'), doc = docs.get(id);
    if (!called || !doc || TAKEN_BACK.has(prop(prop(actions, id), 'action'))) continue;
    for (const c of arr(prop(f, 'basis'))) {
      const page = arr(prop(doc, 'pages')).find((p) => prop(p, 'n') === prop(c, 'page'));
      if (page) out.push({ product, about: `${matter ? `${matter}: ` : ''}${str(prop(doc, 'name')).split('/').pop()}`, says: `was called ${called} on the line`, quote: str(prop(c, 'text')), where: placeOf(doc, page), get source() { return wordsOf(page); } });
    }
  }
  return out;
}

export const pagesOf = (bundle) => arr(prop(bundle, 'docs')).flatMap((d) => arr(prop(d, 'pages')).map((p) => ({ where: placeOf(d, p), get text() { return wordsOf(p); } })));

const mayAsk = (f, a) => {
  const did = prop(a, 'action'), flags = prop(f, 'flags');
  if (did === 'overturn') return CLEAR.has(prop(a, 'call'));
  return did !== 'defer' && (CLEAR.has(prop(f, 'call')) || prop(f, 'call') === 'abstain') && prop(flags, 'privileged') === false && prop(flags, 'privilegeInDoubt') === false;
};
export function askable(review) {
  const called = new Map(arr(prop(review, 'findings')).map((f) => [prop(f, 'doc'), f])), actions = prop(review, 'actions'), docs = arr(prop(prop(review, 'bundle'), 'docs'));
  const open = docs.filter((d) => mayAsk(called.get(prop(d, 'id')), prop(actions, prop(d, 'id'))));
  return { pages: pagesOf({ docs: open }), apart: docs.length - open.length };
}

export default { matterFor, linesOf, pagesOf, askable };
