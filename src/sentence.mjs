// sentence.mjs: a quote is a line of a page; a clause runs over several. This gives the whole sentence, or sentences, the
// quoted lines belong to, read from the same page. It joins lines and cuts at full stops; it never adds a word.
// A line runs on into the next when it is nearly as wide as the page: a heading, an address or a last line is short.
//   sentence(lines, from, to)   lines = the page's lines, from and to count from 1. '' when they are not on the page
const text = (l) => (typeof l === 'string' ? l.trim() : '');
const STARTS = /^(\(?\d+[.)]|\d+(\.\d+)+\b|\([a-z]+\)|[-•*])\s/i;   // a numbered clause or a bullet starts afresh
const WIDE = 0.6;
export function sentence(lines, from, to) {
  if (!Array.isArray(lines) || !Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to > lines.length) return '';
  const wide = Math.max(1, ...lines.map((l) => text(l).length)) * WIDE, on = (i) => text(lines[i]).length >= wide && text(lines[i + 1]) !== '' && !STARTS.test(text(lines[i + 1]));   // does line i run on into the next?
  let a = from - 1, b = to - 1;
  for (let i = a - 1; i >= 0 && on(i); i -= 1) a = i;
  for (const i of lines.keys()) if (i === b && on(i)) b = i + 1;
  const join = (x, y) => lines.slice(x, y).map(text).filter(Boolean).join(' '), before = join(a, from - 1), all = join(a, b + 1), upto = join(a, to).length;
  const start = before.length, ends = [...all.matchAll(/(?<!(?:^|\s)(?:\(?\d+|No|Mr|Mrs|Ms|Dr|Ltd|v|p|cl|para))[.!?][”"’')]?(?=\s+[“"(]?\p{Lu}|$)/gu)].map((m) => m.index + m[0].length);
  const first = ends.filter((e) => e <= start).at(-1) || 0, last = ends.find((e) => e >= upto) || all.length;
  return all.slice(first, last).trim();
}
export default { sentence };
