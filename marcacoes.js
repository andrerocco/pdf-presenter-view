/* Marcar slides: módulo opcional do Palco.
   Um modo para marcar onde começa a fala de cada slide. Na margem de cada trecho fica o número do slide que começa ali:
   arraste o número para mover, clique nele para trocar ou remover, clique no + de um trecho para marcar.
   "Sugerir" preenche os slides que faltam (por palavras, ou com o Claude quando a página roda no artifact).
   É um rascunho: o texto só muda em Aplicar, quando entram (ou saem) linhas <!-- slide N -->.
   Usa só window.palco. Para tirar o módulo: apague este arquivo e o nome dele em MODULES (build/build.js);
   no artifact, apague o arquivo e a declaração da capacidade "sample". */
(() => {
'use strict';
const P = window.palco; if (!P || !P.setFlat) return;
const doc = document;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- estilo ---------- */
const style = doc.createElement('style');
style.textContent = `
.script.editing #btnMarkMode{display:none}
.script.marking .script-tools{display:none}
.script.marking .read .ln::before{display:none!important}
.script.marking .read .c,.script.marking .read .q,.script.marking .read .note-i{display:revert}
.mk-slot{position:absolute;right:100%;top:0;width:40px;height:calc(1em * var(--lh,1.5));padding-right:8px;box-sizing:border-box;display:flex;justify-content:flex-end;align-items:center;gap:3px;
  white-space:nowrap;overflow-wrap:normal;word-break:normal;font-style:normal;font-weight:400;text-indent:0;user-select:none;-webkit-user-select:none}
.read h4 .mk-slot{height:1.3em}
.read .bq .mk-slot{margin-right:3px}
.mk-chip{flex:none;font:600 11px/16px var(--font);min-width:22px;height:20px;padding:0 5px;border-radius:5px;border:1px solid transparent;background:var(--accent-soft);color:var(--accent);
  font-variant-numeric:tabular-nums;cursor:grab;touch-action:none}
.mk-chip.new{background:var(--bg);border:1px dashed var(--accent)}
.mk-chip.weak{opacity:.55}
.mk-chip.cur{background:var(--accent);border:1px solid var(--accent);color:var(--on-accent);opacity:1}
.mk-chip:hover{box-shadow:0 0 0 2px var(--accent-soft)}
.mk-chip.dragging{opacity:.25}
.mk-add{flex:none;width:22px;height:20px;border-radius:5px;display:grid;place-items:center;color:var(--text-3);opacity:0}
.script.marking .read [data-l]:hover > .mk-slot .mk-add,.mk-add:focus-visible{opacity:1}
.mk-add:hover{color:var(--accent);background:var(--accent-soft)}
.script.marking .read [data-l].mk-drop{background:var(--accent-soft);border-radius:3px;box-shadow:0 0 0 4px var(--accent-soft)}
.mk-ghost{position:fixed;z-index:50;pointer-events:none;transform:translate(-50%,-50%);font:600 11px/16px var(--font);min-width:22px;height:20px;padding:0 5px;border-radius:5px;
  background:var(--accent);color:var(--on-accent);box-shadow:var(--shadow);display:grid;place-items:center;font-variant-numeric:tabular-nums}
.mk-bar{position:absolute;left:12px;right:12px;bottom:16px;margin:0 auto;width:fit-content;z-index:7;display:flex;align-items:center;gap:6px;max-width:calc(100% - 24px);
  padding:6px 6px 6px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--line);box-shadow:var(--shadow);font-size:12px;white-space:nowrap}
.mk-bar .msg{display:grid;line-height:15px;margin-right:6px;min-width:0;color:var(--text-2)}
.mk-bar .msg > span{overflow:hidden;text-overflow:ellipsis}
.mk-bar .msg b{color:var(--text);font-weight:600}
.mk-bar .msg small{font-size:11px;color:var(--text-3);overflow:hidden;text-overflow:ellipsis}
.mk-bar .btn{height:28px}
.mk-bar .btn:disabled{opacity:.45;pointer-events:none}
.mk-bar .sep{width:1px;height:20px;background:var(--line);margin:0 2px}
.mk-bar.nohint .msg small{display:none}
.mk-bar.tight{width:auto;flex-wrap:wrap;row-gap:8px;padding:8px 6px 6px}
.mk-bar.tight .msg{flex:1 0 100%;margin:0;padding:0 6px}
.mk-bar.tight .msg small,.mk-bar.tight .sep{display:none}
.mk-bar.tight #mkSuggest{margin-right:auto}
.mk-spin{width:12px;height:12px;border-radius:50%;border:2px solid var(--line);border-top-color:var(--accent);animation:mk-spin .8s linear infinite;flex:none}
@keyframes mk-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion: reduce){.mk-spin{animation-duration:4s}}
.mk-pop{position:fixed;z-index:30;width:220px;padding:10px;display:grid;gap:8px;background:var(--bg);border:1px solid var(--line);border-radius:10px;box-shadow:var(--shadow);font-size:12px;color:var(--text)}
.mk-pop .row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.mk-pop .row > span{color:var(--text-2)}
.mk-step{display:flex;align-items:center;gap:2px;padding:2px;border-radius:8px;background:var(--hover)}
.mk-step button{width:24px;height:24px;border-radius:6px;display:grid;place-items:center;color:var(--text)}
.mk-step button:hover{background:var(--bg);box-shadow:0 0 0 1px var(--line)}
.mk-step input{width:40px;height:24px;border:0;border-radius:5px;background:transparent;text-align:center;font:600 13px var(--font);color:var(--text);font-variant-numeric:tabular-nums;user-select:text;-webkit-user-select:text}
.mk-step input:focus{background:var(--bg);outline:2px solid var(--accent);outline-offset:-2px}
.mk-thumb{width:100%;background:var(--canvas);border-radius:4px;box-shadow:0 0 0 1px var(--line);overflow:hidden}
.mk-thumb canvas{display:block;width:100%;height:auto}
.mk-pop .note{font-size:11px;line-height:15px;color:var(--warn)}
.mk-pop .acts{display:flex;justify-content:space-between;gap:6px}
.mk-pop .acts .btn{height:28px}
.mk-pop .del{color:var(--danger)}
body.mk-on .hud{bottom:76px}
#mkMenu{min-width:260px}
#mkMenu button{height:auto;padding:6px 8px}
#mkMenu .lm{display:grid;gap:1px}
#mkMenu small{font-size:11px;color:var(--text-2)}
#mkMenu button:hover small{color:inherit;opacity:.8}
@media (max-width:720px){
  .mk-slot{width:24px;padding-right:2px}
  .script.marking .read > .sec{margin-left:8px}
  .mk-chip{min-width:18px;padding:0 3px}
}`;
doc.head.appendChild(style);

const ICON_FLAG = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 14V2.6M4 3h7.6l-1.6 2.6L11.6 8.2H4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_PLUS = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 2.5v7M2.5 6h7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
const ICON_MINUS = '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 6h7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
const ICON_CARET = '<svg width="10" height="10" viewBox="0 0 12 12" fill="none" style="margin-left:2px"><path d="M3 7.5 6 4.5 9 7.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ---------- botão de entrada (na leitura) ---------- */
const btn = doc.createElement('button');
btn.className = 'icon-btn'; btn.id = 'btnMarkMode'; btn.type = 'button'; btn.title = 'Mark slides in the script'; btn.innerHTML = ICON_FLAG;
P.tools().insertBefore(btn, doc.getElementById('btnText') || null);
btn.addEventListener('click', () => enter());
const read = () => P.read(), pane = () => P.pane();
function syncBtn() { btn.hidden = !(P.pdf() && P.text().trim()); }

let sample = null;                                   // o Claude só existe dentro do artifact; no arquivo offline fica null
try { if (window.claude && window.claude.use) window.claude.use('sample').then(f => { sample = f || null; if (M) updateBar(); }).catch(() => {}); } catch (e) {}

/* ---------- o rascunho ---------- */
// M.anchors: [{ id, slide, label, line, src?, weak? }]. line = linha do roteiro do trecho onde o slide começa.
// src existe para as marcações que já estavam no texto (onde estava a linha, de que tipo era), para mexer só no que mudou.
let M = null, uid = 0;
const keep = a => !!a.src && a.slide === a.src.slide && a.line === a.src.line && a.label === a.src.label;
function blockLines() { return [...new Set([...read().querySelectorAll('[data-l]')].map(e => +e.dataset.l))].sort((a, b) => a - b); }
function fromText(text) {
  const blocks = blockLines(), out = [];
  P.lines(text).forEach((line, i) => {
    const mk = P.markerOf(line); if (!mk || !mk.n) return;
    const target = mk.kind === 'h' && mk.title ? i : blocks.find(b => b > i);
    if (target == null) return;                      // marcação no fim, sem trecho depois: fica como está
    const label = mk.n2 > mk.n ? mk.n + '–' + mk.n2 : null;
    out.push({ id: ++uid, slide: mk.n, label, line: target, src: { at: i, kind: mk.kind, title: mk.title, slide: mk.n, line: target, label } });
  });
  return out;
}
function enter() {
  if (M || !P.pdf() || !P.text().trim() || P.editing()) return;
  closeMenu();
  P.setFlat(true);
  const base = P.text(), anchors = fromText(base);
  M = { base, anchors, orig: new Map(anchors.map(a => [a.id, a.src])), hist: [] };
  pane().classList.add('marking'); doc.body.classList.add('mk-on');
  renderSlots(); updateBar(); scrollToCur(false);
  if (barRO) barRO.observe(pane());
}
function exit() {
  if (!M) return;
  M = null; closePop(); closeMenu(); cancelDrag();
  pane().classList.remove('marking'); doc.body.classList.remove('mk-on'); clearSlots(); updateBar();
  if (barRO) barRO.disconnect();
  P.setFlat(false);
}
function changeCount() {
  let c = 0; const ids = new Set(M.anchors.map(a => a.id));
  for (const id of M.orig.keys()) if (!ids.has(id)) c++;
  for (const a of M.anchors) if (!keep(a)) c++;
  return c;
}
function commitText() {
  const L = P.lines(M.base), del = new Set(), rew = new Map(), ins = new Map(), byId = new Map(M.anchors.map(a => [a.id, a]));
  for (const [id, src] of M.orig) {                  // marcações que saíram ou mudaram: a linha antiga sai (um título com número só perde o número)
    const a = byId.get(id); if (a && keep(a)) continue;
    if (src.kind === 'h' && src.title) rew.set(src.at, /^\s*(#{1,6})/.exec(L[src.at])[1] + ' ' + src.title); else del.add(src.at);
  }
  for (const a of M.anchors) {                       // marcações novas ou mudadas: uma linha <!-- slide N --> antes do trecho
    if (keep(a)) continue;
    const title = a.src && a.src.kind !== 'h' ? a.src.title : '';
    if (!ins.has(a.line)) ins.set(a.line, []);
    ins.get(a.line).push({ slide: a.slide, txt: P.markerLine(a.slide, title) });
  }
  const out = [];
  L.forEach((line, i) => {
    if (ins.has(i)) for (const x of ins.get(i).sort((p, q) => p.slide - q.slide)) out.push(x.txt);
    if (del.has(i)) return;
    out.push(rew.has(i) ? rew.get(i) : line);
  });
  return out.join('\n');
}
function apply() {
  if (!M) return;
  if (P.text() !== M.base) { exit(); P.toast('The script changed while you were marking; nothing was applied.'); return; }
  const n = changeCount(), tx = commitText();
  exit();
  if (n && tx !== P.text()) P.setText(tx, n === 1 ? '1 marker change' : n + ' marker changes');
}
function snap() { M.hist.push(M.anchors.map(a => Object.assign({}, a))); if (M.hist.length > 80) M.hist.shift(); }
function changed() { renderSlots(); updateBar(); }
function undo() {
  if (!M.hist.length) { P.hud('Nothing to undo', 1200); return; }
  M.anchors = M.hist.pop(); closePop(); changed();
}
function moveTo(a, line) { if (a.line === line) return; snap(); a.line = line; a.weak = false; changed(); }
function removeAnchor(a) { snap(); M.anchors = M.anchors.filter(x => x !== a); changed(); }
function setSlide(a, n, quiet) {
  n = clamp(n | 0, 1, P.pageCount());
  if (n === a.slide && !a.label) return;
  if (!quiet) snap();
  const other = M.anchors.find(x => x !== a && x.slide === n);
  if (other) { M.anchors = M.anchors.filter(x => x !== other); P.hud('Slide ' + n + ' moved here from another passage', 2200); }
  a.slide = n; a.label = null; a.weak = false; changed();
}
function defaultSlide(line) {                        // o slide na tela, se ainda não tem marcação; senão o seguinte ao último marcado acima
  const N = P.pageCount(), used = new Set(M.anchors.map(a => a.slide)), page = P.page();
  if (!used.has(page)) return page;
  let above = 0; for (const a of M.anchors) if (a.line < line && a.slide > above) above = a.slide;
  for (let n = above + 1; n <= N; n++) if (!used.has(n)) return n;
  for (let n = 1; n <= N; n++) if (!used.has(n)) return n;
  return page;
}
function addAt(line) {
  snap();
  const a = { id: ++uid, slide: 0, label: null, line };
  const n = defaultSlide(line);
  M.anchors.push(a); setSlide(a, n, true);
  openPop(a, true);
}

/* ---------- a margem: um lugar fixo por trecho ---------- */
function clearSlots() { for (const el of read().querySelectorAll('.mk-slot')) el.remove(); for (const el of read().querySelectorAll('.mk-drop')) el.classList.remove('mk-drop'); }
function chipFor(a) {
  const b = doc.createElement('button');
  b.type = 'button'; b.className = 'mk-chip' + (keep(a) ? '' : ' new') + (a.weak ? ' weak' : '') + (a.slide === P.page() ? ' cur' : '');
  b.dataset.id = a.id; b.textContent = a.label || a.slide;
  b.title = 'Slide ' + a.slide + ' starts here' + (a.weak ? ' (low-confidence suggestion)' : '') + '. Drag to move; click to change the number or remove.';
  return b;
}
function renderSlots() {
  clearSlots(); if (!M) return;
  const by = new Map();
  for (const a of M.anchors) { if (!by.has(a.line)) by.set(a.line, []); by.get(a.line).push(a); }
  for (const host of read().querySelectorAll('[data-l]')) {
    const line = +host.dataset.l, list = by.get(line);
    const slot = doc.createElement('span'); slot.className = 'mk-slot';
    if (list) for (const a of list.sort((p, q) => p.slide - q.slide)) slot.appendChild(chipFor(a));
    else { const b = doc.createElement('button'); b.type = 'button'; b.className = 'mk-add'; b.title = 'Mark a slide start here'; b.dataset.line = line; b.innerHTML = ICON_PLUS; slot.appendChild(b); }
    host.appendChild(slot);
  }
}
function scrollToCur(smooth) {
  const c = read().querySelector('.mk-chip.cur'); if (!c) return;
  const r = c.getBoundingClientRect(), box = read().getBoundingClientRect();
  if (r.top < box.top + 40 || r.bottom > box.bottom - 80) c.closest('[data-l]').scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
}
read().addEventListener('click', e => {
  if (!M) return;
  const add = e.target.closest('.mk-add'); if (add) { e.stopPropagation(); addAt(+add.dataset.line); return; }
  const chip = e.target.closest('.mk-chip');
  if (chip && e.detail === 0) { const a = M.anchors.find(x => x.id === +chip.dataset.id); if (a) openPop(a, false); }   // Enter ou espaço no número
});

/* ---------- arrastar um número para outro trecho ---------- */
let drag = null, ghost = null, raf = 0;
read().addEventListener('pointerdown', e => {
  const c = e.target.closest('.mk-chip'); if (!c || !M || e.button !== 0) return;
  const a = M.anchors.find(x => x.id === +c.dataset.id); if (!a) return;
  e.preventDefault(); commitPop();
  drag = { a, c, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, on: false, host: null };
  try { c.setPointerCapture(e.pointerId); } catch (x) {}
});
function rowsNow() {                                 // os trechos, em ordem, com a posição vertical na tela
  return [...read().querySelectorAll('[data-l]')].map(el => { const r = el.getBoundingClientRect(); return { el, top: r.top, bottom: r.bottom }; });
}
function dropTarget(y) {
  const rows = rowsNow(); let best = null, bd = Infinity;
  for (const r of rows) { const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0; if (d < bd) { bd = d; best = r.el; } if (d === 0) break; }
  return best;
}
function markDrop(host) {
  if (drag.host === host) return;
  if (drag.host) drag.host.classList.remove('mk-drop');
  drag.host = host; if (host) host.classList.add('mk-drop');
}
function autoScroll() {
  raf = 0; if (!drag || !drag.on) return;
  const box = read().getBoundingClientRect(), edge = 56;
  let v = 0;
  if (drag.ly < box.top + edge) v = -Math.ceil((box.top + edge - drag.ly) / 4);
  else if (drag.ly > box.bottom - edge) v = Math.ceil((drag.ly - (box.bottom - edge)) / 4);
  if (v) { read().scrollTop += v; markDrop(dropTarget(drag.ly)); }
  raf = requestAnimationFrame(autoScroll);
}
doc.addEventListener('pointermove', e => {
  if (!drag) return;
  drag.lx = e.clientX; drag.ly = e.clientY;
  if (!drag.on) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
    drag.on = true; drag.c.classList.add('dragging');
    ghost = doc.createElement('div'); ghost.className = 'mk-ghost'; ghost.textContent = drag.a.label || drag.a.slide; doc.body.appendChild(ghost);
    if (!raf) raf = requestAnimationFrame(autoScroll);
  }
  ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
  markDrop(dropTarget(e.clientY));
});
function cancelDrag() {
  if (!drag) return;
  if (drag.host) drag.host.classList.remove('mk-drop');
  if (drag.c) drag.c.classList.remove('dragging');
  if (ghost) { ghost.remove(); ghost = null; }
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  drag = null;
}
doc.addEventListener('pointerup', () => {
  if (!drag) return;
  const d = drag, host = d.host; cancelDrag();
  if (!M) return;
  if (!d.on) { openPop(d.a, false); return; }        // foi um clique
  if (host) moveTo(d.a, +host.dataset.l);
});
doc.addEventListener('pointercancel', () => { cancelDrag(); if (M) renderSlots(); });

/* ---------- trocar o número ou remover ---------- */
let pop = null;
const thumbs = new Map();
function thumb(n, box) {
  box.textContent = '';
  let c = thumbs.get(n);
  if (c) { box.appendChild(c); return; }
  P.renderSlide(n, 440).then(cv => { thumbs.set(n, cv); if (pop && pop.n === n && box.isConnected) { box.textContent = ''; box.appendChild(cv); } }).catch(() => {});
}
function openPop(a, isNew) {
  closePop(true);
  const el = doc.createElement('div'); el.className = 'mk-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Slide marker');
  el.innerHTML = '<div class="row"><span>Slide</span><div class="mk-step"><button type="button" data-d="-1" aria-label="Previous slide">' + ICON_MINUS + '</button>' +
    '<input type="text" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="Slide number"><button type="button" data-d="1" aria-label="Next slide">' + ICON_PLUS + '</button></div></div>' +
    '<div class="mk-thumb"></div><div class="note" hidden></div>' +
    '<div class="acts"><button type="button" class="btn del">Remove</button><button type="button" class="btn primary ok">OK</button></div>';
  doc.body.appendChild(el);
  const inp = el.querySelector('input'), note = el.querySelector('.note'), box = el.querySelector('.mk-thumb');
  pop = { el, a, isNew, n: a.slide };
  const show = n => {
    n = clamp(n || 1, 1, P.pageCount()); pop.n = n; inp.value = n; thumb(n, box);
    const other = M.anchors.find(x => x !== a && x.slide === n);
    note.hidden = !other; note.textContent = other ? 'Slide ' + n + ' already starts elsewhere; it will move here.' : '';
  };
  show(a.slide);
  inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); const v = parseInt(inp.value, 10); if (v) { pop.n = clamp(v, 1, P.pageCount()); thumb(pop.n, box); const other = M.anchors.find(x => x !== a && x.slide === pop.n); note.hidden = !other; note.textContent = other ? 'Slide ' + pop.n + ' already starts elsewhere; it will move here.' : ''; } });
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); commitPop(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePop(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); show(pop.n + (e.key === 'ArrowUp' ? 1 : -1)); }
  });
  for (const b of el.querySelectorAll('[data-d]')) b.addEventListener('click', () => show(pop.n + +b.dataset.d));
  el.querySelector('.ok').addEventListener('click', () => commitPop());
  el.querySelector('.del').addEventListener('click', () => { const t = pop.a; closePop(true); removeAnchor(t); });
  place();
  inp.focus(); inp.select();
}
function place() {
  if (!pop) return;
  const c = read().querySelector('.mk-chip[data-id="' + pop.a.id + '"]'); if (!c) return;
  const r = c.getBoundingClientRect(), w = pop.el.offsetWidth, h = pop.el.offsetHeight;
  let x = r.left, y = r.bottom + 6;
  if (y + h > innerHeight - 8) y = Math.max(8, r.top - 6 - h);
  pop.el.style.left = clamp(x, 8, innerWidth - w - 8) + 'px'; pop.el.style.top = y + 'px';
}
function commitPop() { if (!pop) return; const { a, n, isNew } = pop; closePop(true); if (M && M.anchors.includes(a)) setSlide(a, n, isNew); }   // um número recém-criado já tem o seu passo de desfazer
function closePop(keepNew) {                         // fechar sem OK: um número recém-criado desaparece
  if (!pop) return;
  const p = pop; pop = null; p.el.remove();
  if (!keepNew && p.isNew && M) { M.anchors = M.hist.pop() || M.anchors.filter(x => x !== p.a); changed(); }
}
doc.addEventListener('pointerdown', e => { if (pop && !pop.el.contains(e.target)) commitPop(); }, true);   // clicar fora confirma
read().addEventListener('scroll', () => place());

