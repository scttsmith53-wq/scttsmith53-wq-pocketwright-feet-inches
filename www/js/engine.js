// Pocketwright feet-and-inches engine: tokenize, parse, evaluate, format.
// Every value is an exact rational in inches^dim (dim 0 = plain number,
// 1 = length, 2 = area, 3 = volume). Rounding happens only for display.
import { Q, CalcError } from './rational.js';
export { Q, CalcError };

// Length units, expressed exactly in inches. 1 in = 25.4 mm by definition.
export const UNIT_IN = {
  yd: new Q(36), ft: new Q(12), in: new Q(1),
  m: new Q(5000, 127), cm: new Q(50, 127), mm: new Q(5, 127),
};
const UNIT_ALIASES = [
  ['yd', 'yd'], ['ft', 'ft'], ["'", 'ft'], ['′', 'ft'], ['’', 'ft'],
  ['in', 'in'], ['"', 'in'], ['″', 'in'], ['”', 'in'],
  ['mm', 'mm'], ['cm', 'cm'], ['m', 'm'],
];
const OPS = { '+': '+', '-': '-', '−': '-', '–': '-', '*': '*', '×': '*', 'x': '*', 'X': '*', '÷': '/' };

export function tokenize(src) {
  const t = []; let i = 0; const s = String(src);
  while (i < s.length) {
    const rest = s.slice(i);
    let m;
    if (/^\s/.test(rest)) { i++; continue; }
    if (rest.startsWith('Ans')) { t.push({ k: 'ans' }); i += 3; continue; }
    if ((m = /^(\d+)\s+(\d+)\s*\/\s*(\d+)/.exec(rest))) { // mixed number 3 1/2
      if (BigInt(m[3]) === 0n) throw new CalcError('A fraction needs a bottom number above zero.');
      t.push({ k: 'num', v: new Q(BigInt(m[1])).add(new Q(BigInt(m[2]), BigInt(m[3]))), raw: m[0] });
      i += m[0].length; continue;
    }
    if ((m = /^(\d+)\s*\/\s*(\d+)/.exec(rest))) { // fraction 3/8
      if (BigInt(m[2]) === 0n) throw new CalcError('A fraction needs a bottom number above zero.');
      t.push({ k: 'num', v: new Q(BigInt(m[1]), BigInt(m[2])), raw: m[0] });
      i += m[0].length; continue;
    }
    if ((m = /^(\d+\.\d*|\.\d+|\d+)/.exec(rest))) {
      t.push({ k: 'num', v: Q.dec(m[0]), raw: m[0] }); i += m[0].length; continue;
    }
    const ua = UNIT_ALIASES.find(([a]) => rest.startsWith(a) && !(/^[a-z]/i.test(a) && /^[a-z]/i.test(rest.slice(a.length))));
    if (ua) { t.push({ k: 'unit', u: ua[1] }); i += ua[0].length; continue; }
    if (OPS[rest[0]]) { t.push({ k: 'op', o: OPS[rest[0]] }); i++; continue; }
    if (rest[0] === '(') { t.push({ k: 'lp' }); i++; continue; }
    if (rest[0] === ')') { t.push({ k: 'rp' }); i++; continue; }
    if (rest[0] === '/') throw new CalcError('Use ÷ to divide. A slash is only for fractions like 3/8.');
    throw new CalcError(`Don't know "${rest[0]}".`);
  }
  return t;
}

const val = (v, dim) => ({ v, dim });

