/* NWL Task · ซิงก์ข้อมูลข้ามเครื่อง
 * Vercel Function + Vercel Blob แบบส่วนตัว (private) — ข้อมูลไม่ฝังใน repo และอ่านได้เฉพาะผู้ที่มีรหัสซิงก์
 *
 * เรียกด้วย POST /api/sync (ใช้ POST ทั้งหมด เพื่อไม่ให้ service worker หรือ CDN แคชข้อมูล)
 *   header  Authorization: Bearer <รหัสซิงก์>
 *   body    { op: 'status' }                 → { claimed }                      (ไม่ต้องใช้รหัส)
 *           { op: 'claim', data }            → ตั้งรหัสครั้งแรก แล้วบันทึกข้อมูลชุดแรก
 *           { op: 'pull' }                   → { etag, savedAt, data }
 *           { op: 'push', etag, data }       → { etag, savedAt } หรือ 409 พร้อมข้อมูลล่าสุดถ้ามีเครื่องอื่นบันทึกก่อน
 *
 * "etag" ที่ส่งให้เบราว์เซอร์คือเลขรุ่นของข้อมูล (rev) ที่เก็บในไฟล์เอง เช่น "r12"
 *   ไม่ใช้ ETag ของ Blob เพราะ get() คืน ETag แบบ weak จาก CDN (W/"...") ซึ่งใช้กับ put({ ifMatch }) ไม่ได้
 *   → เดิมการบันทึกทุกครั้งหลังครั้งแรกจึงถูกปฏิเสธ (409) และซิงก์ไม่สำเร็จ
 *
 * ต้องเชื่อม Blob store (แบบ Private) กับโปรเจกต์ใน Vercel ก่อน: Storage → Create → Blob → Connect Project
 * รหัสซิงก์ไม่ได้เก็บตรง ๆ — เก็บเฉพาะค่า PBKDF2 (มี salt) ไว้ใน Blob
 */
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { pbkdf2Sync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';

const ENV = process.env.VERCEL_ENV === 'production' ? 'production' : (process.env.VERCEL_ENV || 'development');
const ROOT = `nwl-task/${ENV}`;                 // Preview ใช้ข้อมูลแยกจาก Production
const AUTH_PATH = `${ROOT}/auth.json`;
const DATA_PATH = `${ROOT}/data.json`;
const MAX_BODY = 3 * 1024 * 1024;               // ข้อมูลทั้งหมดไม่เกิน 3 MB
// แพ็กเกจ Hobby อัปโหลดได้ 2,000 ครั้ง/เดือน ถ้าเกิน Blob จะถูกระงับ 30 วัน → หยุดรับก่อนถึงโควตา
const MONTHLY_WRITE_CAP = Number(process.env.SYNC_MONTHLY_WRITE_CAP) || 1500;
const ITER = 150000;

const send = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const monthKey = () => new Date().toISOString().slice(0, 7);
const derive = (key, salt) => pbkdf2Sync(key, Buffer.from(salt, 'base64'), ITER, 32, 'sha256');

async function readJSON(path) {
  const r = await get(path, { access: 'private', useCache: false });   // useCache:false = อ่านจากต้นทางเสมอ (ล่าสุด)
  if (!r || r.statusCode !== 200) return null;
  const body = JSON.parse(await new Response(r.stream).text());
  return { etag: r.blob.etag, body, rev: revTag(body) };
}
const revOf = body => (body && Number.isInteger(body.rev) && body.rev > 0 ? body.rev : 0);
const revTag = body => `r${revOf(body)}`;
async function writeJSON(path, body, opts) {
  return put(path, JSON.stringify(body), {
    access: 'private', contentType: 'application/json', addRandomSuffix: false, cacheControlMaxAge: 60, ...opts
  });
}

// ตรวจรหัส (จำผลไว้ในเครื่องที่ยังทำงานอยู่ จะได้ไม่ต้องอ่าน Blob และคำนวณ PBKDF2 ทุกครั้ง · ประหยัดโควตา)
const verified = new Map();
let authMemo = null;                           // { auth, at }
async function readAuth() {
  if (authMemo && Date.now() - authMemo.at < 5 * 60 * 1000) return authMemo.auth;
  const auth = await readJSON(AUTH_PATH);
  if (auth) authMemo = { auth, at: Date.now() };
  return auth;
}
async function checkKey(key) {
  const auth = await readAuth();
  if (!auth) return 'unclaimed';
  const memo = createHash('sha256').update(`${auth.etag}|${key}`).digest('hex');
  if (verified.has(memo)) return 'ok';
  const want = Buffer.from(auth.body.hash, 'base64');
  const got = derive(key, auth.body.salt);
  if (got.length === want.length && timingSafeEqual(got, want)) { verified.set(memo, true); return 'ok'; }
  return 'bad';
}

const validData = d => d && typeof d === 'object' && d.app === 'NWL Task' && d.days && typeof d.days === 'object';

// บันทึกแบบมีเงื่อนไข: ต้องอ้างรุ่นล่าสุด (rev) ถ้าไม่ตรงแปลว่ามีเครื่องอื่นบันทึกก่อน → 409 พร้อมข้อมูลล่าสุดให้รวมใหม่
const conflict = cur => send({ error: 'conflict', etag: cur ? cur.rev : null, savedAt: cur?.body.savedAt || null, data: cur ? cur.body.data : null }, 409);
async function saveData(data, etag) {
  const cur = await readJSON(DATA_PATH);
  if ((cur ? cur.rev : null) !== (etag || null)) return conflict(cur);
  const m = monthKey();
  const writes = cur && cur.body.writes && cur.body.writes.month === m ? cur.body.writes.n : 0;
  if (writes >= MONTHLY_WRITE_CAP) return send({ error: 'quota', writes, cap: MONTHLY_WRITE_CAP }, 429);
  const body = { v: 1, rev: revOf(cur && cur.body) + 1, savedAt: new Date().toISOString(), writes: { month: m, n: writes + 1 }, data };
  try {
    await writeJSON(DATA_PATH, body, { allowOverwrite: !!cur });
    return send({ etag: revTag(body), savedAt: body.savedAt, writes: writes + 1, cap: MONTHLY_WRITE_CAP });
  } catch (e) {
    // ไฟล์ถูกสร้างโดยเครื่องอื่นพร้อมกัน (ครั้งแรก) → ส่งข้อมูลล่าสุดกลับไปให้รวมใหม่
    const now = await readJSON(DATA_PATH);
    if (e instanceof BlobPreconditionFailedError || (now && (!cur || now.rev !== cur.rev))) return conflict(now);
    throw e;
  }
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return send({ error: 'method' }, 405);
    if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) return send({ error: 'not_configured' }, 503);
    const len = Number(request.headers.get('content-length') || 0);
    if (len > MAX_BODY) return send({ error: 'too_large' }, 413);
    let body;
    try { body = await request.json(); } catch { return send({ error: 'bad_json' }, 400); }
    const op = body && body.op;
    const key = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');

    try {
      if (op === 'status') return send({ claimed: !!(await readJSON(AUTH_PATH)) });
      if (key.length < 8 || key.length > 128) return send({ error: 'key_format' }, 400);

      if (op === 'claim') {
        if (await readJSON(AUTH_PATH)) return send({ error: 'claimed' }, 409);
        const salt = randomBytes(16).toString('base64');
        try {
          await writeJSON(AUTH_PATH, { v: 1, salt, hash: derive(key, salt).toString('base64'), createdAt: new Date().toISOString() }, { allowOverwrite: false });
        } catch {
          return send({ error: 'claimed' }, 409);   // มีอีกเครื่องตั้งรหัสไปพร้อมกัน
        }
        authMemo = null;
        // มีข้อมูลบนคลาวด์อยู่แล้ว (เช่น ตั้งรหัสใหม่หลังลบ auth.json) → ไม่เขียนทับ ให้เครื่องนั้นดึงไปรวมแทน
        const cur = await readJSON(DATA_PATH);
        if (cur) return send({ etag: cur.rev, savedAt: cur.body.savedAt, existing: true });
        if (!validData(body.data)) return send({ etag: null, savedAt: null });
        return saveData(body.data, null);
      }

      const ok = await checkKey(key);
      if (ok === 'unclaimed') return send({ error: 'unclaimed' }, 404);
      if (ok !== 'ok') { await sleep(700); return send({ error: 'bad_key' }, 401); }

      if (op === 'pull') {
        const cur = await readJSON(DATA_PATH);
        if (!cur) return send({ etag: null, savedAt: null, data: null });
        const m = monthKey();
        return send({ etag: cur.rev, savedAt: cur.body.savedAt, data: cur.body.data,
          writes: cur.body.writes && cur.body.writes.month === m ? cur.body.writes.n : 0, cap: MONTHLY_WRITE_CAP });
      }
      if (op === 'push') {
        if (!validData(body.data)) return send({ error: 'bad_data' }, 400);
        return saveData(body.data, body.etag || null);
      }
      return send({ error: 'op' }, 400);
    } catch (e) {
      console.error('sync error', e && e.name, e && e.message);
      return send({ error: 'server', detail: e && e.name }, 500);
    }
  }
};
