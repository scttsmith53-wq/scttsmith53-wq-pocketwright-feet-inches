import { evaluate, present, spacing, divide, equalGaps, fmtFtIn, fmtIn, fmtDecFt, fmtMetric, CalcError } from './engine.js';

// ---- local-only storage (never leaves the device) ----
const store = {
  get(k, d) { try { const v = localStorage.getItem('pw.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pw.' + k, JSON.stringify(v)); } catch { /* storage off */ } },
};
const S = { den: store.get('den', 16), mode: store.get('mode', 'ftin'), entry: '', lastExpr: '', ans: null, justEq: false,
  tape: store.get('tape', []) };
const $ = (s) => document.querySelector(s);

// ---- demo state for store screenshots: index.html#e=...&v=layout&tool=gap ----
const hash = new URLSearchParams(location.hash.slice(1));
if (hash.get('den')) S.den = Number(hash.get('den'));
if (hash.get('mode')) S.mode = hash.get('mode');
if (hash.has('e')) S.entry = hash.get('e');
if (hash.has('tape')) S.tape = JSON.parse(hash.get('tape'));

const fmtLen = (q) => ({ ftin: fmtFtIn, in: fmtIn, decft: fmtDecFt, metric: fmtMetric }[S.mode])(q, S.den);
const pretty = (s) => s;

// ---- ruler: shows where the fraction lands inside one inch ----
function drawRule(frac, den, neg) {
  const svg = $('#rule'); const W = 300, x0 = 10, base = 6; let h = '';
  h += `<line class="base" x1="${x0}" y1="${base}" x2="${x0 + W}" y2="${base}"/>`;
  for (let i = 0; i <= den; i++) {
    let len = i % den === 0 ? 26 : i % (den / 2) === 0 ? 20 : i % (den / 4) === 0 ? 15 : i % (den / 8) === 0 ? 11 : 7;
    if (den === 64 && i % 2) len = 5;
    const x = x0 + (W * i) / den;
    h += `<line class="t" x1="${x}" y1="${base}" x2="${x}" y2="${base + len}"/>`;
  }
  h += `<text x="${x0}" y="${base + 36}">0</text><text x="${x0 + W - 4}" y="${base + 36}">1"</text>`;
  if (frac) {
    const f = Number(frac.n) / Number(frac.d); const x = x0 + W * f;
    h += `<path class="mark" d="M${x} ${base + 1} l-6 -6 h12 z"/><rect class="mark" x="${x - 1}" y="${base}" width="2" height="30" rx="1"/>`;
    if (!frac.isZero()) h += `<text x="${Math.min(Math.max(x + 5, x0 + 16), x0 + W - 34)}" y="${base + 38}" style="fill:var(--accent);font-weight:700">${neg ? '-' : ''}${frac.n}/${frac.d}</text>`;
  }
  svg.innerHTML = h;
  svg.style.display = frac ? 'block' : 'none';
}

