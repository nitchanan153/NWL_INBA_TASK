/* NWL Task · Mind Map และแผนผังงาน
 * - จัดหมวดงานอัตโนมัติจาก "คำค้น" ของแต่ละหมวด (ผู้ใช้แก้ได้ในหน้าต่าง "จัดการหมวด")
 * - งานที่ยกไปทำต่อหลายวัน (ลิงก์ ทำต่อ / ลง Task) นับเป็นงานเดียว สถานะ = สถานะล่าสุด
 * - งานชื่อซ้ำในหมวดย่อยเดียวกัน (เช่น ประชุมประจำสัปดาห์) รวมเป็นรายการเดียว พร้อมจำนวนครั้ง
 * ไฟล์นี้ไม่มีข้อมูลงานหรือชื่อโปรเจกต์ฝังอยู่ หมวดของผู้ใช้เก็บใน LocalStorage พร้อมข้อมูลงาน
 */
(function (global) {
  'use strict';

  const PALETTE = ['#2E7D32', '#00838F', '#1565C0', '#6A1B9A', '#AD1457', '#E65100', '#C62828', '#5D4037', '#37474F', '#827717', '#00695C', '#4527A0'];
  const UNCAT_COLOR = '#8A979D';
  const UNCAT_NAME = 'ยังไม่จัดหมวด';

  // หมวดตั้งต้น (ใช้ได้กับงานทั่วไป) — ผู้ใช้แทนที่ด้วยหมวดของตัวเองได้ที่ "จัดการหมวด"
  const DEFAULT_CATS = [
    '# ประชุม & ประสานงาน',
    'ประชุมทีม: meeting, ประชุม, conference',
    'ประสานงาน: brief, discussion, คุยกับ, ทำนัด',
    '# อบรม & สัมมนา',
    'อบรม & สัมมนา: อบรม, orientation, training, workshop, สัมมนา, ประชุมวิชาการ',
    '# ทุนวิจัย & Proposal',
    'เขียนขอทุน: proposal, ขอทุน',
    'หาแหล่งทุน: ทุนวิจัย, หาทุน, grant',
    '# ศึกษาข้อมูล',
    'อ่าน & หาข้อมูล: อ่าน, หาข้อมูล, literature, review',
    'สรุป & นำเสนอ: สรุป, slide, ppt, นำเสนอ, present',
    '# เอกสาร & จัดซื้อ',
    'TOR / PR / จัดซื้อ: tor, pr, จัดซื้อ, qt, quotation',
    'งบประมาณ & เบิกจ่าย: งบ, budget, เบิก',
    '# สิทธิบัตร & IP',
    'สิทธิบัตร: patent, สิทธิบัตร, claim, ip',
    '# กิจกรรม & อื่นๆ',
    'กิจกรรมองค์กร: party, กีฬาสี, กิจกรรม',
    'อื่นๆ: kpi, ติดตั้ง'
  ].join('\n');

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const isAscii = s => /^[\x20-\x7e]+$/.test(s);
  const isWordChar = c => !!c && /[a-z0-9]/.test(c);

  /* ---------- อ่านรายการหมวด ----------
   * # หมวดหลัก | คำค้น, คำค้น         (คำค้นของหมวดหลักไม่บังคับ)
   * หมวดย่อย | คำค้น, คำ1+คำ2         (+ = ต้องมีทุกคำ · ใช้ : แทน | ได้ถ้าชื่อหมวดไม่มี :)
   * บรรทัดว่าง และบรรทัดที่ขึ้นต้นด้วย // ข้ามไป
   */
  function parseKws(s) {
    return String(s || '').split(/[,،]/).map(k => k.trim()).filter(Boolean).map(k => {
      const parts = k.split('+').map(norm).filter(Boolean);
      return { parts, score: parts.reduce((n, p) => n + p.length, 0) };
    }).filter(k => k.parts.length);
  }
  function parseCats(text) {
    const branches = [];
    let cur = null;
    const names = new Set();
    String(text || '').split('\n').forEach(raw => {
      const line = raw.trim();
      if (!line || line.startsWith('//')) return;
      const isBranch = line.startsWith('#');
      const body = isBranch ? line.replace(/^#+\s*/, '') : line.replace(/^[-•*]\s*/, '');
      // ตัวคั่นชื่อกับคำค้น: ใช้ | ก่อน (ชื่อหมวดจึงมี : ได้) ถ้าไม่มี | จึงใช้ : ตัวแรก
      const bar = body.indexOf('|');
      const i = bar >= 0 ? bar : body.indexOf(':');
      let name = (i >= 0 ? body.slice(0, i) : body).trim();
      const kws = parseKws(i >= 0 ? body.slice(i + 1) : '');
      if (!name) return;
      if (isBranch) {
        let n = name, k = 2;
        while (names.has(n)) n = `${name} (${k++})`;
        names.add(n);
        cur = { name: n, kws, subs: [], color: PALETTE[branches.length % PALETTE.length] };
        branches.push(cur);
      } else {
        if (!cur) { cur = { name: 'ทั่วไป', kws: [], subs: [], color: PALETTE[branches.length % PALETTE.length] }; branches.push(cur); names.add('ทั่วไป'); }
        let n = name, k = 2;
        while (cur.subs.some(s => s.name === n)) n = `${name} (${k++})`;
        cur.subs.push({ name: n, kws });
      }
    });
    branches.forEach(b => {
      if (!b.subs.length) b.subs.push({ name: 'ทั่วไป', kws: [] });
      b.subs.forEach(s => { s.key = `${b.name} › ${s.name}`; s.branch = b; });
    });
    const byKey = new Map();
    branches.forEach(b => b.subs.forEach(s => byKey.set(s.key, s)));
    return { branches, byKey, nSubs: byKey.size };
  }

  // หาคำในข้อความ: คำภาษาอังกฤษ/ตัวเลขต้องตรงทั้งคำ (เช่น "pr" ไม่ตรงกับ "probiotic") ส่วนคำไทยหาแบบมีอยู่ในข้อความ
  function has(t, p) {
    if (!isAscii(p)) return t.includes(p);
    let i = t.indexOf(p);
    while (i >= 0) {
      if (!isWordChar(t[i - 1]) && !isWordChar(t[i + p.length])) return true;
      i = t.indexOf(p, i + 1);
    }
    return false;
  }
  const bestKw = (t, kws) => kws.reduce((m, k) => (k.score > m && k.parts.every(p => has(t, p))) ? k.score : m, 0);

  // หมวดหลัก = คำค้นที่ตรงและยาวที่สุด (ทั้งของหมวดหลักและหมวดย่อย) → หมวดย่อย = คำค้นที่ตรงยาวที่สุดในหมวดนั้น หรือหมวดย่อยแรก
  function classify(text, cats) {
    const t = norm(text);
    if (!t) return null;
    let best = null, bestScore = 0;
    cats.branches.forEach(b => {
      const subScores = b.subs.map(s => bestKw(t, s.kws));
      const sc = Math.max(bestKw(t, b.kws), ...subScores);
      if (sc > bestScore) { bestScore = sc; best = { b, subScores }; }
    });
    if (!best) return null;
    let si = 0, ss = 0;
    best.subScores.forEach((v, i) => { if (v > ss) { ss = v; si = i; } });
    return best.b.subs[si];
  }

  /* ---------- รวบรวมงานจากข้อมูล ---------- */
  // ไล่ย้อนลิงก์ "ต่อจาก" เพื่อหาต้นทางของสาย (Task แรก หรืองานมอบหมาย)
  function rootOf(state, it) {
    if (it.kind === 'assign') return { key: `a:${it.iso}:${it.a.id}`, text: it.a.t };
    let iso = it.iso, row = it.row, cur = it.t, n = 0;
    while (cur.from && n++ < 120) {
      const f = cur.from;
      if (f.kind === 'assign') {
        const a = state.days[f.date] && state.days[f.date].assigns.find(x => x.id === f.id);
        if (a && a.to && a.to.date === iso && a.to.row === row) return { key: `a:${f.date}:${f.id}`, text: a.t };
        break;
      }
      const prev = state.days[f.date] && state.days[f.date].tasks[f.row];
      if (!prev || !prev.t.trim() || !prev.to || prev.to.date !== iso || prev.to.row !== row) break;
      iso = f.date; row = f.row; cur = prev;
    }
    return { key: `t:${iso}:${row}`, text: cur.t };
  }
  const mergeKey = s => norm(s).replace(/[()[\]{}:;,.!?"'“”‘’>\-–—/\\|*•]+/g, ' ').split(' ').filter(Boolean).sort().join(' ');
  function makeLabel(text) {
    const lines = String(text).split('\n').map(l => l.trim()).filter(Boolean);
    let l = lines[0] || '';
    if (l.replace(/[^\p{L}\p{N}]/gu, '').length < 12 && lines[1]) l = `${l.replace(/[\s:>]+$/, '')} · ${lines[1]}`;
    return l.length > 96 ? l.slice(0, 94).trimEnd() + '…' : l;
  }
  const statusOf = it => it.kind === 'task' ? (it.t.s || '') : (it.a.done ? '✓' : 'assign');

  /* opts: { range: {from,to} | null, catMap: {ข้อความต้นทาง: key หมวดย่อย}, query } */
  function buildModel(state, cats, opts = {}) {
    const range = opts.range || null, catMap = opts.catMap || {}, q = norm(opts.query || '');
    // 1) ทุกงานที่มีข้อความ (Task + งานมอบหมาย) ในช่วงที่เลือก
    const items = [];
    Object.keys(state.days).sort().forEach(iso => {
      if (range && (iso < range.from || iso > range.to)) return;
      const day = state.days[iso];
      day.tasks.forEach((t, row) => { if (t.t && t.t.trim()) items.push({ kind: 'task', iso, row, t }); });
      day.assigns.forEach(a => { if (a.t && a.t.trim()) items.push({ kind: 'assign', iso, a }); });
    });
    // 2) รวมสายงานที่ยกต่อกัน
    const chains = new Map();
    items.forEach(it => {
      const r = rootOf(state, it);
      if (!chains.has(r.key)) chains.set(r.key, { rootText: r.text, items: [] });
      chains.get(r.key).items.push(it);
    });
    // 3) จัดหมวด แล้วรวมงานชื่อเดียวกันในหมวดย่อยเดียวกัน
    const nodes = new Map();
    chains.forEach(ch => {
      ch.items.sort((x, y) => x.iso.localeCompare(y.iso) || (x.kind === 'assign' ? -1 : 0) - (y.kind === 'assign' ? -1 : 0) || (x.row || 0) - (y.row || 0));
      const latest = ch.items[ch.items.length - 1];
      const latestText = latest.kind === 'task' ? latest.t.t : latest.a.t;
      const texts = [];
      ch.items.slice().reverse().forEach(it => { const t = (it.kind === 'task' ? it.t.t : it.a.t).trim(); if (!texts.includes(t)) texts.push(t); });
      const okey = norm(ch.rootText);
      let sub = catMap[okey] ? cats.byKey.get(catMap[okey]) : null;
      const manual = !!sub;
      if (!sub) for (const t of texts) { sub = classify(t, cats); if (sub) break; }
      const label = makeLabel(latestText);
      const nk = `${sub ? sub.key : '∅'}|${mergeKey(label)}`;
      let node = nodes.get(nk);
      if (!node) {
        node = { label, texts: [], n: 0, sub, manual: false, okeys: new Set(), first: latest.iso, last: null, status: '' };
        nodes.set(nk, node);
      }
      node.n += ch.items.length;
      node.manual = node.manual || manual;
      node.okeys.add(okey);
      texts.forEach(t => { if (!node.texts.includes(t)) node.texts.push(t); });
      if (ch.items[0].iso < node.first) node.first = ch.items[0].iso;
      if (!node.last || latest.iso >= node.last.iso) {
        node.last = latest.kind === 'task' ? { iso: latest.iso, row: latest.row } : { iso: latest.iso, assign: latest.a.id };
        node.status = statusOf(latest);
        node.label = label;
      }
    });
    // 4) จัดเข้าโครง หมวดหลัก → หมวดย่อย → งาน
    let list = [...nodes.values()];
    if (q) list = list.filter(nd => nd.texts.some(t => norm(t).includes(q)) || (nd.sub && norm(nd.sub.key).includes(q)));
    list.sort((a, b) => a.first.localeCompare(b.first) || a.label.localeCompare(b.label, 'th'));
    const branches = cats.branches.map(b => ({
      name: b.name, color: b.color,
      subs: b.subs.map(s => ({ name: s.name, key: s.key, nodes: list.filter(nd => nd.sub === s) }))
    }));
    const un = list.filter(nd => !nd.sub);
    if (un.length) branches.push({ name: UNCAT_NAME, color: UNCAT_COLOR, uncat: true, subs: [{ name: 'ยังไม่ตรงคำค้นใด', key: '', nodes: un }] });
    branches.forEach(b => {
      b.n = b.subs.reduce((n, s) => n + s.nodes.length, 0);
      b.done = b.subs.reduce((n, s) => n + s.nodes.filter(nd => nd.status === '✓').length, 0);
    });
    const shown = branches.filter(b => b.n > 0);
    shown.forEach(b => { b.subs = b.subs.filter(s => s.nodes.length); });
    const flat = [];
    shown.forEach(b => b.subs.forEach(s => s.nodes.forEach(nd => { nd.idx = flat.length; flat.push(nd); })));
    return {
      branches: shown, nodes: flat,
      total: flat.length, entries: flat.reduce((n, nd) => n + nd.n, 0),
      uncat: un.length, nBranches: shown.filter(b => !b.uncat).length
    };
  }

  /* ---------- Mind Map ---------- */
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  // ข้อความในวงเล็บไม่ตัดบรรทัดกลางคำ เช่น "INBA-11 (ร่วมกับ สวทช.และ CU)"
  const keepParens = s => esc(s).replace(/\([^)]*\)/g, m => `<span class="nw">${m}</span>`);
  function layoutMode(width) { return width >= 1120 ? 'two' : (width >= 660 ? 'one' : 'stack'); }

  function renderMindMap(el, model, opts = {}) {
    if (!model.total) {
      el.innerHTML = `<p class="mm-empty">${esc(opts.emptyText || 'ยังไม่มีงานในช่วงนี้')}</p>`;
      el.dataset.mode = '';
      return;
    }
    const mode = layoutMode(el.clientWidth || 1200);
    el.dataset.mode = mode;
    const block = (b, bi, side) => {
      const subs = b.subs.map((s, si) => `<button type="button" class="mm-sub" data-b="${bi}" data-s="${si}" title="ดูรายการงานในหมวด ${esc(s.name)}">
          <span class="mm-sn">${esc(s.name)}</span><b>${s.nodes.length}</b></button>`).join('');
      const node = `<button type="button" class="mm-br${b.uncat ? ' uncat' : ''}" data-b="${bi}" title="ดูรายการงานในหมวด ${esc(b.name)}">
          <span class="mm-bn">${keepParens(b.name)}</span>
          <span class="mm-bs">${b.n} งาน · เสร็จ ${pct(b.done, b.n)}%</span>
          <span class="mm-bar" aria-hidden="true"><i style="width:${pct(b.done, b.n)}%"></i></span></button>`;
      return `<div class="mm-blk ${side}" style="--c:${b.color}">${side === 'L' ? `<div class="mm-subs">${subs}</div>${node}` : `${node}<div class="mm-subs">${subs}</div>`}</div>`;
    };
    const center = `<div class="mm-center"><b>${esc(opts.title || 'NWL Task')}</b><span>${esc(opts.subtitle || '')}</span><span>${model.total} งาน · ${model.nBranches} หมวด</span></div>`;
    let html;
    if (mode === 'two') {
      // แบ่งซ้าย/ขวาให้ความสูงพอ ๆ กัน: ขวาเรียงบนลงล่าง ซ้ายเรียงล่างขึ้นบน (อ่านวนตามเข็มนาฬิกา)
      const rows = b => Math.max(1.4, b.subs.length);
      const total = model.branches.reduce((n, b) => n + rows(b), 0);
      const right = [], left = [];
      let acc = 0;
      model.branches.forEach((b, i) => {
        if (acc < total / 2 || !right.length) { right.push(i); acc += rows(b); } else left.push(i);
      });
      html = `<div class="mm-col">${left.reverse().map(i => block(model.branches[i], i, 'L')).join('')}</div>${center}
        <div class="mm-col">${right.map(i => block(model.branches[i], i, 'R')).join('')}</div>`;
    } else {
      html = `${center}<div class="mm-col">${model.branches.map((b, i) => block(b, i, 'R')).join('')}</div>`;
    }
    el.innerHTML = `<div class="mm-stage ${mode}">${html}<svg class="mm-links" aria-hidden="true"></svg></div>`;
    drawLinks(el);
  }

  // เส้นเชื่อม: คำนวณจากตำแหน่งจริงของกล่องบนหน้าจอ (ใช้ได้ทุกขนาดจอ)
  function drawLinks(el) {
    const stage = el.querySelector('.mm-stage');
    const svg = stage && stage.querySelector('.mm-links');
    if (!svg) return;
    const S = stage.getBoundingClientRect();
    svg.setAttribute('width', stage.scrollWidth);
    svg.setAttribute('height', stage.scrollHeight);
    const box = n => { const r = n.getBoundingClientRect(); return { l: r.left - S.left, r: r.right - S.left, t: r.top - S.top, b: r.bottom - S.top, cx: (r.left + r.right) / 2 - S.left, cy: (r.top + r.bottom) / 2 - S.top }; };
    const curve = (a, z) => {
      if (z.l >= a.r - 1) { const x1 = a.r, x2 = z.l, m = (x1 + x2) / 2; return `M${x1},${a.cy} C${m},${a.cy} ${m},${z.cy} ${x2},${z.cy}`; }
      if (z.r <= a.l + 1) { const x1 = a.l, x2 = z.r, m = (x1 + x2) / 2; return `M${x1},${a.cy} C${m},${a.cy} ${m},${z.cy} ${x2},${z.cy}`; }
      const x = Math.min(a.l + 18, a.cx); // อยู่ด้านล่าง: ลากลงแล้วเลี้ยวขวา
      return `M${x},${a.b} C${x},${z.cy} ${x},${z.cy} ${z.l},${z.cy}`;
    };
    let paths = '';
    const trunk = [];
    const c = stage.querySelector('.mm-center');
    const cb = c && box(c);
    stage.querySelectorAll('.mm-blk').forEach(blk => {
      const col = getComputedStyle(blk).getPropertyValue('--c').trim() || '#888';
      const br = blk.querySelector('.mm-br'), bb = box(br);
      if (cb) {
        let from = cb;
        if (bb.l < cb.r - 1 && bb.r > cb.l + 1) from = { ...cb, l: cb.l + 10 }; // กล่องอยู่ใต้ศูนย์กลาง (จอแคบ): ลากเส้นลงจากขอบซ้าย
        trunk.push({ d: curve(from, bb), col, dist: Math.abs(bb.cy - cb.cy) + Math.abs(bb.cx - cb.cx) });
      }
      blk.querySelectorAll('.mm-sub').forEach(s => {
        paths += `<path d="${curve(bb, box(s))}" stroke="${col}" stroke-width="1.6" fill="none" opacity=".85"/>`;
      });
    });
    // เส้นยาววาดก่อน เส้นสั้นทับทีหลัง → ช่วงที่เส้นซ้อนกันเป็นสีของหมวดที่อยู่ใกล้ที่สุด
    trunk.sort((a, b) => b.dist - a.dist).forEach(t => {
      paths += `<path d="${t.d}" stroke="${t.col}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    });
    svg.innerHTML = paths;
  }

  /* ---------- แผนผังงาน ---------- */
  const ST = {
    '✓': { k: 'done', t: '✓ เสร็จแล้ว' }, '◐': { k: 'wip', t: '◐ กำลังทำ' }, '✗': { k: 'fail', t: '✗ ไม่เสร็จ' },
    '⊘': { k: 'cancel', t: '⊘ ยกเลิก' }, assign: { k: 'assign', t: '☐ งานมอบหมาย' }, '': { k: 'none', t: '– ไม่ระบุ' }
  };
  function renderTree(el, model, opts = {}) {
    if (!model.total) { el.innerHTML = `<p class="mm-empty">${esc(opts.emptyText || 'ยังไม่มีงานในช่วงนี้')}</p>`; return; }
    const fmt = opts.fmtDate || (s => s);
    el.innerHTML = model.branches.map((b, bi) => `
      <section class="tr-branch${b.uncat ? ' uncat' : ''}" id="tr-b-${bi}" style="--c:${b.color}">
        <header class="tr-bhead">
          <h3>${esc(b.name)}</h3>
          <span class="tr-meta">${b.n} งาน · เสร็จ ${b.done}</span>
          <span class="meter" aria-hidden="true"><i style="width:${pct(b.done, b.n)}%"></i></span><b class="mono">${pct(b.done, b.n)}%</b>
        </header>
        ${b.uncat ? '<p class="tr-hint">งานเหล่านี้ยังไม่ตรงคำค้นของหมวดใด — กด "ย้ายหมวด" ทีละงาน หรือเพิ่มคำค้นที่ปุ่ม "จัดการหมวด"</p>' : ''}
        ${b.subs.map((s, si) => `
        <div class="tr-sub" id="tr-s-${bi}-${si}">
          <h4>${esc(s.name)} <span>${s.nodes.length}</span></h4>
          <ul>${s.nodes.map(nd => {
            const st = ST[nd.status] || ST[''];
            const full = nd.texts.join('\n\n— — —\n\n');
            const go = nd.last.row != null ? `data-row="${nd.last.row}"` : `data-assign="${esc(nd.last.assign)}"`;
            return `<li class="tr-item" data-node="${nd.idx}">
              <span class="chip st" data-k="${st.k}">${st.t}</span>
              <span class="tr-label" title="${esc(full)}">${esc(nd.label)}</span>
              <span class="tr-tags">${nd.n > 1 ? `<span class="tr-n" title="บันทึก ${nd.n} ครั้ง (รวมวันที่ยกไปทำต่อ)">×${nd.n}</span>` : ''}${nd.manual ? '<span class="tr-man" title="ย้ายหมวดเอง">จัดเอง</span>' : ''}
              <button type="button" class="lk jump" data-go="${nd.last.iso}" ${go}>ล่าสุด ${esc(fmt(nd.last.iso))}</button>
              <span class="tr-movebox"><button type="button" class="lk tool tr-move" data-node="${nd.idx}">ย้ายหมวด</button></span></span>
            </li>`;
          }).join('')}</ul>
        </div>`).join('')}
      </section>`).join('');
  }
  // ดร็อปดาวน์ย้ายหมวด (สร้างเมื่อกดเท่านั้น)
  function catSelectHTML(cats, node) {
    const cur = node.manual && node.sub ? node.sub.key : '';
    let h = `<select class="tr-sel field" data-node="${node.idx}" aria-label="ย้ายหมวด"><option value=""${cur ? '' : ' selected'}>อัตโนมัติ (ตามคำค้น)</option>`;
    cats.branches.forEach(b => {
      h += `<optgroup label="${esc(b.name)}">` + b.subs.map(s => `<option value="${esc(s.key)}"${s.key === cur ? ' selected' : ''}>${esc(s.name)}</option>`).join('') + '</optgroup>';
    });
    return h + '</select>';
  }

  global.NWLMM = { DEFAULT_CATS, parseCats, classify, buildModel, renderMindMap, drawLinks, renderTree, catSelectHTML, layoutMode, norm };
})(typeof window !== 'undefined' ? window : globalThis);