export function evaluate(src, { ans } = {}) {
  const toks = tokenize(src);
  if (!toks.length) throw new CalcError('Enter a measurement.');
  let p = 0;
  const peek = () => toks[p];
  const isOp = (o) => peek() && peek().k === 'op' && peek().o === o;

  function expr() {
    let a = term();
    while (isOp('+') || isOp('-')) {
      const o = toks[p++].o; const b = term();
      if (a.dim !== b.dim) throw new CalcError(mixMsg(a, b));
      a = val(o === '+' ? a.v.add(b.v) : a.v.sub(b.v), a.dim);
    }
    return a;
  }
  function term() {
    let a = unary();
    while (isOp('*') || isOp('/')) {
      const o = toks[p++].o; const b = unary();
      if (o === '*') {
        const d = a.dim + b.dim;
        if (d > 3) throw new CalcError('That would be beyond cubic units. Check the units.');
        a = val(a.v.mul(b.v), d);
      } else {
        const d = a.dim - b.dim;
        if (d < 0) throw new CalcError("Can't divide a plain number by a length.");
        a = val(a.v.div(b.v), d);
      }
    }
    return a;
  }
  function unary() {
    if (isOp('-')) { p++; const a = unary(); return val(a.v.neg(), a.dim); }
    if (isOp('+')) { p++; return unary(); }
    return primary();
  }
  function primary() {
    const tk = peek();
    if (!tk) throw new CalcError('Finish the entry.');
    if (tk.k === 'lp') {
      p++; const a = expr();
      if (!peek() || peek().k !== 'rp') throw new CalcError('Missing a closing ).');
      p++; return a;
    }
    if (tk.k === 'num') return measurement();
    if (tk.k === 'ans') {
      p++;
      if (!ans) throw new CalcError('No earlier answer yet.');
      return val(ans.v, ans.dim);
    }
    if (tk.k === 'unit') throw new CalcError('Put a number before the unit.');
    throw new CalcError('Missing a number.');
  }
  // 5' 3 1/2"  |  5ft 3  |  2 m 30 cm  |  42  (plain number)
  function measurement() {
    let total = null; let prevUnit = null; let sawBare = false;
    while (peek() && peek().k === 'num') {
      const n = toks[p++].v;
      let u = null;
      if (peek() && peek().k === 'unit') u = toks[p++].u;
      if (!u) {
        if (prevUnit === 'ft' || prevUnit === 'yd') u = prevUnit === 'yd' ? 'ft' : 'in';
        else if (total === null) { sawBare = true; }
        else throw new CalcError('Add a unit after that number.');
      }
      if (sawBare) {
        if (peek() && peek().k === 'num') throw new CalcError('Two numbers in a row. Add an operator or a unit.');
        return val(n, 0);
      }
      const len = n.mul(UNIT_IN[u]);
      total = total ? total.add(len) : len;
      prevUnit = u;
      if (u === 'in' || u === 'mm') break; // smallest part ends the measurement
    }
    if (peek() && peek().k === 'num') throw new CalcError('Two numbers in a row. Add an operator or a unit.');
    return val(total, 1);
  }

  const r = expr();
  if (p < toks.length) {
    const tk = toks[p];
    throw new CalcError(tk.k === 'rp' ? 'There is an extra ).' : tk.k === 'unit' ? 'A unit is in the wrong place.' : 'Missing an operator.');
  }
  return r;
}

function mixMsg(a, b) {
  const nm = (d) => ['a plain number', 'a length', 'an area', 'a volume'][d];
  return `Can't add or subtract ${nm(a.dim)} and ${nm(b.dim)}. Add a unit, like 3" or 3'.`;
}

// ---------- formatting ----------
export const DEFAULTS = { den: 16, mode: 'ftin' }; // mode: ftin | in | decft | metric

/** Split |inches| rounded to 1/den into parts. */
export function splitInches(inches, den = 16) {
  const r = inches.roundTo(den);
  const neg = r.sign() < 0; const a = r.abs();
  const whole = a.floor();               // whole inches
  const frac = a.sub(new Q(whole));      // reduced fraction 0..<1
  return { neg, feet: whole / 12n, inches: whole % 12n, totalInches: whole, frac, rounded: r, exact: r.eq(inches) };
}

const fracStr = (f) => (f.isZero() ? '' : `${f.n}/${f.d}`);

export function fmtFtIn(inches, den = 16) {
  const s = splitInches(inches, den);
  const inPart = [s.inches.toString(), fracStr(s.frac)].filter((x, i) => i === 0 ? true : x).join(' ');
  let out;
  if (s.feet === 0n) out = (s.inches === 0n && !s.frac.isZero() ? fracStr(s.frac) : inPart) + '"';
  else out = `${s.feet}' ${inPart}"`;
  if (s.neg && !s.rounded.isZero()) out = '-' + out;
  return out;
}
export function fmtIn(inches, den = 16) {
  const s = splitInches(inches, den);
  const whole = s.totalInches.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const body = s.totalInches === 0n && !s.frac.isZero() ? fracStr(s.frac) : [whole, fracStr(s.frac)].filter(Boolean).join(' ');
  return (s.neg && !s.rounded.isZero() ? '-' : '') + body + '"';
}
export const fmtDecFt = (inches) => `${inches.div(12).toDecimal(4)} ft`;
export function fmtMetric(inches) {
  const mm = inches.mul(new Q(127, 5));
  const a = mm.abs();
  if (a.cmp(1000) >= 0) return `${mm.div(1000).toDecimal(4)} m`;
  if (a.cmp(10) >= 0) return `${mm.div(10).toDecimal(2)} cm`;
  return `${mm.toDecimal(2)} mm`;
}

