import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, calc, fmtFtIn, fmtIn, Q, spacing, divide, equalGaps, splitInches } from '../www/js/engine.js';

const L = (s, den = 16) => calc(s, { den, mode: 'ftin' }).main;
const err = (s, re) => assert.throws(() => evaluate(s), re);

test('parses feet, inches and fractions', () => {
  assert.equal(L(`5' 3 1/2"`), `5' 3 1/2"`);
  assert.equal(L(`5ft 3in`), `5' 3"`);
  assert.equal(L(`5' 3`), `5' 3"`);          // bare number after feet = inches
  assert.equal(L(`63.5"`), `5' 3 1/2"`);
  assert.equal(L(`3/8"`), `3/8"`);
  assert.equal(L(`2 yd 1`), `7' 0"`);       // bare after yards = feet
  assert.equal(L(`14 1/16"`), `1' 2 1/16"`);
});

test('adds and subtracts lengths exactly', () => {
  assert.equal(L(`5' 3 1/2" + 2' 10 3/4"`), `8' 2 1/4"`);
  assert.equal(L(`10' − 3' 4 5/8"`), `6' 7 3/8"`);
  assert.equal(L(`1/16" + 1/16"`), `1/8"`);
  assert.equal(L(`12' 0 1/32" - 12'`, 32), `1/32"`);
});

test('ft x number stays a length', () => {
  assert.equal(L(`2' 6" × 4`), `10' 0"`);
  assert.equal(L(`4 × 2' 6"`), `10' 0"`);
  assert.equal(L(`3 5/8" x 3`), `10 7/8"`);
  assert.equal(calc(`2' 6" × 4`).kind, 'length');
});

test('ft x ft = square feet, ft x ft x ft = cubic feet', () => {
  const a = calc(`16' × 8'`);
  assert.equal(a.kind, 'area'); assert.equal(a.main, '128 sq ft');
  assert.equal(calc(`12' 6" × 10' 3"`).main, '128.125 sq ft');
  const v = calc(`10' × 10' × 4"`);
  assert.equal(v.kind, 'volume'); assert.equal(v.main, '33.333 cu ft');
  assert.equal(v.alts[0], '1.235 cu yd');
  assert.ok(calc(`16' × 8'`).alts.includes('14.222 sq yd'));
});

test('division', () => {
  assert.equal(L(`10' ÷ 3`, 16), `3' 4"`);
  assert.equal(calc(`10' ÷ 3`).exact, true);
  assert.equal(calc(`8' ÷ 16"`).main, '6');           // length / length = count
  assert.equal(L(`(16' × 8') ÷ 8'`), `16' 0"`);      // area / length = length
  err(`10' ÷ 0`, /divide by zero/);
  err(`3 ÷ 2'`, /plain number by a length/);
});

test('negatives', () => {
  assert.equal(L(`3' − 5'`), `-2' 0"`);
  assert.equal(L(`-1 1/2"`), `-1 1/2"`);
  assert.equal(L(`-(2' 1/16")`), `-2' 0 1/16"`);
  assert.equal(L(`-1/64"`, 16), `0"`);      // rounds to zero: no "-0"
  assert.equal(L(`-3/32"`, 16), `-1/8"`);   // tie rounds away from zero
});

test('rounding to 1/8, 1/16, 1/32', () => {
  const x = `1.3"`; // 1.3 = 1 19.2/64
  assert.equal(L(x, 8), `1 1/4"`);
  assert.equal(L(x, 16), `1 5/16"`);
  assert.equal(L(x, 32), `1 5/16"`);    // 9.6/32 -> 10/32 = 5/16
  assert.equal(L(`1.31"`, 32), `1 5/16"`);
  assert.equal(L(`1.34"`, 32), `1 11/32"`);
  assert.equal(L(`3/32"`, 16), `1/8"`);  // exact tie goes up
  assert.equal(L(`1/32"`, 16), `1/16"`);
  assert.equal(L(`11' 11 31/32"`, 16), `12' 0"`); // carry into feet
  assert.equal(calc(`1.3"`, { den: 16 }).exact, false);
  assert.equal(calc(`1 5/16"`, { den: 16 }).exact, true);
});

test('the reviewer case: 10\' 1" / 3', () => {
  // 121/3 = 40.333.. in = 3' 4 5/16" to the nearest 1/16 (0.333*16 = 5.33)
  assert.equal(L(`10' 1" ÷ 3`, 16), `3' 4 5/16"`);
});

