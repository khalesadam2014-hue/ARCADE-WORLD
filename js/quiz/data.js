import { CATEGORIES } from './cats.js';
import { RAW_A } from './data-a.js';
import { RAW_B } from './data-b.js';

export { CATEGORIES };

function splitOpt(o) {
  const i = o.indexOf('||');
  if (i === -1) return [o, o];
  return [o.slice(0, i), o.slice(i + 2)];
}

function build(raw) {
  return raw.map(([cat, d, qFr, qEn, opts, a, eFr, eEn], i) => ({
    id: cat + '-' + i,
    cat,
    d,
    q: { fr: qFr, en: qEn },
    o: opts.map(splitOpt),
    a,
    e: { fr: eFr, en: eEn },
  }));
}

export const QUESTIONS = [...build(RAW_A), ...build(RAW_B)];

export function questionsByCat(catId) {
  return QUESTIONS.filter(q => q.cat === catId);
}

export function countByCat() {
  const m = {};
  for (const q of QUESTIONS) m[q.cat] = (m[q.cat] || 0) + 1;
  return m;
}
