/* NWL Task · ชุดสติกเกอร์สำหรับหน้าปกสมุด
 * วาดขึ้นใหม่ด้วย SVG ทั้งหมด (โทนดำ-แดง-ขาวแบบสมุดสะสมสติกเกอร์) — ไม่มีรูปจากภายนอก
 * window.NWLStickers = { list: [{ id, name, vb, svg }], byId, html(id) }
 */
(function () {
  'use strict';
  const R = '#D7263D', R2 = '#A3152B', K = '#141414', W = '#FFFFFF', CREAM = '#F3E9D2', PINK = '#F4A6B8', GOLD = '#F2C14E';

  const f = n => +n.toFixed(1);
  // จุดของดาว n แฉก
  const starPts = (cx, cy, ro, ri, n = 5, rot = -90) => Array.from({ length: n * 2 }, (_, i) => {
    const a = (rot + i * 180 / n) * Math.PI / 180, r = i % 2 ? ri : ro;
    return `${f(cx + Math.cos(a) * r)},${f(cy + Math.sin(a) * r)}`;
  }).join(' ');
  const HEART = 'M50 86C20 64 4 46 4 28 4 14 15 4 28 4c10 0 18 6 22 14 4-8 12-14 22-14 13 0 24 10 24 24 0 18-16 36-46 58z';
  // เทปกาวขอบหยัก (ใช้กับลาย pattern)
  const tapePath = (w, h) => {
    const zz = x0 => Array.from({ length: 7 }, (_, i) => `${x0 + (i % 2 ? 4 : 0)},${f(i * h / 6)}`);
    const left = zz(0), right = zz(w - 4).reverse();
    return `M${left.join(' L')} L${right.join(' L')}Z`;
  };

  const S = [];
  const add = (id, name, vb, svg) => S.push({ id, name, vb, svg });

  add('lips', 'ริมฝีปาก', '0 0 120 64', `
    <path fill="${R}" d="M4 30C18 10 38 4 50 12c5 3 8 3 10 1 2 2 5 2 10-1 12-8 32-2 46 18-16 4-36 2-56 4-20-2-40 0-56-4z"/>
    <path fill="${R2}" d="M4 30c16 6 36 4 56 6 20-2 40 0 56-6-12 22-32 30-56 30S16 52 4 30z"/>
    <path fill="none" stroke="#6E0B18" stroke-width="2.4" stroke-linecap="round" d="M8 31c20 6 36 4 52 6 16-2 32 0 52-6"/>
    <path fill="${W}" opacity=".5" d="M68 45c10-2 22-2 28 0-6 4-18 5-28 0z"/>
    <path fill="${W}" opacity=".35" d="M28 19c6-4 14-5 18-3-4 3-12 5-18 3z"/>`);

  add('star', 'ดาวแดง', '0 0 100 96', `
    <polygon fill="${R}" stroke="${R2}" stroke-width="2" stroke-linejoin="round" points="${starPts(50, 52, 47, 20)}"/>
    <polygon fill="${W}" opacity=".28" points="${starPts(42, 44, 12, 5)}"/>`);

  add('star-gold', 'ดาวทอง', '0 0 100 96', `
    <polygon fill="${GOLD}" stroke="#B9852A" stroke-width="2" stroke-linejoin="round" points="${starPts(50, 52, 47, 20)}"/>
    <polygon fill="${W}" opacity=".4" points="${starPts(42, 44, 11, 5)}"/>`);

  add('star-doodle', 'ดาวเส้น', '0 0 100 96', `
    <polygon fill="${K}" stroke="${K}" stroke-width="6" stroke-linejoin="round" points="${starPts(50, 52, 46, 20)}"/>
    <polygon fill="none" stroke="${W}" stroke-width="3" stroke-linejoin="round" points="${starPts(50, 52, 38, 16)}"/>
    <polygon fill="none" stroke="${W}" stroke-width="1.6" stroke-linejoin="round" stroke-dasharray="3 4" points="${starPts(50, 52, 27, 11)}"/>`);

  const bow = (c, d) => `
    <path fill="${c}" d="M60 40C40 14 8 12 10 36c2 22 32 20 50 10z"/>
    <path fill="${c}" d="M60 40c20-26 52-28 50-4-2 22-32 20-50 10z"/>
    <path fill="none" stroke="${d}" stroke-width="2.2" stroke-linecap="round" d="M56 41C44 30 28 24 18 30M64 41c12-11 28-17 38-11M54 45c-10 4-26 6-36 0M66 45c10 4 26 6 36 0"/>
    <path fill="${c}" stroke="${d}" stroke-width="1.6" stroke-linejoin="round" d="M54 46 36 93l10-6 6 9 8-46zM66 46l18 47-10-6-6 9-8-46z"/>
    <rect x="50" y="33" width="20" height="19" rx="7" fill="${d}"/>
    <path fill="${W}" opacity=".3" d="M20 30c6-6 16-6 22 0-8 0-14 2-22 0z"/>`;
  add('bow', 'โบว์แดง', '0 0 120 100', bow(R, R2));
  add('bow-black', 'โบว์ดำ', '0 0 120 100', bow('#232323', '#000'));
  add('bow-pink', 'โบว์ชมพู', '0 0 120 100', bow(PINK, '#D97994'));

  // ดิสโก้บอล: ช่องกระจกสีเทาสลับ ตัดเป็นวงกลม
  const greys = ['#F4F6F8', '#C9CED4', '#A6AEB7', '#E3E7EB', '#8B939C', '#D8DCE1', '#B8BEC5'];
  let tiles = '';
  for (let y = 18, i = 0; y < 106; y += 7.2) for (let x = 6; x < 96; x += 7.2, i++) tiles += `<rect x="${f(x)}" y="${f(y)}" width="6.6" height="6.6" fill="${greys[(i * 7 + Math.floor(y)) % greys.length]}"/>`;
  add('disco', 'ดิสโก้บอล', '0 0 100 108', `
    <defs><clipPath id="nwl-disco"><circle cx="50" cy="62" r="43"/></clipPath>
      <radialGradient id="nwl-disco-sh" cx="38%" cy="36%" r="70%"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient></defs>
    <line x1="50" y1="0" x2="50" y2="20" stroke="#6B7280" stroke-width="2"/>
    <circle cx="50" cy="62" r="44" fill="#6B7280"/>
    <g clip-path="url(#nwl-disco)">${tiles}</g>
    <circle cx="50" cy="62" r="43" fill="url(#nwl-disco-sh)"/>
    <path fill="${W}" d="M30 34c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9zM70 76c.7 4 2 5.3 6 6-4 .7-5.3 2-6 6-.7-4-2-5.3-6-6 4-.7 5.3-2 6-6z"/>`);

  add('heart', 'หัวใจแดง', '0 0 100 90', `
    <path fill="${R}" stroke="${R2}" stroke-width="2" d="${HEART}"/>
    <ellipse cx="28" cy="25" rx="10" ry="6" fill="${W}" opacity=".45" transform="rotate(-35 28 25)"/>`);

  add('heart-check', 'หัวใจตาราง', '0 0 100 90', `
    <defs><pattern id="nwl-chk" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${W}"/><rect width="7" height="7" fill="${K}"/><rect x="7" y="7" width="7" height="7" fill="${K}"/></pattern></defs>
    <path fill="url(#nwl-chk)" stroke="${K}" stroke-width="3" d="${HEART}"/>`);

  add('heart-pink', 'หัวใจชมพู', '0 0 100 90', `
    <path fill="${PINK}" stroke="#D97994" stroke-width="2" d="${HEART}"/>
    <path fill="none" stroke="${W}" stroke-width="2" stroke-dasharray="4 4" d="M50 74C26 56 14 42 14 29c0-9 7-15 15-15 8 0 14 5 21 15 7-10 13-15 21-15 8 0 15 6 15 15 0 13-12 27-36 45z"/>`);

  add('guitar', 'กีตาร์', '0 0 60 140', `
    <path fill="${K}" d="M23 17 20 3q10-6 20 0l-3 14z"/>
    <g fill="#C9CED4"><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="13" r="2.4"/><circle cx="42" cy="6" r="2.4"/><circle cx="42" cy="13" r="2.4"/></g>
    <rect x="25.5" y="15" width="9" height="72" rx="1.5" fill="#3B2A20"/>
    <g stroke="#D9C9A3" stroke-width="1">${Array.from({ length: 9 }, (_, i) => `<line x1="25.5" x2="34.5" y1="${22 + i * 7.5}" y2="${22 + i * 7.5}"/>`).join('')}</g>
    <path fill="${R}" stroke="${R2}" stroke-width="1.6" d="M10 90q-4-12 6-14 6 0 8 8h12q2-8 8-8 10 2 6 16 8 12 2 28-6 16-22 16T8 120q-6-16 2-30z"/>
    <path fill="${W}" d="M36 94c8 2 12 10 10 20-2 8-8 12-14 12l-2-18z" opacity=".92"/>
    <rect x="23" y="96" width="14" height="5" rx="1" fill="${K}"/><rect x="23" y="107" width="14" height="5" rx="1" fill="${K}"/>
    <rect x="22" y="119" width="16" height="3.5" rx="1" fill="#9AA1A9"/>
    <g fill="#E8E8E8"><circle cx="44" cy="118" r="2.2"/><circle cx="40" cy="126" r="2.2"/><circle cx="47" cy="124" r="2"/></g>
    <g stroke="${W}" stroke-width=".6" opacity=".75"><line x1="28" y1="8" x2="28" y2="120"/><line x1="30" y1="8" x2="30" y2="120"/><line x1="32" y1="8" x2="32" y2="120"/></g>`);

  add('cherry', 'เชอร์รี่', '0 0 100 100', `
    <path fill="none" stroke="#3D6B2E" stroke-width="3.4" stroke-linecap="round" d="M32 58C38 36 48 22 62 12M66 60C64 40 64 26 62 12"/>
    <path fill="#5A9A3C" d="M62 12c10-10 26-10 32-2-10 8-22 8-32 2z"/>
    <circle cx="32" cy="70" r="20" fill="${R}"/><circle cx="66" cy="74" r="20" fill="${R}"/>
    <path fill="${R2}" d="M32 90a20 20 0 0 0 20-20c0 14-10 22-24 20zM66 94a20 20 0 0 0 20-20c0 14-10 22-24 20z"/>
    <ellipse cx="25" cy="63" rx="5" ry="3.4" fill="${W}" opacity=".6" transform="rotate(-35 25 63)"/>
    <ellipse cx="59" cy="67" rx="5" ry="3.4" fill="${W}" opacity=".6" transform="rotate(-35 59 67)"/>`);

  add('eye', 'ดวงตา', '0 0 120 76', `
    <g stroke="${K}" stroke-width="3" stroke-linecap="round">${[[24, 22, 16, 8], [40, 14, 36, 2], [60, 11, 60, 0], [80, 14, 84, 2], [96, 22, 104, 8]].map(([a, b, c, d]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`).join('')}</g>
    <path fill="${W}" stroke="${K}" stroke-width="4" d="M6 42Q60-8 114 42 60 92 6 42z"/>
    <circle cx="60" cy="42" r="19" fill="#4A4A4A"/><circle cx="60" cy="42" r="19" fill="none" stroke="${K}" stroke-width="2"/>
    <circle cx="60" cy="42" r="8.5" fill="${K}"/><circle cx="66" cy="35" r="4.5" fill="${W}"/>`);

  add('bolt', 'สายฟ้า', '0 0 70 110', `
    <path fill="${GOLD}" stroke="${K}" stroke-width="3.5" stroke-linejoin="round" d="M41 3 7 63h24l-8 44 42-68H39l10-36z"/>
    <path fill="${W}" opacity=".45" d="M38 10 18 50h8z"/>`);

  add('daisy', 'ดอกเดซี่', '0 0 100 100', `
    ${Array.from({ length: 12 }, (_, i) => `<ellipse cx="50" cy="24" rx="8.5" ry="20" fill="${W}" stroke="#D5D9DD" stroke-width="1.4" transform="rotate(${i * 30} 50 50)"/>`).join('')}
    <circle cx="50" cy="50" r="13" fill="${GOLD}" stroke="#D49A2A" stroke-width="1.6"/>
    <g fill="#C98516">${[[46, 46], [54, 47], [50, 53], [44, 53], [56, 54]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>`);

  add('smiley', 'หน้ายิ้ม', '0 0 100 100', `
    <circle cx="50" cy="50" r="45" fill="${GOLD}" stroke="${K}" stroke-width="4"/>
    <ellipse cx="35" cy="40" rx="5" ry="8" fill="${K}"/><ellipse cx="65" cy="40" rx="5" ry="8" fill="${K}"/>
    <path fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round" d="M28 60q22 22 44 0"/>
    <circle cx="24" cy="58" r="6" fill="${PINK}" opacity=".8"/><circle cx="76" cy="58" r="6" fill="${PINK}" opacity=".8"/>`);

  add('moon', 'พระจันทร์', '0 0 100 100', `
    <path fill="${CREAM}" stroke="#C8B27A" stroke-width="2" d="M60 6a44 44 0 1 0 34 66A37 37 0 1 1 60 6z"/>
    <circle cx="40" cy="64" r="5" fill="#E2CF9C"/><circle cx="30" cy="40" r="3.4" fill="#E2CF9C"/><circle cx="52" cy="82" r="3" fill="#E2CF9C"/>
    <polygon fill="${GOLD}" points="${starPts(80, 24, 9, 3.6)}"/><polygon fill="${GOLD}" points="${starPts(90, 46, 5, 2)}"/>`);

  add('sparkle', 'ประกาย', '0 0 100 100', `
    <path fill="${W}" stroke="${K}" stroke-width="2.4" stroke-linejoin="round" d="M50 4c4 32 14 42 46 46-32 4-42 14-46 46-4-32-14-42-46-46 32-4 42-14 46-46z"/>`);

  // เทปวาชิ
  const tape = (id, name, pat, op = .92) => add(id, name, '0 0 160 40', `<defs>${pat}</defs><path d="${tapePath(160, 40)}" fill="url(#nwl-${id})" opacity="${op}"/>`);
  tape('tape-red', 'เทปลายทาง', `<pattern id="nwl-tape-red" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="${W}"/><rect width="6" height="12" fill="${R}"/></pattern>`);
  tape('tape-check', 'เทปตารางขาวดำ', `<pattern id="nwl-tape-check" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${W}"/><rect width="6" height="6" fill="${K}"/><rect x="6" y="6" width="6" height="6" fill="${K}"/></pattern>`);
  tape('tape-pink', 'เทปชมพูจุด', `<pattern id="nwl-tape-pink" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${PINK}"/><circle cx="4" cy="4" r="2.2" fill="${W}"/><circle cx="11" cy="11" r="2.2" fill="${W}"/></pattern>`, .9);

  add('butterfly', 'ผีเสื้อ', '0 0 120 92', `
    <path fill="${K}" d="M58 40C46 10 16 2 8 16c-6 12 8 30 48 30zM62 40c12-30 42-38 50-24 6 12-8 30-48 30zM56 48C28 48 14 62 22 78c8 12 26 4 34-24zM64 48c28 0 42 14 34 30-8 12-26 4-34-24z"/>
    <g fill="${PINK}"><circle cx="26" cy="22" r="7"/><circle cx="94" cy="22" r="7"/><circle cx="34" cy="68" r="5"/><circle cx="86" cy="68" r="5"/></g>
    <g fill="${W}"><circle cx="16" cy="30" r="2.6"/><circle cx="104" cy="30" r="2.6"/></g>
    <rect x="56.5" y="30" width="7" height="44" rx="3.5" fill="#3A3A3A"/>
    <path fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round" d="M58 32C54 20 48 14 42 12M62 32c4-12 10-18 16-20"/>`);

  add('coffee', 'กาแฟ', '0 0 90 100', `
    <path fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round" d="M30 6c-6 6 6 10 0 18M46 4c-6 6 6 10 0 18M62 6c-6 6 6 10 0 18"/>
    <path fill="none" stroke="${K}" stroke-width="7" d="M70 46c18-4 18 26 0 22"/>
    <path fill="${W}" stroke="${K}" stroke-width="3" d="M12 32h62l-6 56q-1 8-9 8H27q-8 0-9-8z"/>
    <path fill="${R}" d="M15 52h56l-2 18H17z"/>
    <path fill="${W}" d="M43 56c3-4 9-1 6 4l-6 5-6-5c-3-5 3-8 6-4z"/>`);

  add('notes', 'โน้ตดนตรี', '0 0 90 100', `
    <path fill="${K}" d="M30 14 80 2v14L30 28z"/>
    <rect x="26" y="14" width="5" height="62" fill="${K}"/><rect x="75" y="2" width="5" height="62" fill="${K}"/>
    <ellipse cx="18" cy="78" rx="13" ry="9.5" fill="${K}" transform="rotate(-22 18 78)"/>
    <ellipse cx="67" cy="66" rx="13" ry="9.5" fill="${K}" transform="rotate(-22 67 66)"/>`);

  add('cat', 'แมวดำ', '0 0 100 94', `
    <path fill="${K}" d="M14 6l24 22h24L86 6l4 44c0 24-18 40-40 40S10 74 10 50z"/>
    <path fill="${PINK}" d="M20 18l10 10-10 6zM80 18 70 28l10 6z" opacity=".8"/>
    <ellipse cx="34" cy="50" rx="9" ry="10" fill="#C9E265"/><ellipse cx="66" cy="50" rx="9" ry="10" fill="#C9E265"/>
    <ellipse cx="34" cy="50" rx="2.4" ry="8" fill="${K}"/><ellipse cx="66" cy="50" rx="2.4" ry="8" fill="${K}"/>
    <path fill="${PINK}" d="M45 64h10l-5 6z"/>
    <path fill="none" stroke="${W}" stroke-width="1.6" stroke-linecap="round" d="M40 68 14 64M40 72l-24 6M60 68l26-4M60 72l24 6"/>`);

  add('flame', 'เปลวไฟ', '0 0 80 110', `
    <path fill="#E4572E" stroke="${R2}" stroke-width="2" d="M40 4c4 22 34 34 34 66 0 22-16 36-34 36S6 92 6 70c0-18 12-24 14-38 8 8 8 16 8 22 6-16 16-28 12-50z"/>
    <path fill="${GOLD}" d="M40 50c2 12 18 18 18 36 0 12-8 18-18 18s-18-6-18-18c0-10 6-14 8-20 4 4 4 8 4 12 4-8 8-16 6-28z"/>`);

  add('vinyl', 'แผ่นเสียง', '0 0 100 100', `
    <circle cx="50" cy="50" r="47" fill="${K}"/>
    <g fill="none" stroke="#333" stroke-width="1.2">${[40, 34, 28, 22].map(r => `<circle cx="50" cy="50" r="${r}"/>`).join('')}</g>
    <path fill="none" stroke="${W}" stroke-width="2.4" stroke-linecap="round" opacity=".35" d="M20 30a36 36 0 0 1 18-14M82 70a36 36 0 0 1-18 14"/>
    <circle cx="50" cy="50" r="15" fill="${R}"/><circle cx="50" cy="50" r="2.6" fill="${CREAM}"/>
    <path fill="none" stroke="${W}" stroke-width="1.2" opacity=".8" d="M41 46h18M43 54h14"/>`);

  add('ticket', 'ตั๋ว', '0 0 150 70', `
    <path fill="${CREAM}" d="M6 4h138v24a8 8 0 0 0 0 14v24H6V42a8 8 0 0 0 0-14z"/>
    <path fill="none" stroke="${R}" stroke-width="2" stroke-dasharray="5 3" d="M14 12h122v46H14z"/>
    <line x1="112" y1="12" x2="112" y2="58" stroke="${R}" stroke-width="1.4" stroke-dasharray="3 3"/>
    <text x="63" y="38" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="15" font-weight="700" fill="${R}" letter-spacing="1.5">ADMIT ONE</text>
    <text x="63" y="52" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="8" fill="${K}" letter-spacing="1">No. 000127</text>
    <polygon fill="${R}" points="${starPts(124, 35, 8, 3.4)}"/>`);

  add('polaroid', 'รูปโพลารอยด์', '0 0 100 118', `
    <defs><linearGradient id="nwl-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7B9C8"/><stop offset="1" stop-color="#9EC3EE"/></linearGradient></defs>
    <rect x="2" y="2" width="96" height="114" rx="2" fill="${W}" stroke="#E2E2E2"/>
    <rect x="9" y="9" width="82" height="80" fill="url(#nwl-sky)"/>
    <circle cx="66" cy="38" r="11" fill="#FFF1B8"/>
    <path fill="#6E8F74" d="M9 89V70c14-10 24-10 36 0 12-10 30-12 46-2v21z"/>
    <path fill="none" stroke="#6B6B6B" stroke-width="1.6" stroke-linecap="round" d="M30 104c6-4 10 4 16 0s10 4 16 0"/>`);

  add('planet', 'ดาวเสาร์', '0 0 120 84', `
    <path fill="none" stroke="${GOLD}" stroke-width="6" d="M24 50C4 58 2 70 22 70c20 0 56-10 76-24 18-12 16-22-4-18"/>
    <circle cx="60" cy="42" r="30" fill="${PINK}"/>
    <path fill="none" stroke="#E07E99" stroke-width="5" d="M34 32c16 6 36 6 52 0M31 46c18 6 40 6 58 0"/>
    <path fill="none" stroke="${GOLD}" stroke-width="6" stroke-linecap="round" d="M30 63c20 2 46-6 64-18"/>`);

  add('rose', 'กุหลาบ', '0 0 90 120', `
    <path fill="none" stroke="#3D6B2E" stroke-width="4" stroke-linecap="round" d="M45 58c0 20-2 40 2 60"/>
    <path fill="#5A9A3C" d="M46 86C30 72 14 76 10 84c12 8 26 8 36 2zM47 98c14-14 30-12 34-4-12 8-24 8-34 4z"/>
    <path fill="${R}" d="M45 6c18 0 34 12 32 30-2 20-16 28-32 28S12 56 12 36C10 18 26 6 45 6z"/>
    <path fill="none" stroke="#8D0F22" stroke-width="2.6" stroke-linecap="round" d="M45 22c8 0 12 6 10 12-2 7-12 8-16 2-3-5 1-10 6-9M30 26c-6 10 0 24 14 26 12 2 22-6 22-18M60 14c8 6 10 14 8 22"/>`);

  add('evil-star', 'ดาวกระพริบ', '0 0 100 100', `
    <polygon fill="${K}" points="${starPts(50, 50, 48, 9, 8, -90)}"/>
    <polygon fill="${W}" points="${starPts(50, 50, 30, 6, 8, -67.5)}"/>
    <circle cx="50" cy="50" r="6" fill="${R}"/>`);

  const byId = Object.fromEntries(S.map(s => [s.id, s]));
  const html = id => {
    const s = byId[id];
    return s ? `<svg class="st-svg" viewBox="${s.vb}" aria-hidden="true" focusable="false">${s.svg}</svg>` : '';
  };
  window.NWLStickers = { list: S, byId, html };
})();