/** Turn an evaluated value into display strings for the UI. */
export function present(r, opts = {}) {
  const { den, mode } = { ...DEFAULTS, ...opts };
  if (r.dim === 0) return { kind: 'number', main: r.v.toDecimal(6), alts: [], exact: true };
  if (r.dim === 1) {
    const s = splitInches(r.v, den);
    const all = {
      ftin: fmtFtIn(r.v, den), in: fmtIn(r.v, den), decft: fmtDecFt(r.v), metric: fmtMetric(r.v),
    };
    const order = ['ftin', 'in', 'decft', 'metric'];
    const alts = order.filter((k) => k !== mode).map((k) => all[k]);
    alts.push(`${r.v.toDecimal(4)} in (decimal)`);
    const fractional = mode === 'ftin' || mode === 'in';
    return { kind: 'length', main: all[mode], alts, exact: fractional ? s.exact : true, frac: s.frac, den, neg: s.neg };
  }
  if (r.dim === 2) {
    const sqft = r.v.div(144);
    return { kind: 'area', main: `${sqft.toDecimal(3)} sq ft`,
      alts: [`${r.v.toDecimal(2)} sq in`, `${sqft.div(9).toDecimal(3)} sq yd`, `${r.v.mul(new Q(16129, 25000000)).toDecimal(4)} m²`], exact: true };
  }
  const cuft = r.v.div(1728);
  return { kind: 'volume', main: `${cuft.toDecimal(3)} cu ft`,
    alts: [`${cuft.div(27).toDecimal(3)} cu yd`, `${r.v.toDecimal(1)} cu in`, `${r.v.mul(new Q(2048383, 125000000000)).toDecimal(4)} m³`], exact: true };
}

export function calc(src, opts = {}) { return present(evaluate(src, opts), opts); }

// ---------- layout tools ----------
function needLength(src, label) {
  const r = evaluate(src);
  if (r.dim !== 1) throw new CalcError(`${label} needs a length, like 16' or 16".`);
  if (r.v.sign() <= 0) throw new CalcError(`${label} must be more than zero.`);
  return r.v;
}

/** On-center spacing: members at 0, oc, 2oc, ... plus one at the far end. */
export function spacing(spanSrc, ocSrc) {
  const L = needLength(spanSrc, 'Span'); const oc = needLength(ocSrc, 'Spacing');
  const spaces = L.div(oc).ceil();
  const marks = [];
  for (let k = 1n; k < spaces; k++) marks.push(oc.mul(new Q(k)));
  const last = marks.length ? marks[marks.length - 1] : new Q(0);
  return { count: Number(spaces) + 1, marks, end: L, lastGap: L.sub(last) };
}

/** Divide a span into n equal parts; returns the n-1 marks. */
export function divide(spanSrc, n) {
  const L = needLength(spanSrc, 'Span');
  n = Number(n);
  if (!Number.isInteger(n) || n < 2 || n > 500) throw new CalcError('Parts must be a whole number from 2 to 500.');
  const part = L.div(n); const marks = [];
  for (let k = 1; k < n; k++) marks.push(part.mul(k));
  return { part, marks };
}

/**
 * Equal gaps between members (balusters, pickets, shelves): n members of width w
 * across a clear span leave n+1 equal gaps. Give either a count or a max gap.
 */
export function equalGaps(spanSrc, widthSrc, { count, maxGapSrc } = {}) {
  const L = needLength(spanSrc, 'Span'); const w = needLength(widthSrc, 'Member width');
  let n;
  if (maxGapSrc) {
    const g = needLength(maxGapSrc, 'Max gap');
    // smallest n with (L - n w)/(n+1) <= g  ->  n >= (L - g)/(w + g)
    n = L.sub(g).div(w.add(g)).ceil();
    if (n < 0n) n = 0n;
    n = Number(n);
  } else {
    n = Number(count);
    if (!Number.isInteger(n) || n < 1 || n > 500) throw new CalcError('Members must be a whole number from 1 to 500.');
  }
  const gap = L.sub(w.mul(n)).div(n + 1);
  if (gap.sign() < 0) throw new CalcError("The members don't fit in that span.");
  const marks = []; // near edge of each member, measured from the start
  for (let k = 0; k < n; k++) marks.push(gap.mul(k + 1).add(w.mul(k)));
  return { count: n, gap, marks };
}