function render(final = false) {
  const e = S.entry;
  const showAns = !e.trim() && S.justEq && S.ans;
  $('#entry').innerHTML = e ? esc(e) + '<span class="cur"></span>'
    : showAns ? esc(S.lastExpr) + ' =' : '<span class="ph">Try 5\' 3 1/2" + 2\' 10 3/4"</span>';
  const res = $('#result'), note = $('#note'), alts = $('#alts');
  res.className = 'result'; note.textContent = ''; alts.innerHTML = '';
  if (!e.trim() && !showAns) { res.textContent = ''; drawRule(null); return null; }
  try {
    const v = showAns ? S.ans : evaluate(e, { ans: S.ans });
    const p = present(v, S);
    res.textContent = p.main;
    if (p.kind === 'length' && !p.exact) note.textContent = `≈ rounded to the nearest 1/${S.den}"`;
    else if (p.kind === 'area' || p.kind === 'volume') note.textContent = p.kind;
    alts.innerHTML = p.alts.map((a) => `<li>${esc(a)}</li>`).join('');
    drawRule(p.kind === 'length' ? p.frac : null, S.den, p.neg);
    return { v, p };
  } catch (err) {
    if (!(err instanceof CalcError)) throw err;
    drawRule(null);
    if (final) { res.className = 'result err'; res.textContent = err.message; }
    else res.textContent = '';
    return null;
  }
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function press(k) {
  if (k === 'C') { S.entry = ''; S.ans = null; S.justEq = false; return render(); }
  if (k === 'BS') {
    const e = S.entry;
    S.entry = /(Ans| [×÷+−] | (yd|m|cm|mm) )$/.test(e) ? e.replace(/(Ans| [×÷+−] | (yd|m|cm|mm) )$/, '') : e.slice(0, -1);
    S.justEq = false; return render();
  }
  if (k === '=') {
    if (S.justEq) return;
    const r = render(true);
    if (r) {
      S.tape.unshift([S.entry, r.p.main]); S.tape = S.tape.slice(0, 60); store.set('tape', S.tape);
      S.ans = r.v; S.lastExpr = S.entry; S.entry = ''; S.justEq = true; renderTape(); render();
    }
    return;
  }
  const isOp = /^ [×÷+−] $/.test(k);
  if (S.justEq) { S.entry = isOp && S.ans ? 'Ans' : ''; S.justEq = false; }
  if (isOp && !S.entry && S.ans) S.entry = 'Ans';
  if (k === ' ' && S.entry.endsWith(' ')) return;
  S.entry += k;
  render();
}

// quick-fraction strip: inserts " 3/8" after a whole number, or "3/8" on its own
function fillStrip() {
  const den = Math.min(S.den, 16); const out = [];
  for (let i = 1; i < den; i++) { const g = gcd(i, den); out.push(`${i / g}/${den / g}`); }
  $('#strip').innerHTML = out.map((f) => `<button data-f="${f}">${f}</button>`).join('') +
    '<span class="sep"></span>' + ['yd', 'm', 'cm', 'mm'].map((u) => `<button class="unit" data-u="${u}">${u}</button>`).join('');
  $('#precBtn').textContent = `1/${S.den}"`;
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

$('#strip').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.f) { if (S.justEq) { S.entry = ''; S.justEq = false; } press((/\d$/.test(S.entry) ? ' ' : '') + b.dataset.f + '"'); }
  else press(' ' + b.dataset.u + ' ');
});
$('#pad').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) press(b.dataset.k); });

function renderTape() {
  $('#tape').innerHTML = S.tape.map(([e, r], i) => `<li data-i="${i}"><span>${esc(e)}</span><b>${esc(r)}</b></li>`).join('');
  $('#tapeCount').textContent = S.tape.length ? `(${S.tape.length})` : '';
}
$('#tape').addEventListener('click', (ev) => {
  const li = ev.target.closest('li'); if (!li) return;
  S.entry = S.tape[li.dataset.i][0]; S.justEq = false; render();
});

document.addEventListener('keydown', (ev) => {
  if (!$('#view-calc').classList.contains('active') || ev.target.tagName === 'INPUT' || ev.metaKey || ev.ctrlKey) return;
  const map = { Enter: '=', '=': '=', Backspace: 'BS', Escape: 'C', '+': ' + ', '-': ' − ', '*': ' × ', x: ' × ', '/': '/', '÷': ' ÷ ' };
  let k = map[ev.key] ?? (/^[0-9.'"() ]$/.test(ev.key) ? ev.key : null);
  if (ev.key === '/' && ev.shiftKey) k = ' ÷ ';
  if (ev.key === 'd') k = ' ÷ ';
  if (k) { ev.preventDefault(); press(k); }
});

// ---- views ----
function show(v) {
  document.querySelectorAll('.view').forEach((s) => s.classList.toggle('active', s.id === 'view-' + v));
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
  if (v === 'layout') runLayout();
}
document.querySelector('.tabs').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) show(b.dataset.view); });
$('#precBtn').addEventListener('click', () => { const seq = [8, 16, 32, 64]; setDen(seq[(seq.indexOf(S.den) + 1) % 4]); });