/* ---------- barra do modo ---------- */
let bar = null, busy = null;
function mk(tag, cls, text) { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function mkBtn(label, cls, fn) { const b = mk('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.addEventListener('click', fn); return b; }
function updateBar() {
  if (!M) { if (bar) { bar.remove(); bar = null; } return; }
  if (!bar) { bar = mk('div', 'mk-bar'); bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Slide markers'); }
  if (!bar.isConnected) pane().appendChild(bar);
  bar.textContent = ''; bar.classList.remove('tight', 'nohint');
  if (busy) {
    const msg = mk('div', 'msg'); msg.appendChild(mk('span', '', 'Claude is reading your slides…'));
    bar.append(mk('i', 'mk-spin'), msg, mkBtn('Stop', '', () => busy && busy.abort()));
    return;
  }
  const n = new Set(M.anchors.map(a => a.slide)).size, ch = changeCount();
  const msg = mk('div', 'msg'), line = mk('span');
  const b = mk('b', '', n); line.append(b, n === 1 ? ' slide marked' : ' slides marked');
  if (ch) line.append(' · ' + ch + (ch === 1 ? ' change' : ' changes'));
  msg.append(line, mk('small', '', 'Click the margin to mark; drag a number to move it'));
  const sug = mkBtn('Suggest', '', e => { if (sample) toggleMenu(e.currentTarget); else suggest('local'); });
  if (sample) sug.insertAdjacentHTML('beforeend', ICON_CARET);
  sug.id = 'mkSuggest'; sug.title = 'Fill in the missing slides';
  const ok = mkBtn('Apply', 'primary', apply); ok.disabled = !ch;
  bar.append(msg, sug, mk('i', 'sep'), mkBtn(ch ? 'Discard' : 'Close', '', exit), ok);
  fitBar();
}
/* a barra cabe na coluna do roteiro: primeiro some a dica; se ainda não couber, vira duas linhas (estado em cima, botões embaixo) */
function fitBar() {
  if (!bar || !bar.isConnected || busy) return;
  bar.classList.remove('tight', 'nohint');
  const cut = el => el && el.scrollWidth > el.clientWidth + 1;
  const line = bar.querySelector('.msg > span'), hint = bar.querySelector('.msg small');
  if (cut(hint) || cut(line)) bar.classList.add('nohint');
  if (cut(line) || bar.scrollWidth > bar.clientWidth + 1) bar.classList.add('tight');
}
const barRO = typeof ResizeObserver === 'function' ? new ResizeObserver(() => fitBar()) : null;

/* ---------- sugerir ---------- */
const menu = mk('div', 'menu'); menu.id = 'mkMenu'; menu.setAttribute('role', 'menu'); menu.hidden = true;
menu.innerHTML = '<button type="button" role="menuitem" data-src="local"><span class="lm"><span>By words</span><small>Instant and offline; needs text on the slides</small></span></button>' +
  '<button type="button" role="menuitem" data-src="claude"><span class="lm"><span>With Claude</span><small>Reads the slides, images too; uses your Claude usage</small></span></button>';
doc.body.appendChild(menu);
function toggleMenu(anchor) {
  const open = menu.hidden; menu.hidden = !open; if (!open) return;
  const r = anchor.getBoundingClientRect(), h = menu.offsetHeight;
  menu.style.top = Math.max(8, r.top - 6 - h) + 'px'; menu.style.right = Math.max(8, innerWidth - r.right) + 'px';
}
function closeMenu() { menu.hidden = true; }
menu.addEventListener('click', e => { const b = e.target.closest('[data-src]'); if (!b) return; closeMenu(); suggest(b.dataset.src); });
doc.addEventListener('mousedown', e => { if (!menu.hidden && !menu.contains(e.target) && !(e.target.closest && e.target.closest('#mkSuggest'))) closeMenu(); });

function stripComments(line, st) {
  let out = '', rest = line;
  while (rest) {
    if (st.c) { const k = rest.indexOf(st.c); if (k < 0) return out; rest = rest.slice(k + st.c.length); st.c = null; continue; }
    const a = rest.indexOf('<!--'), b = rest.indexOf('%%');
    if (a < 0 && b < 0) { out += rest; break; }
    const html = a >= 0 && (b < 0 || a < b), k = html ? a : b;
    out += rest.slice(0, k); st.c = html ? '-->' : '%%'; rest = rest.slice(k + (html ? 4 : 2));
  }
  return out;
}
function unitsOf(text) {                             // o roteiro em parágrafos falados (comentários e marcações não contam)
  const units = [], st = { c: null }; let cur = null;
  const close = () => { if (cur && cur.text.trim()) units.push(cur); cur = null; };
  P.lines(text).forEach((line, i) => {
    const mk = st.c ? null : P.markerOf(line);
    if (mk && mk.n) { close(); if (mk.kind === 'h' && mk.title) cur = { line: i, text: mk.title }; return; }
    const spoken = stripComments(line, st);
    if (!spoken.trim()) { if (!line.trim()) close(); return; }
    const h = /^\s*#{1,6}\s+(.*)$/.exec(spoken);
    if (h) { close(); cur = { line: i, text: h[1] }; return; }
    if (!cur) cur = { line: i, text: '' };
    cur.text += ' ' + spoken;
  });
  close();
  return units;
}
function anchorsAsUnits(units) {                     // cada marcação do rascunho vira "o slide N começa no parágrafo u"
  return M.anchors.map(a => { let u = 0; for (let i = 0; i < units.length; i++) if (units[i].line <= a.line) u = i; return { n: a.slide, unit: u }; });
}
function addSuggestions(items) {
  if (!M) return;
  const used = new Set(M.anchors.map(a => a.slide)), taken = new Set(M.anchors.map(a => a.line));
  const fresh = items.filter(it => !used.has(it.slide) && !taken.has(it.line));
  if (!fresh.length) { P.hud('No new markers to suggest', 2000); return; }
  snap();
  for (const it of fresh) M.anchors.push({ id: ++uid, slide: it.slide, label: null, line: it.line, weak: !!it.weak });
  changed();
  P.hud(fresh.length + (fresh.length === 1 ? ' suggestion added' : ' suggestions added') + ' (dashed)', 2200);
  const first = [...read().querySelectorAll('.mk-chip.new')].sort((p, q) => p.getBoundingClientRect().top - q.getBoundingClientRect().top)[0];
  if (first) first.closest('[data-l]').scrollIntoView({ block: 'center', behavior: 'smooth' });
}
async function suggest(src) {
  if (!M || busy) return;
  const units = unitsOf(M.base);
  if (!units.length) { P.hud('The script is empty', 1800); return; }
  const slides = await slideInfo();
  if (new Set(M.anchors.map(a => a.slide)).size >= slides.length) { P.hud('Every slide already has a marker', 2000); return; }
  if (src === 'claude' && sample) return suggestClaude(units, slides);
  if (!slides.some(s => s.text)) { P.toast('Couldn\'t find text on the slides (the PDF seems to be images only). Try "With Claude", which reads images.'); return; }
  addSuggestions(alignLocal(units, slides, anchorsAsUnits(units)));
}

/* o texto de cada slide */
let slideCache = null;
async function slideInfo() {
  const pdf = P.pdf(); if (slideCache && slideCache.pdf === pdf) return slideCache.list;
  const list = [];
  for (let k = 1; k <= pdf.numPages; k++) {
    const page = await pdf.getPage(k), tc = await page.getTextContent();
    const items = tc.items.filter(it => it.str && it.str.trim());
    const hs = items.map(it => Math.abs((it.transform && it.transform[3]) || it.height || 0));
    const maxH = items.length ? Math.max(...hs) : 0;
    let title = '', body = '';
    items.forEach((it, j) => { body += it.str + (it.hasEOL ? '\n' : ' '); if (maxH && hs[j] >= maxH * .92) title += it.str + ' '; });
    body = body.replace(/([A-Za-zÀ-ÿ])-\s*\n\s*([a-zà-ÿ])/g, '$1$2').replace(/\s+/g, ' ').trim();   // palavra hifenizada na quebra de linha
    list.push({ k, title: title.replace(/\s+/g, ' ').trim(), text: body });
  }
  slideCache = { pdf, list };
  return list;
}

/* por palavras: termos marcantes em comum + a ordem dos slides */
const fold = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
const STOP = new Set(('a o e é de da do das dos em no na nos nas num numa um uma uns umas para pra por pelo pela pelos pelas com sem que se ao aos à às ou ' +
  'mas mais menos como quando onde porque pois isso isto esse essa esses essas este esta estes estas aquele aquela aquilo ele ela eles elas eu nós você vocês ' +
  'seu sua seus suas meu minha nosso nossa já também muito muita muitos muitas pouco cada entre sobre até ainda então assim aqui ali lá agora bem só apenas ' +
  'tudo todo toda todos todas outro outra outros outras mesmo mesma ser são foi foram era tem têm ter há vai vou vamos estar está estão sendo sido pode podem ' +
  'deve devem fazer faz feito qual quais quem cujo cuja ela lhe tão bom boa dia tarde noite slide slides ' +
  'the of and to in for on with from by is are was were be been being this that these those it its as at an or not no nor but if then than so ' +
  'we our us you your they their them he she his her him i my me what which who whom how why when where all each any some more most other such ' +
  'only own same too very can could will would should just do does did have has had also now well let lets going get got okay ok here there ' +
  'into about over after before because while next today').split(' ').map(fold));
function stem(w) {
  if (/^\d+$/.test(w)) return w;
  w = w.replace(/(oes|aes)$/, 'ao').replace(/ais$/, 'al').replace(/eis$/, 'el').replace(/ns$/, 'm').replace(/([a-z]{3})s$/, '$1');
  return w.length > 6 ? w.slice(0, 6) : w;
}
function tokens(s) {
  const out = [];
  for (const w of fold(s).split(/[^a-z0-9]+/)) {
    if (!w || STOP.has(w)) continue;
    if (/^\d+$/.test(w) ? w.length !== 4 : w.length < 3) continue;   // números só como anos (2025); números de página não contam
    out.push(stem(w));
  }
  return out;
}
const CLOSING = /^(muito )?obrigad|^agradec|^perguntas\??$|^duvidas|^thank|^questions|^q ?& ?a\b|^any questions|^the end$|^fim$/;
function alignLocal(units, slides, anchors) {
  const N = slides.length, M2 = units.length;
  if (!N || !M2) return [];
  const sTok = slides.map(s => ({ t: tokens(s.text), h: tokens(s.title) }));
  const df = new Map();
  for (const { t, h } of sTok) for (const w of new Set(t.concat(h))) df.set(w, (df.get(w) || 0) + 1);
  const idf = w => { const d = df.get(w); return d ? Math.log(1 + N / d) : 0; };   // termo que aparece em todo slide (rodapé, nome) quase não pesa
  const vec = list => {
    const m = new Map(); for (const w of list) m.set(w, (m.get(w) || 0) + 1);
    let nn = 0; for (const [w, c] of m) { const v = (1 + Math.log(c)) * idf(w); m.set(w, v); nn += v * v; }
    nn = Math.sqrt(nn) || 1; for (const [w, v] of m) m.set(w, v / nn); return m;
  };
  const sv = sTok.map(({ t, h }) => vec(t.concat(h)));        // o título conta em dobro
  const uv = units.map(u => vec(tokens(u.text)));
  const dot = (a, b) => { let s = 0; const [x, y] = a.size < b.size ? [a, b] : [b, a]; for (const [w, v] of x) { const o = y.get(w); if (o) s += v * o; } return s; };
  const SIM = units.map((_, i) => sv.map(v => dot(uv[i], v)));

  const ALPHA = .06, BETA = .12, LAMBDA = .12;
  const wt = sTok.map(({ t }) => Math.min(1, t.length / 12));  // pular um slide de imagem custa pouco; um slide cheio de texto custa mais
  const W = [0]; for (let k = 0; k < N; k++) W.push(W[k] + wt[k]);
  let Neff = N;                                                // depois do "Obrigado" vêm os slides de apoio, normalmente sem fala
  for (let k = Math.floor(N * .5); k < N; k++) if (CLOSING.test(fold(slides[k].title || slides[k].text.slice(0, 40)).trim())) { Neff = k + 1; break; }
  const total = units.reduce((a, u) => a + u.text.length, 0) || 1; let acc = 0;
  const pos = units.map(u => { const p = (acc + u.text.length / 2) / total; acc += u.text.length; return p; });
  const expK = k => Math.min(1, (k + .5) / Neff);

  // marcações do rascunho viram restrições: o trecho delas é fixo e as sugestões respeitam a ordem
  const anc = anchors.filter(a => a.n >= 1 && a.n <= N && a.unit < M2).sort((a, b) => a.unit - b.unit || a.n - b.n);
  const okA = []; for (const a of anc) if (!okA.length || (a.n > okA[okA.length - 1].n && a.unit > okA[okA.length - 1].unit)) okA.push(a);
  const forced = new Array(M2).fill(-1), lo = new Array(M2).fill(0), hi = new Array(M2).fill(N - 1);
  for (const a of okA) forced[a.unit] = a.n - 1;
  for (let i = 0, j = 0; i < M2; i++) {
    while (j < okA.length && okA[j].unit <= i) j++;
    if (j > 0) lo[i] = okA[j - 1].n - 1;
    if (j < okA.length) hi[i] = okA[j].n - 2;
  }
  let start = 0; while (start < M2 && hi[start] < 0) start++;   // fala antes do slide 1 marcado: fica de fora
  if (start >= M2) return [];

  const NEG = -1e9, best = [], from = [];
  const score = (i, k) => SIM[i][k] - LAMBDA * Math.abs(pos[i] - expK(k));
  for (let i = start; i < M2; i++) {
    const b = new Array(N).fill(NEG), f = new Array(N).fill(-1);
    const allowed = k => forced[i] >= 0 ? k === forced[i] : k >= lo[i] && k <= hi[i];
    if (i === start) { for (let k = 0; k < N; k++) if (allowed(k)) b[k] = score(i, k) - BETA * W[k] - ALPHA; }
    else {
      const prev = best[i - 1 - start]; let mx = NEG, arg = -1;
      for (let k = 0; k < N; k++) {
        if (allowed(k)) {
          const stay = forced[i] >= 0 ? NEG : prev[k];
          const adv = arg >= 0 ? mx - BETA * W[k] - ALPHA : NEG;
          if (adv > stay) { b[k] = adv + score(i, k); f[k] = arg; } else if (stay > NEG) { b[k] = stay + score(i, k); f[k] = k; }
          else if (forced[i] >= 0 && prev[k] > NEG) { b[k] = prev[k] + score(i, k); f[k] = k; }
        }
        const g = prev[k] + BETA * W[k + 1]; if (prev[k] > NEG && g > mx) { mx = g; arg = k; }
      }
    }
    best.push(b); from.push(f);
  }
  const last = best[best.length - 1]; let z = -1, zv = NEG;
  for (let k = 0; k < N; k++) { if (last[k] <= NEG) continue; const v = last[k] - (k + 1 < Neff ? BETA * (W[Neff] - W[k + 1]) : 0); if (v > zv) { zv = v; z = k; } }
  if (z < 0) return [];
  const lab = new Array(M2).fill(-1);
  for (let i = M2 - 1, k = z; i >= start; i--) { lab[i] = k; k = from[i - start][k]; }
  const have = new Set(okA.map(a => a.n)), out = [];
  for (let i = start; i < M2; i++) {
    if (i > start && lab[i] === lab[i - 1]) continue;
    const n = lab[i] + 1; if (have.has(n) || forced[i] >= 0) continue;
    out.push({ slide: n, line: units[i].line, weak: SIM[i][lab[i]] < .05 });
  }
  return out;
}

/* com o Claude: imagens dos slides + roteiro, resposta em JSON */
function buildPrompt(slides, units, anchors, imgSlides) {
  const anc = anchors.filter(a => a.unit < units.length);
  return 'You will align a presentation script with its slides. An app will highlight, in the script, the passage for the slide on screen.\n\n' +
    'SLIDES (text extracted from each one; slides with only an image or diagram may have no text)\n' +
    slides.map(s => '[' + s.k + '] ' + (s.text.slice(0, 700) || '(no text)')).join('\n') +
    (imgSlides.length ? '\n\nThe attached images are, in order, slides ' + imgSlides.join(', ') + '.' : '') +
    '\n\nSCRIPT, in numbered paragraphs (it may be in any language)\n' + units.map((u, i) => 'P' + (i + 1) + ': ' + u.text.trim().slice(0, 900)).join('\n') +
    (anc.length ? '\n\nThe presenter already marked these (keep them): ' + anc.map(a => 'slide ' + a.n + ' starts at P' + (a.unit + 1)).join('; ') + '.' : '') +
    '\n\nFor each slide that has speech in the script, say which paragraph that speech starts at. The talk follows the order of the script: across your answer, ' +
    'both the slide number and the paragraph number only go up. Several consecutive paragraphs can belong to the same slide. A slide may have no speech ' +
    '(for example, backup slides after the closing): leave those out.\n\n' +
    'Reply with only a JSON array of {"slide": number, "p": number} objects. Example: [{"slide":1,"p":1},{"slide":2,"p":3},{"slide":4,"p":7}]';
}
function fromClaude(res, units, anchors, N) {
  if (!Array.isArray(res)) return [];
  const M2 = units.length, have = new Set(anchors.map(a => a.n)), anchoredUnits = new Set(anchors.map(a => a.unit));
  const raw = res.map(x => ({ slide: Math.round(+(x && x.slide)), p: Math.round(+(x && x.p)) }))
    .filter(x => x.slide >= 1 && x.slide <= N && x.p >= 1 && x.p <= M2).sort((a, b) => a.p - b.p || a.slide - b.slide);
  const seq = [];
  for (const x of raw) {
    const prev = seq[seq.length - 1];
    if (prev && x.slide <= prev.slide) continue;     // a ordem tem de crescer
    if (prev && x.p === prev.p) seq.pop();          // dois slides no mesmo parágrafo: o primeiro ficaria sem fala
    seq.push(x);
  }
  const ok = s => anchors.every(a => (a.n < s.slide ? a.unit <= s.p - 1 : a.n > s.slide ? a.unit >= s.p - 1 : true));
  return seq.filter(s => !have.has(s.slide) && !anchoredUnits.has(s.p - 1) && ok(s)).map(s => ({ slide: s.slide, line: units[s.p - 1].line, weak: false }));
}
const ERR = {
  rate_limited: 'You\'ve reached your Claude usage limit. Try again later.',
  session_expired: 'Your Claude session expired. Sign in again and retry.',
  invalid_json: 'Couldn\'t understand Claude\'s answer. Try again.',
  empty_completion: 'Claude didn\'t answer. Try again.',
  refused: 'Claude declined this request.',
  prompt_too_large: 'The script is too long to send to Claude in one go.',
};
const GONE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
async function suggestClaude(units, slides) {
  const anchors = anchorsAsUnits(units), ctl = new AbortController();
  busy = ctl; updateBar();
  try {
    const lim = await sample.limits().catch(() => null);
    const imgSlides = [], imgs = [];
    if (lim && lim.images && lim.images.maxCount) {   // se não couberem todos, vão as imagens dos slides com menos texto
      const ks = slides.map(s => s.k);
      const pick = ks.length <= lim.images.maxCount ? ks : ks.slice().sort((a, b) => slides[a - 1].text.length - slides[b - 1].text.length).slice(0, lim.images.maxCount);
      for (const k of pick.sort((a, b) => a - b)) {
        if (ctl.signal.aborted) throw { code: 'cancelled' };
        const c = await P.renderSlide(k, 960), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
        if (blob) { imgSlides.push(k); imgs.push(blob); }
      }
    }
    const ask = withImgs => sample.json(buildPrompt(slides, units, anchors, withImgs ? imgSlides : []),
      Object.assign({ modelTier: 'default', signal: ctl.signal }, withImgs && imgs.length ? { images: imgs } : {}));
    let res;
    try { res = await ask(true); }
    catch (e) { if (e && e.code === 'images_unavailable' && imgs.length) res = await ask(false); else throw e; }   // sem imagens, vai só o texto
    busy = null; updateBar();
    addSuggestions(fromClaude(res, units, anchors, slides.length));
  } catch (e) {
    const code = e && e.code;
    if (code === 'cancelled') P.hud('Suggestion canceled', 1400);
    else if (GONE.includes(code)) { sample = null; P.toast('Claude isn\'t available here. Use the word-based suggestion.'); }
    else P.toast(ERR[code] || 'That didn\'t work. Try again in a moment.');
  } finally {
    if (busy === ctl) busy = null;
    updateBar();
  }
}

/* ---------- teclado e colar, só durante a marcação ---------- */
doc.addEventListener('keydown', e => {
  if (!M) return;
  const t = e.target; if (t && pop && pop.el.contains(t)) return;   // o campo do número cuida das próprias teclas
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'Escape' && (pop || !menu.hidden)) { closePop(); closeMenu(); e.stopImmediatePropagation(); e.preventDefault(); return; }
  if ((e.metaKey || e.ctrlKey) && k === 'z' && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); undo(); return; }
  if (k === 'e' && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); P.hud('Apply or discard your markers before editing the text', 2000); }
}, true);
doc.addEventListener('paste', e => {
  if (!M) return;
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  e.preventDefault(); e.stopImmediatePropagation(); P.hud('Apply or discard your markers before pasting a script', 2200);
}, true);
addEventListener('resize', () => place());

/* ---------- o resto do app ---------- */
P.on('script', () => {
  syncBtn();
  if (!M) return;
  if (P.text() !== M.base) { exit(); P.toast('The script changed; marking closed without applying.'); return; }
  renderSlots();
});
P.on('page', () => {
  if (!M || drag) return;
  const page = P.page();
  for (const c of read().querySelectorAll('.mk-chip')) { const a = M.anchors.find(x => x.id === +c.dataset.id); c.classList.toggle('cur', !!a && a.slide === page); }
  scrollToCur(true);
});
P.on('pdf', () => { if (M) exit(); slideCache = null; thumbs.clear(); syncBtn(); });
syncBtn();
})();
