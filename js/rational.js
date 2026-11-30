// Exact rational numbers on BigInt. No floating point in the math path.
const ab = (x) => (x < 0n ? -x : x);
function gcd(a, b) { a = ab(a); b = ab(b); while (b) { [a, b] = [b, a % b]; } return a || 1n; }

export class Q {
  constructor(n, d = 1n) {
    n = BigInt(n); d = BigInt(d);
    if (d === 0n) throw new CalcError("Can't divide by zero.");
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d);
    this.n = n / g; this.d = d / g;
  }
  static of(x) { return x instanceof Q ? x : new Q(x); }
  /** Parse a plain decimal string ("12", "3.125", ".5") exactly. */
  static dec(s) {
    const m = /^(\d*)(?:\.(\d*))?$/.exec(s);
    if (!m || (m[1] === '' && (m[2] ?? '') === '')) throw new CalcError(`"${s}" isn't a number.`);
    const frac = m[2] ?? '';
    return new Q(BigInt((m[1] || '0') + frac), 10n ** BigInt(frac.length));
  }
  add(o) { o = Q.of(o); return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Q.of(o); return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Q.of(o); return new Q(this.n * o.n, this.d * o.d); }
  div(o) { o = Q.of(o); if (o.n === 0n) throw new CalcError("Can't divide by zero."); return new Q(this.n * o.d, this.d * o.n); }
  neg() { return new Q(-this.n, this.d); }
  abs() { return new Q(ab(this.n), this.d); }
  sign() { return this.n < 0n ? -1 : this.n > 0n ? 1 : 0; }
  isZero() { return this.n === 0n; }
  cmp(o) { o = Q.of(o); const l = this.n * o.d, r = o.n * this.d; return l < r ? -1 : l > r ? 1 : 0; }
  eq(o) { return this.cmp(o) === 0; }
  /** Round to the nearest multiple of 1/den. Ties go away from zero. */
  roundTo(den) {
    den = BigInt(den);
    const s = this.n < 0n ? -1n : 1n;
    const num = ab(this.n) * den * 2n + this.d; // (|x|*den + 1/2) * 2d
    const k = num / (2n * this.d);
    return new Q(s * k, den);
  }
  floor() { const q = this.n / this.d; return (this.n < 0n && q * this.d !== this.n) ? q - 1n : q; }
  ceil() { const q = this.n / this.d; return (this.n > 0n && q * this.d !== this.n) ? q + 1n : q; }
  toNumber() { return Number(this.n) / Number(this.d); }
  /** Fixed decimal string with up to `places` digits, trailing zeros trimmed. */
  toDecimal(places = 4) {
    const r = this.roundTo(10n ** BigInt(places));
    const neg = r.n < 0n; const n = ab(r.n);
    const ip = n / r.d; let fp;
    // r.d divides 10^places, so scale the remainder
    const scale = (10n ** BigInt(places)) / r.d;
    fp = ((n % r.d) * scale).toString().padStart(places, '0').replace(/0+$/, '');
    const body = ip.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (fp ? '.' + fp : '');
    return (neg && (ip !== 0n || fp) ? '-' : '') + body;
  }
}

export class CalcError extends Error { constructor(m) { super(m); this.name = 'CalcError'; } }