function setDen(d) { S.den = d; store.set('den', d); syncSeg(); fillStrip(); render(); runLayout(); }
function setMode(m) { S.mode = m; store.set('mode', m); syncSeg(); render(); runLayout(); }
function syncSeg() {
  document.querySelectorAll('#denSeg button').forEach((b) => b.classList.toggle('on', +b.dataset.den === S.den));
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.mode === S.mode));
}
$('#denSeg').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) setDen(+b.dataset.den); });
$('#modeSeg').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) setMode(b.dataset.mode); });
$('#clearTape').addEventListener('click', () => { S.tape = []; store.set('tape', []); renderTape(); });

// ---- layout tools ----
let tool = hash.get('tool') || 'oc';
const segL = document.querySelector('#view-layout .seg');
segL.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) { tool = b.dataset.tool; syncTool(); runLayout(); } });
function syncTool() {
  segL.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.tool === tool));
  document.querySelectorAll('#layoutForm [data-for]').forEach((l) => { l.hidden = l.dataset.for !== tool; });
}
$('#layoutForm').addEventListener('input', runLayout);
$('#layoutForm').addEventListener('submit', (e) => e.preventDefault());
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function runLayout() {
  const f = $('#layoutForm').elements; const out = $('#layoutOut');
  const frac = S.mode === 'ftin' || S.mode === 'in';
  const isRounded = (qs) => frac && qs.some((q) => !q.roundTo(S.den).eq(q));
  const L = (q) => `<span class="nb">${esc(fmtLen(q))}</span>`;
  const list = (marks) => `<ol>${marks.map((m) => `<li>${L(m)}</li>`).join('')}</ol>`;
  const note = (qs) => (isRounded(qs) ? `<div class="rn">≈ rounded to the nearest 1/${S.den}"</div>` : '');
  try {
    if (tool === 'oc') {
      const r = spacing(f.span.value, f.oc.value);
      out.innerHTML = `<div class="big">${plural(r.count, 'member', 'members')}</div><div class="sub">${plural(r.count - 1, 'space', 'spaces')}, with a member at each end. Last space: ${L(r.lastGap)}. Plates, corners and openings not included.</div>` +
        (r.marks.length ? `<div class="sub">Marks between the end members, from the start:</div>${list(r.marks)}` : '') + note([...r.marks, r.lastGap]);
    } else if (tool === 'div') {
      const r = divide(f.span.value, f.parts.value);
      out.innerHTML = `<div class="big">${L(r.part)}</div><div class="sub">Each part.</div><div class="sub">Marks from the start:</div>${list(r.marks)}` + note([r.part, ...r.marks]);
    } else {
      const r = equalGaps(f.span.value, f.width.value, { maxGapSrc: f.maxgap.value });
      const gapLine = r.count === 0 ? `No members needed: the whole span is within the max gap.`
        : `${r.count + 1} equal gaps of ${L(r.gap)}, including both ends.`;
      out.innerHTML = `<div class="big">${plural(r.count, 'member', 'members')}</div><div class="sub">${gapLine}</div>` +
        (r.marks.length ? `<div class="sub">Near edge of each member, from the start:</div>${list(r.marks)}` : '') + note([r.gap, ...r.marks]);
    }
  } catch (err) {
    if (!(err instanceof CalcError)) throw err;
    out.innerHTML = `<div class="err">${esc(err.message)}</div>`;
  }
}

// demo layout values
for (const k of ['span', 'oc', 'parts', 'width', 'maxgap']) if (hash.has(k)) $('#layoutForm').elements[k].value = hash.get(k);

syncSeg(); syncTool(); fillStrip(); renderTape();
if (hash.has('eq')) press('='); else render();
if (hash.get('tapeopen')) $('#tapeBox').open = true;
show(hash.get('v') || 'calc');
