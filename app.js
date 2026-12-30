/* NWL Task · บันทึกงานรายวัน
 * แอปหน้าเดียว (ไม่มี build step) — ข้อมูลทั้งหมดเก็บใน LocalStorage ของเบราว์เซอร์ผู้ใช้
 * ไม่มีข้อมูลงานฝังอยู่ในไฟล์นี้ เพื่อให้ขึ้นเว็บสาธารณะ (เช่น Vercel) ได้อย่างปลอดภัย
 */
(function () {
  'use strict';

  /* =========================================================
   * 1–2) ค่าคงที่
   * ========================================================= */
  const STORE_KEY = 'nwl-task-tracker:v3';
  const OLD_KEYS = ['nwl-task-tracker:v2', 'nwl-task-tracker:v1'];
  const DATA_VERSION = 3;
  const N_TASKS = 5;

  // สถานะงาน — เลือกแยกในแต่ละช่อง Task
  const STATUSES = [
    { sym: '✓', label: 'เสร็จแล้ว',        k: 'done' },
    { sym: '◐', label: 'กำลังทำ / ทำต่อ',  k: 'wip' },
    { sym: '✗', label: 'ไม่เสร็จ',          k: 'fail' },
    { sym: '⊘', label: 'ยกเลิก',            k: 'cancel' }
  ];
  // การมาทำงาน — เลือกทั้งวัน หรือแยกช่วงเช้า / บ่าย (แถวบนสุดของตาราง) แยกจากสถานะงาน
  const ATTENDS = [
    { k: 'office', sym: '●', label: 'มาทำงาน (ออฟฟิศ)', short: 'ออฟฟิศ' },
    { k: 'out',    sym: '↗', label: 'ปฏิบัติงานนอกสถานที่', short: 'นอกสถานที่' },
    { k: 'wfa',    sym: '⌂', label: 'WFA',              short: 'WFA' },
    { k: 'leave',  sym: '○', label: 'ลา',               short: 'ลา' },
    { k: 'off',    sym: '–', label: 'ไม่มีงาน',          short: 'ไม่มีงาน' }
  ];
  const ATTEND_OF = Object.fromEntries(ATTENDS.map(a => [a.k, a]));
  const HALF = '__half';                                   // ตัวเลือก "แยกเช้า / บ่าย" ในดร็อปดาวน์
  const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  // ธีมสีพาสเทล 9 ชุด + คลาสสิก — ค่าสีของแต่ละธีมอยู่ใน themes.css
  const THEMES = [
    { id: '', name: 'คลาสสิก', colors: ["#2447A6", "#9DB7E8", "#86B79E"] },
    { id: 'rose', name: 'ชมพูฟ้า', colors: ["#E3969F", "#A0C3D9", "#699091"] },
    { id: 'sakura', name: 'ซากุระ', colors: ["#EDBFBF", "#F2E8CB", "#B4D9E2"] },
    { id: 'fuchsia', name: 'บานเย็น', colors: ["#C05191", "#AE78AB", "#E3E6DF"] },
    { id: 'periwink', name: 'ฟ้าครีม', colors: ["#A0B1D8", "#E6E6DB", "#DC7783"] },
    { id: 'peach', name: 'ม่วงพีช', colors: ["#BD9DC4", "#DFA4B4", "#E2C3B1"] },
    { id: 'lemon', name: 'เลมอนหมอก', colors: ["#E8E9C7", "#B2C0C9", "#E08B92"] },
    { id: 'pop', name: 'ป๊อปสดใส', colors: ["#005FAA", "#D54B8D", "#EDB886"] },
    { id: 'lavender', name: 'ลาเวนเดอร์', colors: ["#DFE6E9", "#CF82AD", "#7B7FB8"] },
    { id: 'lime', name: 'มะนาวม่วง', colors: ["#E4E594", "#C3B4D1", "#E190A2"] }
  ];
  const THEME_IDS = new Set(THEMES.map(t => t.id));
  const normPrefs = p => ({
    palette: p && typeof p.palette === 'string' && THEME_IDS.has(p.palette) ? p.palette : '',
    flowers: !(p && p.flowers === false),
    cover: !(p && p.cover === false)          // เปิดเว็บแล้วแสดงหน้าปกสมุดก่อน
  });
  const KEY_OF = Object.fromEntries(STATUSES.map(s => [s.sym, s.k]));
  const OPEN = new Set(['◐', '✗']);   // สถานะที่ถือว่ายังต้องทำต่อ
  const TH_MONTHS = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  const TH_MON_S = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  const EN_MON_S = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const TH_DOW = ['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'];
  const TH_DOW_FULL = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];

  const $ = (s, r = document) => r.querySelector(s);
  const grid = $('#grid');
  const wrap = $('#grid-wrap');

  /* =========================================================
   * 3) ตัวช่วยเรื่องวันที่ (เวลาท้องถิ่น ไม่เพี้ยนตาม timezone)
   * ========================================================= */
  const pad = n => String(n).padStart(2, '0');
  const toISO = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const isISO = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };
  const dowOf = s => { const { y, m, d } = parseISO(s); return new Date(y, m - 1, d).getDay(); };
  const addDays = (s, n) => { const { y, m, d } = parseISO(s); const t = new Date(y, m - 1, d + n); return toISO(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
  const daysBetween = (a, b) => { const A = parseISO(a), B = parseISO(b); return Math.round((Date.UTC(B.y, B.m - 1, B.d) - Date.UTC(A.y, A.m - 1, A.d)) / 864e5); };
  const todayISO = () => { const t = new Date(); return toISO(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
  const fmtShort = s => { const { m, d } = parseISO(s); return `${d} ${TH_MON_S[m - 1]}`; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const uid = () => 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const holidaySet = () => new Set(state.holidays.map(h => h.date));
  function isWorkday(iso, hol = holidaySet()) { const w = dowOf(iso); return w !== 0 && w !== 6 && !hol.has(iso); }
  function nextWorkday(iso) { const hol = holidaySet(); let d = addDays(iso, 1); while (!isWorkday(d, hol)) d = addDays(d, 1); return d; }
  function workdayOnOrAfter(iso) { const hol = holidaySet(); let d = iso; while (!isWorkday(d, hol)) d = addDays(d, 1); return d; }
  // วันปลายทางเวลา "ทำต่อ": วันทำงานถัดไปของวันต้นทาง แต่ไม่ย้อนไปก่อนวันนี้
  function carryTarget(srcIso) {
    const t = nextWorkday(srcIso), today = todayISO();
    return t < today ? workdayOnOrAfter(today) : t;
  }
  // วันปลายทางเวลา "ดึงมาวันนี้" จากแผงงานค้าง
  function pullTarget(srcIso) {
    const t = workdayOnOrAfter(todayISO());
    return srcIso >= t ? nextWorkday(srcIso) : t;
  }

  // คอลัมน์ของเดือน: ข้ามเสาร์-อาทิตย์และวันหยุด (ตรรกะเดียวกับ WORKDAY ใน Excel)
  function monthColumns(y, m) {
    const hol = new Map(state.holidays.map(h => [h.date, h.name]));
    const last = new Date(y, m, 0).getDate();
    const cols = [], skippedInMonth = [];
    let pendingSkip = [];
    for (let d = 1; d <= last; d++) {
      const iso = toISO(y, m, d);
      const w = new Date(y, m - 1, d).getDay();
      if (w === 0 || w === 6) continue;
      if (hol.has(iso)) { const h = { iso, d, name: hol.get(iso) }; pendingSkip.push(h); skippedInMonth.push(h); continue; }
      cols.push({ iso, d, w, skippedBefore: pendingSkip });
      pendingSkip = [];
    }
    return { cols, skippedInMonth };
  }

  /* =========================================================
   * 4) State, การแปลงข้อมูลเวอร์ชันเก่า และ LocalStorage
   *    day = { attend, tasks:[{s,t,from?,to?}×5], assigns:[{id,t,done,due?,to?}], remark }
   *    attend = การมาทำงานทั้งวัน ('' | office | out | wfa | leave | off) — ถ้ามี pm คือช่วงเช้า
   *    pm     = การมาทำงานช่วงบ่าย (มีเฉพาะวันที่แยกเช้า / บ่าย เช่น ลาครึ่งวัน)
   *    out    = เวลารับรองการปฏิบัติงานนอกสถานที่ { from: 'HH:MM', to: 'HH:MM', place } (มีเมื่อเลือก ↗ นอกสถานที่)
   *    from   = ที่มาของ Task (ยกมาจาก Task อื่น หรือมาจากงานมอบหมาย)
   *    to     = Task ปลายทางที่ถูกยกไป
   *    cats   = รายการหมวด/คำค้นของ Mind Map (ข้อความ · null = ใช้หมวดตั้งต้น)
   *    catMap = งานที่ผู้ใช้ย้ายหมวดเอง { ข้อความงานต้นทาง (ตัวเล็ก): "หมวดหลัก › หมวดย่อย" }
   *    prefs  = ธีมสีและการตกแต่ง { palette, flowers, cover } (ติดไปกับไฟล์สำรองและการซิงก์)
   *    weeks  = หน้า Weekly { วันจันทร์ของสัปดาห์: { goals:[{id,t,done}], note, meetings:[{id,date,title,note}] } }
   *    cover  = หน้าปกสมุด (ดู cover.js) · null = ใช้ปกตั้งต้น
   * ========================================================= */
  const emptyState = () => ({ days: {}, holidays: [], cats: null, catMap: {}, prefs: normPrefs(null), weeks: {}, cover: null });
  let state = emptyState();
  let view = (() => { const t = new Date(); return { y: t.getFullYear(), m: t.getMonth() + 1 }; })();
  let cols = [];

  const blankTask = () => ({ s: '', t: '' });
  const blankDay = () => ({ attend: '', tasks: Array.from({ length: N_TASKS }, blankTask), assigns: [], remark: '' });
  const isHalf = d => !!d && d.pm !== undefined;                       // วันนี้แยกเช้า / บ่าย
  const hasOut = d => !!d && (d.attend === 'out' || d.pm === 'out');   // มีช่วงที่ไปนอกสถานที่
  const outMissing = d => hasOut(d) && !(d.out && d.out.from && d.out.to);

  // เวอร์ชัน 1 มี 4 สถานะ: แยก "–" เป็น ลา/WFA/ไม่มีงาน และ "✗" เป็น ไม่เสร็จ/ยกเลิก โดยดูจากข้อความ
  function migrateStatus(s, text) {
    if (s === '–') {
      if (/\bWF[AH]\b/i.test(text)) return '⌂';
      if (/^\s*ลา/.test(text)) return '○';
      return '–';
    }
    if (s === '✗' && /ยกเลิก|ไม่ต้อง/.test(text)) return '⊘';
    return s;
  }
  // เวอร์ชัน 1 เก็บงานมอบหมายรวมในข้อความ Remark: ดึงบรรทัดใต้หัวข้อ Assignment: / การบ้าน > ออกมาเป็นรายการ
  const AS_HEAD = /^\s*(assignment|การบ้าน|งานมอบหมาย)\s*[:>]\s*(.*)$/i;
  const cleanItem = s => s.replace(/^\s*'?\s*[-•*]\s*/, '').trim();
  function splitRemark(text) {
    const lines = text.split('\n'), keep = [], items = [];
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(AS_HEAD);
      if (!m) { keep.push(lines[i]); continue; }
      if (m[2].trim()) items.push(cleanItem(m[2]));
      let j = i + 1;
      for (; j < lines.length && lines[j].trim() !== ''; j++) items.push(cleanItem(lines[j]));
      i = j - 1;
    }
    if (!items.length) return { remark: text, items };
    return { remark: keep.join('\n').replace(/^\n+|\n+$/g, ''), items: items.filter(Boolean) };
  }

  function normFrom(o) {
    if (!o || !isISO(o.date)) return undefined;
    if (o.kind === 'task' && Number.isInteger(o.row) && o.row >= 0 && o.row < N_TASKS) return { kind: 'task', date: o.date, row: o.row };
    if (o.kind === 'assign' && typeof o.id === 'string') return { kind: 'assign', date: o.date, id: o.id };
    return undefined;
  }
  const normTo = o => (o && isISO(o.date) && Number.isInteger(o.row) && o.row >= 0 && o.row < N_TASKS) ? { date: o.date, row: o.row } : undefined;

  // เวอร์ชัน 1–2 ใช้ดร็อปดาวน์เดียวกันทั้ง "สถานะงาน" และ "การมาทำงาน" จึงมักมีช่อง Task ที่พิมพ์แค่ "WFA" / "ลา"
  // เวอร์ชัน 3 ย้ายค่าเหล่านี้ไปเป็นการมาทำงานของวัน แล้วคืนช่อง Task นั้นให้ใช้กับงานจริง
  const OLD_ATTEND = { '○': 'leave', '⌂': 'wfa', '–': 'off' };
  const ATTEND_WORD = /^(WF[AH]|ลา|ไม่มีงาน|-|–)$/i;                 // ป้ายล้วน → ลบทิ้งได้
  const ATTEND_LINE = /^(WF[AHO]\b|Work\s*from|ลา)[^\n]{0,40}$/i;   // ป้ายพร้อมรายละเอียด เช่น "ลาป่วย" → ย้ายไปไว้ในโน้ต
  const pickAttend = (cur, k) => (!cur || cur === 'off') ? k : cur; // ลา/WFA สำคัญกว่า "ไม่มีงาน"

  function normDay(raw, ver) {
    const day = blankDay();
    if (!raw) return { day };
    if (ver >= 3 && ATTEND_OF[raw.attend]) day.attend = raw.attend;
    if (ver >= 3 && typeof raw.pm === 'string' && (raw.pm === '' || ATTEND_OF[raw.pm])) day.pm = raw.pm;
    if (raw.out && typeof raw.out === 'object' && hasOut(day)) {
      day.out = {
        from: TIME_RE.test(raw.out.from) ? raw.out.from : '',
        to: TIME_RE.test(raw.out.to) ? raw.out.to : '',
        place: typeof raw.out.place === 'string' ? raw.out.place : ''
      };
    }
    const removed = new Set(), notes = [];
    if (Array.isArray(raw.tasks)) raw.tasks.slice(0, N_TASKS).forEach((t, i) => {
      if (!t) return;
      const text = typeof t.t === 'string' ? t.t : '';
      let s = typeof t.s === 'string' ? t.s : '';
      if (ver < 2) s = migrateStatus(s, text);
      if (ver < 3 && OLD_ATTEND[s]) {
        const k = OLD_ATTEND[s], tx = text.trim();
        const marker = !tx || ATTEND_WORD.test(tx) || (k !== 'off' && ATTEND_LINE.test(tx));
        s = '';
        if (k !== 'off' || marker) day.attend = pickAttend(day.attend, k);
        if (marker) {                       // ช่องนี้ใช้แค่บอกการมาทำงาน → เอาออกจาก Task
          if (tx && !ATTEND_WORD.test(tx)) notes.push(tx);
          removed.add(i);
          return;
        }
      }
      const task = { s: KEY_OF[s] ? s : '', t: text };
      const from = normFrom(t.from), to = normTo(t.to);
      if (from) task.from = from;
      if (to) task.to = to;
      day.tasks[i] = task;
    });
    // เลื่อน Task ที่เหลือขึ้นมาแทนช่องที่เอาออก (จดตำแหน่งใหม่ไว้แก้ลิงก์ใน normState)
    let rowMap;
    if (removed.size) {
      rowMap = [];
      const kept = [];
      day.tasks.forEach((t, i) => { if (removed.has(i)) rowMap[i] = null; else { rowMap[i] = kept.length; kept.push(t); } });
      while (kept.length < N_TASKS) kept.push(blankTask());
      day.tasks = kept;
    }
    if (Array.isArray(raw.assigns)) day.assigns = raw.assigns
      .filter(a => a && typeof a.t === 'string')
      .map(a => {
        const o = { id: typeof a.id === 'string' ? a.id : uid(), t: a.t, done: !!a.done };
        if (isISO(a.due)) o.due = a.due;
        const to = normTo(a.to); if (to) o.to = to;
        return o;
      });
    if (typeof raw.remark === 'string') {
      if (ver < 2) {
        const sp = splitRemark(raw.remark);
        day.remark = sp.remark;
        sp.items.forEach(t => day.assigns.push({ id: uid(), t, done: false }));
      } else day.remark = raw.remark;
    }
    if (notes.length) day.remark = notes.join('\n') + (day.remark ? '\n' + day.remark : '');
    return { day, rowMap };
  }
  // แก้ลิงก์ "ทำต่อ / ที่มา" ที่ชี้ไปยังช่อง Task ซึ่งถูกเลื่อนตำแหน่งระหว่างแปลงข้อมูล
  function remapRows(days, shifted) {
    const fix = p => {
      const m = p && shifted[p.date];
      if (!m || !Number.isInteger(p.row)) return p;
      return m[p.row] == null ? undefined : { ...p, row: m[p.row] };
    };
    Object.values(days).forEach(day => {
      day.tasks.forEach(t => {
        if (t.from && t.from.kind === 'task') { const f = fix(t.from); if (f) t.from = f; else delete t.from; }
        if (t.to) { const to = fix(t.to); if (to) t.to = to; else delete t.to; }
      });
      day.assigns.forEach(a => { if (a.to) { const to = fix(a.to); if (to) a.to = to; else delete a.to; } });
    });
  }
  function normState(raw) {
    if (!raw || typeof raw !== 'object' || !raw.days || typeof raw.days !== 'object') throw new Error('รูปแบบไฟล์ไม่ถูกต้อง');
    const ver = Number(raw.version) || 1;   // ไฟล์รุ่นแรกไม่มีเลขเวอร์ชัน
    const days = {}, shifted = {};
    for (const [k, v] of Object.entries(raw.days)) {
      if (!isISO(k)) continue;
      const r = normDay(v, ver);
      days[k] = r.day;
      if (r.rowMap) shifted[k] = r.rowMap;
    }
    if (Object.keys(shifted).length) remapRows(days, shifted);
    const holidays = (Array.isArray(raw.holidays) ? raw.holidays : [])
      .filter(h => h && isISO(h.date))
      .map(h => ({ date: h.date, name: String(h.name || '') }))
      .sort((a, b) => a.date.localeCompare(b.date));
    const cats = typeof raw.cats === 'string' ? raw.cats : null;
    const catMap = {};
    if (raw.catMap && typeof raw.catMap === 'object') {
      for (const [k, v] of Object.entries(raw.catMap)) if (typeof v === 'string' && v) catMap[k] = v;
    }
    const weeks = {};
    if (raw.weeks && typeof raw.weeks === 'object') {
      for (const [k, v] of Object.entries(raw.weeks)) {
        if (!isISO(k) || dowOf(k) !== 1) continue;
        const w = normWeek(v, k);
        if (weekHasData(w)) weeks[k] = w;
      }
    }
    const cover = window.NWLCover ? window.NWLCover.normalize(raw.cover) : (raw.cover && typeof raw.cover === 'object' ? raw.cover : null);
    return { days, holidays, cats, catMap, prefs: normPrefs(raw.prefs), weeks, cover };
  }
  function normWeek(v, k) {
    const w = { goals: [], note: '', meetings: [] };
    if (!v || typeof v !== 'object') return w;
    if (Array.isArray(v.goals)) w.goals = v.goals.filter(g => g && typeof g.t === 'string')
      .map(g => ({ id: typeof g.id === 'string' ? g.id : uid(), t: g.t, done: !!g.done }));
    if (typeof v.note === 'string') w.note = v.note;
    if (Array.isArray(v.meetings)) w.meetings = v.meetings
      .filter(m => m && ((typeof m.title === 'string' && m.title.trim()) || (typeof m.note === 'string' && m.note.trim())))
      .map(m => ({
        id: typeof m.id === 'string' ? m.id : uid(),
        date: isISO(m.date) && (!k || (m.date >= k && m.date <= addDays(k, 6))) ? m.date : k,
        title: typeof m.title === 'string' ? m.title : '', note: typeof m.note === 'string' ? m.note : ''
      }));
    return w;
  }
  const weekHasData = w => !!w && (w.note !== '' || w.goals.length > 0 || (w.meetings && w.meetings.length > 0));
  const ensureDay = iso => (state.days[iso] ||= blankDay());
  const dayHasData = d => !!d && (d.attend !== '' || (isHalf(d) && d.pm !== '') || d.remark !== '' || d.assigns.length > 0 || d.tasks.some(t => t.s !== '' || t.t !== ''));
  const hasAnyData = () => Object.values(state.days).some(dayHasData);
  const findAssign = (iso, id) => state.days[iso]?.assigns.find(a => a.id === id);

  function snapshot() {
    const days = {};
    Object.keys(state.days).sort().forEach(k => { if (dayHasData(state.days[k])) days[k] = state.days[k]; });
    const snap = { app: 'NWL Task', version: DATA_VERSION, savedAt: new Date().toISOString(), days, holidays: state.holidays };
    if (typeof state.cats === 'string') snap.cats = state.cats;
    if (Object.keys(state.catMap).length) snap.catMap = state.catMap;
    snap.prefs = state.prefs;
    const weeks = {};
    Object.keys(state.weeks).sort().forEach(k => { if (weekHasData(state.weeks[k])) weeks[k] = state.weeks[k]; });
    if (Object.keys(weeks).length) snap.weeks = weeks;
    if (state.cover) snap.cover = state.cover;
    return snap;
  }

  function load() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORE_KEY);
      if (!raw) for (const k of OLD_KEYS) { raw = localStorage.getItem(k); if (raw) break; }  // ข้อมูลจากเวอร์ชันก่อน
    } catch (e) { /* storage ถูกบล็อก */ }
    if (raw) { try { state = normState(JSON.parse(raw)); saveNow(); return; } catch (e) { /* ข้อมูลเสีย → เริ่มว่าง */ } }
    state = emptyState();   // เปิดครั้งแรก → ตารางว่าง (นำเข้าไฟล์สำรองได้ที่ปุ่ม "ข้อมูล")
  }

  let saveTimer = null;
  function save() { setSaveStatus('pending'); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 400); }
  function saveNow() {
    clearTimeout(saveTimer); saveTimer = null;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(snapshot())); setSaveStatus('saved'); }
    catch (e) { setSaveStatus('error'); }
    if (typeof onLocalSaved === 'function') onLocalSaved();   // ซิงก์ข้ามเครื่อง (ถ้าเปิดไว้)
  }
  function setSaveStatus(st) {
    const box = $('#save-status'), txt = $('#save-text');
    box.dataset.state = st;
    if (st === 'pending') txt.textContent = 'กำลังบันทึก…';
    else if (st === 'error') txt.textContent = 'บันทึกไม่ได้ — เบราว์เซอร์ไม่อนุญาตให้เก็บข้อมูล';
    else { const t = new Date(); txt.textContent = `บันทึกอัตโนมัติแล้ว ${pad(t.getHours())}:${pad(t.getMinutes())}`; }
  }
  window.addEventListener('pagehide', () => { if (saveTimer) saveNow(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && saveTimer) saveNow(); });

  /* =========================================================
   * 5) ลิงก์ระหว่างงาน: ยกไปแล้วหรือยัง / หางานมอบหมายต้นทาง
   * ========================================================= */
  function taskCarried(iso, row) {
    const t = state.days[iso]?.tasks[row];
    if (!t || !t.to) return false;
    const g = state.days[t.to.date]?.tasks[t.to.row];
    return !!(g && g.from && g.from.kind === 'task' && g.from.date === iso && g.from.row === row && g.t.trim() !== '');
  }
  function assignSent(iso, a) {
    if (!a || !a.to) return false;
    const g = state.days[a.to.date]?.tasks[a.to.row];
    return !!(g && g.from && g.from.kind === 'assign' && g.from.date === iso && g.from.id === a.id && g.t.trim() !== '');
  }
  // ไล่ย้อนสาย "ต่อจาก" ไปจนเจองานมอบหมายต้นทาง (ถ้ามี)
  function rootAssign(task) {
    let cur = task, n = 0;
    while (cur && cur.from && n++ < 60) {
      const f = cur.from;
      if (f.kind === 'assign') return { iso: f.date, a: findAssign(f.date, f.id) };
      cur = state.days[f.date]?.tasks[f.row];
    }
    return null;
  }
  // หาช่อง Task ว่างช่องแรก เริ่มจากวันที่กำหนด (ถ้าเต็มทั้ง 5 ช่อง เลื่อนไปวันทำงานถัดไป)
  function placeTask(startIso, task) {
    let d = startIso;
    for (let i = 0; i < 90; i++) {
      const day = ensureDay(d);
      const row = day.tasks.findIndex(t => t.t.trim() === '' && !t.s);
      if (row >= 0) { day.tasks[row] = task; return { date: d, row }; }
      d = nextWorkday(d);
    }
    return null;
  }

  function carryTask(iso, row, start) {
    const src = state.days[iso].tasks[row];
    const pos = placeTask(start || carryTarget(iso), { s: '◐', t: src.t, from: { kind: 'task', date: iso, row } });
    if (!pos) { toast('ไม่พบช่อง Task ว่างในช่วงถัดไป'); return null; }
    src.to = pos;
    saveNow();
    return pos;
  }
  function sendAssign(iso, id, start) {
    const a = findAssign(iso, id);
    if (!a) return null;
    const pos = placeTask(start || carryTarget(iso), { s: '◐', t: a.t, from: { kind: 'assign', date: iso, id } });
    if (!pos) { toast('ไม่พบช่อง Task ว่างในช่วงถัดไป'); return null; }
    a.to = pos;
    saveNow();
    return pos;
  }
  // เปลี่ยนสถานะ Task + ติ๊กงานมอบหมายต้นทางให้อัตโนมัติเมื่อขึ้น ✓
  function setStatus(iso, row, s) {
    const t = ensureDay(iso).tasks[row];
    const old = t.s;
    t.s = s;
    if (s === '✓' || old === '✓') {
      const r = rootAssign(t);
      if (r && r.a) { r.a.done = s === '✓'; return r; }
    }
    return null;
  }

  // ต้นทางของงานที่ยกมา (Task เดิม หรือ งานมอบหมาย)
  const sourceOf = f => !f ? null : (f.kind === 'task' ? state.days[f.date]?.tasks[f.row] : findAssign(f.date, f.id));

  // ลบงานที่ยกมา (ช่องปลายทาง) แล้วคืนสถานะ "ยังไม่ได้ยก" ให้ต้นทาง
  // ถ้างานนี้ถูกยกต่อไปอีกทอด จะต่อสายจากต้นทางไปยังทอดถัดไปให้เลย
  function unlinkCopy(iso, row) {
    const day = state.days[iso], t = day && day.tasks[row];
    if (!t || !t.from) return null;
    const f = t.from, src = sourceOf(f);
    const next = taskCarried(iso, row) ? { ...t.to } : null;
    const snap = { iso, row, task: JSON.parse(JSON.stringify(t)), next, nextFrom: null };
    if (src) { if (next) src.to = { ...next }; else delete src.to; }
    if (next) {
      const n = state.days[next.date].tasks[next.row];
      snap.nextFrom = { ...n.from };
      n.from = { ...f };
    }
    day.tasks[row] = blankTask();
    saveNow();
    return snap;
  }
  function restoreCopy(snap) {
    const day = ensureDay(snap.iso), cur = day.tasks[snap.row];
    if (cur.t.trim() || cur.s) { toast('เลิกทำไม่ได้ เพราะช่องเดิมมีงานอื่นแล้ว'); return; }
    day.tasks[snap.row] = snap.task;
    const src = sourceOf(snap.task.from);
    if (src) src.to = { date: snap.iso, row: snap.row };
    if (snap.next) { const n = state.days[snap.next.date]?.tasks[snap.next.row]; if (n) n.from = snap.nextFrom; }
    saveNow();
  }
  // ย้ายงานที่ยกมาไปวันอื่น (ถ้าเลือกวันหยุด/เสาร์-อาทิตย์ จะเลื่อนไปวันทำงานถัดไป)
  function moveCopy(iso, row, wanted) {
    const day = state.days[iso], t = day && day.tasks[row];
    if (!t || !isISO(wanted)) return null;
    const target = workdayOnOrAfter(wanted);
    day.tasks[row] = blankTask();
    const pos = placeTask(target, t);
    if (!pos) { day.tasks[row] = t; toast('ไม่พบช่อง Task ว่างในช่วงนั้น'); return null; }
    const src = sourceOf(t.from);
    if (src && src.to && src.to.date === iso && src.to.row === row) src.to = { ...pos };
    if (t.to) {
      const n = state.days[t.to.date]?.tasks[t.to.row];
      if (n && n.from && n.from.kind === 'task' && n.from.date === iso && n.from.row === row) n.from = { kind: 'task', date: pos.date, row: pos.row };
    }
    saveNow();
    return { pos, shifted: target !== wanted };
  }
  // ถ้าช่องถูกลบจนว่างเอง (ไม่มีข้อความและสถานะ) ให้ตัดลิงก์ทิ้งด้วย
  function tidySlot(iso, row) {
    const t = state.days[iso]?.tasks[row];
    if (!t || t.t !== '' || t.s || (!t.from && !t.to)) return;
    const f = t.from;
    delete t.from; delete t.to;
    updateLinks(iso, row);
    if (f) updateSourceOf({ from: f });
  }

  /* =========================================================
   * 6) สรุปวันนี้: [จำนวน ✓] / [จำนวน Task ที่มีข้อความ] เสร็จ (สูตรเดียวกับ Excel)
   * ========================================================= */
  function daySummary(iso) {
    const day = state.days[iso];
    const filled = day ? day.tasks.filter(t => t.t.trim() !== '') : [];
    if (!filled.length) return { text: '-', done: 0, total: 0 };
    const done = filled.filter(t => t.s === '✓').length;
    return { text: `${done} / ${filled.length} เสร็จ`, done, total: filled.length };
  }
  function sumHTML(iso) {
    const s = daySummary(iso);
    const cls = s.total === 0 ? ' empty' : (s.done === s.total ? ' full' : '');
    const bar = s.total ? `<span class="sum-bar" aria-hidden="true"><i style="width:${Math.round(s.done / s.total * 100)}%"></i></span>` : '';
    return `<div class="sum-in"><span class="sum-text${cls}">${s.text}</span>${bar}</div>`;
  }

  /* =========================================================
   * 7) วาดตาราง
   * ========================================================= */
  function statusOptions(cur) {
    return `<option value=""${cur === '' ? ' selected' : ''}>สถานะงาน</option>` + STATUSES
      .map(s => `<option value="${s.sym}"${s.sym === cur ? ' selected' : ''}>${s.sym}  ${s.label}</option>`).join('');
  }
  function attendOptions(cur, withHalf) {
    return `<option value=""${cur === '' ? ' selected' : ''}>${withHalf ? 'ระบุการมาทำงาน' : 'ระบุ'}</option>` + ATTENDS
      .map(a => `<option value="${a.k}"${a.k === cur ? ' selected' : ''}>${a.sym}  ${a.label}</option>`).join('')
      + (withHalf ? `<option disabled>──────────</option><option value="${HALF}">◑  แยกเช้า / บ่าย (ลาครึ่งวัน ฯลฯ)</option>` : '');
  }
  // ป้ายเล็กบนหัววันที่ (หัวตารางติดบน จึงเห็นการมาทำงานตลอดแม้เลื่อนลง)
  function attendTagHTML(iso) {
    const d = state.days[iso];
    if (isHalf(d)) {
      const am = ATTEND_OF[d.attend], pm = ATTEND_OF[d.pm];
      if (am || pm) {
        const one = (lab, a) => `<i data-k="${a ? a.k : 'none'}">${lab} ${a ? `${a.sym}<span class="lbl"> ${a.short}</span>` : '–'}</i>`;
        return `<span class="att-tag half" id="ah-${iso}" title="เช้า: ${am ? am.short : 'ไม่ระบุ'} · บ่าย: ${pm ? pm.short : 'ไม่ระบุ'}">${one('ช', am)}${one('บ', pm)}</span>`;
      }
    }
    const a = ATTEND_OF[d?.attend];
    return `<span class="att-tag" id="ah-${iso}"${a ? ` data-k="${a.k}"` : ' hidden'}>${a ? `${a.sym} ${a.short}` : ''}</span>`;
  }
  // ช่องการมาทำงานของวัน: ทั้งวัน (1 ดร็อปดาวน์) หรือ เช้า / บ่าย + เวลารับรองเมื่อไปนอกสถานที่
  function attendCellHTML(iso) {
    const d = state.days[iso];
    const am = d?.attend || '';
    const sel = (slot, cur, id, label, withHalf) =>
      `<span class="sel att" data-k="${cur || 'none'}"><select class="attend" id="${id}" data-date="${iso}" data-slot="${slot}" aria-label="${label} วันที่ ${iso}">${attendOptions(cur, withHalf)}</select></span>`;
    let h;
    if (isHalf(d)) {
      h = `<div class="att-half">
        <label class="att-slot"><span class="att-slot-lab">เช้า</span>${sel('am', am, `w-${iso}`, 'การมาทำงานช่วงเช้า')}</label>
        <label class="att-slot"><span class="att-slot-lab">บ่าย</span>${sel('pm', d.pm, `wp-${iso}`, 'การมาทำงานช่วงบ่าย')}</label>
        <button type="button" class="lk tool att-full" data-date="${iso}" title="ใช้ค่าช่วงเช้าเป็นทั้งวัน">รวมเป็นทั้งวัน</button>
      </div>`;
    } else {
      h = sel('full', am, `w-${iso}`, 'การมาทำงาน', true);
    }
    if (hasOut(d)) {
      const o = d.out || {};
      const when = isHalf(d) ? (d.attend === 'out' && d.pm === 'out' ? 'ทั้งวัน' : d.attend === 'out' ? 'ช่วงเช้า' : 'ช่วงบ่าย') : 'ทั้งวัน';
      h += `<div class="att-out" data-k="out">
        <div class="att-out-head">↗ เวลานอกสถานที่ <span>(${when})</span><span class="att-warn" id="aw-${iso}"${outMissing(d) ? '' : ' hidden'}>ยังไม่ระบุเวลา</span></div>
        <div class="att-out-time">
          <input type="time" class="field att-in" data-date="${iso}" data-f="from" value="${esc(o.from || '')}" aria-label="เวลาออกไปนอกสถานที่ วันที่ ${iso}">
          <span aria-hidden="true">–</span>
          <input type="time" class="field att-in" data-date="${iso}" data-f="to" value="${esc(o.to || '')}" aria-label="เวลากลับ วันที่ ${iso}">
        </div>
        <input type="text" class="field att-in att-place" data-date="${iso}" data-f="place" value="${esc(o.place || '')}" placeholder="สถานที่ / ภารกิจ" aria-label="สถานที่หรือภารกิจ วันที่ ${iso}">
      </div>`;
    }
    return `<div class="att-box" id="ab-${iso}">${h}</div>`;
  }

  function linkHTML(iso, row) {
    const t = state.days[iso]?.tasks[row];
    if (!t) return '';
    let h = '';
    if (t.from && t.t.trim()) {
      const f = t.from;
      h += f.kind === 'assign'
        ? `<button type="button" class="lk jump" data-go="${f.date}" data-assign="${f.id}">↩ จากงานมอบหมาย ${fmtShort(f.date)}</button>`
        : `<button type="button" class="lk jump" data-go="${f.date}" data-row="${f.row}">↩ ต่อจาก ${fmtShort(f.date)}</button>`;
      h += `<button type="button" class="lk tool" data-move="${iso}" data-row="${row}" title="ย้ายงานนี้ไปวันอื่น">ย้ายวัน</button>`;
      h += `<button type="button" class="lk tool del" data-unlink="${iso}" data-row="${row}" title="ลบงานที่ยกมานี้ ต้นทางจะกลับเป็นงานค้าง">× ลบ</button>`;
    }
    if (taskCarried(iso, row)) {
      h += `<button type="button" class="lk jump done" data-go="${t.to.date}" data-row="${t.to.row}">↪ ยกไป ${fmtShort(t.to.date)} แล้ว</button>`;
      h += `<button type="button" class="lk tool del" data-unlink="${t.to.date}" data-row="${t.to.row}" title="ลบงานที่ยกไปวันที่ ${fmtShort(t.to.date)} แล้วกลับมาเป็นงานค้างที่นี่">เลิกยก</button>`;
    } else if (OPEN.has(t.s) && t.t.trim()) {
      h += `<button type="button" class="lk carry" data-carry="${iso}" data-row="${row}">↪ ทำต่อ ${fmtShort(carryTarget(iso))}</button>`;
    }
    return h;
  }

  function assignMetaHTML(iso, a) {
    const today = todayISO();
    let h = '';
    if (a.due) h += `<span class="due${!a.done && a.due < today ? ' late' : ''}">กำหนดส่ง ${fmtShort(a.due)}</span>`;
    if (assignSent(iso, a)) {
      h += `<button type="button" class="lk jump done" data-go="${a.to.date}" data-row="${a.to.row}">→ อยู่ใน Task ${fmtShort(a.to.date)}</button>`;
      h += `<button type="button" class="lk tool del" data-unlink="${a.to.date}" data-row="${a.to.row}" title="ลบ Task ที่ส่งไปวันที่ ${fmtShort(a.to.date)}">เลิกส่ง</button>`;
    }
    else if (!a.done) h += `<button type="button" class="lk carry as-send" data-date="${iso}" data-id="${a.id}">→ ลง Task ${fmtShort(carryTarget(iso))}</button>`;
    h += `<label class="as-duefield">ส่ง <input type="date" class="as-due" id="ad-${iso}-${a.id}" data-date="${iso}" data-id="${a.id}" value="${a.due || ''}" aria-label="กำหนดส่ง"></label>`;
    h += `<button type="button" class="lk as-del" data-date="${iso}" data-id="${a.id}" aria-label="ลบงานมอบหมายนี้">ลบ</button>`;
    return h;
  }
  function assignHTML(iso, a) {
    return `<li class="as${a.done ? ' is-done' : ''}" data-id="${a.id}">
      <input type="checkbox" class="as-check" id="ac-${iso}-${a.id}" data-date="${iso}" data-id="${a.id}"${a.done ? ' checked' : ''} aria-label="ทำแล้ว">
      <div class="min-w-0">
        <textarea class="as-text" id="at-${iso}-${a.id}" data-date="${iso}" data-id="${a.id}" rows="1" aria-label="งานมอบหมาย วันที่ ${iso}"></textarea>
        <div class="as-meta" id="am-${iso}-${a.id}">${assignMetaHTML(iso, a)}</div>
      </div>
    </li>`;
  }
  function assignCount(iso) {
    const as = state.days[iso]?.assigns || [];
    return as.length ? `<b>${as.filter(a => a.done).length}/${as.length}</b>` : '';
  }

  function render() {
    const { y, m } = view;
    const res = monthColumns(y, m);
    cols = res.cols;
    const today = todayISO();

    $('#month-title').textContent = `${TH_MONTHS[m - 1]} ${y + 543}`;
    $('#month-sub').textContent = `${EN_MON_S[m - 1]} ${y}`;
    $('#month-pick').value = `${y}-${pad(m)}`;

    let prevW = 9;
    const colCls = cols.map((c, i) => {
      const cls = [];
      if (i > 0 && c.w <= prevW) cls.push('wk');
      if (c.iso === today) cls.push('today');
      prevW = c.w;
      return cls.join(' ');
    });

    let html = '<thead><tr><th class="corner" scope="col"><span class="eyebrow">วันที่</span></th>';
    cols.forEach((c, i) => {
      const isToday = c.iso === today;
      const skip = c.skippedBefore.length
        ? `<div class="skip" title="${esc(c.skippedBefore.map(s => `${s.iso} ${s.name}`).join(', '))}">ข้าม ${c.skippedBefore.map(s => `${s.d} ${TH_MON_S[m - 1]} ${esc(s.name)}`).join(', ')}</div>`
        : '';
      html += `<th scope="col" class="day ${colCls[i]}" data-date="${c.iso}" data-c="${i}">
        <div class="dow">${TH_DOW[c.w]}${isToday ? '<span class="today-tag">วันนี้</span>' : ''}${attendTagHTML(c.iso)}</div>
        <div class="dnum">${c.d}<span>${TH_MON_S[m - 1]}</span></div>
        <div class="diso">${c.iso}</div>${skip}</th>`;
    });
    html += '</tr></thead><tbody>';

    // แถวการมาทำงาน (1 ค่าต่อวัน) — แยกจากสถานะงานของแต่ละ Task
    html += '<tr class="attend-row"><th scope="row" class="rowlab">การมาทำงาน<small>ทั้งวัน หรือ เช้า / บ่าย</small></th>';
    cols.forEach((c, i) => {
      html += `<td class="cell ${colCls[i]}" data-c="${i}" data-label="การมาทำงาน"><div class="cell-in">${attendCellHTML(c.iso)}</div></td>`;
    });
    html += '</tr>';

    for (let r = 0; r < N_TASKS; r++) {
      html += `<tr class="task-row"><th scope="row" class="rowlab">Task ${r + 1}</th>`;
      cols.forEach((c, i) => {
        const s = state.days[c.iso]?.tasks[r]?.s || '';
        html += `<td class="cell task ${colCls[i]}" data-c="${i}" data-r="${r}" data-label="Task ${r + 1}"><div class="cell-in">
          <span class="sel" data-k="${KEY_OF[s] || 'none'}"><select class="status" id="s-${c.iso}-${r}" data-date="${c.iso}" data-row="${r}" aria-label="สถานะงาน Task ${r + 1} วันที่ ${c.iso}">${statusOptions(s)}</select></span>
          <div class="note-wrap"><textarea class="note" id="t-${c.iso}-${r}" data-date="${c.iso}" data-row="${r}" rows="2" placeholder="+ พิมพ์งาน" aria-label="Task ${r + 1} วันที่ ${c.iso}"></textarea></div>
          <div class="links" id="lk-${c.iso}-${r}">${linkHTML(c.iso, r)}</div>
        </div></td>`;
      });
      html += '</tr>';
    }

    html += '<tr class="remark-row"><th scope="row" class="rowlab">Remark/ Assignment<small>งานมอบหมาย (ติ๊กได้) และโน้ตประจำวัน</small></th>';
    cols.forEach((c, i) => {
      const as = state.days[c.iso]?.assigns || [];
      html += `<td class="cell remark ${colCls[i]}" data-c="${i}"><div class="cell-in">
        <div class="sec-label" id="ac-count-${c.iso}">งานมอบหมาย ${assignCount(c.iso)}</div>
        ${as.length ? `<ul class="assigns">${as.map(a => assignHTML(c.iso, a)).join('')}</ul>` : ''}
        <div class="as-add-row"><input type="text" class="as-add" id="aa-${c.iso}" data-date="${c.iso}" placeholder="+ เพิ่มงานมอบหมาย แล้วกด Enter" aria-label="เพิ่มงานมอบหมาย วันที่ ${c.iso}" enterkeyhint="done"><button type="button" class="as-add-btn" data-date="${c.iso}" aria-label="เพิ่มงานมอบหมาย วันที่ ${c.iso}">เพิ่ม</button></div>
        <div class="sec-label">โน้ต</div>
        <div class="note-wrap"><textarea class="note remark" id="r-${c.iso}" data-date="${c.iso}" data-field="remark" rows="3" placeholder="+ โน้ต / สรุปประชุม" aria-label="โน้ต วันที่ ${c.iso}"></textarea></div>
      </div></td>`;
    });
    html += '</tr><tr class="sum-row"><th scope="row" class="rowlab">สรุปวันนี้</th>';
    cols.forEach((c, i) => { html += `<td class="sum ${colCls[i]}" data-date="${c.iso}" data-c="${i}" data-label="สรุปวันนี้">${sumHTML(c.iso)}</td>`; });
    html += '</tr></tbody>';

    grid.innerHTML = html;

    // ใส่ข้อความผ่าน .value (รักษาบรรทัดว่าง/ช่องว่างได้ครบตามต้นฉบับ)
    grid.querySelectorAll('textarea.note').forEach(el => {
      const day = state.days[el.dataset.date];
      if (!day) return;
      el.value = el.dataset.field === 'remark' ? day.remark : day.tasks[+el.dataset.row].t;
    });
    grid.querySelectorAll('textarea.as-text').forEach(el => {
      const a = findAssign(el.dataset.date, el.dataset.id);
      if (a) el.value = a.t;
    });

    renderStats(res.skippedInMonth);
    applyMobileDay();
    autosizeAll();
    updateBadge();
    updateEmptyHint();
    if (tab === 'week') renderWeek();   // Weekly / Mind Map / แผนผังงาน อัปเดตตามข้อมูลล่าสุดเสมอ
    else if (tab !== 'grid') renderView();
  }
  // แถบแนะนำตอนยังไม่มีข้อมูลเลย (เช่น เปิดเว็บครั้งแรกบนโดเมนใหม่)
  function updateEmptyHint() { $('#empty-hint').hidden = hasAnyData(); }

  // วาดใหม่ทั้งเดือน โดยคงตำแหน่งเลื่อนและโฟกัสไว้
  function refresh(focusId) {
    const sl = wrap.scrollLeft, st = wrap.scrollTop, py = window.scrollY;
    render();
    wrap.scrollLeft = sl; wrap.scrollTop = st;
    if (isCards()) window.scrollTo(0, py);
    if (focusId) { const el = document.getElementById(focusId); if (el) el.focus({ preventScroll: true }); }
    if ($('#dlg-backlog').open) renderBacklog();
  }

  // สรุปทั้งเดือน (แถบด้านบน)
  let lastSkipped = [];
  function renderStats(skipped) {
    if (skipped) lastSkipped = skipped;
    const cnt = Object.fromEntries(STATUSES.map(s => [s.k, 0])); cnt.none = 0;
    const att = Object.fromEntries(ATTENDS.map(a => [a.k, 0]));
    let total = 0, outNoTime = 0;
    cols.forEach(c => {
      const d = state.days[c.iso];
      if (!d) return;
      if (isHalf(d)) { if (d.attend) att[d.attend] += 0.5; if (d.pm) att[d.pm] += 0.5; }   // ครึ่งวัน = 0.5 วัน
      else if (d.attend) att[d.attend]++;
      if (outMissing(d)) outNoTime++;
      d.tasks.forEach(t => { if (t.t.trim() === '') return; total++; cnt[KEY_OF[t.s] || 'none']++; });
    });
    const pct = total ? Math.round(cnt.done / total * 100) : 0;
    let html = `<span class="chip"><b>${cols.length}</b> วันทำงาน</span>`;
    lastSkipped.forEach(h => { html += `<span class="chip hol" title="${h.iso}">หยุด ${h.d} ${TH_MON_S[view.m - 1]} · ${esc(h.name)}</span>`; });
    html += `<span class="chip"><b>${total}</b> งานที่บันทึก</span>`;
    html += `<span class="chip" title="สัดส่วนงานที่ขึ้น ✓"><span class="meter" aria-hidden="true"><i style="width:${pct}%"></i></span><b>${pct}%</b></span>`;
    STATUSES.forEach(s => {
      if (s.k !== 'done' && !cnt[s.k]) return;
      html += `<span class="chip" data-k="${s.k}" title="${s.label}">${s.sym} <span class="lbl">${s.label}</span> <b>${cnt[s.k]}</b></span>`;
    });
    if (cnt.none) html += `<span class="chip" title="มีข้อความแต่ยังไม่เลือกสถานะ">ยังไม่ระบุสถานะ <b>${cnt.none}</b></span>`;
    const attHTML = ATTENDS.filter(a => att[a.k])
      .map(a => `<span class="chip" data-k="${a.k}" title="${a.label}">${a.sym} <span class="lbl">${a.short}</span> <b>${att[a.k] % 1 ? att[a.k].toFixed(1) : att[a.k]}</b> วัน</span>`).join('');
    if (attHTML) html += `<span class="stat-sep" aria-hidden="true"></span><span class="stat-lab">การมาทำงาน</span>${attHTML}`;
    if (outNoTime) html += `<span class="chip" data-k="fail" title="วันที่เลือก ↗ นอกสถานที่ แต่ยังไม่ใส่เวลาออก-กลับ">↗ ยังไม่ระบุเวลา <b>${outNoTime}</b> วัน</span>`;
    $('#month-stats').innerHTML = html;
  }

  const updateSummary = iso => { const td = grid.querySelector(`td.sum[data-date="${iso}"]`); if (td) td.innerHTML = sumHTML(iso); };
  const updateLinks = (iso, row) => { const el = document.getElementById(`lk-${iso}-${row}`); if (el) el.innerHTML = linkHTML(iso, row); };
  function updateAssignUI(iso, a) {
    const cb = document.getElementById(`ac-${iso}-${a.id}`);
    if (cb) { cb.checked = a.done; cb.closest('li').classList.toggle('is-done', a.done); }
    const meta = document.getElementById(`am-${iso}-${a.id}`);
    if (meta && !meta.contains(document.activeElement)) meta.innerHTML = assignMetaHTML(iso, a);
    const cnt = document.getElementById(`ac-count-${iso}`);
    if (cnt) cnt.innerHTML = `งานมอบหมาย ${assignCount(iso)}`;
  }
  // เมื่อ Task เปลี่ยน อัปเดตลิงก์ของต้นทางด้วย (ปุ่ม "ทำต่อ" อาจกลับมา ถ้าลบข้อความปลายทาง)
  function updateSourceOf(task) {
    const f = task && task.from;
    if (!f) return;
    if (f.kind === 'task') updateLinks(f.date, f.row);
    else { const a = findAssign(f.date, f.id); if (a) updateAssignUI(f.date, a); }
  }

  /* =========================================================
   * 8) ช่องข้อความขยายตามเนื้อหา
   * ========================================================= */
  function maxFor(el) {
    if (isCards()) return el.classList.contains('as-text') ? 320 : 900;   // มือถือ: เลื่อนทั้งหน้า แสดงข้อความเต็ม
    if (el === document.activeElement) return Math.max(260, Math.round(window.innerHeight * 0.6));
    if (el.classList.contains('as-text')) return 110;
    return el.dataset.field === 'remark' ? 180 : 132;
  }
  function autosize(el) {
    el.style.height = 'auto';
    const h = el.scrollHeight + 2, max = maxFor(el);
    el.style.height = Math.min(h, max) + 'px';
    el.classList.toggle('clipped', h > max);
  }
  function autosizeAll() {
    const els = [...grid.querySelectorAll(isCards() ? 'td.m-on textarea' : 'textarea')];
    els.forEach(el => { el.style.height = 'auto'; });
    const hs = els.map(el => el.scrollHeight + 2);
    els.forEach((el, i) => {
      const max = maxFor(el);
      el.style.height = Math.min(hs[i], max) + 'px';
      el.classList.toggle('clipped', hs[i] > max);
    });
  }

  /* =========================================================
   * 9) Event ในตาราง
   * ========================================================= */
  function afterChange(iso) { updateSummary(iso); renderStats(); updateBadge(); updateEmptyHint(); updateStripDot(iso); save(); }
  // วาดช่องการมาทำงานและป้ายหัววันที่ใหม่ (เปลี่ยนระหว่างทั้งวัน / เช้า-บ่าย หรือมี/ไม่มีเวลานอกสถานที่)
  function updateAttend(iso, focusId) {
    const box = document.getElementById(`ab-${iso}`);
    if (box) box.outerHTML = attendCellHTML(iso);
    const tag = document.getElementById(`ah-${iso}`);
    if (tag) tag.outerHTML = attendTagHTML(iso);
    if (focusId) { const f = document.getElementById(focusId); if (f) f.focus({ preventScroll: true }); }
  }
  // เวลา / สถานที่ของการปฏิบัติงานนอกสถานที่
  function setOut(el) {
    const iso = el.dataset.date, day = ensureDay(iso), f = el.dataset.f;
    day.out ||= { from: '', to: '', place: '' };
    if (f === 'place') day.out.place = el.value;
    else day.out[f] = TIME_RE.test(el.value) ? el.value : '';
    const w = document.getElementById(`aw-${iso}`);
    if (w) w.hidden = !outMissing(day);
    renderStats();
    save();
  }

  grid.addEventListener('change', e => {
    const el = e.target;
    if (el.matches('select.attend')) {
      const iso = el.dataset.date, day = ensureDay(iso), slot = el.dataset.slot, v = el.value;
      let focus = el.id;
      if (slot === 'full' && v === HALF) { day.pm = day.attend; focus = `w-${iso}`; }   // แยกเช้า / บ่าย: เริ่มจากค่าเดิมทั้งสองช่วง
      else if (slot === 'pm') day.pm = ATTEND_OF[v] ? v : '';
      else day.attend = ATTEND_OF[v] ? v : '';
      if (hasOut(day)) day.out ||= { from: '', to: '', place: '' };
      updateAttend(iso, focus);
      afterChange(iso);
    } else if (el.classList.contains('att-in')) {
      setOut(el);
    } else if (el.matches('select.status')) {
      const iso = el.dataset.date, row = +el.dataset.row;
      const r = setStatus(iso, row, el.value);
      el.parentElement.dataset.k = KEY_OF[el.value] || 'none';
      updateLinks(iso, row);
      tidySlot(iso, row);
      if (r && r.a) updateAssignUI(r.iso, r.a);
      afterChange(iso);
    } else if (el.classList.contains('as-check')) {
      const a = findAssign(el.dataset.date, el.dataset.id);
      if (!a) return;
      a.done = el.checked;
      updateAssignUI(el.dataset.date, a);
      afterChange(el.dataset.date);
    } else if (el.classList.contains('as-due')) {
      const a = findAssign(el.dataset.date, el.dataset.id);
      if (!a) return;
      if (isISO(el.value)) a.due = el.value; else delete a.due;
      const meta = document.getElementById(`am-${el.dataset.date}-${a.id}`);
      const due = meta && meta.querySelector('.due');
      const html = a.due ? `<span class="due${!a.done && a.due < todayISO() ? ' late' : ''}">กำหนดส่ง ${fmtShort(a.due)}</span>` : '';
      if (due) due.outerHTML = html || '<span hidden></span>';
      else if (meta && html) meta.insertAdjacentHTML('afterbegin', html);
      afterChange(el.dataset.date);
    }
  });

  grid.addEventListener('input', e => {
    const el = e.target;
    if (el.classList.contains('att-in')) { setOut(el); return; }
    if (isCards() && el.matches('textarea.note:not(.remark)')) markEmptySlots();
    if (el.matches('textarea.note')) {
      const iso = el.dataset.date, day = ensureDay(iso);
      if (el.dataset.field === 'remark') day.remark = el.value;
      else {
        const row = +el.dataset.row;
        day.tasks[row].t = el.value;
        updateLinks(iso, row);
        updateSourceOf(day.tasks[row]);
        tidySlot(iso, row);
      }
      autosize(el);
      afterChange(iso);
    } else if (el.matches('textarea.as-text')) {
      const a = findAssign(el.dataset.date, el.dataset.id);
      if (!a) return;
      a.t = el.value;
      autosize(el);
      save();
    }
  });

  grid.addEventListener('keydown', e => {
    const el = e.target;
    if (!el.classList.contains('as-add') || e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    addAssign(el.dataset.date);
  });
  function addAssign(iso) {
    const el = document.getElementById(`aa-${iso}`), text = el ? el.value.trim() : '';
    if (!text) { if (el) el.focus(); return; }
    ensureDay(iso).assigns.push({ id: uid(), t: text, done: false });
    saveNow();
    refresh(`aa-${iso}`);
  }
  grid.addEventListener('click', e => { const b = e.target.closest('.as-add-btn'); if (b) addAssign(b.dataset.date); });

  grid.addEventListener('focusin', e => { if (e.target.tagName === 'TEXTAREA') autosize(e.target); });
  grid.addEventListener('focusout', e => {
    const el = e.target;
    if (el.tagName !== 'TEXTAREA') return;
    setTimeout(() => { autosize(el); el.scrollTop = 0; }, 0);
    // ลบงานมอบหมายที่ข้อความว่าง
    if (el.classList.contains('as-text') && el.value.trim() === '') {
      const iso = el.dataset.date, day = state.days[iso];
      if (!day) return;
      day.assigns = day.assigns.filter(a => a.id !== el.dataset.id);
      el.closest('li').remove();
      const cnt = document.getElementById(`ac-count-${iso}`);
      if (cnt) cnt.innerHTML = `งานมอบหมาย ${assignCount(iso)}`;
      updateBadge(); saveNow();
    }
  });

  grid.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('att-full')) {
      const iso = b.dataset.date, day = ensureDay(iso);
      delete day.pm;                                   // ใช้ค่าช่วงเช้าเป็นทั้งวัน
      if (!hasOut(day)) delete day.out;
      updateAttend(iso, `w-${iso}`);
      afterChange(iso);
      return;
    }
    if (b.dataset.carry) {
      const pos = carryTask(b.dataset.carry, +b.dataset.row);
      if (pos) { refresh(); toastPlaced(`ยกไป Task ${pos.row + 1} วันที่ ${fmtShort(pos.date)} แล้ว`, pos); }
    } else if (b.classList.contains('as-send')) {
      const pos = sendAssign(b.dataset.date, b.dataset.id);
      if (pos) { refresh(); toastPlaced(`ลง Task ${pos.row + 1} วันที่ ${fmtShort(pos.date)} แล้ว`, pos); }
    } else if (b.dataset.unlink) {
      // ลบงานที่ยกมา / เลิกยก / เลิกส่ง
      const snap = unlinkCopy(b.dataset.unlink, +b.dataset.row);
      if (snap) {
        refresh();
        toast(`ลบงานที่ยกไปวันที่ ${fmtShort(snap.iso)} แล้ว`, [{ label: 'เลิกทำ', fn: () => { restoreCopy(snap); refresh(); } }]);
      }
    } else if (b.dataset.move) {
      // เปิดช่องเลือกวันที่ใหม่ในช่องนั้น
      const iso = b.dataset.move, row = +b.dataset.row;
      const slot = document.getElementById(`lk-${iso}-${row}`);
      slot.innerHTML = `<div class="move-box"><span>ย้ายไป</span>
        <input type="date" class="move-date" id="mv-${iso}-${row}" value="${iso}" aria-label="ย้ายไปวันที่">
        <button type="button" class="lk solid" data-domove="${iso}" data-row="${row}">ย้าย</button>
        <button type="button" class="lk" data-cancelmove="${iso}" data-row="${row}">ยกเลิก</button></div>`;
      const inp = document.getElementById(`mv-${iso}-${row}`);
      inp.focus();
      try { inp.showPicker && inp.showPicker(); } catch (err) { /* บางเบราว์เซอร์ไม่อนุญาต */ }
    } else if (b.dataset.domove) {
      const iso = b.dataset.domove, row = +b.dataset.row;
      const wanted = document.getElementById(`mv-${iso}-${row}`).value;
      if (!isISO(wanted)) { toast('เลือกวันที่ก่อน แล้วกด "ย้าย"'); return; }
      if (wanted === iso) { updateLinks(iso, row); return; }
      const res = moveCopy(iso, row, wanted);
      if (!res) return;
      refresh();
      const note = res.shifted ? ` (${fmtShort(wanted)} เป็นวันหยุด จึงเลื่อนไป ${fmtShort(res.pos.date)})` : '';
      toast(`ย้ายไป Task ${res.pos.row + 1} วันที่ ${fmtShort(res.pos.date)} แล้ว${note}`, [
        { label: 'ไปดู', fn: () => jumpTo(res.pos.date, { row: res.pos.row }) },
        { label: 'เลิกทำ', fn: () => { if (moveCopy(res.pos.date, res.pos.row, iso)) refresh(); } }
      ]);
    } else if (b.dataset.cancelmove) {
      updateLinks(b.dataset.cancelmove, +b.dataset.row);
    } else if (b.classList.contains('as-del')) {
      const iso = b.dataset.date, day = state.days[iso];
      const idx = day.assigns.findIndex(a => a.id === b.dataset.id);
      if (idx < 0) return;
      const [removed] = day.assigns.splice(idx, 1);
      saveNow(); refresh();
      toast('ลบงานมอบหมายแล้ว', [{ label: 'เลิกทำ', fn: () => { ensureDay(iso).assigns.splice(idx, 0, removed); saveNow(); refresh(); } }]);
    } else if (b.classList.contains('jump')) {
      jumpTo(b.dataset.go, b.dataset.row != null ? { row: +b.dataset.row } : { assign: b.dataset.assign });
    }
  });

  /* =========================================================
   * 10) เปลี่ยนเดือน / ไปวันที่ที่ต้องการ
   * ========================================================= */
  function scrollToDate(iso, center) {
    if (isCards()) {                                   // มือถือ: เปิดวันนั้นแทนการเลื่อนตาราง
      if (!cols.some(c => c.iso === iso)) return false;
      setMobileDay(iso, false);
      return true;
    }
    const th = grid.querySelector(`th.day[data-date="${iso}"]`);
    if (!th) { if (!center) wrap.scrollLeft = 0; return false; }
    const corner = grid.querySelector('th.corner').offsetWidth;
    const room = wrap.clientWidth - corner - th.offsetWidth;
    wrap.scrollLeft = Math.max(0, th.offsetLeft - corner - room * (center ? 0.5 : 0.75));
    return true;
  }
  function goMonth(y, m) {
    if (m < 1) { m = 12; y--; } else if (m > 12) { m = 1; y++; }
    view = { y, m };
    if (tab === 'week') { const t = todayISO(), p = parseISO(t); wkStart = clampWeek(mondayOf(p.y === y && p.m === m ? t : firstWeekday(y, m))); }
    render();
    wrap.scrollTop = 0;
    scrollToDate(todayISO());
  }
  // กระโดดไปยังช่องที่ระบุ แล้วกะพริบให้เห็น
  function jumpTo(iso, opt = {}) {
    const { y, m } = parseISO(iso);
    if (y !== view.y || m !== view.m) { view = { y, m }; render(); }
    if (!scrollToDate(iso, true)) { toast(`วันที่ ${fmtShort(iso)} ถูกซ่อนเพราะเป็นวันหยุด`); return; }
    let el = null;
    if (opt.row != null) el = document.getElementById(`t-${iso}-${opt.row}`);
    else if (opt.assign) el = document.getElementById(`at-${iso}-${opt.assign}`) || document.getElementById(`aa-${iso}`);
    else el = document.getElementById(`t-${iso}-0`);
    const td = el && el.closest('td');
    if (!td) return;
    if (isCards()) td.scrollIntoView({ block: 'center' });
    else {
      const headH = grid.tHead ? grid.tHead.offsetHeight : 0;
      wrap.scrollTop = Math.max(0, td.offsetTop - headH - 12);
    }
    td.classList.remove('flash'); void td.offsetWidth; td.classList.add('flash');
    setTimeout(() => td.classList.remove('flash'), 2000);
    if (!isCards()) el.focus({ preventScroll: true });   // มือถือ: ไม่เด้งคีย์บอร์ดขึ้นเอง
  }
  $('#prev-month').addEventListener('click', () => goMonth(view.y, view.m - 1));
  $('#next-month').addEventListener('click', () => goMonth(view.y, view.m + 1));
  $('#month-pick').addEventListener('change', e => {
    const v = e.target.value;
    if (/^\d{4}-\d{2}$/.test(v)) { const [y, m] = v.split('-').map(Number); goMonth(y, m); }
  });
  $('#go-today').addEventListener('click', () => { const t = new Date(); mDay = null; goMonth(t.getFullYear(), t.getMonth() + 1); });

  /* =========================================================
   * 11) แผงงานค้าง: Task ◐/✗ ที่ยังไม่ได้ยกต่อ + งานมอบหมายที่ยังไม่ติ๊ก (ถึงวันนี้)
   * ========================================================= */
  function openItems() {
    const today = todayISO();
    const tasks = [], assigns = [];
    Object.keys(state.days).sort().forEach(iso => {
      if (iso > today) return;
      const day = state.days[iso];
      day.tasks.forEach((t, row) => {
        if (OPEN.has(t.s) && t.t.trim() && !taskCarried(iso, row)) tasks.push({ iso, row, t });
      });
      day.assigns.forEach(a => {
        if (!a.done && a.t.trim() && !assignSent(iso, a)) assigns.push({ iso, a });
      });
    });
    return { tasks, assigns, total: tasks.length + assigns.length };
  }
  function updateBadge() {
    const n = openItems().total;
    const b = $('#backlog-badge');
    b.textContent = n;
    b.classList.toggle('zero', n === 0);
  }
  function ageHTML(iso) {
    const n = daysBetween(iso, todayISO());
    return `<span class="bl-age${n > 7 ? ' old' : ''}">${n === 0 ? 'วันนี้' : `ค้าง ${n} วัน`}</span>`;
  }
  function pullLabel(iso) {
    const t = pullTarget(iso);
    return t === todayISO() ? 'ดึงมาวันนี้' : `ดึงไป ${fmtShort(t)}`;
  }
  function renderBacklog() {
    const { tasks, assigns, total } = openItems();
    const today = todayISO();
    $('#bl-sub').textContent = total ? `${total} รายการที่ยังเปิดอยู่ ถึงวันที่ ${fmtShort(today)} · เรียงจากเก่าสุด` : '';
    if (!total) { $('#bl-body').innerHTML = '<p class="bl-empty">ไม่มีงานค้าง ทุกงานปิดหรือยกต่อไปแล้ว</p>'; return; }
    let h = '';
    if (assigns.length) {
      h += `<section class="bl-group"><h3>งานมอบหมายที่ยังไม่ทำ <span class="badge zero">${assigns.length}</span></h3><ul>`;
      assigns.forEach(({ iso, a }) => {
        const due = a.due ? `<span class="due${a.due < today ? ' late' : ''}">กำหนดส่ง ${fmtShort(a.due)}</span>` : '';
        h += `<li class="bl-item">
          <div class="bl-top"><span class="bl-kind" data-k="assign">☐</span><span>${fmtShort(iso)} · งานมอบหมาย</span>${ageHTML(iso)}${due}</div>
          <p class="bl-text">${esc(a.t)}</p>
          <div class="bl-actions">
            <button type="button" class="btn sm" data-act="as-done" data-date="${iso}" data-id="${a.id}">✓ ทำแล้ว</button>
            <button type="button" class="btn sm" data-act="as-pull" data-date="${iso}" data-id="${a.id}">→ ${pullLabel(iso)}</button>
            <button type="button" class="btn sm" data-act="go" data-date="${iso}" data-id="${a.id}">ไปที่วันนั้น</button>
          </div></li>`;
      });
      h += '</ul></section>';
    }
    if (tasks.length) {
      h += `<section class="bl-group"><h3>Task ที่ยังไม่เสร็จ (◐ / ✗) <span class="badge zero">${tasks.length}</span></h3>
        <p>ถ้าทำเสร็จแล้วแต่ยังไม่ได้อัปเดต กด "✓ เสร็จแล้ว" ได้เลย</p><ul>`;
      tasks.forEach(({ iso, row, t }) => {
        const st = STATUSES.find(s => s.sym === t.s);
        h += `<li class="bl-item">
          <div class="bl-top"><span class="bl-kind" data-k="${st.k}" title="${st.label}">${st.sym}</span><span>${fmtShort(iso)} · Task ${row + 1}</span>${ageHTML(iso)}</div>
          <p class="bl-text">${esc(t.t)}</p>
          <div class="bl-actions">
            <button type="button" class="btn sm" data-act="t-done" data-date="${iso}" data-row="${row}">✓ เสร็จแล้ว</button>
            <button type="button" class="btn sm" data-act="t-pull" data-date="${iso}" data-row="${row}">↪ ${pullLabel(iso)}</button>
            <button type="button" class="btn sm" data-act="t-cancel" data-date="${iso}" data-row="${row}">⊘ ยกเลิก</button>
            <button type="button" class="btn sm" data-act="go" data-date="${iso}" data-row="${row}">ไปที่วันนั้น</button>
          </div></li>`;
      });
      h += '</ul></section>';
    }
    $('#bl-body').innerHTML = h;
  }
  const dlgBl = $('#dlg-backlog');
  $('#open-backlog').addEventListener('click', () => { renderBacklog(); dlgBl.showModal(); });
  $('#bl-body').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const iso = b.dataset.date, row = b.dataset.row != null ? +b.dataset.row : null, id = b.dataset.id;
    const act = b.dataset.act;
    if (act === 'go') { dlgBl.close(); jumpTo(iso, row != null ? { row } : { assign: id }); return; }
    if (act === 'as-done') { const a = findAssign(iso, id); if (a) a.done = true; saveNow(); toast('ติ๊กงานมอบหมายแล้ว'); }
    if (act === 't-done') { setStatus(iso, row, '✓'); saveNow(); toast(`Task ${row + 1} วันที่ ${fmtShort(iso)} → ✓ เสร็จแล้ว`); }
    if (act === 't-cancel') { setStatus(iso, row, '⊘'); saveNow(); toast(`Task ${row + 1} วันที่ ${fmtShort(iso)} → ⊘ ยกเลิก`); }
    if (act === 't-pull' || act === 'as-pull') {
      const pos = act === 't-pull' ? carryTask(iso, row, pullTarget(iso)) : sendAssign(iso, id, pullTarget(iso));
      if (pos) toastPlaced(`ลง Task ${pos.row + 1} วันที่ ${fmtShort(pos.date)} แล้ว`, pos, true);
    }
    refresh();
    renderBacklog();
  });

  /* =========================================================
   * 12) จัดการวันหยุด
   * ========================================================= */
  const dlgHol = $('#dlg-holidays');
  function renderHolidays() {
    const list = $('#hol-list');
    if (!state.holidays.length) { list.innerHTML = '<li class="text-sm text-muted py-2">ยังไม่มีวันหยุดในระบบ</li>'; return; }
    list.innerHTML = state.holidays.map((h, i) => {
      const w = dowOf(h.date);
      const notes = [];
      if (dayHasData(state.days[h.date])) notes.push('มีบันทึกงานในวันนี้ — จะถูกซ่อนจนกว่าจะลบวันหยุดนี้');
      if (w === 0 || w === 6) notes.push('ตรงกับวันเสาร์-อาทิตย์อยู่แล้ว');
      return `<li class="hol-item">
        <span class="mono text-sm">${h.date} <span class="text-muted">${TH_DOW[w]}</span></span>
        <span class="text-sm">${esc(h.name) || '<span class="text-muted">(ไม่มีชื่อ)</span>'}</span>
        <button type="button" class="btn sm" data-del="${i}" aria-label="ลบวันหยุด ${h.date}">ลบ</button>
        ${notes.length ? `<span class="warn">${notes.join(' · ')}</span>` : ''}
      </li>`;
    }).join('');
  }
  $('#open-holidays').addEventListener('click', () => { renderHolidays(); dlgHol.showModal(); });
  $('#hol-list').addEventListener('click', e => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    const h = state.holidays.splice(+b.dataset.del, 1)[0];
    saveNow(); renderHolidays(); refresh();
    toast(`ลบวันหยุด ${h.date} แล้ว`);
  });
  $('#hol-form').addEventListener('submit', e => {
    e.preventDefault();
    const date = $('#hol-date').value, name = $('#hol-name').value.trim();
    if (!isISO(date)) return;
    const found = state.holidays.find(h => h.date === date);
    if (found) found.name = name; else state.holidays.push({ date, name });
    state.holidays.sort((a, b) => a.date.localeCompare(b.date));
    saveNow(); renderHolidays(); refresh();
    $('#hol-form').reset();
    toast(found ? `แก้ชื่อวันหยุด ${date} แล้ว` : `เพิ่มวันหยุด ${date} แล้ว`);
  });

  /* =========================================================
   * 13) ข้อมูล: สำรอง / นำเข้า / ล้าง
   * ========================================================= */
  const dlgData = $('#dlg-data');
  const dataMsg = t => { $('#data-msg').textContent = t; };
  $('#open-data').addEventListener('click', () => { dataMsg(''); dlgData.showModal(); });

  $('#export-file').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `NWL_Task_backup_${todayISO()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    dataMsg('เริ่มดาวน์โหลดไฟล์สำรองแล้ว (ถ้าไม่มีไฟล์ขึ้น ให้ใช้ปุ่ม "คัดลอก JSON" แล้ววางเก็บในไฟล์ข้อความ)');
  });
  $('#export-copy').addEventListener('click', () => {
    const text = JSON.stringify(snapshot(), null, 2);
    if (!navigator.clipboard) { dataMsg('เบราว์เซอร์นี้คัดลอกอัตโนมัติไม่ได้ ใช้ปุ่มดาวน์โหลดแทน'); return; }
    navigator.clipboard.writeText(text)
      .then(() => dataMsg('คัดลอกข้อมูลทั้งหมดแล้ว วางเก็บในไฟล์ .json ได้เลย'))
      .catch(() => dataMsg('คัดลอกไม่ได้ ลองใช้ปุ่มดาวน์โหลดไฟล์แทน'));
  });
  $('#import-file').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const prev = { cats: state.cats, catMap: state.catMap, prefs: state.prefs, weeks: state.weeks, cover: state.cover };
        const raw = JSON.parse(rd.result);
        state = normState(raw);
        if (!raw.prefs) state.prefs = prev.prefs;   // ไฟล์รุ่นก่อนไม่มีธีม → ใช้ธีมเดิม
        // ไฟล์สำรองรุ่นก่อนไม่มีหมวดของ Mind Map → ใช้หมวดเดิมในเบราว์เซอร์นี้ต่อ
        if (state.cats === null) state.cats = prev.cats;
        if (!Object.keys(state.catMap).length) state.catMap = prev.catMap;
        if (!raw.weeks) state.weeks = prev.weeks;     // ไฟล์รุ่นก่อนไม่มีหน้า Weekly / หน้าปก → ใช้ของเดิม
        if (!raw.cover) state.cover = prev.cover;
        saveNow(); applyPrefs(); render(); scrollToDate(todayISO()); coverRefresh();
        const msg = `นำเข้าแล้ว: ${Object.keys(state.days).length} วันที่มีบันทึก, วันหยุด ${state.holidays.length} วัน`;
        dataMsg(msg); toast(msg);
      } catch (err) { dataMsg('นำเข้าไม่ได้: ไฟล์ต้องเป็น .json ที่สำรองจากแอปนี้'); toast('นำเข้าไม่ได้: ไฟล์ต้องเป็น .json ที่สำรองจากแอปนี้'); }
      e.target.value = '';
    };
    rd.readAsText(f);
  });

  // ปุ่มที่ต้องกด 2 ครั้งเพื่อยืนยัน (แทน confirm())
  function armed(btn, action) {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('armed')) {
        clearTimeout(btn._t); btn.classList.remove('armed'); btn.textContent = btn.dataset.label;
        action();
      } else {
        btn.classList.add('armed'); btn.textContent = 'กดอีกครั้งเพื่อยืนยัน';
        btn._t = setTimeout(() => { btn.classList.remove('armed'); btn.textContent = btn.dataset.label; }, 4000);
      }
    });
  }
  armed($('#clear-all'), () => {
    state.days = {}; state.weeks = {}; saveNow(); render();
    dataMsg('ล้างบันทึกงานและหน้า Weekly ทั้งหมดแล้ว (วันหยุดและหน้าปกยังอยู่)');
  });

  // ปิด dialog เมื่อกดปุ่ม × หรือคลิกพื้นหลัง
  document.querySelectorAll('dialog').forEach(dlg => {
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  });

  // แจ้งเตือนด้านล่าง พร้อมปุ่มทางลัด (เช่น ไปดู / เลิกทำ)
  let toastT = null, toastActs = [];
  function toast(msg, actions = []) {
    const t = $('#toast'), box = $('#toast-actions');
    $('#toast-text').textContent = msg;
    toastActs = actions;
    box.innerHTML = actions.map((a, i) => `<button type="button" data-i="${i}">${esc(a.label)}</button>`).join('');
    t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, actions.length ? 6000 : 2400);
  }
  $('#toast-actions').addEventListener('click', e => {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    const a = toastActs[+b.dataset.i];
    $('#toast').hidden = true; toastActs = [];
    if (a) a.fn();
  });
  // หลังยก/ส่งงาน: มีปุ่ม "ไปดู" และ "เลิกทำ" (ลบงานที่เพิ่งวาง)
  function toastPlaced(msg, pos, fromDrawer) {
    toast(msg, [
      { label: 'ไปดู', fn: () => { if (fromDrawer) dlgBl.close(); jumpTo(pos.date, { row: pos.row }); } },
      { label: 'เลิกทำ', fn: () => { unlinkCopy(pos.date, pos.row); refresh(); } }
    ]);
  }

  // ปุ่มนำเข้าบนแถบแนะนำ (ตอนยังไม่มีข้อมูล)
  $('#hint-import').addEventListener('click', () => $('#import-file').click());

  /* =========================================================
   * 14) Web app: ติดตั้งเป็นแอป + เปิดได้แม้ออฟไลน์
   * ========================================================= */
  let installEvt = null;
  const installBtn = $('#install-app');
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; installBtn.hidden = false; });
  installBtn.addEventListener('click', async () => {
    if (!installEvt) return;
    installBtn.hidden = true;
    installEvt.prompt();
    try { await installEvt.userChoice; } catch (err) { /* ผู้ใช้ปิดหน้าต่าง */ }
    installEvt = null;
  });
  window.addEventListener('appinstalled', () => { installBtn.hidden = true; toast('ติดตั้งแอปแล้ว'); });

  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (secure && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* ใช้งานต่อได้แบบออนไลน์ */ });
  // ขอให้เบราว์เซอร์ไม่ลบ LocalStorage ของแอปนี้เองตอนพื้นที่เครื่องใกล้เต็ม
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  /* =========================================================
   * 15) มุมมอง Mind Map / แผนผังงาน (ดูโค้ดจัดหมวดใน mindmap.js)
   *     สร้างใหม่จาก state ทุกครั้งที่เปิดแท็บหรือข้อมูลเปลี่ยน จึงตรงกับตารางงานเสมอ
   * ========================================================= */
  const MM = window.NWLMM;
  const TABS = ['grid', 'week', 'mindmap', 'tree'];
  let tab = 'grid';
  const vw = { scope: 'all', q: '' };
  let lastModel = null, lastCats = null;
  const panel = $('#view-panel'), mmEl = $('#mm'), mmWrap = $('#mm-wrap'), trEl = $('#tr-wrap');
  const catsText = () => (typeof state.cats === 'string' && state.cats.trim()) ? state.cats : MM.DEFAULT_CATS;

  function setTab(t, keepHash) {
    if (!TABS.includes(t) || (!MM && t !== 'week')) t = 'grid';
    tab = t;
    document.querySelectorAll('.tabs .tab').forEach(b => {
      const on = b.dataset.tab === t;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    const isGrid = t === 'grid', isWeek = t === 'week';
    wrap.hidden = !isGrid;
    $('#day-strip').hidden = !isGrid || !isCards();
    $('#month-stats').hidden = !isGrid;
    panel.hidden = isGrid || isWeek;
    weekPanel.hidden = !isWeek;
    if (!isGrid && !isWeek) panel.setAttribute('aria-labelledby', `tab-${t}`);
    if (!keepHash) history.replaceState(null, '', isGrid ? location.pathname + location.search : `#${t}`);
    if (isGrid) autosizeAll(); else if (isWeek) renderWeek(); else renderView();
  }

  function viewRange() {
    if (vw.scope !== 'month') return null;
    return { from: toISO(view.y, view.m, 1), to: toISO(view.y, view.m, new Date(view.y, view.m, 0).getDate()) };
  }
  function scopeLabel() {
    if (vw.scope === 'month') return `${TH_MONTHS[view.m - 1]} ${view.y + 543}`;
    const ds = Object.keys(state.days).filter(k => dayHasData(state.days[k])).sort();
    if (!ds.length) return 'ทุกเดือน';
    const a = parseISO(ds[0]), b = parseISO(ds[ds.length - 1]);
    if (a.y === b.y && a.m === b.m) return `${TH_MONTHS[a.m - 1]} ${a.y + 543}`;
    return `${TH_MON_S[a.m - 1]}${a.y !== b.y ? ` ${a.y + 543}` : ''} – ${TH_MON_S[b.m - 1]} ${b.y + 543}`;
  }
  function renderView() {
    if (tab === 'grid' || tab === 'week' || !MM) return;
    lastCats = MM.parseCats(catsText());
    lastModel = MM.buildModel(state, lastCats, { range: viewRange(), catMap: state.catMap, query: vw.q });
    const m = lastModel;
    $('#vw-scope-month').textContent = `เฉพาะ ${TH_MONTHS[view.m - 1]} ${view.y + 543}`;
    const cnt = k => m.nodes.filter(nd => nd.status === k).length;
    const done = cnt('✓');
    let h = `<span class="chip"><b>${m.total}</b> งาน</span>`;
    h += `<span class="chip" title="จำนวนครั้งที่บันทึกในตาราง รวมวันที่ยกไปทำต่อ"><b>${m.entries}</b> ครั้งที่บันทึก</span>`;
    h += `<span class="chip" title="สัดส่วนงานที่สถานะล่าสุดเป็น ✓"><span class="meter" aria-hidden="true"><i style="width:${m.total ? Math.round(done / m.total * 100) : 0}%"></i></span><b>${m.total ? Math.round(done / m.total * 100) : 0}%</b></span>`;
    [['◐', 'wip', 'กำลังทำ'], ['✗', 'fail', 'ไม่เสร็จ'], ['assign', 'assign', 'งานมอบหมายรอทำ']].forEach(([s, k, l]) => {
      const n = cnt(s);
      if (n) h += `<span class="chip" data-k="${k}" title="${l}">${s === 'assign' ? '☐' : s} <span class="lbl">${l}</span> <b>${n}</b></span>`;
    });
    if (m.uncat) h += `<button type="button" class="chip uncat-chip" id="vw-uncat" title="ดูงานที่ยังไม่เข้าหมวด">ยังไม่จัดหมวด <b>${m.uncat}</b></button>`;
    $('#vw-stats').innerHTML = h;
    const empty = vw.q ? `ไม่พบงานที่มีคำว่า "${vw.q}"` : (vw.scope === 'month' ? 'ยังไม่มีงานในเดือนนี้' : 'ยังไม่มีงานที่บันทึก — พิมพ์งานในแท็บ "ตารางงาน" แล้ว Mind Map จะสร้างให้เอง');
    mmWrap.hidden = tab !== 'mindmap';
    trEl.hidden = tab !== 'tree';
    if (tab === 'mindmap') MM.renderMindMap(mmEl, m, { title: 'NWL Task', subtitle: scopeLabel(), emptyText: empty });
    else MM.renderTree(trEl, m, { fmtDate: fmtShort, emptyText: empty });
  }

  // ไปยังหมวดในแผนผังงาน แล้วกะพริบให้เห็น
  function showInTree(bi, si) {
    setTab('tree');
    const el = document.getElementById(si != null ? `tr-s-${bi}-${si}` : `tr-b-${bi}`);
    if (!el) return;
    el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    setTimeout(() => el.classList.remove('flash'), 2000);
  }

  const tabBtns = [...document.querySelectorAll('.tabs .tab')];
  tabBtns.forEach((b, i) => {
    b.addEventListener('click', () => setTab(b.dataset.tab));
    b.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabBtns[(i + (e.key === 'ArrowRight' ? 1 : tabBtns.length - 1)) % tabBtns.length];
      n.focus(); setTab(n.dataset.tab);
    });
  });
  window.addEventListener('hashchange', () => setTab(location.hash.slice(1) || 'grid', true));
  $('#vw-scope').addEventListener('change', e => { vw.scope = e.target.value; renderView(); });
  let qT = null;
  $('#vw-q').addEventListener('input', e => { clearTimeout(qT); qT = setTimeout(() => { vw.q = e.target.value.trim(); renderView(); }, 160); });
  $('#vw-stats').addEventListener('click', e => {
    if (!e.target.closest('#vw-uncat') || !lastModel) return;
    const bi = lastModel.branches.findIndex(b => b.uncat);
    if (bi >= 0) showInTree(bi);
  });

  mmEl.addEventListener('click', e => {
    const b = e.target.closest('.mm-br, .mm-sub');
    if (b) showInTree(+b.dataset.b, b.dataset.s != null ? +b.dataset.s : null);
  });
  // จอเปลี่ยนขนาด: วาดเส้นใหม่ (หรือสลับรูปแบบ 2 ฝั่ง / 1 ฝั่ง)
  if ('ResizeObserver' in window) {
    let rzT = null;
    new ResizeObserver(() => {
      if (tab !== 'mindmap') return;
      clearTimeout(rzT);
      rzT = setTimeout(() => {
        if (mmEl.dataset.mode && MM.layoutMode(mmEl.clientWidth) !== mmEl.dataset.mode) renderView();
        else MM.drawLinks(mmEl);
      }, 80);
    }).observe(mmWrap);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (tab === 'mindmap') MM.drawLinks(mmEl); });

  trEl.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('jump')) {
      const iso = b.dataset.go, opt = b.dataset.row != null ? { row: +b.dataset.row } : { assign: b.dataset.assign };
      setTab('grid');
      requestAnimationFrame(() => jumpTo(iso, opt));
    } else if (b.classList.contains('tr-move')) {
      const nd = lastModel && lastModel.nodes[+b.dataset.node];
      if (!nd) return;
      b.parentElement.innerHTML = MM.catSelectHTML(lastCats, nd);
      const sel = trEl.querySelector(`select.tr-sel[data-node="${nd.idx}"]`);
      if (sel) sel.focus();
    }
  });
  trEl.addEventListener('change', e => {
    const sel = e.target.closest('select.tr-sel');
    if (!sel || !lastModel) return;
    const nd = lastModel.nodes[+sel.dataset.node];
    if (!nd) return;
    nd.okeys.forEach(k => { if (sel.value) state.catMap[k] = sel.value; else delete state.catMap[k]; });
    saveNow();
    renderView();
    toast(sel.value ? `ย้าย "${nd.label.slice(0, 40)}" ไป ${sel.value} แล้ว` : 'กลับไปจัดหมวดตามคำค้นแล้ว');
  });

  // หน้าต่างจัดการหมวด
  const dlgCats = $('#dlg-cats'), catsBox = $('#cats-text');
  function catsPreview() {
    const c = MM.parseCats(catsBox.value);
    if (!c.branches.length) { $('#cats-info').textContent = 'ยังไม่มีหมวด — ใส่อย่างน้อย 1 บรรทัดที่ขึ้นต้นด้วย #'; return c; }
    const m = MM.buildModel(state, c, { catMap: state.catMap });
    $('#cats-info').textContent = `${c.branches.length} หมวดหลัก · ${c.nSubs} หมวดย่อย · จัดหมวดได้ ${m.total - m.uncat} จาก ${m.total} งาน` + (m.uncat ? ` (ยังไม่เข้าหมวด ${m.uncat})` : '');
    return c;
  }
  $('#open-cats').addEventListener('click', () => { catsBox.value = catsText(); catsPreview(); dlgCats.showModal(); });
  let cpT = null;
  catsBox.addEventListener('input', () => { clearTimeout(cpT); cpT = setTimeout(catsPreview, 200); });
  $('#cats-reset').addEventListener('click', () => { catsBox.value = MM.DEFAULT_CATS; catsPreview(); catsBox.focus(); });
  $('#cats-save').addEventListener('click', () => {
    const c = catsPreview();
    if (!c.branches.length) return;
    const text = catsBox.value.replace(/\s+$/, '');
    state.cats = text.trim() === MM.DEFAULT_CATS.trim() ? null : text;
    saveNow();
    dlgCats.close();
    renderView();
    toast(`บันทึกหมวดแล้ว: ${c.branches.length} หมวดหลัก · ${c.nSubs} หมวดย่อย`);
  });

  /* =========================================================
   * 15.5) มือถือ: ดูทีละวัน (แบบหน้าแพลนเนอร์)
   *       ใช้ช่องกรอกชุดเดิมของตาราง แค่แสดงเฉพาะวันที่เลือก เรียงลงแนวตั้ง
   *       เลือกวันจากแถบด้านบน หรือปัดซ้าย/ขวา · ช่อง Task ว่างแสดงแค่ช่องแรกไว้เพิ่มงาน
   * ========================================================= */
  const MQ = matchMedia('(max-width: 640px)');
  const PEN_LS = 'nwl-task-pen';
  let penOn = (() => { try { return localStorage.getItem(PEN_LS) === '1'; } catch (e) { return false; } })();
  const isCards = () => MQ.matches || penOn;            // ดูทีละวันแบบการ์ด: จอมือถือ หรือเปิดโหมดปากกา
  function syncCardsClass() {
    const r = document.documentElement;
    r.classList.toggle('cards', isCards());
    r.classList.toggle('pen', penOn);
  }
  let mDay = null;
  const strip = $('#day-strip'), stripList = $('#ds-list');
  const TH_DOW_S = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

  function applyMobileDay() {
    strip.hidden = !isCards() || !cols.length || tab !== 'grid';
    if (!isCards() || !cols.length) return;
    if (!mDay || !cols.some(c => c.iso === mDay)) {
      const today = todayISO();
      mDay = cols.some(c => c.iso === today) ? today : cols[cols[0].iso > today ? 0 : cols.length - 1].iso;
    }
    const idx = String(cols.findIndex(c => c.iso === mDay));
    grid.querySelectorAll('[data-c]').forEach(el => el.classList.toggle('m-on', el.dataset.c === idx));
    markEmptySlots();
    renderStrip();
  }
  // ช่อง Task ที่ว่างทั้งหมด → แสดงเฉพาะช่องว่างช่องแรก (ไว้พิมพ์งานเพิ่ม)
  function markEmptySlots() {
    let shown = false;
    grid.querySelectorAll('td.task.m-on').forEach(td => {
      const iso = mDay, r = +td.dataset.r, t = state.days[iso]?.tasks[r];
      const ta = td.querySelector('textarea.note');
      const empty = !(t && (t.s || t.t.trim() || t.from)) && !(ta && ta.value.trim()) && ta !== document.activeElement;
      td.classList.toggle('m-hide', empty && shown);
      if (empty) shown = true;
    });
  }
  function renderStrip() {
    const today = todayISO();
    stripList.innerHTML = cols.map(c => {
      const d = state.days[c.iso];
      const a = ATTEND_OF[d?.attend];
      const n = d ? d.tasks.filter(t => t.t.trim()).length : 0;
      const done = d ? d.tasks.filter(t => t.t.trim() && t.s === '✓').length : 0;
      return `<button type="button" class="ds-day${c.iso === today ? ' is-today' : ''}" data-iso="${c.iso}" aria-pressed="${c.iso === mDay}"
        aria-label="${TH_DOW[c.w]} ${c.d} ${TH_MON_S[view.m - 1]}${n ? ` · ${done}/${n} งานเสร็จ` : ''}">
        <span class="ds-dow">${TH_DOW_S[c.w]}</span><span class="ds-num">${c.d}</span>
        <span class="ds-dot"${a ? ` data-k="${a.k}"` : ''}></span></button>`;
    }).join('');
    const on = stripList.querySelector('[aria-pressed="true"]');
    if (on) stripList.scrollLeft = on.offsetLeft - (stripList.clientWidth - on.offsetWidth) / 2;
  }
  // อัปเดตจุดสีการมาทำงานบนแถบเลือกวัน
  function updateStripDot(iso) {
    if (strip.hidden) return;
    const dot = stripList.querySelector(`.ds-day[data-iso="${iso}"] .ds-dot`);
    const a = ATTEND_OF[state.days[iso]?.attend];
    if (dot) { if (a) dot.dataset.k = a.k; else delete dot.dataset.k; }
  }
  function setMobileDay(iso, scroll = true) {
    mDay = iso;
    applyMobileDay();
    grid.querySelectorAll('td.m-on textarea').forEach(autosize);
    if (scroll) {
      const th = grid.querySelector('th.day.m-on');
      if (th) {
        const top = th.getBoundingClientRect().top + window.scrollY - strip.offsetHeight - 10;
        if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
      }
    }
  }
  // วันก่อนหน้า / ถัดไป (ข้ามเดือนได้)
  function stepDay(d) {
    const i = cols.findIndex(c => c.iso === mDay) + d;
    if (i >= 0 && i < cols.length) { setMobileDay(cols[i].iso); return; }
    goMonth(view.y, view.m + d);
    if (cols.length) setMobileDay(cols[d > 0 ? 0 : cols.length - 1].iso);
  }
  stripList.addEventListener('click', e => { const b = e.target.closest('.ds-day'); if (b) setMobileDay(b.dataset.iso); });
  $('#ds-prev').addEventListener('click', () => stepDay(-1));
  $('#ds-next').addEventListener('click', () => stepDay(1));
  // ปัดซ้าย/ขวาบนการ์ดวันเพื่อเปลี่ยนวัน
  let sw = null;
  wrap.addEventListener('touchstart', e => {
    const t = e.target;
    if (!isCards() || penOn || e.touches.length !== 1 || t.closest('select, input, .links, .move-box') || t === document.activeElement) { sw = null; return; }
    sw = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  wrap.addEventListener('touchend', e => {
    if (!sw || !isCards()) return;
    const dx = e.changedTouches[0].clientX - sw.x, dy = e.changedTouches[0].clientY - sw.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8 && Date.now() - sw.t < 700) stepDay(dx < 0 ? 1 : -1);
    sw = null;
  }, { passive: true });
  grid.addEventListener('focusout', () => { if (isCards()) setTimeout(markEmptySlots, 0); });
  const onMQ = () => { syncCardsClass(); render(); if (tab === 'grid') scrollToDate(mDay || todayISO()); else strip.hidden = true; };
  if (MQ.addEventListener) MQ.addEventListener('change', onMQ); else MQ.addListener(onMQ);


  /* =========================================================
   * 15.6) โหมดปากกา (Apple Pencil / ปากกาอื่น)
   *       ดูทีละวันแบบการ์ดทุกขนาดจอ ช่องเขียนใหญ่มีเส้นบรรทัด ลายมือแปลงเป็นตัวอักษรด้วย Scribble ของเครื่อง
   *       ค่าเปิด/ปิดเก็บแยกในแต่ละเครื่อง (ไม่ซิงก์)
   * ========================================================= */
  function setPen(on, quiet) {
    penOn = on;
    try { if (on) localStorage.setItem(PEN_LS, '1'); else localStorage.removeItem(PEN_LS); } catch (e) { /* ไม่เป็นไร */ }
    syncCardsClass();
    $('#pen-toggle').setAttribute('aria-pressed', String(on));
    render();
    if (tab === 'grid') { scrollToDate(mDay || todayISO()); window.scrollTo(0, 0); }
    if (quiet) return;
    if (on) toast('เปิดโหมดปากกาแล้ว — เขียนลงช่องไหนก็ได้ ลายมือจะกลายเป็นตัวอักษร (iPad: เปิด Scribble ที่ ตั้งค่า › Apple Pencil)', [{ label: 'เข้าใจแล้ว', fn: () => {} }]);
    else toast('ปิดโหมดปากกาแล้ว');
  }
  $('#pen-toggle').addEventListener('click', () => setPen(!penOn));
  // ใช้ปากกาครั้งแรกโดยยังไม่เปิดโหมดปากกา → ชวนเปิด (ครั้งเดียวต่อการเปิดเว็บ)
  let penHinted = false;
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'pen' || penOn || penHinted || e.target.closest('#cover')) return;
    penHinted = true;
    toast('ใช้ปากกาอยู่ใช่ไหม? เปิดโหมดปากกาเพื่อเขียนลงช่องได้ง่ายขึ้น', [{ label: 'เปิดโหมดปากกา', fn: () => setPen(true) }]);
  }, { passive: true, capture: true });

  /* =========================================================
   * 15.7) Weekly: สรุปประชุม (พื้นที่หลัก) + เป้าหมาย & โน้ต (การ์ดเล็ก) + งานรายวันของสัปดาห์
   *       state.weeks[วันจันทร์] = { goals:[{id,t,done}], note, meetings:[{id,date,title,note}] }
   *       เริ่มตั้งแต่สัปดาห์ที่ 1 ของปี 2570 (นับสัปดาห์แบบ ISO: จันทร์ 4 ม.ค. 2570)
   * ========================================================= */
  const WEEK_MIN = '2027-01-04';
  const weekPanel = $('#week-panel'), weekGrid = $('#week-grid');
  const mondayOf = iso => addDays(iso, -((dowOf(iso) + 6) % 7));
  const clampWeek = k => (k < WEEK_MIN ? WEEK_MIN : k);
  let wkStart = clampWeek(mondayOf(todayISO()));
  // สัปดาห์ที่เท่าไรของปีไหน (ISO: ปีของวันพฤหัสในสัปดาห์นั้น)
  function isoWeek(mon) {
    const t = parseISO(addDays(mon, 3));
    return { y: t.y, n: Math.floor((Date.UTC(t.y, t.m - 1, t.d) - Date.UTC(t.y, 0, 1)) / 864e5 / 7) + 1 };
  }
  function rangeLabel(k) {
    const a = parseISO(k), b = parseISO(addDays(k, 4));
    return a.m === b.m ? `${a.d}–${b.d} ${TH_MON_S[b.m - 1]}` : `${a.d} ${TH_MON_S[a.m - 1]} – ${b.d} ${TH_MON_S[b.m - 1]}`;
  }
  function firstWeekday(y, m) { let d = toISO(y, m, 1); while (dowOf(d) === 0 || dowOf(d) === 6) d = addDays(d, 1); return d; }
  const ensureWeek = k => { const w = (state.weeks[k] ||= { goals: [], note: '', meetings: [] }); w.meetings ||= []; return w; };
  const ST_OF = Object.fromEntries(STATUSES.map(s => [s.sym, s]));
  const wkSize = el => { el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; };
  const hasMeet = k => !!(state.weeks[k] && state.weeks[k].meetings && state.weeks[k].meetings.length);

  function weekAttendHTML(d) {
    if (isHalf(d)) {
      const am = ATTEND_OF[d.attend], pm = ATTEND_OF[d.pm];
      if (am || pm) return `<span class="att-tag half">${[['ช', am], ['บ', pm]].map(([l, a]) => `<i data-k="${a ? a.k : 'none'}">${l} ${a ? `${a.sym}<span class="lbl"> ${a.short}</span>` : '–'}</i>`).join('')}</span>`;
    }
    const a = ATTEND_OF[d && d.attend];
    return a ? `<span class="att-tag" data-k="${a.k}">${a.sym} ${a.short}</span>` : '';
  }
  function weekDayHTML(iso, hol) {
    const d = state.days[iso], p = parseISO(iso), w = dowOf(iso), today = iso === todayISO();
    const tasks = d ? d.tasks.filter(t => t.t.trim()) : [];
    const as = d ? d.assigns : [];
    const rm = d ? d.remark.trim() : '';
    let h = `<article class="wk-day${today ? ' today' : ''}${w === 0 || w === 6 ? ' weekend' : ''}${hol ? ' hol' : ''}" aria-label="${TH_DOW_FULL[w]} ${p.d} ${TH_MONTHS[p.m - 1]}">
      <header class="wk-dh"><span class="wk-dn">${p.d}</span><span class="wk-dw"><b>${TH_DOW_FULL[w]}</b><small>${TH_MON_S[p.m - 1]}</small></span>
      <span class="wk-tags">${today ? '<span class="today-tag">วันนี้</span>' : ''}${d ? weekAttendHTML(d) : ''}</span></header>`;
    if (hol) h += `<p class="wk-hol">วันหยุด · ${esc(hol)}</p>`;
    if (d && hasOut(d) && d.out && (d.out.from || d.out.place)) {
      h += `<p class="wk-out">↗ ${esc([d.out.from && d.out.to ? `${d.out.from}–${d.out.to}` : '', d.out.place].filter(Boolean).join(' · '))}</p>`;
    }
    if (tasks.length) h += `<ul class="wk-tasks">${tasks.map(t => {
      const st = ST_OF[t.s];
      return `<li data-k="${st ? st.k : 'none'}"><span class="wk-st" title="${st ? st.label : 'ยังไม่ระบุสถานะ'}">${st ? st.sym : ''}</span><span class="wk-t">${esc(t.t.trim())}</span></li>`;
    }).join('')}</ul>`;
    if (as.length) h += `<p class="wk-sub">งานมอบหมาย</p><ul class="wk-as">${as.map(a => `<li class="${a.done ? 'done' : ''}"><span class="wk-box">${a.done ? '✓' : ''}</span><span class="wk-t">${esc(a.t)}${a.due ? ` <small>ส่ง ${fmtShort(a.due)}</small>` : ''}</span></li>`).join('')}</ul>`;
    if (rm) h += `<p class="wk-rm"><span>${esc(rm)}</span></p>`;
    if (!tasks.length && !as.length && !rm && !hol) h += '<p class="wk-empty">ยังไม่มีบันทึก</p>';
    return h + '</article>';
  }
  function goalHTML(g) {
    return `<li class="wg${g.done ? ' done' : ''}" data-id="${esc(g.id)}">
      <input type="checkbox" class="wg-check" aria-label="ทำสำเร็จแล้ว"${g.done ? ' checked' : ''}>
      <textarea class="wg-text" rows="1" aria-label="เป้าหมาย">${esc(g.t)}</textarea>
      <button type="button" class="wg-del" aria-label="ลบเป้าหมายนี้">×</button></li>`;
  }
  // บันทึกประชุม 1 รายการ (draft = ยังไม่ได้พิมพ์อะไร ยังไม่บันทึกลงข้อมูล)
  function meetingHTML(m, k, draft) {
    const days = Array.from({ length: 7 }, (_, i) => addDays(k, i));
    return `<article class="mt${draft ? ' draft' : ''}" data-id="${esc(m.id)}">
      <div class="mt-head">
        <label class="sr-only" for="mtd-${esc(m.id)}">วันที่ประชุม</label>
        <select id="mtd-${esc(m.id)}" class="mt-d">${days.map(d => `<option value="${d}"${d === m.date ? ' selected' : ''}>${TH_DOW[dowOf(d)]} ${fmtShort(d)}</option>`).join('')}</select>
        <label class="sr-only" for="mtt-${esc(m.id)}">หัวข้อประชุม</label>
        <input type="text" id="mtt-${esc(m.id)}" class="mt-t" value="${esc(m.title)}" placeholder="หัวข้อ เช่น ประชุมทีม T&amp;I" autocomplete="off" enterkeyhint="next">
        <button type="button" class="mt-del" aria-label="ลบบันทึกประชุมนี้" title="ลบ (แตะ 2 ครั้ง)">×</button>
      </div>
      <label class="sr-only" for="mtn-${esc(m.id)}">สรุปประชุม</label>
      <textarea id="mtn-${esc(m.id)}" class="mt-n" placeholder="สรุปประชุม: ประเด็นที่คุย · มติ · สิ่งที่ต้องทำต่อ (ใคร / เมื่อไร)"></textarea>
    </article>`;
  }
  function weekOptions() {
    const last = [mondayOf(todayISO()), wkStart, ...Object.keys(state.weeks)].sort().pop();
    const endY = isoWeek(clampWeek(last)).y;
    let h = '', y = 0;
    for (let k = WEEK_MIN; ; k = addDays(k, 7)) {
      const w = isoWeek(k);
      if (w.y > endY) break;
      if (w.y !== y) { if (y) h += '</optgroup>'; y = w.y; h += `<optgroup label="ปี ${y + 543}">`; }
      h += `<option value="${k}"${k === wkStart ? ' selected' : ''}>${hasMeet(k) ? '● ' : ''}สัปดาห์ ${w.n} · ${rangeLabel(k)}</option>`;
    }
    return h + '</optgroup>';
  }
  const draftDate = k => { const t = todayISO(); return t >= k && t <= addDays(k, 6) ? t : k; };
  function renderWeek() {
    if (tab !== 'week') return;
    const k = wkStart, w = isoWeek(k);
    $('#wk-title').textContent = `สัปดาห์ที่ ${w.n}`;
    $('#wk-range').textContent = `${rangeLabel(k)} ${parseISO(addDays(k, 4)).y + 543}`;
    $('#wk-prev').disabled = k <= WEEK_MIN;
    $('#wk-this').disabled = k === clampWeek(mondayOf(todayISO()));
    $('#wk-pick').innerHTML = weekOptions();
    const wk = state.weeks[k] || { goals: [], note: '', meetings: [] };
    const meetings = [...(wk.meetings || [])].sort((a, b) => a.date.localeCompare(b.date));
    const hol = new Map(state.holidays.map(x => [x.date, x.name]));
    let days = '';
    for (let i = 0; i < 7; i++) {
      const iso = addDays(k, i);
      if (i >= 5 && !dayHasData(state.days[iso])) continue;
      days += weekDayHTML(iso, hol.get(iso));
    }
    weekGrid.innerHTML = `<div class="week-top">
        <section class="wk-meet" aria-labelledby="mt-h">
          <div class="wk-meet-head"><h3 id="mt-h">สรุปประชุม <span class="wk-gc" id="mt-count"></span></h3>
            <button type="button" class="btn sm" id="mt-add">+ เพิ่มการประชุม</button></div>
          <div class="mt-list" id="mt-list">${meetings.length ? meetings.map(m => meetingHTML(m, k)).join('') : meetingHTML({ id: uid(), date: draftDate(k), title: '', note: '' }, k, true)}</div>
        </section>
        <section class="wk-goals" aria-labelledby="wg-h">
          <h3 id="wg-h">เป้าหมาย &amp; โน้ต <span class="wk-gc" id="wk-gc"></span></h3>
          <ul class="wg-list" id="wg-list">${wk.goals.map(goalHTML).join('')}</ul>
          <div class="wg-add"><label for="wg-new" class="sr-only">เพิ่มเป้าหมาย</label>
            <input type="text" id="wg-new" class="wg-new" placeholder="+ เพิ่มเป้าหมาย" autocomplete="off" enterkeyhint="done">
            <button type="button" class="btn sm" id="wg-add">เพิ่ม</button></div>
          <label for="wk-note" class="sr-only">โน้ตสั้น ๆ ของสัปดาห์</label>
          <textarea id="wk-note" class="wk-note-ta" rows="2" placeholder="โน้ตสั้น ๆ ของสัปดาห์"></textarea>
        </section>
      </div>
      <h3 class="week-sub">งานรายวัน</h3>
      <div class="week-days">${days}</div>`;
    $('#wk-note').value = wk.note;
    meetings.forEach(m => { const ta = document.getElementById(`mtn-${m.id}`); if (ta) ta.value = m.note; });
    updGoalCount(); updMeetCount();
    weekGrid.querySelectorAll('textarea').forEach(wkSize);
  }
  function updGoalCount() {
    const w = state.weeks[wkStart], n = w ? w.goals.length : 0;
    $('#wk-gc').textContent = n ? `${w.goals.filter(g => g.done).length}/${n}` : '';
  }
  function updMeetCount() {
    const w = state.weeks[wkStart], n = w && w.meetings ? w.meetings.length : 0;
    $('#mt-count').textContent = n ? `${n} รายการ` : '';
    const opt = $('#wk-pick').querySelector(`option[value="${wkStart}"]`);
    if (opt) opt.textContent = `${n ? '● ' : ''}สัปดาห์ ${isoWeek(wkStart).n} · ${rangeLabel(wkStart)}`;
  }
  function setWeek(k) {
    wkStart = clampWeek(k);
    const t = parseISO(addDays(wkStart, 3));                 // เดือนของสัปดาห์ = เดือนของวันพฤหัส
    if (t.y !== view.y || t.m !== view.m) { view = { y: t.y, m: t.m }; mDay = null; render(); }
    else renderWeek();
  }
  $('#wk-prev').addEventListener('click', () => setWeek(addDays(wkStart, -7)));
  $('#wk-next').addEventListener('click', () => setWeek(addDays(wkStart, 7)));
  $('#wk-this').addEventListener('click', () => setWeek(mondayOf(todayISO())));
  $('#wk-pick').addEventListener('change', e => setWeek(e.target.value));

  // เป้าหมาย
  const goalOf = el => { const li = el.closest('li'); return li && state.weeks[wkStart] && state.weeks[wkStart].goals.find(g => g.id === li.dataset.id); };
  function addGoal() {
    const inp = $('#wg-new'), t = inp.value.trim();
    if (!t) { inp.focus(); return; }
    const g = { id: uid(), t, done: false };
    ensureWeek(wkStart).goals.push(g);
    $('#wg-list').insertAdjacentHTML('beforeend', goalHTML(g));
    wkSize($('#wg-list').lastElementChild.querySelector('textarea'));
    inp.value = ''; inp.focus();
    updGoalCount(); saveNow();
  }
  function removeGoal(li) {
    const w = state.weeks[wkStart];
    if (!w || !li) return;
    w.goals = w.goals.filter(g => g.id !== li.dataset.id);
    li.remove(); updGoalCount(); saveNow();
  }
  // บันทึกประชุม
  const meetingOf = el => { const a = el.closest('.mt'), w = state.weeks[wkStart]; return a && w && w.meetings && w.meetings.find(m => m.id === a.dataset.id); };
  function ensureMeeting(art) {
    const have = meetingOf(art);
    if (have) return have;
    const m = { id: art.dataset.id, date: art.querySelector('.mt-d').value, title: '', note: '' };
    ensureWeek(wkStart).meetings.push(m);
    art.classList.remove('draft');
    return m;
  }
  function dropEmptyMeeting(art) {
    const w = state.weeks[wkStart], m = meetingOf(art);
    if (!w || !m || m.title.trim() || m.note.trim()) return;
    w.meetings = w.meetings.filter(x => x !== m);
    art.classList.add('draft');
    updMeetCount(); saveNow();
  }
  function addMeetingDraft() {
    $('#mt-list').insertAdjacentHTML('beforeend', meetingHTML({ id: uid(), date: draftDate(wkStart), title: '', note: '' }, wkStart, true));
    const art = $('#mt-list').lastElementChild;
    wkSize(art.querySelector('.mt-n'));
    art.querySelector('.mt-t').focus();
    art.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function removeMeeting(art) {
    const w = state.weeks[wkStart];
    if (w && w.meetings) w.meetings = w.meetings.filter(m => m.id !== art.dataset.id);
    art.remove();
    if (!$('#mt-list').children.length) addMeetingDraft();
    updMeetCount(); saveNow();
  }

  weekGrid.addEventListener('change', e => {
    const el = e.target;
    if (el.classList.contains('mt-d')) { const m = meetingOf(el); if (m) { m.date = el.value; save(); } return; }
    const c = el.closest('.wg-check');
    const g = c && goalOf(c);
    if (!g) return;
    g.done = c.checked;
    c.closest('li').classList.toggle('done', g.done);
    updGoalCount(); save();
  });
  weekGrid.addEventListener('input', e => {
    const el = e.target;
    if (el.id === 'wk-note') { ensureWeek(wkStart).note = el.value; wkSize(el); save(); return; }
    if (el.classList.contains('mt-t') || el.classList.contains('mt-n')) {
      const m = ensureMeeting(el.closest('.mt'));
      if (el.classList.contains('mt-t')) m.title = el.value; else { m.note = el.value; wkSize(el); }
      updMeetCount(); save(); return;
    }
    if (el.classList.contains('wg-text')) {
      const g = goalOf(el);
      if (g) g.t = el.value.replace(/\n+/g, ' ');
      wkSize(el); save();
    }
  });
  weekGrid.addEventListener('keydown', e => {
    if (e.isComposing || e.key !== 'Enter') return;
    const el = e.target;
    if (el.id === 'wg-new') { e.preventDefault(); addGoal(); }
    else if (el.classList.contains('wg-text')) { e.preventDefault(); $('#wg-new').focus(); }
    else if (el.classList.contains('mt-t')) { e.preventDefault(); el.closest('.mt').querySelector('.mt-n').focus(); }
  });
  weekGrid.addEventListener('click', e => {
    if (e.target.closest('#wg-add')) { addGoal(); return; }
    if (e.target.closest('#mt-add')) { addMeetingDraft(); return; }
    const del = e.target.closest('.wg-del');
    if (del) { removeGoal(del.closest('li')); return; }
    const md = e.target.closest('.mt-del');
    if (!md) return;
    const art = md.closest('.mt'), m = meetingOf(art);
    if (!m || !(m.title.trim() || m.note.trim()) || md.classList.contains('armed')) { clearTimeout(md._t); removeMeeting(art); return; }
    md.classList.add('armed'); md.textContent = 'ลบ?';
    md._t = setTimeout(() => { md.classList.remove('armed'); md.textContent = '×'; }, 3000);
  });
  weekGrid.addEventListener('focusout', e => {
    const el = e.target;
    if (el.classList.contains('wg-text') && !el.value.trim()) removeGoal(el.closest('li'));
    const art = el.closest('.mt');
    if (art) setTimeout(() => { if (!art.contains(document.activeElement)) dropEmptyMeeting(art); }, 0);
  });

  /* =========================================================
   * 16) ธีมสีและดอกไม้ตกแต่ง (ค่าอยู่ใน state.prefs → ติดไปกับไฟล์สำรองและการซิงก์)
   * ========================================================= */
  const PALETTE_LS = 'nwl-task-palette';          // boot.js อ่านค่านี้ก่อนหน้าเว็บแสดง กันสีกะพริบ
  const COVER_LS = 'nwl-task-cover';              // boot.js: ซ่อนหน้างานไว้ก่อนระหว่างรอหน้าปก
  function applyPrefs() {
    const p = state.prefs, root = document.documentElement;
    if (p.palette) root.dataset.palette = p.palette; else delete root.dataset.palette;
    try {
      if (p.palette) localStorage.setItem(PALETTE_LS, p.palette); else localStorage.removeItem(PALETTE_LS);
      localStorage.setItem(COVER_LS, p.cover ? '1' : '0');
    } catch (e) { /* ไม่เป็นไร */ }
    document.body.classList.toggle('deco-on', p.flowers);
    const paper = getComputedStyle(root).getPropertyValue('--paper').trim();
    if (paper) document.querySelectorAll('meta[name="theme-color"]').forEach(m => { if (!m.media || matchMedia(m.media).matches) m.content = paper; });
    renderThemeGrid();
  }
  // ดอกไม้วาดด้วย SVG (สีตามธีม: c1 c2 c3)
  const petals = (cx, cy, r, n, cls, rot = -Math.PI / 2) => Array.from({ length: n }, (_, i) => {
    const a = rot + i * 2 * Math.PI / n;
    return `<circle class="${cls}" cx="${(cx + Math.cos(a) * r * 0.9).toFixed(1)}" cy="${(cy + Math.sin(a) * r * 0.9).toFixed(1)}" r="${(r * 0.6).toFixed(1)}"/>`;
  }).join('');
  const flower = (cx, cy, r, cls, mid = 'cw') => petals(cx, cy, r, 5, cls) + `<circle class="${mid}" cx="${cx}" cy="${cy}" r="${(r * 0.42).toFixed(1)}"/>`;
  const daisy = (cx, cy, r, cls, mid) => Array.from({ length: 9 }, (_, i) =>
    `<ellipse class="${cls}" cx="${cx}" cy="${(cy - r * 0.6).toFixed(1)}" rx="${(r * 0.2).toFixed(1)}" ry="${(r * 0.5).toFixed(1)}" transform="rotate(${(i * 40).toFixed(0)} ${cx} ${cy})"/>`).join('')
    + `<circle class="${mid}" cx="${cx}" cy="${cy}" r="${(r * 0.3).toFixed(1)}"/>`;
  const leaf = (x, y, len, ang, cls = 'c3') => `<ellipse class="${cls}" cx="${x}" cy="${y}" rx="${(len * 0.2).toFixed(1)}" ry="${(len * 0.5).toFixed(1)}" transform="rotate(${ang} ${x} ${y})"/>`;
  const dot = (x, y, r, cls) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
  function injectDeco() {
    if (document.querySelector('.deco')) return;
    const corner = `<svg class="deco deco-corner" viewBox="0 0 170 44" aria-hidden="true" focusable="false">
      ${leaf(18, 28, 22, -55)}${leaf(34, 33, 16, 35)}${flower(28, 18, 10, 'c1')}${dot(6, 10, 2.2, 'c2')}${dot(50, 8, 2, 'c1')}
      ${leaf(64, 30, 18, -30)}${daisy(76, 20, 13, 'c2', 'c1')}${dot(98, 36, 2.4, 'c2')}
      ${leaf(118, 30, 20, 40)}${flower(112, 18, 8, 'c3', 'c1')}${flower(140, 24, 11, 'c1')}${leaf(158, 34, 14, 60)}${dot(164, 10, 2, 'c3')}
    </svg>`;
    const sprig = `<svg class="deco deco-title" viewBox="0 0 64 32" aria-hidden="true" focusable="false">
      ${leaf(12, 21, 18, -45)}${flower(22, 14, 8, 'c1')}${leaf(40, 24, 12, 40)}${daisy(46, 15, 9, 'c2', 'c1')}${dot(60, 27, 1.8, 'c3')}
    </svg>`;
    document.querySelector('#app > header').insertAdjacentHTML('afterbegin', corner);
    $('#month-sub').insertAdjacentHTML('afterend', sprig);
  }
  const dlgTheme = $('#dlg-theme');
  function renderThemeGrid() {
    const box = $('#theme-grid');
    if (!box) return;
    box.innerHTML = THEMES.map(t => `<button type="button" class="theme-card" role="radio" aria-checked="${t.id === state.prefs.palette}" data-palette="${t.id}">
      <span class="theme-dots" aria-hidden="true">${t.colors.map(c => `<i style="background:${c}"></i>`).join('')}</span>
      <span class="theme-name">${esc(t.name)}</span></button>`).join('');
    $('#theme-flowers').checked = state.prefs.flowers;
    $('#theme-cover').checked = state.prefs.cover;
  }
  $('#open-theme').addEventListener('click', () => { renderThemeGrid(); dlgTheme.showModal(); });
  $('#theme-grid').addEventListener('click', e => {
    const b = e.target.closest('.theme-card');
    if (!b) return;
    state.prefs = { ...state.prefs, palette: b.dataset.palette };
    applyPrefs(); save();
    const t = THEMES.find(x => x.id === b.dataset.palette);
    toast(`เปลี่ยนเป็นธีม "${t ? t.name : ''}" แล้ว`);
  });
  $('#theme-grid').addEventListener('keydown', e => {
    if (!/^Arrow(Right|Left|Down|Up)$/.test(e.key)) return;
    const cards = [...document.querySelectorAll('.theme-card')], i = cards.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const n = cards[(i + (/Right|Down/.test(e.key) ? 1 : cards.length - 1)) % cards.length];
    n.focus(); n.click();
  });
  $('#theme-flowers').addEventListener('change', e => { state.prefs = { ...state.prefs, flowers: e.target.checked }; applyPrefs(); save(); });

  /* =========================================================
   * 16.5) หน้าปกสมุด (ดู cover.js) — ข้อมูลปกอยู่ใน state.cover จึงซิงก์ข้ามเครื่องได้
   * ========================================================= */
  const Cover = window.NWLCover;
  function coverRefresh() { if (Cover) Cover.refresh(); }
  if (Cover) {
    Cover.mount({
      get: () => state.cover,
      set: c => { state.cover = Cover.normalize(c); save(); },
      toast,
      themes: THEMES,
      onOpen: () => { if (tab === 'grid') { autosizeAll(); scrollToDate(mDay || todayISO()); } }
    });
  } else $('#open-cover').hidden = true;
  $('#open-cover').addEventListener('click', () => { if (Cover) Cover.show(); });
  $('#theme-cover').addEventListener('change', e => { state.prefs = { ...state.prefs, cover: e.target.checked }; applyPrefs(); save(); });
  $('#theme-cover-edit').addEventListener('click', () => { if (!Cover) return; dlgTheme.close(); Cover.show({ edit: true }); });
  armed($('#theme-cover-reset'), () => { state.cover = null; save(); coverRefresh(); toast('กลับไปใช้ปกตั้งต้นแล้ว'); });

  /* =========================================================
   * 17) ซิงก์ข้ามเครื่อง (api/sync.js + Vercel Blob แบบส่วนตัว)
   *     - รหัสซิงก์เก็บในเครื่องนี้เท่านั้น · ทุกเครื่องที่ใส่รหัสเดียวกันเห็นข้อมูลชุดเดียวกัน
   *     - รวมข้อมูลแบบ 3 ทาง ทีละวัน (ฐาน = ข้อมูลที่ซิงก์ครั้งล่าสุด): ฝั่งไหนแก้ก็ใช้ฝั่งนั้น
   *       ถ้าแก้วันเดียวกันทั้งสองเครื่อง ใช้ของเครื่องนี้ (ยกเว้นตอนเชื่อมครั้งแรก ใช้ของบนคลาวด์)
   *     - แพ็กเกจ Hobby อัปโหลดได้จำกัดต่อเดือน จึงรวบการแก้ไขแล้วซิงก์ทีเดียว
   * ========================================================= */
  const SYNC_LS = 'nwl-task-sync', SYNC_BASE_LS = 'nwl-task-sync-base';
  const SYNC_URL = '/api/sync';
  let syncCfg = (() => { try { return JSON.parse(localStorage.getItem(SYNC_LS)) || {}; } catch (e) { return {}; } })();
  let syncState = syncCfg.key ? 'idle' : 'off', syncBusy = false, syncAgain = false, syncTimer = null, syncApplying = false, lastPull = 0;
  const saveSyncCfg = () => { try { if (syncCfg.key) localStorage.setItem(SYNC_LS, JSON.stringify(syncCfg)); else localStorage.removeItem(SYNC_LS); } catch (e) { /* storage ถูกบล็อก */ } };
  const loadBase = () => { try { return JSON.parse(localStorage.getItem(SYNC_BASE_LS)); } catch (e) { return null; } };
  const saveBase = d => { try { localStorage.setItem(SYNC_BASE_LS, JSON.stringify(d)); } catch (e) { /* เต็ม */ } };

  // JSON ที่เรียงคีย์เสมอ ใช้เทียบว่าข้อมูลเหมือนกันไหม
  const canon = v => v === undefined ? '∅' : JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x))
    ? Object.keys(x).sort().reduce((o, kk) => (o[kk] = x[kk], o), {}) : x);
  function toPayload(n) {
    const days = {};
    Object.keys(n.days).sort().forEach(k => { if (dayHasData(n.days[k])) days[k] = n.days[k]; });
    const weeks = {};
    Object.keys(n.weeks || {}).sort().forEach(k => { if (weekHasData(n.weeks[k])) weeks[k] = n.weeks[k]; });
    return { app: 'NWL Task', version: DATA_VERSION, days, holidays: n.holidays, cats: n.cats, catMap: n.catMap, prefs: n.prefs, weeks, cover: n.cover || null };
  }
  const localPayload = () => toPayload(normState(JSON.parse(JSON.stringify(snapshot()))));
  function merge3(L, R, B, prefer) {
    B = B || { days: {} };
    const pick = (l, r, b) => {
      const cl = canon(l), cr = canon(r), cb = canon(b);
      if (cl === cr || cr === cb) return l;         // เหมือนกัน หรือแก้ฝั่งเครื่องนี้ฝั่งเดียว
      if (cl === cb) return r;                      // แก้ฝั่งคลาวด์ฝั่งเดียว
      return prefer === 'remote' ? r : l;           // แก้ทั้งสองฝั่ง
    };
    const out = { app: 'NWL Task', version: DATA_VERSION, days: {} };
    // รวมทีละวัน และทีละสัปดาห์ (หน้า Weekly)
    ['days', 'weeks'].forEach(f => {
      const l = L[f] || {}, r = R[f] || {}, b = B[f] || {};
      out[f] = {};
      new Set([...Object.keys(l), ...Object.keys(r), ...Object.keys(b)]).forEach(k => {
        const v = pick(l[k], r[k], b[k]);
        if (v !== undefined) out[f][k] = v;
      });
    });
    ['holidays', 'cats', 'catMap', 'prefs'].forEach(f => { out[f] = pick(L[f], R[f], B[f]); });
    out.cover = pick(L.cover || undefined, R.cover || undefined, B.cover || undefined) || null;   // ไม่มีปก = ยังใช้ปกตั้งต้น
    return out;
  }
  async function syncApi(op, extra = {}, key = syncCfg.key) {
    const res = await fetch(SYNC_URL, {
      method: 'POST', cache: 'no-store',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({ op, ...extra })
    });
    let body = null;
    try { body = await res.json(); } catch (e) { /* ไม่ใช่ JSON */ }
    return { ok: res.ok, status: res.status, body: body || {} };
  }
  const isEditing = () => {
    const a = document.activeElement;
    if (window.NWLCover && NWLCover.isEditing()) return true;            // กำลังตกแต่งปก → รอให้เสร็จก่อน
    return !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/checkbox|file|radio/.test(a.type))) && !a.closest('#dlg-data');
  };
  function applyMerged(m) {
    syncApplying = true;
    const keepTab = tab;
    state = normState(m);
    saveNow();
    syncApplying = false;
    applyPrefs();
    refresh();
    if (keepTab !== 'grid') renderView();
    coverRefresh();
  }
  function setSync(st, extra) {
    syncState = st;
    const pill = $('#sync-pill'), t = new Date();
    const at = syncCfg.at ? new Date(syncCfg.at) : null;
    const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const text = {
      off: '☁ ซิงก์ข้ามเครื่อง', idle: at ? `☁ ซิงก์แล้ว ${hm(at)}` : '☁ ซิงก์', ok: `☁ ซิงก์แล้ว ${hm(at || t)}`,
      busy: '☁ กำลังซิงก์…', pending: '☁ รอซิงก์', offline: '☁ ออฟไลน์ · จะซิงก์เมื่อออนไลน์',
      badkey: '☁ รหัสซิงก์ไม่ถูกต้อง', quota: '☁ ซิงก์เต็มโควตาเดือนนี้', notconf: '☁ เซิร์ฟเวอร์ยังไม่พร้อมซิงก์', error: '☁ ซิงก์ไม่สำเร็จ'
    }[st] || '☁ ซิงก์';
    pill.textContent = text;
    pill.dataset.state = st;
    pill.title = extra || (st === 'off' ? 'เปิดซิงก์เพื่อให้ทุกเครื่องเห็นข้อมูลชุดเดียวกัน' : 'ดูการตั้งค่าซิงก์');
    renderSyncPanel(extra);
  }
  function syncErrState(r) {
    if (!r || r.status === 0) return 'offline';
    if (r.status === 401) return 'badkey';
    if (r.status === 404 && r.body.error === 'unclaimed') return 'badkey';
    if (r.status === 429) return 'quota';
    if (r.status === 503) return 'notconf';
    return 'error';
  }
  function scheduleSync(ms) {
    if (!syncCfg.key) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncNow('timer'), ms);
  }
  // ช่วงที่ใช้โควตาไปมากแล้ว ให้รอนานขึ้นก่อนซิงก์ (รวบการแก้ไขให้เป็นครั้งเดียว)
  const syncDelay = () => (syncCfg.cap && syncCfg.writes > syncCfg.cap * 0.6) ? 90000 : 20000;
  function onLocalSaved() {
    if (!syncCfg.key || syncApplying) return;
    if (syncState !== 'busy') setSync('pending');
    scheduleSync(syncDelay());
  }
  async function syncNow(reason, prefer = 'local') {
    if (!syncCfg.key) return;
    if (syncBusy) { syncAgain = true; return; }
    if (reason !== 'hidden' && reason !== 'connect' && isEditing()) { scheduleSync(5000); return; }   // กำลังพิมพ์ → รอให้พิมพ์เสร็จก่อน
    if (!navigator.onLine) { setSync('offline'); return; }
    clearTimeout(syncTimer);
    syncBusy = true; setSync('busy');
    let res = null;
    try {
      for (let attempt = 0; attempt < 4; attempt++) {
        res = await syncApi('pull');
        if (!res.ok) throw res;
        lastPull = Date.now();
        const remote = res.body.data ? toPayload(normState(res.body.data)) : null;
        const local = localPayload();
        const merged = remote ? merge3(local, remote, loadBase(), prefer) : local;
        if (canon(merged) !== canon(local)) applyMerged(merged);
        let etag = res.body.etag;
        if (!remote || canon(merged) !== canon(remote)) {
          const p = await syncApi('push', { etag, data: merged });
          if (p.status === 409) continue;            // มีเครื่องอื่นบันทึกแทรก → ดึงมารวมใหม่
          if (!p.ok) throw p;
          etag = p.body.etag;
          syncCfg.writes = p.body.writes; syncCfg.cap = p.body.cap;
        } else if (res.body.cap) { syncCfg.writes = res.body.writes; syncCfg.cap = res.body.cap; }
        saveBase(merged);
        syncCfg.etag = etag; syncCfg.at = Date.now(); saveSyncCfg();
        setSync('ok');
        return;
      }
      setSync('error', 'มีการบันทึกจากหลายเครื่องพร้อมกัน ลองใหม่อีกครั้ง');
    } catch (e) {
      setSync(e instanceof TypeError ? 'offline' : syncErrState(e));
    } finally {
      syncBusy = false;
      if (syncAgain) { syncAgain = false; scheduleSync(1500); }
    }
  }

  // หน้าต่าง "ข้อมูล" → ส่วนซิงก์
  function renderSyncPanel(extra) {
    const on = !!syncCfg.key;
    $('#sync-off').hidden = on;
    $('#sync-on').hidden = !on;
    if (on) {
      const at = syncCfg.at ? new Date(syncCfg.at) : null;
      const quota = syncCfg.cap ? ` · ใช้โควตาเดือนนี้ ${syncCfg.writes || 0}/${syncCfg.cap} ครั้ง` : '';
      $('#sync-info').textContent = `${$('#sync-pill').textContent.replace('☁ ', '')}${at ? ` (ล่าสุด ${fmtShort(toISO(at.getFullYear(), at.getMonth() + 1, at.getDate()))} ${pad(at.getHours())}:${pad(at.getMinutes())})` : ''}${quota}${extra ? ` — ${extra}` : ''}`;
    }
  }
  const syncMsg = t => { $('#sync-msg').textContent = t; };
  async function connectSync(claim) {
    const key = $('#sync-key').value;
    if (key.length < 8) { syncMsg('รหัสซิงก์ต้องยาวอย่างน้อย 8 ตัวอักษร'); return; }
    if (!navigator.onLine) { syncMsg('ต้องต่ออินเทอร์เน็ตก่อนจึงจะเชื่อมได้'); return; }
    syncMsg('กำลังเชื่อมต่อ…');
    try {
      const st = await syncApi('status', {}, key);
      if (st.status === 503) { syncMsg('เซิร์ฟเวอร์ยังไม่ได้เชื่อม Blob store — ต้องเชื่อมใน Vercel ก่อน (ดู README)'); return; }
      if (!st.ok) { syncMsg('เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง'); return; }
      if (!st.body.claimed) {
        if (!claim) {
          $('#sync-claim').hidden = false;
          syncMsg('ยังไม่เคยตั้งรหัสซิงก์ — กด "ตั้งรหัสนี้และอัปโหลด" เพื่อใช้รหัสนี้ และส่งข้อมูลในเครื่องนี้ขึ้นคลาวด์');
          return;
        }
        const data = localPayload();
        const r = await syncApi('claim', { data }, key);
        if (!r.ok) { syncMsg(r.status === 409 ? 'มีการตั้งรหัสไปแล้ว ลองกด "เชื่อมต่อ" อีกครั้ง' : 'ตั้งรหัสไม่สำเร็จ ลองใหม่อีกครั้ง'); return; }
        if (r.body.existing) {                       // บนคลาวด์มีข้อมูลเดิมอยู่ → รวมกับเครื่องนี้ (วันที่ซ้ำใช้ของบนคลาวด์)
          syncCfg = { key }; saveSyncCfg();
          try { localStorage.removeItem(SYNC_BASE_LS); } catch (e) { /* ไม่เป็นไร */ }
          $('#sync-key').value = ''; $('#sync-claim').hidden = true;
          await syncNow('connect', 'remote');
          syncMsg('ตั้งรหัสใหม่แล้ว และรวมข้อมูลเดิมบนคลาวด์กับเครื่องนี้เรียบร้อย');
          return;
        }
        syncCfg = { key, etag: r.body.etag, at: Date.now(), writes: r.body.writes, cap: r.body.cap };
        saveSyncCfg(); saveBase(data);
        $('#sync-key').value = ''; $('#sync-claim').hidden = true;
        syncMsg('ตั้งรหัสซิงก์แล้ว ใช้รหัสเดียวกันนี้ในเครื่องอื่นได้เลย');
        setSync('ok');
        return;
      }
      const test = await syncApi('pull', {}, key);
      if (test.status === 401) { syncMsg('รหัสซิงก์ไม่ถูกต้อง'); return; }
      if (!test.ok) { syncMsg('เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง'); return; }
      syncCfg = { key };
      saveSyncCfg();
      try { localStorage.removeItem(SYNC_BASE_LS); } catch (e) { /* ไม่เป็นไร */ }
      $('#sync-key').value = ''; $('#sync-claim').hidden = true;
      await syncNow('connect', 'remote');            // เชื่อมครั้งแรก: วันที่ซ้ำกันใช้ของบนคลาวด์ วันที่มีเฉพาะเครื่องนี้ส่งขึ้นไป
      syncMsg(syncState === 'ok' ? 'เชื่อมต่อแล้ว ข้อมูลในเครื่องนี้กับคลาวด์รวมกันเรียบร้อย' : 'เชื่อมต่อแล้ว แต่ยังซิงก์ไม่สำเร็จ');
    } catch (e) {
      syncMsg('เชื่อมต่อไม่ได้ — ตรวจอินเทอร์เน็ตแล้วลองใหม่');
    }
  }
  $('#sync-connect').addEventListener('click', () => connectSync(false));
  $('#sync-claim').addEventListener('click', () => connectSync(true));
  $('#sync-key').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); connectSync(false); } });
  $('#sync-now').addEventListener('click', () => { syncMsg(''); syncNow('manual'); });
  armed($('#sync-disconnect'), () => {
    syncCfg = {}; saveSyncCfg();
    try { localStorage.removeItem(SYNC_BASE_LS); } catch (e) { /* ไม่เป็นไร */ }
    setSync('off'); syncMsg('เลิกซิงก์ในเครื่องนี้แล้ว (ข้อมูลในเครื่องยังอยู่ครบ)');
  });
  $('#sync-pill').addEventListener('click', () => {
    dataMsg(''); syncMsg(''); renderSyncPanel(); dlgData.showModal();
    requestAnimationFrame(() => $('#sync-group').scrollIntoView({ block: 'start' }));
  });
  // ซิงก์เมื่อกลับมาที่แอป / ออนไลน์อีกครั้ง / ก่อนปิดหน้า
  document.addEventListener('visibilitychange', () => {
    if (!syncCfg.key) return;
    if (document.hidden) { if (syncState === 'pending') syncNow('hidden'); }
    else if (Date.now() - lastPull > 60000) syncNow('focus');
  });
  window.addEventListener('online', () => { if (syncCfg.key) syncNow('online'); });
  window.addEventListener('offline', () => { if (syncCfg.key) setSync('offline'); });

  /* =========================================================
   * 18) เริ่มต้น
   * ========================================================= */
  load();
  injectDeco();
  applyPrefs();
  syncCardsClass();
  $('#pen-toggle').setAttribute('aria-pressed', String(penOn));
  render();
  setTab(location.hash.slice(1) || 'grid', true);
  setSaveStatus('saved');
  setSync(syncCfg.key ? 'idle' : 'off');
  if (syncCfg.key) setTimeout(() => syncNow('start'), 300);
  requestAnimationFrame(() => scrollToDate(todayISO()));
  if (Cover && state.prefs.cover) Cover.show();          // เปิดเว็บแล้วเจอหน้าปกก่อน
  document.documentElement.classList.remove('cover-boot');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { autosizeAll(); scrollToDate(todayISO()); });
  let rz = null;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(autosizeAll, 150); });

  // สำหรับทดสอบ/ดีบัก
  window.NWL = { daySummary, openItems, state: () => state, model: () => lastModel, setPen, setWeek, weekStart: () => wkStart };
})();
