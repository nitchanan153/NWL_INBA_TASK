/* NWL Task · หน้าปกสมุดไดอารี่
 * - เปิดเว็บแล้วเจอหน้าปกก่อน (ปิดได้ในหน้าต่าง "ธีม") แตะปกหรือปุ่ม "เปิดสมุด" เพื่อเข้าหน้างาน
 * - ตกแต่งเองได้: สติกเกอร์ (ลาก / หมุน / ย่อขยาย / ลบ) ข้อความ วาดด้วยนิ้วหรือปากกา และสีปก
 * - ข้อมูลปกอยู่ใน state.cover → ติดไปกับไฟล์สำรองและการซิงก์ข้ามเครื่อง
 *   cover = { v, color, items:[{id,k,x,y,s,r,t?,f?,c?}], ink:[{c,w,p:"x,y,x,y…"}] }
 *   x, y = ตำแหน่งกึ่งกลาง (สัดส่วนของปก) · s = ความกว้างสติกเกอร์ / ขนาดตัวอักษร (สัดส่วนของความกว้างปก) · r = องศา
 *   ลายเส้นใช้หน่วยของปกกว้าง 1000 × สูง 1380
 */
(function () {
  'use strict';
  const ST = window.NWLStickers || { list: [], byId: {}, html: () => '' };
  const H = 1380;
  const COLORS = { w: '#FFFFFF', k: '#141414', r: '#D7263D', p: '#F4A6B8', y: '#F2C14E', b: '#5B8DEF', g: '#5FAE6E', a: 'var(--accent)' };
  const COLOR_NAMES = { w: 'ขาว', k: 'ดำ', r: 'แดง', p: 'ชมพู', y: 'เหลือง', b: 'ฟ้า', g: 'เขียว', a: 'สีธีม' };
  const COVER_COLORS = [
    { id: 'ink', name: 'ดำ' }, { id: 'red', name: 'แดงเลือดนก' }, { id: 'cream', name: 'ครีม' }, { id: 'pink', name: 'ชมพู' },
    { id: 'navy', name: 'กรมท่า' }, { id: 'sage', name: 'เขียวเซจ' }, { id: 'accent', name: 'ตามธีมแอป' }
  ];
  // ธีมสีของปก = ชุดสีเดียวกับธีมของแอป (ส่งมาจาก app.js ตอน mount) → color = 'th-<id>'
  let THEMES = [];
  const TH_RE = /^th-[a-z]{1,16}$/;
  const themeOf = id => TH_RE.test(id || '') ? THEMES.find(t => (t.id || 'classic') === id.slice(3)) : null;
  const lum = hex => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  function coverVars(id) {
    const t = themeOf(id);
    if (!t) return '';
    const [a, b, c] = t.colors;
    return `--cv-bg:${a};--cv-bg2:${b};--cv-band:${c};--cv-tex:${lum(a) > .45 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.1)'}`;
  }
  const isDarkCover = id => { const t = themeOf(id); return t ? lum(t.colors[0]) < .3 : ['ink', 'red', 'navy', 'sage', 'accent'].includes(id); };
  const CC_IDS = new Set(COVER_COLORS.map(c => c.id));
  const TEXT_STYLES = [
    { id: 'label', name: 'ป้ายชื่อ', size: .085 }, { id: 'cutout', name: 'ตัดแปะ', size: .075 }, { id: 'hand', name: 'ลายมือ', size: .075 },
    { id: 'stamp', name: 'ตรายาง', size: .042 }, { id: 'bold', name: 'ตัวหนา', size: .085 }
  ];
  const TS = Object.fromEntries(TEXT_STYLES.map(t => [t.id, t]));
  const PEN_SIZES = [{ w: 6, name: 'เล็ก' }, { w: 12, name: 'กลาง' }, { w: 24, name: 'ใหญ่' }];
  const CATS = (ST.cats && ST.cats.length) ? ST.cats : [{ id: 'all', name: 'ทั้งหมด' }];
  let trayCat = CATS[0].id;
  // ขนาดเริ่มต้นตามสัดส่วนสติกเกอร์ (เทป ป้ายยาว ๆ ใหญ่กว่า)
  const sizeOf = k => { const v = (ST.byId[k] && ST.byId[k].vb || '0 0 1 1').split(' ').map(Number), r = v[2] / v[3]; return r > 2.2 ? .42 : r > 1.6 ? .34 : .24; };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const clone = o => JSON.parse(JSON.stringify(o));
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const num = (v, a, b, d) => (typeof v === 'number' && isFinite(v)) ? Math.min(b, Math.max(a, v)) : d;
  const colorOf = c => COLORS[c] || COLORS.k;

  /* ---------- ข้อมูล ---------- */
  function normalize(c) {
    if (!c || typeof c !== 'object') return null;
    const items = (Array.isArray(c.items) ? c.items : []).slice(0, 150)
      .filter(it => it && typeof it.k === 'string' && it.k.length <= 32)
      .map(it => {
        const o = {
          id: typeof it.id === 'string' && it.id ? it.id.slice(0, 32) : rid(), k: it.k,
          x: r4(num(it.x, -.3, 1.3, .5)), y: r4(num(it.y, -.3, 1.3, .5)),
          s: r4(num(it.s, .01, 2, .2)), r: Math.round(num(it.r, -720, 720, 0) * 10) / 10
        };
        if (it.k === 'text') {
          o.t = typeof it.t === 'string' ? it.t.slice(0, 160) : '';
          o.f = TS[it.f] ? it.f : 'label';
          o.c = COLORS[it.c] ? it.c : 'k';
        }
        return o;
      })
      .filter(it => it.k !== 'text' || it.t.trim());
    const ink = (Array.isArray(c.ink) ? c.ink : []).slice(0, 800)
      .filter(s => s && typeof s.p === 'string' && s.p.length <= 40000 && /^-?\d+(,-?\d+)*$/.test(s.p) && s.p.split(',').length % 2 === 0)
      .map(s => ({ c: COLORS[s.c] ? s.c : 'w', w: Math.round(num(s.w, 1, 120, 8)), p: s.p }));
    return { v: 1, color: (CC_IDS.has(c.color) || TH_RE.test(c.color || '')) ? c.color : 'ink', items, ink };
  }
  // ปกตั้งต้น: คอลลาจสติกเกอร์บนปกดำ
  function defaultCover() {
    const be = new Date().getFullYear() + 543;
    const it = (id, k, x, y, s, r, extra) => Object.assign({ id: 'd-' + id, k, x, y, s, r }, extra);
    return {
      v: 1, color: 'ink', ink: [], items: [
        it('t1', 'tape-check', .22, .05, .44, -9),
        it('lips', 'lips', .21, .155, .29, -8),
        it('disco', 'disco', .53, .135, .26, 4),
        it('star', 'star', .83, .115, .24, 14),
        it('sd', 'star-doodle', .11, .31, .19, -12),
        it('sp1', 'sparkle', .35, .27, .07, 12),
        it('bow', 'bow', .79, .3, .3, 8),
        it('title', 'text', .5, .43, .088, -3, { t: 'NWL TASK', f: 'label', c: 'k' }),
        it('diary', 'text', .53, .545, .072, 2, { t: 'DIARY', f: 'cutout', c: 'k' }),
        it('guitar', 'guitar', .15, .55, .16, -16),
        it('hc', 'heart-check', .84, .57, .24, 10),
        it('sp2', 'sparkle', .66, .65, .1, 0),
        it('eye', 'eye', .45, .7, .31, -5),
        it('stamp', 'text', .78, .755, .036, 8, { t: `№ 01 · ${be}`, f: 'stamp', c: 'r' }),
        it('cherry', 'cherry', .17, .79, .22, 8),
        it('vinyl', 'vinyl', .47, .89, .26, 0),
        it('moon', 'moon', .83, .885, .22, 12),
        it('heart', 'heart', .14, .95, .19, -14)
      ]
    };
  }

  /* ---------- วาด HTML ---------- */
  const CLUSTER = /.[\u0E31\u0E33-\u0E3A\u0E47-\u0E4E]*/gsu;   // แยกตัวอักษร โดยเก็บสระบน/ล่าง วรรณยุกต์ไว้กับพยัญชนะ
  function textHTML(it) {
    const col = colorOf(it.c);
    if (it.f === 'cutout') {
      let n = 0;
      const lines = it.t.split('\n').map(line => (line.match(CLUSTER) || []).map(ch => ch === ' '
        ? '<i class="sp"> </i>' : `<i data-n="${(n++) % 6}">${esc(ch)}</i>`).join(''));
      return `<span class="tx tx-cutout">${lines.join('<br>')}</span>`;
    }
    const style = (it.f === 'label' ? '' : ` style="color:${col}${it.f === 'stamp' ? `;border-color:${col}` : ''}"`);
    return `<span class="tx tx-${it.f}"${style}>${esc(it.t)}</span>`;
  }
  function itemHTML(it, i) {
    const st = `--x:${it.x};--y:${it.y};--s:${it.s};--r:${it.r}deg;z-index:${i + 1}`;
    if (it.k === 'text') return `<div class="ci txt" data-id="${esc(it.id)}" style="${st}">${textHTML(it)}</div>`;
    if (!ST.byId[it.k]) return '';
    return `<div class="ci stk" data-id="${esc(it.id)}" data-k="${esc(it.k)}" style="${st}">${ST.html(it.k)}</div>`;
  }
  const ptsOf = p => p.split(',').map(Number);
  function pathD(pts) {
    const n = pts.length / 2;
    if (n === 1) return `M${pts[0]} ${pts[1]}l.1 0`;
    let d = `M${pts[0]} ${pts[1]}`;
    for (let i = 1; i < n - 1; i++) {
      const x = pts[2 * i], y = pts[2 * i + 1];
      d += `Q${x} ${y} ${(x + pts[2 * i + 2]) / 2} ${(y + pts[2 * i + 3]) / 2}`;
    }
    return d + `L${pts[2 * n - 2]} ${pts[2 * n - 1]}`;
  }
  const strokeHTML = s => `<path d="${pathD(ptsOf(s.p))}" stroke="${colorOf(s.c)}" stroke-width="${s.w}"/>`;
  // ลดจำนวนจุดของเส้น (Ramer–Douglas–Peucker)
  function simplify(pts, eps) {
    const n = pts.length / 2;
    if (n < 3) return pts;
    const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
    const stack = [[0, n - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      const ax = pts[2 * a], ay = pts[2 * a + 1], bx = pts[2 * b], by = pts[2 * b + 1];
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
      let md = 0, mi = -1;
      for (let i = a + 1; i < b; i++) {
        const d = Math.abs(dy * pts[2 * i] - dx * pts[2 * i + 1] + bx * ay - by * ax) / len;
        if (d > md) { md = d; mi = i; }
      }
      if (md > eps && mi > 0) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
    }
    const out = [];
    for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[2 * i], pts[2 * i + 1]);
    return out;
  }

  /* ---------- หน้าจอปก ---------- */
  let api = null, scr = null, book = null, face = null, itemsEl = null, inkEl = null, selEl = null;
  let editing = false, work = null, sel = null, mode = 'select', sheet = null;
  let penColor = 'w', penSize = 12, penSeen = false, undoStack = [], editTextId = null, txtStyle = 'label', txtColor = 'k';

  const cur = () => editing ? work : (api.get() || defaultCover());
  const $ = s => scr.querySelector(s);

  function build() {
    scr = document.getElementById('cover');
    scr.innerHTML = `
      <div class="cv-stage">
        <div class="cv-wrap">
          <div class="cv-pages" aria-hidden="true"></div>
          <div class="cv-book" data-color="ink" role="button" tabindex="-1" aria-label="หน้าปกสมุด แตะเพื่อเปิด">
            <div class="cv-face">
              <div class="cv-items"></div>
              <svg class="cv-ink" viewBox="0 0 1000 ${H}" preserveAspectRatio="none" aria-hidden="true"></svg>
              <div class="cv-sel" hidden>
                <button type="button" class="cv-h del" data-h="del" aria-label="ลบชิ้นนี้">×</button>
                <button type="button" class="cv-h front" data-h="front" aria-label="ไว้บนสุด">⤒</button>
                <button type="button" class="cv-h edit" data-h="edit" aria-label="แก้ข้อความ">✎</button>
                <span class="cv-h rs" data-h="rs" aria-label="ลากเพื่อหมุนและย่อขยาย">↻</span>
              </div>
            </div>
            <div class="cv-band" aria-hidden="true"></div>
            <div class="cv-ribbon" aria-hidden="true"></div>
          </div>
        </div>
      </div>
      <div class="cv-bar cv-view">
        <button type="button" class="btn primary cv-open">เปิดสมุด <span aria-hidden="true">→</span></button>
        <button type="button" class="btn cv-deco">✎ ตกแต่งปก</button>
      </div>
      <div class="cv-bar cv-edit" hidden>
        <button type="button" class="btn cv-undo" disabled>↶ ย้อน</button>
        <button type="button" class="btn cv-tool" data-sheet="stickers">สติกเกอร์</button>
        <button type="button" class="btn cv-tool" data-sheet="text">ข้อความ</button>
        <button type="button" class="btn cv-tool" data-sheet="draw">วาด</button>
        <button type="button" class="btn cv-tool" data-sheet="color">สีปก</button>
        <button type="button" class="btn primary cv-done">เสร็จ</button>
      </div>
      <div class="cv-sheet" data-sheet="stickers" hidden>
        <div class="cv-cats" role="tablist" aria-label="หมวดสติกเกอร์">${CATS.map(c => `<button type="button" class="cv-chip cv-cat" role="tab" data-cat="${c.id}" aria-selected="false">${esc(c.name)} <small>${ST.list.filter(s => s.cat === c.id).length}</small></button>`).join('')}</div>
        <div class="cv-stickers" role="tabpanel"></div>
        <p class="cv-tip">แตะสติกเกอร์เพื่อติดบนปก · ลากเพื่อย้าย · ใช้ปุ่ม ↻ หรือสองนิ้วเพื่อหมุนและย่อขยาย</p>
      </div>
      <div class="cv-sheet" data-sheet="text" hidden>
        <label class="sr-only" for="cv-t">ข้อความบนปก</label>
        <textarea id="cv-t" class="cv-t" rows="2" maxlength="160" placeholder="พิมพ์ข้อความ เช่น ชื่อ ปี หรือคำคม"></textarea>
        <div class="cv-row" role="radiogroup" aria-label="แบบตัวอักษร">${TEXT_STYLES.map(t => `<button type="button" class="cv-chip cv-ts" role="radio" data-ts="${t.id}">${t.name}</button>`).join('')}</div>
        <div class="cv-row cv-tcolors" role="radiogroup" aria-label="สีข้อความ">${Object.keys(COLORS).map(c => `<button type="button" class="cv-sw cv-tc" role="radio" data-c="${c}" aria-label="${COLOR_NAMES[c]}" style="--c:${COLORS[c]}"></button>`).join('')}</div>
        <div class="cv-row"><button type="button" class="btn primary cv-t-ok">ติดลงปก</button><button type="button" class="btn cv-t-cancel">ยกเลิก</button></div>
      </div>
      <div class="cv-sheet" data-sheet="draw" hidden>
        <div class="cv-row" role="radiogroup" aria-label="สีปากกา">${Object.keys(COLORS).map(c => `<button type="button" class="cv-sw cv-pc" role="radio" data-c="${c}" aria-label="${COLOR_NAMES[c]}" style="--c:${COLORS[c]}"></button>`).join('')}</div>
        <div class="cv-row">
          ${PEN_SIZES.map(p => `<button type="button" class="cv-chip cv-ps" data-w="${p.w}" aria-label="เส้น${p.name}"><i style="--w:${Math.round(p.w / 2.4) + 2}px"></i>${p.name}</button>`).join('')}
          <button type="button" class="cv-chip cv-eraser" aria-pressed="false">ยางลบ</button>
          <button type="button" class="cv-chip cv-clear" data-label="ล้างลายเส้น">ล้างลายเส้น</button>
        </div>
        <p class="cv-tip">วาดบนปกด้วยนิ้ว เมาส์ หรือ Apple Pencil (ใช้ปากกาแล้ว ฝ่ามือที่วางบนจอจะไม่ถูกวาด)</p>
      </div>
      <div class="cv-sheet" data-sheet="color" hidden>
        <div class="cv-ccs" role="radiogroup" aria-label="สีปก">
          <p class="cv-tip">สีพื้น</p>
          <div class="cv-row">${COVER_COLORS.map(c => `<button type="button" class="cv-cc" role="radio" data-cc="${c.id}"><i data-color="${c.id}"></i>${c.name}</button>`).join('')}</div>
          <p class="cv-tip">ธีมสี (ชุดเดียวกับธีมของแอป)</p>
          <div class="cv-row">${THEMES.map(t => { const id = 'th-' + (t.id || 'classic'); return `<button type="button" class="cv-cc" role="radio" data-cc="${id}"><i data-color="${id}" style="${coverVars(id)}"></i>${esc(t.name)}</button>`; }).join('')}</div>
        </div>
      </div>`;
    book = $('.cv-book'); face = $('.cv-face'); itemsEl = $('.cv-items'); inkEl = $('.cv-ink'); selEl = $('.cv-sel');
    bind();
  }

  function render() {
    const c = cur();
    book.dataset.color = c.color;
    book.style.cssText = coverVars(c.color);
    itemsEl.innerHTML = c.items.map(itemHTML).join('');
    inkEl.innerHTML = c.ink.map(strokeHTML).join('');
    placeSel();
  }

  /* ---------- เปิด / ปิด ---------- */
  function show(opt = {}) {
    if (!scr) return;
    scr.classList.remove('opening');
    scr.hidden = false;
    document.documentElement.classList.add('cover-on');
    if (opt.edit) startEdit(); else { stopEdit(true); render(); }
    requestAnimationFrame(() => { const b = opt.edit ? $('.cv-done') : $('.cv-open'); if (b) b.focus({ preventScroll: true }); });
  }
  function hide() {
    if (!scr) return;
    scr.hidden = true;
    scr.classList.remove('opening');
    document.documentElement.classList.remove('cover-on');
  }
  function open() {
    if (editing) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { hide(); api.onOpen(); return; }
    scr.classList.add('opening');
    setTimeout(() => { hide(); api.onOpen(); }, 720);
  }

  /* ---------- โหมดตกแต่ง ---------- */
  function startEdit() {
    work = clone(api.get() || defaultCover());
    editing = true; undoStack = []; mode = 'select'; sel = null;
    scr.classList.add('editing');
    $('.cv-view').hidden = true; $('.cv-edit').hidden = false;
    updUndo(); render();
  }
  function stopEdit(silent) {
    if (!editing) { scr && scr.classList.remove('editing'); return; }
    editing = false; sel = null; mode = 'select'; openSheet(null);
    scr.classList.remove('editing', 'drawing');
    $('.cv-view').hidden = false; $('.cv-edit').hidden = true;
    work = null;
    if (!silent) { render(); $('.cv-open').focus({ preventScroll: true }); }
  }
  function commit() { api.set(clone(work)); }
  function pushUndo() { undoStack.push(JSON.stringify(work)); if (undoStack.length > 50) undoStack.shift(); updUndo(); }
  function updUndo() { const b = $('.cv-undo'); if (b) b.disabled = !undoStack.length; }
  function undo() {
    if (!undoStack.length) return;
    work = JSON.parse(undoStack.pop());
    if (sel && !work.items.some(i => i.id === sel)) sel = null;
    commit(); updUndo(); render();
  }

  function openSheet(name) {
    sheet = sheet === name ? null : name;
    scr.querySelectorAll('.cv-sheet').forEach(s => { s.hidden = s.dataset.sheet !== sheet; });
    scr.querySelectorAll('.cv-tool').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sheet === sheet)));
    setMode(sheet === 'draw' ? (mode === 'erase' ? 'erase' : 'draw') : 'select');
    scr.classList.toggle('sheet-open', !!sheet);
    if (sheet === 'text' && !editTextId) fillText(null);
    if (sheet !== 'text') editTextId = null;
    if (sheet === 'draw') syncDrawUI();
    if (sheet === 'stickers') renderTray(trayCat);
    if (sheet === 'color') scr.querySelectorAll('.cv-cc').forEach(b => b.setAttribute('aria-checked', String(b.dataset.cc === work.color)));
    requestAnimationFrame(placeSel);
  }
  // ถาดสติกเกอร์: แสดงทีละหมวด
  function renderTray(cat) {
    trayCat = cat;
    const list = cat === 'all' ? ST.list : ST.list.filter(s => s.cat === cat);
    $('.cv-stickers').innerHTML = list.map(s => `<button type="button" class="cv-st" data-k="${s.id}" aria-label="${esc(s.name)}" title="${esc(s.name)}">${ST.html(s.id)}</button>`).join('');
    $('.cv-stickers').scrollTop = 0;
    scr.querySelectorAll('.cv-cat').forEach(b => b.setAttribute('aria-selected', String(b.dataset.cat === cat)));
    const on = scr.querySelector('.cv-cat[aria-selected="true"]');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function setMode(m) {
    mode = m;
    scr.classList.toggle('drawing', m === 'draw' || m === 'erase');
    if (m !== 'select') select(null);
  }
  function syncDrawUI() {
    scr.querySelectorAll('.cv-pc').forEach(b => b.setAttribute('aria-checked', String(b.dataset.c === penColor)));
    scr.querySelectorAll('.cv-ps').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.w === penSize && mode === 'draw')));
    $('.cv-eraser').setAttribute('aria-pressed', String(mode === 'erase'));
  }

  /* ---------- เลือก / ย้าย / หมุน / ย่อขยาย ---------- */
  const itemOf = id => work && work.items.find(i => i.id === id);
  const elOf = id => itemsEl.querySelector(`.ci[data-id="${CSS.escape(id)}"]`);
  function select(id) {
    sel = id;
    itemsEl.querySelectorAll('.ci.sel').forEach(e => e.classList.remove('sel'));
    if (id) { const e = elOf(id); if (e) e.classList.add('sel'); }
    placeSel();
  }
  function placeSel() {
    if (!selEl) return;
    const it = editing && sel && itemOf(sel), el = it && elOf(sel);
    if (!el) { selEl.hidden = true; return; }
    selEl.hidden = false;
    selEl.classList.toggle('is-text', it.k === 'text');
    selEl.style.cssText = `--x:${it.x};--y:${it.y};--r:${it.r}deg;width:${el.offsetWidth + 14}px;height:${el.offsetHeight + 14}px`;
  }
  function applyItem(it) {
    const el = elOf(it.id);
    if (el) { el.style.setProperty('--x', it.x); el.style.setProperty('--y', it.y); el.style.setProperty('--s', it.s); el.style.setProperty('--r', it.r + 'deg'); }
    placeSel();
  }
  function bringFront(id) {
    const i = work.items.findIndex(x => x.id === id);
    if (i < 0 || i === work.items.length - 1) return;
    pushUndo();
    work.items.push(work.items.splice(i, 1)[0]);
    commit(); render(); select(id);
  }
  function removeItem(id) {
    const i = work.items.findIndex(x => x.id === id);
    if (i < 0) return;
    pushUndo();
    work.items.splice(i, 1);
    sel = null; commit(); render();
  }
  function addSticker(k) {
    pushUndo();
    const it = { id: rid(), k, x: r4(.5 + (Math.random() - .5) * .3), y: r4(.45 + (Math.random() - .5) * .3), s: sizeOf(k), r: Math.round((Math.random() - .5) * 24) };
    work.items.push(it);
    commit(); render(); select(it.id);
  }

  const pts = new Map();
  let g = null;   // ท่าทางที่กำลังทำ
  const rect = () => face.getBoundingClientRect();
  function startGesture(type, it, e) {
    const rc = rect();
    g = { type, id: it.id, x0: it.x, y0: it.y, s0: it.s, r0: it.r, moved: false, rc };
    if (type === 'drag') { g.px = e.clientX; g.py = e.clientY; }
    if (type === 'rs') {
      g.cx = rc.left + it.x * rc.width; g.cy = rc.top + it.y * rc.height;
      g.d0 = Math.hypot(e.clientX - g.cx, e.clientY - g.cy) || 1;
      g.a0 = Math.atan2(e.clientY - g.cy, e.clientX - g.cx);
    }
    if (type === 'pinch') {
      const [a, b] = [...pts.values()];
      g.d0 = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      g.a0 = Math.atan2(b.y - a.y, b.x - a.x);
      g.mx = (a.x + b.x) / 2; g.my = (a.y + b.y) / 2;
    }
  }
  function moveGesture() {
    const it = itemOf(g.id);
    if (!it) return;
    if (!g.moved) { g.moved = true; pushUndo(); }
    const rc = g.rc;
    if (g.type === 'drag') {
      const p = pts.values().next().value;
      it.x = r4(Math.min(1.1, Math.max(-.1, g.x0 + (p.x - g.px) / rc.width)));
      it.y = r4(Math.min(1.1, Math.max(-.1, g.y0 + (p.y - g.py) / rc.height)));
    } else if (g.type === 'rs') {
      const p = pts.values().next().value;
      const d = Math.hypot(p.x - g.cx, p.y - g.cy), a = Math.atan2(p.y - g.cy, p.x - g.cx);
      it.s = r4(Math.min(it.k === 'text' ? .3 : 1.4, Math.max(.02, g.s0 * d / g.d0)));
      it.r = Math.round((g.r0 + (a - g.a0) * 180 / Math.PI) * 10) / 10;
    } else if (g.type === 'pinch' && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(b.x - a.x, b.y - a.y), an = Math.atan2(b.y - a.y, b.x - a.x);
      it.s = r4(Math.min(it.k === 'text' ? .3 : 1.4, Math.max(.02, g.s0 * d / g.d0)));
      it.r = Math.round((g.r0 + (an - g.a0) * 180 / Math.PI) * 10) / 10;
      it.x = r4(Math.min(1.1, Math.max(-.1, g.x0 + ((a.x + b.x) / 2 - g.mx) / rc.width)));
      it.y = r4(Math.min(1.1, Math.max(-.1, g.y0 + ((a.y + b.y) / 2 - g.my) / rc.height)));
    }
    applyItem(it);
  }

  /* ---------- วาดเส้น / ยางลบ ---------- */
  let stroke = null, erasing = false, erased = false;
  function toUnits(e) {
    const rc = rect();
    return { x: Math.round((e.clientX - rc.left) / rc.width * 1000), y: Math.round((e.clientY - rc.top) / rc.height * H) };
  }
  function drawDown(e) {
    if (e.pointerType === 'pen') penSeen = true;
    else if (e.pointerType === 'touch' && penSeen) return;   // กันฝ่ามือขณะใช้ปากกา
    e.preventDefault();
    try { face.setPointerCapture(e.pointerId); } catch (err) { /* ไม่เป็นไร */ }
    const p = toUnits(e);
    if (mode === 'erase') { erasing = true; erased = false; eraseAt(p); return; }
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('stroke', colorOf(penColor)); el.setAttribute('stroke-width', penSize);
    inkEl.appendChild(el);
    stroke = { id: e.pointerId, pts: [p.x, p.y], el };
    el.setAttribute('d', pathD(stroke.pts));
  }
  function drawMove(e) {
    if (erasing) { (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => eraseAt(toUnits(ev))); return; }
    if (!stroke || e.pointerId !== stroke.id) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) {
      const p = toUnits(ev), n = stroke.pts.length;
      if (Math.hypot(p.x - stroke.pts[n - 2], p.y - stroke.pts[n - 1]) >= 2.5) stroke.pts.push(p.x, p.y);
    }
    stroke.el.setAttribute('d', pathD(stroke.pts));
  }
  function drawUp(e) {
    if (erasing) { erasing = false; if (erased) { commit(); } return; }
    if (!stroke || e.pointerId !== stroke.id) return;
    const ptsS = simplify(stroke.pts, 1.6);
    pushUndo();
    work.ink.push({ c: penColor, w: penSize, p: ptsS.join(',') });
    stroke = null;
    commit(); render();
  }
  function eraseAt(p) {
    const keep = work.ink.filter(s => {
      const a = ptsOf(s.p), lim = 16 + s.w / 2;
      for (let i = 0; i < a.length; i += 2) if (Math.hypot(a[i] - p.x, a[i + 1] - p.y) <= lim) return false;
      return true;
    });
    if (keep.length === work.ink.length) return;
    if (!erased) { pushUndo(); erased = true; }
    work.ink = keep;
    inkEl.innerHTML = work.ink.map(strokeHTML).join('');
  }

  /* ---------- ข้อความ ---------- */
  function fillText(it) {
    editTextId = it ? it.id : null;
    $('#cv-t').value = it ? it.t : '';
    txtStyle = it ? it.f : (txtStyle || 'label');
    txtColor = it ? it.c : (isDarkCover(work.color) ? 'w' : 'k');
    $('.cv-t-ok').textContent = it ? 'บันทึกข้อความ' : 'ติดลงปก';
    syncTextUI();
  }
  function syncTextUI() {
    scr.querySelectorAll('.cv-ts').forEach(b => b.setAttribute('aria-checked', String(b.dataset.ts === txtStyle)));
    scr.querySelectorAll('.cv-tc').forEach(b => b.setAttribute('aria-checked', String(b.dataset.c === txtColor)));
    $('.cv-tcolors').classList.toggle('dim', txtStyle === 'label' || txtStyle === 'cutout');
  }
  function saveText() {
    const t = $('#cv-t').value.replace(/\s+$/, '').slice(0, 160);
    if (!t.trim()) { $('#cv-t').focus(); return; }
    pushUndo();
    let it = editTextId && itemOf(editTextId);
    if (it) { it.t = t; if (it.f !== txtStyle) it.s = TS[txtStyle].size; it.f = txtStyle; it.c = txtColor; }
    else {
      it = { id: rid(), k: 'text', x: .5, y: r4(.4 + Math.random() * .2), s: TS[txtStyle].size, r: Math.round((Math.random() - .5) * 10), t, f: txtStyle, c: txtColor };
      work.items.push(it);
    }
    commit(); render(); select(it.id);
    editTextId = null; openSheet(null);
  }

  /* ---------- Event ---------- */
  function bind() {
    $('.cv-open').addEventListener('click', open);
    $('.cv-deco').addEventListener('click', startEdit);
    $('.cv-done').addEventListener('click', () => stopEdit(false));
    $('.cv-undo').addEventListener('click', undo);
    book.addEventListener('click', e => { if (!editing && !e.target.closest('.cv-h')) open(); });
    scr.querySelectorAll('.cv-tool').forEach(b => b.addEventListener('click', () => openSheet(b.dataset.sheet)));
    $('.cv-stickers').addEventListener('click', e => { const b = e.target.closest('.cv-st'); if (b) addSticker(b.dataset.k); });
    $('.cv-cats').addEventListener('click', e => { const b = e.target.closest('.cv-cat'); if (b) renderTray(b.dataset.cat); });
    $('.cv-ccs').addEventListener('click', e => {
      const b = e.target.closest('.cv-cc');
      if (!b || work.color === b.dataset.cc) return;
      pushUndo(); work.color = b.dataset.cc; commit(); render();
      scr.querySelectorAll('.cv-cc').forEach(x => x.setAttribute('aria-checked', String(x === b)));
    });
    // ข้อความ
    scr.querySelectorAll('.cv-ts').forEach(b => b.addEventListener('click', () => { txtStyle = b.dataset.ts; syncTextUI(); }));
    scr.querySelectorAll('.cv-tc').forEach(b => b.addEventListener('click', () => { txtColor = b.dataset.c; syncTextUI(); }));
    $('.cv-t-ok').addEventListener('click', saveText);
    $('.cv-t-cancel').addEventListener('click', () => { editTextId = null; openSheet(null); });
    $('#cv-t').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); saveText(); } });
    // วาด
    scr.querySelectorAll('.cv-pc').forEach(b => b.addEventListener('click', () => { penColor = b.dataset.c; setMode('draw'); syncDrawUI(); }));
    scr.querySelectorAll('.cv-ps').forEach(b => b.addEventListener('click', () => { penSize = +b.dataset.w; setMode('draw'); syncDrawUI(); }));
    $('.cv-eraser').addEventListener('click', () => { setMode(mode === 'erase' ? 'draw' : 'erase'); syncDrawUI(); });
    const clr = $('.cv-clear');
    clr.addEventListener('click', () => {
      if (!work.ink.length) { api.toast('ยังไม่มีลายเส้นบนปก'); return; }
      if (clr.classList.contains('armed')) {
        clearTimeout(clr._t); clr.classList.remove('armed'); clr.textContent = clr.dataset.label;
        pushUndo(); work.ink = []; commit(); render();
      } else {
        clr.classList.add('armed'); clr.textContent = 'แตะอีกครั้งเพื่อล้าง';
        clr._t = setTimeout(() => { clr.classList.remove('armed'); clr.textContent = clr.dataset.label; }, 3500);
      }
    });

    // ลาก / หมุน / ย่อขยาย / วาด บนปก
    face.addEventListener('pointerdown', e => {
      if (!editing) return;
      if (mode !== 'select') { drawDown(e); return; }
      const h = e.target.closest('.cv-h');
      if (h) {
        e.preventDefault(); e.stopPropagation();
        const it = itemOf(sel);
        if (!it) return;
        if (h.dataset.h === 'del') removeItem(sel);
        else if (h.dataset.h === 'front') bringFront(sel);
        else if (h.dataset.h === 'edit' && it.k === 'text') { sheet = null; fillText(it); openSheet('text'); editTextId = it.id; $('#cv-t').focus(); }
        else if (h.dataset.h === 'rs') {
          pts.clear(); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
          try { face.setPointerCapture(e.pointerId); } catch (err) { /* ไม่เป็นไร */ }
          startGesture('rs', it, e);
        }
        return;
      }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { face.setPointerCapture(e.pointerId); } catch (err) { /* ไม่เป็นไร */ }
      if (pts.size === 2 && sel) { const it = itemOf(sel); if (it) startGesture('pinch', it, e); return; }
      if (pts.size > 2) return;
      const el = e.target.closest('.ci');
      if (!el) { select(null); g = null; return; }
      e.preventDefault();
      select(el.dataset.id);
      startGesture('drag', itemOf(el.dataset.id), e);
    });
    face.addEventListener('pointermove', e => {
      if (!editing) return;
      if (mode !== 'select') { drawMove(e); return; }
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (g) moveGesture();
    });
    const up = e => {
      if (!editing) return;
      if (mode !== 'select') { drawUp(e); return; }
      pts.delete(e.pointerId);
      if (g && g.type === 'pinch' && pts.size === 1) {     // เหลือนิ้วเดียว → ลากต่อ
        const it = itemOf(g.id), moved = g.moved, p = pts.values().next().value;
        startGesture('drag', it, { clientX: p.x, clientY: p.y });
        g.moved = moved; if (moved) commit();
        return;
      }
      if (!pts.size && g) { if (g.moved) commit(); g = null; }
    };
    face.addEventListener('pointerup', up);
    face.addEventListener('pointercancel', up);
    face.addEventListener('dblclick', e => {
      const el = editing && mode === 'select' && e.target.closest('.ci.txt');
      if (!el) return;
      const it = itemOf(el.dataset.id);
      if (it) { fillText(it); sheet = null; openSheet('text'); editTextId = it.id; }
    });

    document.addEventListener('keydown', e => {
      if (scr.hidden || document.querySelector('dialog[open]')) return;
      const inField = /^(TEXTAREA|INPUT)$/.test(e.target.tagName);
      if (!editing) {
        if ((e.key === 'Enter' || e.key === ' ') && (e.target === book || e.target === document.body)) { e.preventDefault(); open(); }
        if (e.key === 'Escape') { e.preventDefault(); open(); }
        return;
      }
      if (inField) return;
      if (e.key === 'Escape') { e.preventDefault(); if (sheet) openSheet(null); else if (sel) select(null); else stopEdit(false); return; }
      const it = sel && itemOf(sel);
      if (!it) { if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undo(); } return; }
      const step = e.shiftKey ? .05 : .01;
      const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (mv) { e.preventDefault(); pushUndo(); it.x = r4(it.x + mv[0]); it.y = r4(it.y + mv[1]); applyItem(it); commit(); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeItem(sel); return; }
      if (e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); pushUndo(); it.s = r4(Math.max(.02, it.s * (e.key === '-' ? .9 : 1.1))); applyItem(it); commit(); return; }
      if (e.key === 'r' || e.key === 'R') { e.preventDefault(); pushUndo(); it.r += e.shiftKey ? -15 : 15; applyItem(it); commit(); }
    });
    window.addEventListener('resize', () => { if (!scr.hidden) placeSel(); });
  }

  window.NWLCover = {
    normalize, defaultCover, COVER_COLORS,
    mount(a) { api = a; THEMES = Array.isArray(a.themes) ? a.themes : []; build(); },
    show, hide, open,
    isOpen: () => !!scr && !scr.hidden,
    isEditing: () => editing,
    refresh() { if (scr && !scr.hidden && !editing) render(); }
  };
})();