test('decimal and metric conversion', () => {
  assert.equal(calc(`1"`, { mode: 'metric' }).main, '2.54 cm');
  assert.equal(calc(`1 m`, { mode: 'ftin', den: 16 }).main, `3' 3 3/8"`);
  assert.equal(calc(`1 m`, { mode: 'in', den: 32 }).main, `39 3/8"`);
  assert.equal(calc(`12'`, { mode: 'metric' }).main, '3.6576 m');
  assert.equal(calc(`5' 6"`, { mode: 'decft' }).main, '5.5 ft');
  assert.equal(calc(`25.4 mm`, { mode: 'in' }).main, `1"`);
  assert.equal(calc(`2 m 30 cm`, { mode: 'metric' }).main, '2.3 m');
  assert.equal(calc(`3/16"`, { mode: 'metric' }).main, '4.76 mm');
  assert.equal(L(`2.5' + 6"`), `3' 0"`);
  assert.equal(calc(`10' 3"`, { mode: 'ftin' }).alts.at(-1), '123 in (decimal)');
  assert.equal(calc(`1 m × 1 m`).alts.at(-1), '1 m²');
});

test('inches mode with thousands separator', () => {
  assert.equal(fmtIn(new Q(12345, 1), 16), `12,345"`);
  assert.equal(fmtFtIn(new Q(0), 16), `0"`);
});

test('errors are clear, never silent', () => {
  err(`5' + 3`, /Add a unit/);
  err(`5' 3" 2`, /Two numbers in a row/);
  err(`3 4`, /Two numbers in a row/);
  err(`10' × 10' × 10' × 2'`, /beyond cubic/);
  err(`(5'`, /Missing a closing \)/);
  err(`5'')`, /unit is in the wrong place|extra \)/);
  err(`5')`, /extra \)/);
  err(`5 / 0"`, /bottom number/);
  err(``, /Enter a measurement/);
  err(`ft`, /number before the unit/);
});

test('stud spacing: 16 ft wall at 16 in o.c. = 13 studs, not 150', () => {
  const r = spacing(`16'`, `16"`);
  assert.equal(r.count, 13);
  assert.equal(r.marks.length, 11);
  assert.equal(fmtFtIn(r.marks[0]), `1' 4"`);
  assert.equal(fmtFtIn(r.lastGap), `1' 4"`);
  const r2 = spacing(`10' 2"`, `24"`);
  assert.equal(r2.count, 7);             // ceil(122/24)=6 spaces + 1
  assert.equal(fmtFtIn(r2.lastGap), `2"`);
});

test('divide a span into equal parts', () => {
  const r = divide(`7' 3 5/8"`, 3);
  assert.equal(fmtFtIn(r.part, 16), `2' 5 3/16"`);  // 87.625/3 = 29.2083 in -> 29 3/16
  assert.equal(r.marks.length, 2);
  assert.equal(fmtFtIn(r.marks[1], 16), `4' 10 7/16"`); // 58.4167 -> 58 7/16
});

test('equal gaps between members', () => {
  // 36" span, 1 1/2" balusters, max 4" gap
  const r = equalGaps(`36"`, `1 1/2"`, { maxGapSrc: `4"` });
  assert.equal(r.count, 6);                // (36-4)/(5.5)=5.82 -> 6
  assert.equal(fmtFtIn(r.gap, 16), `3 7/8"`); // (36-9)/7 = 3.857 -> 3 7/8
  assert.ok(r.gap.cmp(4) <= 0);
  assert.equal(fmtFtIn(r.marks[0], 16), `3 7/8"`);
  assert.throws(() => equalGaps(`10"`, `2"`, { count: 6 }), /don't fit/);
});

test('Ans carries the exact earlier answer (no compounding rounding)', () => {
  const first = evaluate(`10' 1" ÷ 3`);          // 40.333.. in, shown as 3' 4 5/16"
  const again = calc(`Ans × 3`, { ans: first });
  assert.equal(again.main, `10' 1"`);
  assert.equal(again.exact, true);
  assert.throws(() => evaluate(`Ans + 1"`), /No earlier answer/);
});

test('store screenshot examples', () => {
  const r = equalGaps(`2' 11 1/4"`, `1 1/2"`, { maxGapSrc: `4"` });
  assert.equal(r.count, 6); assert.equal(fmtFtIn(r.gap), `3 3/4"`);
  assert.ok(r.gap.roundTo(16).eq(r.gap));                   // exact, no rounding note
  assert.equal(fmtFtIn(r.marks[5]), `2' 6"`);
  const s = spacing(`12'`, `16"`); assert.equal(s.count, 10);
  assert.equal(calc(`12' × 10' × 4"`).main, '40 cu ft');
  // 7' 10" with max 4" gap: 17 members, gap 3 29/36" shown as 3 13/16"
  const g = equalGaps(`7' 10"`, `1 1/2"`, { maxGapSrc: `4"` });
  assert.equal(g.count, 17); assert.equal(fmtFtIn(g.gap), `3 13/16"`);
});

test('equal gaps edge counts', () => {
  const z = equalGaps(`3"`, `1 1/2"`, { maxGapSrc: `4"` });
  assert.equal(z.count, 0); assert.equal(fmtFtIn(z.gap), `3"`);
  const one = equalGaps(`10"`, `2"`, { count: 1 });
  assert.equal(one.count, 1); assert.equal(fmtFtIn(one.gap), `4"`);
});
