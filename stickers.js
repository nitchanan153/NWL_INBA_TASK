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
  const add = (id, name, vb, svg, cat) => S.push({ id, name, vb, svg, cat });
  // ดอกไม้จิ๋ว 5 กลีบ (ใช้ในลายเทป)
  const petalsAt = (cx, cy, r, c) => Array.from({ length: 5 }, (_, i) => { const a = i * 72 * Math.PI / 180; return `<circle cx="${f(cx + Math.cos(a) * r)}" cy="${f(cy + Math.sin(a) * r)}" r="${f(r * .7)}" fill="${c}"/>`; }).join('') + `<circle cx="${cx}" cy="${cy}" r="${f(r * .55)}" fill="${GOLD}"/>`;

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


  /* =========================================================
   * ชุดเพิ่มเติม (วาดใหม่ทั้งหมด ในสไตล์สมุดสะสมสติกเกอร์)
   * ========================================================= */
  const O = '#F08A3C', G = '#6BAF5B', G2 = '#2F6B2A', B = '#5B8DEF', NAVY = '#26355D', BR = '#A86F45', LAV = '#B9A6E0', MINT = '#9ED9C0', YEL = '#FFD84D', PK2 = '#D97994', SIL = '#9AA1A9';
  const FD = "'Bai Jamjuree', 'IBM Plex Sans Thai Looped', system-ui, sans-serif", FH = "Sriracha, 'Bai Jamjuree', cursive", FM = 'ui-monospace, Menlo, monospace';
  const THAI_MARK = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g;
  // ข้อความใน SVG: ถ้ายาวเกินกรอบจะบีบให้พอดี (ไม่ยืดถ้าสั้นกว่า)
  const T = (x, y, t, size, fill, o = {}) => {
    const thai = /[\u0E00-\u0E7F]/.test(t), n = t.replace(THAI_MARK, '').length;
    const est = n * size * (o.font === FM ? .62 : thai ? .5 : o.font === FH ? .5 : .62) + (o.ls || 0) * n;
    return `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" font-family="${o.font || FD}" font-size="${size}" font-weight="${o.wt || 700}" fill="${fill}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.w && est > o.w ? ` textLength="${o.w}" lengthAdjust="spacingAndGlyphs"` : ''}${o.tr ? ` transform="${o.tr}"` : ''}>${t}</text>`;
  };
  const ging = (id, c, bg = W, s = 12) => `<pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><rect width="${s}" height="${s}" fill="${bg}"/><rect width="${s / 2}" height="${s}" fill="${c}" opacity=".45"/><rect width="${s}" height="${s / 2}" fill="${c}" opacity=".45"/></pattern>`;
  const glit = (id, base, d) => `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="${base}"/><circle cx="2" cy="2" r="1" fill="${d[0]}"/><circle cx="6.5" cy="3.5" r=".8" fill="${d[1]}"/><circle cx="4" cy="7" r="1.1" fill="${d[2]}"/><circle cx="8" cy="8" r=".6" fill="${d[0]}"/><circle cx="1" cy="6" r=".5" fill="${d[1]}"/></pattern>`;
  const puff = (id, a, b) => `<radialGradient id="${id}" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
  const lin = (id, stops, x2 = 1, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map((c, i) => `<stop offset="${(i / (stops.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  // หน้าตาน่ารัก (ตา 2 จุด ปากยิ้ม แก้มชมพู)
  const cute = (cx, cy, s = 1, col = K) => `<g fill="${col}"><ellipse cx="${f(cx - 9 * s)}" cy="${f(cy)}" rx="${f(2.4 * s)}" ry="${f(3.2 * s)}"/><ellipse cx="${f(cx + 9 * s)}" cy="${f(cy)}" rx="${f(2.4 * s)}" ry="${f(3.2 * s)}"/></g><path d="M${f(cx - 3.5 * s)} ${f(cy + 4 * s)}q${f(3.5 * s)} ${f(3.5 * s)} ${f(7 * s)} 0" fill="none" stroke="${col}" stroke-width="${f(1.8 * s)}" stroke-linecap="round"/><g fill="${PINK}" opacity=".85"><ellipse cx="${f(cx - 15 * s)}" cy="${f(cy + 4.5 * s)}" rx="${f(4 * s)}" ry="${f(2.4 * s)}"/><ellipse cx="${f(cx + 15 * s)}" cy="${f(cy + 4.5 * s)}" rx="${f(4 * s)}" ry="${f(2.4 * s)}"/></g>`;
  const spiralD = (cx, cy, turns, step) => { let d = ''; const N = turns * 30; for (let i = 0; i <= N; i++) { const t = i / N * turns * 2 * Math.PI, r = 1.5 + t * step; d += (i ? 'L' : 'M') + f(cx + Math.cos(t) * r) + ' ' + f(cy + Math.sin(t) * r); } return d; };
  const SP = starPts(50, 52, 46, 20);

  /* ---------- ดาว ---------- */
  const star = (id, name, fill, stroke, sw, defs = '', extra = '') => add(id, name, '0 0 100 96', `${defs ? `<defs>${defs}</defs>` : ''}<polygon fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" points="${SP}"/>${extra}`, 'star');
  const shine = `<polygon fill="${W}" opacity=".35" points="${starPts(40, 42, 11, 4.5)}"/>`;
  star('star-glitter-pink', 'ดาวกลิตเตอร์ชมพู', 'url(#nwl-sgp)', '#B8326E', 2.5, glit('nwl-sgp', '#E85D9C', [W, '#FFC1DC', '#9E2A5E']), shine);
  star('star-glitter-blue', 'ดาวกลิตเตอร์ฟ้า', 'url(#nwl-sgb)', '#1F3F8F', 2.5, glit('nwl-sgb', '#3D6FD8', [W, '#9EC3EE', '#1F3F8F']), shine);
  star('star-glitter-gold', 'ดาวกลิตเตอร์ทอง', 'url(#nwl-sgo)', '#A8741A', 2.5, glit('nwl-sgo', '#E2A72E', [W, '#FFE9A8', '#A8741A']), shine);
  star('star-puffy-pink', 'ดาวนุ่มชมพู', 'url(#nwl-spp)', '#D26792', 2, puff('nwl-spp', '#FFE0EC', '#F07DAA'), `<ellipse cx="40" cy="40" rx="9" ry="5" fill="${W}" opacity=".75" transform="rotate(-30 40 40)"/>`);
  star('star-puffy-blue', 'ดาวนุ่มฟ้า', 'url(#nwl-spb)', '#4A73C4', 2, puff('nwl-spb', '#E2EEFF', '#6E9CE8'), `<ellipse cx="40" cy="40" rx="9" ry="5" fill="${W}" opacity=".75" transform="rotate(-30 40 40)"/>`);
  star('star-silver', 'ดาวเงิน', 'url(#nwl-ssv)', '#7A818A', 2, lin('nwl-ssv', ['#F7F8FA', '#AEB4BC', '#EEF0F3', '#8D949C', '#E1E4E8']), shine);
  star('star-patch', 'ดาวผ้าปัก', NAVY, GOLD, 6, '', `<polygon fill="none" stroke="${W}" stroke-width="2" stroke-dasharray="3 3" stroke-linejoin="round" points="${starPts(50, 52, 33, 14)}"/>`);
  star('star-gingham', 'ดาวผ้าตาราง', 'url(#nwl-sgg)', R, 3, ging('nwl-sgg', R));
  star('star-spiral', 'ดาวก้นหอย', K, K, 3, '', `<path d="${spiralD(50, 55, 2, 1.25)}" fill="none" stroke="${W}" stroke-width="2.2" stroke-linecap="round"/>`);
  star('star-face', 'ดาวยิ้ม', YEL, '#C98B1E', 2.5, '', cute(50, 54, 1.1));
  star('star-cat', 'ดาวแมวดำ', GOLD, K, 3, '', `<g transform="translate(50 56) scale(.74) translate(-50 -56)"><path d="M33 68q-3-14 3-22l-1-13 10 8q5-2 10 0l10-8-1 13q6 8 3 22-4 8-17 8t-17-8z" fill="${K}"/><circle cx="43" cy="58" r="4.8" fill="${W}"/><circle cx="57" cy="58" r="4.8" fill="${W}"/><circle cx="43.5" cy="58.5" r="2.3" fill="${K}"/><circle cx="57.5" cy="58.5" r="2.3" fill="${K}"/></g>`);

  /* ---------- หัวใจ ---------- */
  const heart = (id, name, fill, stroke, sw, defs = '', extra = '') => add(id, name, '0 0 100 90', `${defs ? `<defs>${defs}</defs>` : ''}<path d="${HEART}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>${extra}`, 'star');
  const heartIn = c => `<path d="${HEART}" fill="none" stroke="${c}" stroke-width="2.4" stroke-dasharray="4 3.5" transform="translate(50 46) scale(.8) translate(-50 -46)"/>`;
  heart('heart-gingham', 'หัวใจผ้าตาราง', 'url(#nwl-hg)', R, 3, ging('nwl-hg', R));
  heart('heart-denim', 'หัวใจยีนส์', 'url(#nwl-hd)', '#2F4F80', 3, `<pattern id="nwl-hd" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="6" height="6" fill="#4F74A8"/><rect width="3" height="6" fill="#5C82B8"/></pattern>`, heartIn('#F0A83A'));
  heart('heart-glitter', 'หัวใจกลิตเตอร์', 'url(#nwl-hgl)', R2, 2.5, glit('nwl-hgl', R, ['#FF9FB2', W, '#8E0F22']), `<ellipse cx="28" cy="25" rx="9" ry="5" fill="${W}" opacity=".5" transform="rotate(-35 28 25)"/>`);
  heart('heart-puffy', 'หัวใจนุ่ม', 'url(#nwl-hp)', '#D9688F', 2, puff('nwl-hp', '#FFE3EC', '#F27FA5'), `<ellipse cx="29" cy="24" rx="10" ry="6" fill="${W}" opacity=".75" transform="rotate(-35 29 24)"/>`);
  heart('heart-patch', 'หัวใจผ้าปัก', R, PINK, 6, '', heartIn(W));

  /* ---------- แมว ---------- */
  const CATHEAD = 'M14 34 18 5l22 16q10-3 20 0L82 5l4 29q8 14 4 30-6 28-40 28T10 64Q6 48 14 34z';
  const catHead = (id, body, o = {}) => {
    const eyes = o.dark
      ? `<ellipse cx="36" cy="56" rx="6.5" ry="7.5" fill="#E9D46A"/><ellipse cx="64" cy="56" rx="6.5" ry="7.5" fill="#E9D46A"/><ellipse cx="36" cy="56" rx="2.2" ry="6" fill="${K}"/><ellipse cx="64" cy="56" rx="2.2" ry="6" fill="${K}"/>`
      : `<ellipse cx="36" cy="56" rx="5.5" ry="6.5" fill="${o.eye || K}"/><ellipse cx="64" cy="56" rx="5.5" ry="6.5" fill="${o.eye || K}"/><circle cx="38" cy="53.5" r="2" fill="${W}"/><circle cx="66" cy="53.5" r="2" fill="${W}"/>`;
    return `<defs><clipPath id="nwl-${id}-c"><path d="${CATHEAD}"/></clipPath></defs>
      <path d="${CATHEAD}" fill="${body}"/><g clip-path="url(#nwl-${id}-c)">${o.extra || ''}</g>
      <path d="${CATHEAD}" fill="none" stroke="${o.stroke || K}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M21 26 23 13 34 22zM79 26 77 13 66 22z" fill="${o.ear || PINK}"/>${eyes}
      <path d="M46.5 65h7l-3.5 3.5z" fill="${PK2}"/>
      <path d="M50 68.5q-3.5 5-8 2M50 68.5q3.5 5 8 2" fill="none" stroke="${o.mouth || K}" stroke-width="2" stroke-linecap="round"/>
      <g fill="${PINK}" opacity=".75"><ellipse cx="25" cy="70" rx="6" ry="3.6"/><ellipse cx="75" cy="70" rx="6" ry="3.6"/></g>`;
  };
  const catFace = (id, name, body, o) => add(id, name, '0 0 100 96', catHead(id, body, o), 'animal');
  const CALICO = `<path d="M0 0h46v34Q30 46 4 42z" fill="${O}"/><path d="M58 0h42v48Q82 52 66 36z" fill="#3A3A3A"/>`;
  catFace('cat-calico', 'แมวสามสี', W, { extra: CALICO });
  catFace('cat-orange', 'แมวส้ม', '#F2A65A', { extra: `<path d="M4 52h14M4 60h12M82 52h14M84 60h12" stroke="#C9742C" stroke-width="3" stroke-linecap="round"/>` });
  catFace('cat-gray', 'แมวเทาฟ้า', '#A9B7C9', { eye: '#2F4A6B', extra: `<ellipse cx="50" cy="84" rx="16" ry="10" fill="#DCE3EC"/>` });
  catFace('cat-pink', 'แมวชมพู', '#F49AC1', { ear: '#FFD6E6', stroke: '#9E3A6B', extra: `<path d="M42 22l8 10 8-10" fill="none" stroke="#D96A9E" stroke-width="3" stroke-linecap="round"/>` });
  catFace('cat-tux', 'แมวทักซิโด้', '#1E1E1E', { dark: true, stroke: '#000', extra: `<ellipse cx="50" cy="80" rx="20" ry="15" fill="${W}"/>` });
  catFace('cat-siamese', 'แมววิเชียรมาศ', CREAM, { eye: '#3B6FD0', ear: '#6B4A3A', extra: `<ellipse cx="50" cy="68" rx="21" ry="18" fill="#8A6A55" opacity=".5"/>` });
  add('cat-box', 'แมวในกล่อง', '0 0 100 100', `
    <path d="M12 52 2 38h38l10 14zM88 52l10-14H60L50 52z" fill="#C48D52" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    <g transform="translate(23 2) scale(.54)">${catHead('cat-box', W, { extra: `<path d="M58 0h42v48Q82 52 66 36z" fill="#3A3A3A"/>` })}</g>
    <path d="M10 52h80v44H10z" fill="#D9A868" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="43" y="52" width="14" height="44" fill="#F1DDB0" opacity=".75"/>
    <g fill="${W}" stroke="${K}" stroke-width="2"><ellipse cx="37" cy="52" rx="7" ry="4.5"/><ellipse cx="63" cy="52" rx="7" ry="4.5"/></g>`, 'animal');
  add('cat-loaf', 'แมวหลับ', '0 0 120 80', `
    <path d="M14 38 18 14l16 12zM40 28l12-16 6 20z" fill="#F2A65A" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M12 76Q2 76 4 58Q6 32 34 28H88Q114 30 116 58Q118 76 106 76z" fill="#F2A65A" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M72 30q5 10 0 22M86 30q5 10 0 22M100 34q4 9 0 18" fill="none" stroke="#C9742C" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M18 50q4 4 8 0M38 50q4 4 8 0" fill="none" stroke="${K}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M29.5 56h5l-2.5 2.5z" fill="${PK2}"/>
    <g fill="${PINK}" opacity=".8"><ellipse cx="13" cy="58" rx="5" ry="3"/><ellipse cx="50" cy="58" rx="5" ry="3"/></g>
    <g fill="${W}" stroke="${K}" stroke-width="2"><ellipse cx="26" cy="75" rx="8" ry="4"/><ellipse cx="46" cy="75" rx="8" ry="4"/></g>
    ${T(98, 20, 'z', 14, K)}${T(108, 10, 'z', 10, K)}`, 'animal');

  /* ---------- สัตว์อื่น ---------- */
  add('frog', 'กบ', '0 0 110 88', `
    <ellipse cx="55" cy="56" rx="50" ry="30" fill="#7CC46A" stroke="${G2}" stroke-width="3"/>
    <g fill="#7CC46A" stroke="${G2}" stroke-width="3"><circle cx="30" cy="26" r="16"/><circle cx="80" cy="26" r="16"/></g>
    <g fill="${W}"><circle cx="30" cy="26" r="10"/><circle cx="80" cy="26" r="10"/></g>
    <g fill="${K}"><circle cx="31" cy="27" r="5.5"/><circle cx="81" cy="27" r="5.5"/></g>
    <g fill="${W}"><circle cx="33" cy="24.5" r="2"/><circle cx="83" cy="24.5" r="2"/></g>
    <path d="M38 60q17 14 34 0" fill="none" stroke="${G2}" stroke-width="3" stroke-linecap="round"/>
    <g fill="${PINK}" opacity=".85"><ellipse cx="22" cy="60" rx="7" ry="4"/><ellipse cx="88" cy="60" rx="7" ry="4"/></g>`, 'animal');
  const bear = (id, name, fur, inner, muzzle, band) => add(id, name, '0 0 100 106', `
    <g fill="${fur}" stroke="${K}" stroke-width="3"><circle cx="22" cy="26" r="13"/><circle cx="78" cy="26" r="13"/></g>
    <g fill="${inner}"><circle cx="22" cy="26" r="6.5"/><circle cx="78" cy="26" r="6.5"/></g>
    <ellipse cx="50" cy="54" rx="38" ry="34" fill="${fur}" stroke="${K}" stroke-width="3"/>
    <path d="M16 78Q50 98 84 78L50 104z" fill="${band}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <g fill="${W}" opacity=".9"><circle cx="38" cy="88" r="2"/><circle cx="52" cy="93" r="2"/><circle cx="62" cy="86" r="2"/><circle cx="49" cy="99" r="1.6"/></g>
    <ellipse cx="50" cy="64" rx="14" ry="10" fill="${muzzle}"/>
    <ellipse cx="50" cy="59" rx="5.5" ry="3.8" fill="${K}"/>
    <path d="M50 62v4M44 68q6 4 12 0" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round"/>
    <g fill="${K}"><circle cx="35" cy="48" r="3.6"/><circle cx="65" cy="48" r="3.6"/></g>
    <g fill="${PINK}" opacity=".8"><ellipse cx="25" cy="60" rx="6" ry="3.4"/><ellipse cx="75" cy="60" rx="6" ry="3.4"/></g>`, 'animal');
  bear('bear', 'หมีผ้าพันคอ', BR, '#E3B48A', '#F1D2AE', R);
  bear('bear-polar', 'หมีขาว', W, PINK, '#EEF2F6', B);
  add('bunny', 'กระต่ายหูตก', '0 0 110 100', `
    <ellipse cx="55" cy="54" rx="34" ry="31" fill="#F3E6D6" stroke="${K}" stroke-width="3"/>
    <g fill="#F3E6D6" stroke="${K}" stroke-width="3"><path d="M32 30Q12 34 10 62q-1 18 10 18 10 0 14-22 3-16 4-26z"/><path d="M78 30q20 4 22 32 1 18-10 18-10 0-14-22-3-16-4-26z"/></g>
    <g fill="#F7C6D0"><path d="M28 40q-10 6-11 22 0 10 4 10 5 0 8-16 2-9 2-16z"/><path d="M82 40q10 6 11 22 0 10-4 10-5 0-8-16-2-9-2-16z"/></g>
    <path d="M48 24q3-8 7-2 4-6 7 2" fill="none" stroke="${K}" stroke-width="2.4" stroke-linecap="round"/>
    <g fill="${K}"><circle cx="44" cy="54" r="3.6"/><circle cx="66" cy="54" r="3.6"/></g><g fill="${W}"><circle cx="45.2" cy="52.8" r="1.2"/><circle cx="67.2" cy="52.8" r="1.2"/></g>
    <ellipse cx="55" cy="61" rx="3.4" ry="2.4" fill="${PK2}"/>
    <path d="M49 65q3 4 6 0q3 4 6 0" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round"/>
    <g fill="${PINK}" opacity=".85"><ellipse cx="37" cy="64" rx="5" ry="3"/><ellipse cx="73" cy="64" rx="5" ry="3"/></g>`, 'animal');
  add('duck', 'เป็ดเหลือง', '0 0 100 90', `
    <path d="M12 60Q10 42 30 42Q30 16 54 14Q78 14 78 38Q78 46 74 50Q96 44 94 62Q92 86 54 86Q16 86 12 60z" fill="${YEL}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M76 32q16-2 18 6-8 6-18 4z" fill="${O}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="62" cy="30" r="4" fill="${K}"/><circle cx="63.4" cy="28.6" r="1.3" fill="${W}"/>
    <ellipse cx="66" cy="40" rx="5" ry="3" fill="${PINK}" opacity=".85"/>
    <path d="M34 60q14-12 30 0-10 12-30 0z" fill="#F5C430" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`, 'animal');
  add('chick', 'ลูกเจี๊ยบ', '0 0 90 100', `
    <circle cx="45" cy="44" r="27" fill="${YEL}" stroke="${K}" stroke-width="3"/>
    <path d="M40 18q2-10 6-2 4-8 6 2" fill="none" stroke="${K}" stroke-width="2.4" stroke-linecap="round"/>
    <g fill="${K}"><circle cx="36" cy="42" r="3.2"/><circle cx="54" cy="42" r="3.2"/></g>
    <path d="M41 48h8l-4 5z" fill="${O}" stroke="${K}" stroke-width="1.5" stroke-linejoin="round"/>
    <g fill="${PINK}" opacity=".85"><ellipse cx="28" cy="50" rx="5" ry="3"/><ellipse cx="62" cy="50" rx="5" ry="3"/></g>
    <path d="M8 58l9 8 9-10 9 10 10-10 9 10 9-10 9 10 9-8Q86 96 45 96T8 58z" fill="${CREAM}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    <g fill="#E6D6B0"><circle cx="28" cy="80" r="3"/><circle cx="58" cy="84" r="2.4"/><circle cx="66" cy="72" r="2"/></g>`, 'animal');
  const DOGHEAD = 'M16 36 20 8l20 15q10-3 20 0L80 8l4 28q8 14 4 28-6 28-38 28T12 64Q8 50 16 36z';
  add('shiba', 'หมาชิบะ', '0 0 100 96', `<defs><clipPath id="nwl-shiba-c"><path d="${DOGHEAD}"/></clipPath></defs>
    <path d="${DOGHEAD}" fill="#E59A4C"/><g clip-path="url(#nwl-shiba-c)"><ellipse cx="50" cy="78" rx="26" ry="20" fill="${W}"/><ellipse cx="26" cy="70" rx="12" ry="9" fill="${W}"/><ellipse cx="74" cy="70" rx="12" ry="9" fill="${W}"/></g>
    <path d="${DOGHEAD}" fill="none" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M23 29 25 17 34 25zM77 29 75 17 66 25z" fill="#F6C28B"/>
    <g fill="#FFF4E2"><circle cx="37" cy="45" r="3"/><circle cx="63" cy="45" r="3"/></g>
    <g fill="${K}"><circle cx="37" cy="54" r="4"/><circle cx="63" cy="54" r="4"/><ellipse cx="50" cy="65" rx="6" ry="4"/></g><g fill="${W}"><circle cx="38.4" cy="52.6" r="1.3"/><circle cx="64.4" cy="52.6" r="1.3"/></g>
    <path d="M50 69v3M44 75q6 4 12 0" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round"/>`, 'animal');
  add('dachshund', 'หมาไส้กรอก', '0 0 142 76', `
    <path d="M22 40q-12-6-16-18" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M22 40q-12-6-16-18" fill="none" stroke="${BR}" stroke-width="3.5" stroke-linecap="round"/>
    <g fill="${BR}" stroke="${K}" stroke-width="2.5"><rect x="26" y="50" width="9" height="20" rx="4"/><rect x="40" y="50" width="9" height="20" rx="4"/><rect x="82" y="50" width="9" height="20" rx="4"/><rect x="96" y="50" width="9" height="20" rx="4"/></g>
    <rect x="18" y="30" width="96" height="30" rx="15" fill="${BR}" stroke="${K}" stroke-width="3"/>
    <circle cx="112" cy="28" r="17" fill="${BR}" stroke="${K}" stroke-width="3"/>
    <ellipse cx="126" cy="35" rx="10" ry="7.5" fill="${BR}" stroke="${K}" stroke-width="3"/>
    <ellipse cx="104" cy="32" rx="7" ry="13" fill="#6B3F25" stroke="${K}" stroke-width="2.5" transform="rotate(15 104 32)"/>
    <circle cx="117" cy="24" r="3" fill="${K}"/><circle cx="134" cy="33" r="3.2" fill="${K}"/>
    <path d="M98 42q8 6 18 4" stroke="${R}" stroke-width="5" fill="none" stroke-linecap="round"/>`, 'animal');
  add('penguin', 'เพนกวิน', '0 0 84 100', `
    <g fill="${O}" stroke="${K}" stroke-width="2"><ellipse cx="30" cy="94" rx="9" ry="4.5"/><ellipse cx="54" cy="94" rx="9" ry="4.5"/></g>
    <g fill="${NAVY}" stroke="${K}" stroke-width="2.5"><path d="M12 50q-10 18 0 30 6-12 6-26z"/><path d="M72 50q10 18 0 30-6-12-6-26z"/></g>
    <ellipse cx="42" cy="54" rx="31" ry="40" fill="${NAVY}" stroke="${K}" stroke-width="3"/>
    <ellipse cx="42" cy="62" rx="22" ry="30" fill="${W}"/>
    <g fill="${K}"><circle cx="34" cy="44" r="3.2"/><circle cx="50" cy="44" r="3.2"/></g>
    <path d="M38 49h8l-4 6z" fill="${O}" stroke="${K}" stroke-width="1.4" stroke-linejoin="round"/>
    <g fill="${PINK}" opacity=".85"><ellipse cx="27" cy="52" rx="4.5" ry="2.6"/><ellipse cx="57" cy="52" rx="4.5" ry="2.6"/></g>`, 'animal');
  add('hamster', 'แฮมสเตอร์', '0 0 100 90', `
    <g fill="#F2C38B" stroke="${K}" stroke-width="2.5"><circle cx="24" cy="24" r="9"/><circle cx="76" cy="24" r="9"/></g><g fill="${PINK}"><circle cx="24" cy="24" r="4.5"/><circle cx="76" cy="24" r="4.5"/></g>
    <ellipse cx="50" cy="52" rx="42" ry="34" fill="#F2C38B" stroke="${K}" stroke-width="3"/>
    <ellipse cx="50" cy="64" rx="28" ry="20" fill="${W}"/>
    <g fill="${K}"><circle cx="34" cy="46" r="3.8"/><circle cx="66" cy="46" r="3.8"/></g>
    <ellipse cx="50" cy="54" rx="3" ry="2.2" fill="${PK2}"/><path d="M46 58q4 3 8 0" fill="none" stroke="${K}" stroke-width="1.8" stroke-linecap="round"/>
    <ellipse cx="50" cy="71" rx="6" ry="9" fill="#5A4632" transform="rotate(20 50 71)"/><path d="M48 64q4 6 3 14" stroke="${CREAM}" stroke-width="1.6" fill="none"/>
    <g fill="#F7D9B5" stroke="${K}" stroke-width="2"><ellipse cx="42" cy="71" rx="5" ry="4"/><ellipse cx="58" cy="71" rx="5" ry="4"/></g>
    <g fill="${PINK}" opacity=".85"><ellipse cx="22" cy="56" rx="6" ry="3.4"/><ellipse cx="78" cy="56" rx="6" ry="3.4"/></g>`, 'animal');
  add('goldfish', 'ปลาทอง', '0 0 124 80', `
    <path d="M78 40Q100 6 118 16q-10 14 0 24-10 10 0 24-18 10-40-24z" fill="#FFA25C" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M48 20q8-16 22-8-8 6-10 12zM52 60q6 14 18 10-8-6-8-12z" fill="#FFA25C" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="50" cy="40" rx="32" ry="22" fill="#F57C3B" stroke="${K}" stroke-width="2.5"/>
    <path d="M52 30q4 5 0 10M62 30q4 5 0 10M57 40q4 5 0 10M67 40q4 5 0 10" fill="none" stroke="#E0602A" stroke-width="2"/>
    <circle cx="32" cy="35" r="5" fill="${W}" stroke="${K}" stroke-width="1.5"/><circle cx="31" cy="35" r="2.4" fill="${K}"/>
    <path d="M19 44q3 2 6 0" fill="none" stroke="${K}" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="36" cy="46" rx="4" ry="2.4" fill="${PINK}" opacity=".85"/>`, 'animal');
  add('sardine', 'ปลาซาร์ดีน', '0 0 110 50', `<defs>${lin('nwl-sar', ['#3E6E9E', '#7FA8CF', '#DDE7F0'], 0, 1)}</defs>
    <path d="M6 26Q30 6 84 13L104 6l-4 20 4 20-20-7Q30 46 6 26z" fill="url(#nwl-sar)" stroke="#2F4A6B" stroke-width="2.2" stroke-linejoin="round"/>
    <g fill="#24405E"><circle cx="42" cy="19" r="2"/><circle cx="54" cy="18" r="2"/><circle cx="66" cy="18" r="1.8"/><circle cx="77" cy="19" r="1.5"/></g>
    <path d="M30 14q6 12 0 24" fill="none" stroke="#2F4A6B" stroke-width="2"/>
    <circle cx="18" cy="23" r="3.6" fill="${W}" stroke="#2F4A6B" stroke-width="1.4"/><circle cx="18" cy="23" r="1.8" fill="${K}"/>`, 'animal');
  const SHARK = 'M8 42Q18 16 58 16L68 2l10 16Q100 22 112 12l-1 22 8 22Q98 46 82 52Q40 68 8 42z';
  add('shark', 'ฉลามน้อย', '0 0 124 70', `<defs><clipPath id="nwl-shark-c"><path d="${SHARK}"/></clipPath></defs>
    <path d="${SHARK}" fill="#7FA8D6"/><g clip-path="url(#nwl-shark-c)"><path d="M0 44Q30 58 76 48 56 70 0 64z" fill="${W}"/></g>
    <path d="${SHARK}" fill="none" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="30" cy="33" r="3.6" fill="${K}"/><circle cx="31.3" cy="31.7" r="1.2" fill="${W}"/>
    <path d="M17 44q8 5 16 2" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round"/>
    <path d="M46 30v10M52 29v10" stroke="#4F7BB0" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="36" cy="41" rx="4.5" ry="2.6" fill="${PINK}" opacity=".9"/>`, 'animal');
  add('lobster', 'ล็อบสเตอร์', '0 0 100 112', `
    <path d="M44 22Q30 6 12 4M56 22Q70 6 88 4" fill="none" stroke="${R2}" stroke-width="2" stroke-linecap="round"/>
    <path d="M40 36Q28 38 26 28M60 36q12 2 14-8" fill="none" stroke="#E4462F" stroke-width="5" stroke-linecap="round"/>
    <g fill="#E4462F" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"><path d="M26 30Q10 28 10 14 10 4 20 4q2 8 8 10 6-6 10-2 2 12-12 18z"/><path d="M74 30q16-2 16-16 0-10-10-10-2 8-8 10-6-6-10-2-2 12 12 18z"/></g>
    <g stroke="#E4462F" stroke-width="3" stroke-linecap="round"><path d="M38 52l-12 6M38 60l-12 8M38 68l-10 10M62 52l12 6M62 60l12 8M62 68l10 10"/></g>
    <path d="M50 24q14 0 14 16v40q0 10-14 10t-14-10V40q0-16 14-16z" fill="#E4462F" stroke="${K}" stroke-width="2.5"/>
    <path d="M37 62h26M37 72h26M38 82h24" stroke="${R2}" stroke-width="2"/>
    <path d="M50 88l-16 20q16 4 32 0z" fill="#E4462F" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 90v16M43 97l-4 9M57 97l4 9" stroke="${R2}" stroke-width="1.6"/>
    <g fill="${K}"><circle cx="44" cy="32" r="2.6"/><circle cx="56" cy="32" r="2.6"/></g>`, 'animal');
  add('ladybug', 'เต่าทอง', '0 0 90 86', `
    <g stroke="${K}" stroke-width="3" stroke-linecap="round"><path d="M16 40 6 34M14 56H4M18 70l-9 7M74 40l10-6M76 56h10M72 70l9 7M38 12l-6-9M52 12l6-9"/></g>
    <circle cx="45" cy="22" r="14" fill="${K}"/>
    <circle cx="45" cy="52" r="32" fill="${R}" stroke="${K}" stroke-width="3"/>
    <path d="M45 20v64" stroke="${K}" stroke-width="3"/>
    <g fill="${K}"><circle cx="30" cy="42" r="6"/><circle cx="60" cy="42" r="6"/><circle cx="27" cy="64" r="5"/><circle cx="63" cy="64" r="5"/></g>
    <g fill="${W}"><circle cx="40" cy="18" r="2.4"/><circle cx="50" cy="18" r="2.4"/></g>
    <ellipse cx="32" cy="32" rx="6" ry="3" fill="${W}" opacity=".4" transform="rotate(-35 32 32)"/>`, 'animal');
  add('bee', 'ผึ้งน้อย', '0 0 104 84', `<defs><clipPath id="nwl-bee-c"><ellipse cx="52" cy="52" rx="36" ry="26"/></clipPath></defs>
    <g fill="${W}" stroke="${K}" stroke-width="2" opacity=".95"><ellipse cx="40" cy="22" rx="13" ry="18" transform="rotate(-20 40 22)"/><ellipse cx="60" cy="20" rx="11" ry="16" transform="rotate(20 60 20)"/></g>
    <path d="M16 52 4 54l12 5z" fill="${K}"/>
    <ellipse cx="52" cy="52" rx="36" ry="26" fill="${YEL}"/><g clip-path="url(#nwl-bee-c)" fill="${K}"><rect x="30" y="20" width="9" height="70"/><rect x="48" y="20" width="9" height="70"/></g>
    <ellipse cx="52" cy="52" rx="36" ry="26" fill="none" stroke="${K}" stroke-width="3"/>
    <path d="M78 30q4-12 12-14" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round"/><circle cx="91" cy="15" r="3" fill="${K}"/>
    <circle cx="74" cy="46" r="3.4" fill="${K}"/><circle cx="75.2" cy="44.8" r="1.1" fill="${W}"/>
    <path d="M74 56q5 4 9 0" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round"/><ellipse cx="84" cy="51" rx="3.6" ry="2.2" fill="${PINK}"/>`, 'animal');

  /* ---------- ของกิน ---------- */
  const food = (id, name, vb, svg) => add(id, name, vb, svg, 'food');
  food('strawberry', 'สตรอว์เบอร์รี่', '0 0 100 100', `
    <path d="M50 94Q14 74 14 42q0-16 18-18 10 0 18 6 8-6 18-6 18 2 18 18 0 32-36 52z" fill="${R}" stroke="${R2}" stroke-width="2.5"/>
    <g fill="#FFE07A">${[[34, 44], [50, 42], [66, 44], [28, 58], [44, 56], [58, 58], [72, 56], [38, 70], [54, 72], [66, 68], [48, 84]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.6" ry="2.6"/>`).join('')}</g>
    <ellipse cx="28" cy="46" rx="4" ry="8" fill="${W}" opacity=".35" transform="rotate(25 28 46)"/>
    <path d="M50 32 34 26l9-4-9-11 14 5 2-12 4 12 14-5-9 11 9 4z" fill="${G}" stroke="${G2}" stroke-width="2" stroke-linejoin="round"/>`);
  food('tomato', 'มะเขือเทศ', '0 0 100 100', `
    <circle cx="50" cy="56" r="40" fill="#E8402E" stroke="#A0261A" stroke-width="2.5"/>
    <ellipse cx="32" cy="44" rx="8" ry="5" fill="${W}" opacity=".45" transform="rotate(-35 32 44)"/>
    <polygon fill="${G}" stroke="${G2}" stroke-width="2" stroke-linejoin="round" points="${starPts(50, 22, 18, 6)}"/>
    <path d="M50 18q2-9 8-13" fill="none" stroke="${G2}" stroke-width="3.5" stroke-linecap="round"/>`);
  const citrus = (id, name, peel, pith, seg) => {
    let w = '';
    for (let i = 0; i < 10; i++) {
      const a0 = (i * 36 + 4) * Math.PI / 180, a1 = ((i + 1) * 36 - 4) * Math.PI / 180, m = (a0 + a1) / 2;
      w += `<path d="M${f(50 + Math.cos(m) * 4)} ${f(50 + Math.sin(m) * 4)}L${f(50 + Math.cos(a0) * 35)} ${f(50 + Math.sin(a0) * 35)}A35 35 0 0 1 ${f(50 + Math.cos(a1) * 35)} ${f(50 + Math.sin(a1) * 35)}z"/>`;
    }
    food(id, name, '0 0 100 100', `<circle cx="50" cy="50" r="46" fill="${peel}"/><circle cx="50" cy="50" r="40" fill="${pith}"/><g fill="${seg}">${w}</g>
      <ellipse cx="34" cy="30" rx="8" ry="4" fill="${W}" opacity=".45" transform="rotate(-40 34 30)"/>`);
  };
  citrus('orange-slice', 'ส้มฝาน', '#F28C28', '#FFF0D2', '#FFB347');
  citrus('lime-slice', 'มะนาวฝาน', '#5FA83A', '#EEF7D8', '#A6D65E');
  citrus('grapefruit', 'เกรปฟรุต', '#F2785C', '#FFE8E0', '#FF9A8A');
  food('apple', 'แอปเปิล', '0 0 100 100', `
    <path d="M50 30q-10-8-24-6Q8 28 8 52q0 26 18 38 10 7 24 1 14 6 24-1 18-12 18-38 0-24-18-28-14-2-24 6z" fill="${R}" stroke="${R2}" stroke-width="2.5"/>
    <path d="M50 30q0-12 6-20" fill="none" stroke="#6B4A2B" stroke-width="4" stroke-linecap="round"/>
    <path d="M54 18q12-12 24-6-6 12-24 6z" fill="${G}" stroke="${G2}" stroke-width="2"/>
    <ellipse cx="28" cy="48" rx="5" ry="10" fill="${W}" opacity=".35" transform="rotate(20 28 48)"/>`);
  food('peach', 'พีช', '0 0 100 100', `<defs>${puff('nwl-peach', '#FFE0C8', '#F58E7C')}</defs>
    <g fill="${G}" stroke="${G2}" stroke-width="2"><path d="M50 26q-6-16-22-16 2 14 22 16z"/><path d="M50 26q8-14 22-12-4 12-22 12z"/></g>
    <path d="M50 24Q14 22 12 56q-2 32 38 38 40-6 38-38-2-34-38-32z" fill="url(#nwl-peach)" stroke="#D9645A" stroke-width="2.5"/>
    <path d="M50 28q-12 30 0 62" fill="none" stroke="#E07A6A" stroke-width="2.4" stroke-linecap="round"/>`);
  food('watermelon', 'แตงโม', '0 0 100 100', `
    <path d="M6 18h88L50 96z" fill="#F2545B" stroke="#C23A44" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M8 21h84" stroke="#E4F5C6" stroke-width="5"/>
    <rect x="5" y="6" width="90" height="12" rx="6" fill="#4BA34A" stroke="#2F7A35" stroke-width="2"/>
    <g fill="${K}">${[[34, 34, -20], [50, 30, 0], [66, 34, 20], [42, 50, -10], [58, 50, 10], [50, 66, 0]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3.6" transform="rotate(${r} ${x} ${y})"/>`).join('')}</g>`);
  food('croissant', 'ครัวซองต์', '0 0 120 80', [[22, 54, 13, 18, -55], [98, 54, 13, 18, 55], [40, 38, 16, 22, -25], [80, 38, 16, 22, 25], [60, 32, 18, 25, 0]]
    .map(([x, y, rx, ry, r]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#E6A14E" stroke="#A86A2A" stroke-width="2.5" transform="rotate(${r} ${x} ${y})"/><path d="M${x - rx / 2} ${y - 2}q${rx / 2} -6 ${rx} 0" fill="none" stroke="#F6CB86" stroke-width="2.4" stroke-linecap="round" transform="rotate(${r} ${x} ${y})"/>`).join(''));
  food('toast', 'ขนมปังปิ้ง', '0 0 100 100', `
    <path d="M14 42Q6 16 32 14q18-12 36 0 26 2 18 28v50H14z" fill="#D9984A" stroke="#9A6026" stroke-width="3" stroke-linejoin="round"/>
    <path d="M22 44q-6-20 14-22 14-10 28 0 20 2 14 22v42H22z" fill="#FBE0AE"/>
    <rect x="38" y="38" width="22" height="16" rx="3" fill="#FFE27A" stroke="#E0B33C" stroke-width="1.5" transform="rotate(-6 49 46)"/>
    ${cute(50, 66, 1)}`);
  food('egg', 'ไข่ดาว', '0 0 100 90', `
    <path d="M14 46Q4 22 30 16q14-12 30-2 26-4 30 20 10 22-8 36-14 16-36 10Q8 76 14 46z" fill="${W}" stroke="#D8D2C4" stroke-width="2.5"/>
    <circle cx="50" cy="46" r="18" fill="#FFC93C" stroke="#E79A1C" stroke-width="2"/>
    <ellipse cx="44" cy="40" rx="5" ry="3" fill="${W}" opacity=".7" transform="rotate(-30 44 40)"/>`);
  food('onigiri', 'ข้าวปั้น', '0 0 100 96', `
    <path d="M50 6q10 0 18 14l24 46q8 22-14 26H22Q0 88 8 66l24-46Q40 6 50 6z" fill="${W}" stroke="${K}" stroke-width="3"/>
    <path d="M32 91V68h36v23z" fill="#1F2A22"/>${cute(50, 52, 1)}`);
  food('sushi', 'ซูชิแซลมอน', '0 0 120 80', `
    <rect x="18" y="38" width="84" height="34" rx="16" fill="${W}" stroke="${K}" stroke-width="2.5"/>
    <g fill="#E8E4DA"><ellipse cx="32" cy="62" rx="3" ry="2"/><ellipse cx="50" cy="66" rx="3" ry="2"/><ellipse cx="72" cy="63" rx="3" ry="2"/><ellipse cx="90" cy="60" rx="3" ry="2"/></g>
    <path d="M10 40Q20 14 60 14t50 26q-6 8-50 8T10 40z" fill="#FF8A5C" stroke="${K}" stroke-width="2.5"/>
    <path d="M30 22q6 12 4 22M50 17q6 14 4 28M70 17q6 14 4 28M90 22q4 10 2 20" fill="none" stroke="#FFD2BD" stroke-width="3" stroke-linecap="round"/>`);
  food('fish-cake', 'ขนมปลา', '0 0 124 76', `
    <path d="M8 38Q20 10 56 12q24 0 40 14l16-14q-4 26 0 50L96 50Q80 66 56 66 20 66 8 38z" fill="#D99A4E" stroke="#8A5A2B" stroke-width="3" stroke-linejoin="round"/>
    <g fill="none" stroke="#B9783A" stroke-width="2"><path d="M50 26q6 6 0 12M62 26q6 6 0 12M74 28q6 6 0 12M56 40q6 6 0 12M68 40q6 6 0 12M80 40q5 5 0 10"/></g>
    <path d="M52 12q10-8 22 2" fill="none" stroke="#8A5A2B" stroke-width="2.5"/>
    <circle cx="26" cy="32" r="4" fill="#5A3A1E"/><path d="M12 42q4 2 8 0" fill="none" stroke="#5A3A1E" stroke-width="2" stroke-linecap="round"/>`);
  food('dango', 'ดังโงะ', '0 0 70 120', `
    <path d="M35 8v106" stroke="#B88A5A" stroke-width="4" stroke-linecap="round"/>
    <g stroke="${K}" stroke-width="2.5"><circle cx="35" cy="26" r="18" fill="${PINK}"/><circle cx="35" cy="58" r="18" fill="${W}"/><circle cx="35" cy="90" r="18" fill="#A8D08D"/></g>
    ${cute(35, 28, .6)}${cute(35, 60, .6)}${cute(35, 92, .6)}`);
  food('boba', 'ชานมไข่มุก', '0 0 80 120', `
    <rect x="44" y="2" width="9" height="50" rx="3" fill="${PINK}" stroke="${K}" stroke-width="2.2" transform="rotate(12 48 26)"/>
    <path d="M12 40h56l-6 70q-1 6-7 6H25q-6 0-7-6z" fill="#E3C39D" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <g fill="#3A2A1E">${[[24, 104], [34, 106], [44, 106], [54, 104], [29, 97], [39, 98], [49, 98], [58, 96], [22, 95]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g>
    <path d="M10 36q30-20 60 0z" fill="#F4F1EA" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/><rect x="8" y="34" width="64" height="8" rx="4" fill="#F4F1EA" stroke="${K}" stroke-width="2.5"/>
    ${cute(40, 66, .9)}`);
  food('melon-soda', 'เมลอนโซดา', '0 0 84 124', `
    <path d="M58 34 70 4" stroke="${R}" stroke-width="5" stroke-linecap="round"/>
    <path d="M14 44h56l-6 70q-1 6-8 6H28q-7 0-8-6z" fill="#7ED957" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <g fill="${W}" opacity=".7"><circle cx="30" cy="70" r="3"/><circle cx="50" cy="82" r="2.4"/><circle cx="38" cy="96" r="2"/><circle cx="56" cy="62" r="2"/></g>
    <path d="M14 46q0-22 28-22t28 22q-6 6-14 2-6 6-14 0-8 6-14 0-8 4-14-2z" fill="#FFF8E8" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M46 18q2-8 9-10" fill="none" stroke="${G2}" stroke-width="2.2" stroke-linecap="round"/><circle cx="46" cy="20" r="7" fill="${R}" stroke="${K}" stroke-width="2"/>`);
  const scallop = (cx, cy, r, amp, n) => { let d = ''; for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI, am = (i - .5) / n * 2 * Math.PI; const p = `${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}`; d += i ? `Q${f(cx + Math.cos(am) * (r + amp))} ${f(cy + Math.sin(am) * (r + amp))} ${p}` : `M${p}`; } return d + 'z'; };
  food('donut', 'โดนัท', '0 0 100 100', `
    <path fill-rule="evenodd" d="M8 50a42 42 0 1 0 84 0a42 42 0 1 0-84 0zM38 50a12 12 0 1 0 24 0a12 12 0 1 0-24 0z" fill="#E3B27A" stroke="#A86A2A" stroke-width="2.5"/>
    <path fill-rule="evenodd" d="${scallop(50, 50, 33, 5, 12)}M35 50a15 15 0 1 0 30 0a15 15 0 1 0-30 0z" fill="${PINK}" stroke="#D9688F" stroke-width="2"/>
    <g stroke-width="3" stroke-linecap="round">${[[30, 28, B], [62, 24, YEL], [74, 40, W], [72, 62, B], [52, 76, YEL], [30, 70, W], [24, 46, YEL]].map(([x, y, c], i) => `<path d="M${x} ${y}l4 ${i % 2 ? 3 : -3}" stroke="${c}"/>`).join('')}</g>`);
  food('ice-cream', 'ไอศกรีม', '0 0 70 120', `
    <path d="M14 58h42L35 116z" fill="#E6A95C" stroke="#A86A2A" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M20 64l22 22M30 60l18 18M48 64 26 86M38 60 22 76" stroke="#C98A42" stroke-width="2"/>
    <circle cx="35" cy="48" r="20" fill="${MINT}" stroke="#5FA88A" stroke-width="2.5"/>
    <circle cx="35" cy="28" r="17" fill="${PINK}" stroke="#D9688F" stroke-width="2.5"/>
    <circle cx="35" cy="9" r="5.5" fill="${R}" stroke="${K}" stroke-width="1.6"/>${cute(35, 30, .6)}`);
  food('sardine-can', 'ปลากระป๋อง', '0 0 124 102', `<defs>${lin('nwl-can-f', ['#3E6E9E', '#9CC0DE'], 0, 1)}</defs>
    <rect x="6" y="12" width="112" height="72" rx="30" fill="#C9CED4" stroke="#6E757D" stroke-width="3"/>
    <rect x="14" y="20" width="96" height="56" rx="24" fill="#E9EDF1"/>
    ${[24, 40, 56].map(y => `<path d="M22 ${y + 8}Q34 ${y} 70 ${y + 4}l14-4-3 8 3 8-14-4Q34 ${y + 16} 22 ${y + 8}z" fill="url(#nwl-can-f)" stroke="#2F4A6B" stroke-width="1.6"/><circle cx="30" cy="${y + 7}" r="1.8" fill="${K}"/>`).join('')}
    <path d="M110 28q12-4 10 10" fill="none" stroke="#6E757D" stroke-width="4" stroke-linecap="round"/>
    <rect x="28" y="80" width="68" height="18" rx="3" fill="${R}" stroke="${K}" stroke-width="2"/>${T(62, 93.5, 'SARDINES', 11, W, { w: 60, font: FM })}`);
  food('cookie', 'คุกกี้', '0 0 100 100', `
    <path d="M50 6q14 2 20 8 14 2 18 16 8 10 4 22 4 14-8 24-6 14-22 16-12 6-24 0-16-2-22-16-12-10-8-24-4-12 4-22 4-14 18-16 6-6 20-8z" fill="#D9A15B" stroke="#9A6A2E" stroke-width="2.5"/>
    <g fill="#4A2E1A">${[[34, 30, 5], [60, 26, 4.5], [72, 48, 5], [44, 52, 5.5], [28, 66, 4.5], [58, 72, 5], [78, 70, 3.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`);
  food('pudding', 'พุดดิ้ง', '0 0 100 96', `
    <ellipse cx="50" cy="84" rx="46" ry="10" fill="${W}" stroke="#C9CED4" stroke-width="2.5"/>
    <path d="M22 82 30 30h40l8 52z" fill="#FFD36E" stroke="#C98B1E" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M30 30h40l1.4 9q-4 6-8 2-4 8-9 2-5 8-10 0-5 6-8 0-4 4-7-4z" fill="#8A4B12"/>
    <ellipse cx="50" cy="30" rx="20" ry="5" fill="#A35A1A"/>
    <path d="M50 14q2-8 8-10" fill="none" stroke="${G2}" stroke-width="2.2" stroke-linecap="round"/><circle cx="50" cy="20" r="7" fill="${R}" stroke="${K}" stroke-width="2"/>
    ${cute(50, 62, .9)}`);
  food('cake', 'เค้กสตรอว์เบอร์รี่', '0 0 112 92', `
    <path d="M80 42l22-22v42L80 84z" fill="#F2D199" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M8 42h72v42H8z" fill="#FBE3B4" stroke="${K}" stroke-width="2.5"/>
    <path d="M8 56h72M8 70h72" stroke="${W}" stroke-width="5"/>
    <g fill="${R}"><circle cx="22" cy="56" r="3.5"/><circle cx="44" cy="56" r="3.5"/><circle cx="66" cy="56" r="3.5"/></g>
    <path d="M8 42 30 20h72L80 42z" fill="${W}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <g fill="${W}" stroke="#E6DED0" stroke-width="1.5"><circle cx="36" cy="30" r="5"/><circle cx="74" cy="30" r="5"/></g>
    <path d="M56 32Q44 24 46 14q4-6 10-2 6-4 10 2 2 10-10 18z" fill="${R}" stroke="${R2}" stroke-width="2"/><path d="M50 10l6 4 6-4" fill="none" stroke="${G}" stroke-width="3" stroke-linecap="round"/>`);
  food('soda', 'โซดามะนาว', '0 0 70 112', `
    <rect x="10" y="12" width="50" height="94" rx="8" fill="${MINT}" stroke="${K}" stroke-width="2.5"/>
    <rect x="11.5" y="70" width="47" height="22" fill="${YEL}"/>
    <g fill="${W}" opacity=".8"><circle cx="22" cy="58" r="2.6"/><circle cx="30" cy="48" r="2"/><circle cx="44" cy="56" r="2.2"/><circle cx="38" cy="40" r="1.6"/></g>
    <circle cx="35" cy="34" r="11" fill="#A6D65E" stroke="#5FA83A" stroke-width="2"/><path d="M35 25v18M27 30l16 8M27 38l16-8" stroke="#EEF7D8" stroke-width="1.6"/>
    <rect x="16" y="20" width="5" height="78" rx="2.5" fill="${W}" opacity=".3"/>
    <ellipse cx="35" cy="13" rx="24" ry="6" fill="#C9CED4" stroke="${K}" stroke-width="2"/><rect x="30" y="8" width="12" height="5" rx="2" fill="${SIL}"/>
    ${T(35, 86, 'FIZZ', 14, NAVY, { w: 40 })}`);
  food('lollipop', 'อมยิ้ม', '0 0 80 120', `
    <rect x="37" y="60" width="6" height="56" rx="3" fill="${W}" stroke="#C9CED4" stroke-width="2"/>
    <circle cx="40" cy="40" r="34" fill="${PINK}" stroke="#D9688F" stroke-width="2.5"/>
    <path d="${spiralD(40, 40, 3, 1.6)}" fill="none" stroke="${W}" stroke-width="5" stroke-linecap="round"/>
    <path d="M40 76q-12-4-14 4 8 6 14-4 6 10 14 4-2-8-14-4z" fill="${B}" stroke="${K}" stroke-width="1.6"/>`);

  /* ---------- ดอกไม้ & ธรรมชาติ ---------- */
  const nat = (id, name, vb, svg) => add(id, name, vb, svg, 'nature');
  nat('tulip', 'ทิวลิป', '0 0 80 120', `
    <path d="M40 54v62" stroke="${G}" stroke-width="5" stroke-linecap="round"/>
    <path d="M40 104Q14 94 12 66q22 8 28 38zM40 96q22-8 28-30-20 4-28 30z" fill="${G}" stroke="${G2}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M18 22q4 30 22 34 18-4 22-34l-11 10L40 14 29 32z" fill="#E8463A" stroke="#A3261C" stroke-width="2.5" stroke-linejoin="round"/>`);
  nat('sunflower', 'ทานตะวัน', '0 0 110 110', `
    ${Array.from({ length: 16 }, (_, i) => `<ellipse cx="55" cy="22" rx="8" ry="17" fill="${YEL}" stroke="#D9A91E" stroke-width="1.6" transform="rotate(${i * 22.5} 55 55)"/>`).join('')}
    <circle cx="55" cy="55" r="23" fill="#7A4A22" stroke="#4A2C12" stroke-width="2"/>
    ${cute(55, 55, 1.05, '#FFF3D6')}`);
  nat('mushroom', 'เห็ด', '0 0 100 100', `
    <path d="M36 56h28l4 34q0 6-6 6H38q-6 0-6-6z" fill="${CREAM}" stroke="${K}" stroke-width="2.5"/>
    <path d="M6 58Q8 10 50 8t44 50q-2 6-10 6H16q-8 0-10-6z" fill="${R}" stroke="${K}" stroke-width="2.5"/>
    <g fill="${W}"><circle cx="30" cy="30" r="7"/><circle cx="58" cy="22" r="6"/><circle cx="76" cy="40" r="6"/><circle cx="46" cy="46" r="5"/><circle cx="18" cy="48" r="4"/></g>
    ${cute(50, 78, .7)}`);
  const CLOUD = 'M26 70Q6 70 6 52q0-16 18-18 2-20 24-22 14-12 32 0 22-2 26 20 16 2 16 20 0 18-20 18z';
  nat('cloud', 'เมฆยิ้ม', '0 0 120 76', `<path d="${CLOUD}" fill="${W}" stroke="#9EB3C8" stroke-width="3"/>${cute(62, 48, 1.1)}`);
  nat('rain-cloud', 'เมฆฝน', '0 0 120 108', `<g fill="#6EA8E8">${[[34, 84], [58, 92], [82, 84], [46, 100], [70, 102]].map(([x, y]) => `<path d="M${x} ${y - 9}q6 9 0 12-6-3 0-12z"/>`).join('')}</g>
    <path d="${CLOUD}" fill="#E6EDF5" stroke="#7F95AE" stroke-width="3"/>
    <path d="M48 46q4 4 8 0M68 46q4 4 8 0" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/><path d="M58 56q4-3 8 0" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round"/>`);
  nat('rainbow', 'สายรุ้ง', '0 0 130 82', `
    ${[R, O, YEL, G, B, LAV].map((c, i) => { const r = 56 - i * 7; return `<path d="M${65 - r} 70A${r} ${r} 0 0 1 ${65 + r} 70" fill="none" stroke="${c}" stroke-width="7.5"/>`; }).join('')}
    <g fill="${W}" stroke="#9EB3C8" stroke-width="2.5"><path d="M2 78q0-12 12-12 2-10 12-8 10-2 12 8 10 0 10 12z"/><path d="M90 78q0-12 12-12 2-10 12-8 10-2 12 8 2 0 2 12z"/></g>`);
  nat('sun', 'พระอาทิตย์', '0 0 110 110', `
    ${Array.from({ length: 12 }, (_, i) => `<polygon points="55,4 62,22 48,22" fill="${i % 2 ? YEL : O}" transform="rotate(${i * 30} 55 55)"/>`).join('')}
    <circle cx="55" cy="55" r="30" fill="${YEL}" stroke="#E5A11C" stroke-width="3"/>${cute(55, 56, 1.3)}`);
  nat('clover', 'ใบโคลเวอร์', '0 0 100 112', `
    <path d="M50 50q6 30-8 58" fill="none" stroke="${G2}" stroke-width="4" stroke-linecap="round"/>
    ${[0, 90, 180, 270].map(a => `<path d="${HEART}" fill="${G}" stroke="${G2}" stroke-width="8" transform="rotate(${a + 45} 50 50) translate(37 27.6) scale(.26)"/>`).join('')}
    <circle cx="50" cy="50" r="3" fill="${G2}"/>`);
  const pot = c => `<path d="M18 80h54l-6 34H24z" fill="${c}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/><rect x="14" y="74" width="62" height="10" rx="3" fill="${c}" stroke="${K}" stroke-width="2.5"/>`;
  nat('cactus', 'กระบองเพชร', '0 0 90 118', `
    <path d="M34 54H26q-8 0-8-8V36q0-5 5-5t5 5v8h6M56 46h6q8 0 8-8v-6q0-5-5-5t-5 5v4h-4" fill="#6BAF5B" stroke="${K}" stroke-width="2.5"/>
    <path d="M34 78V30q0-14 11-14t11 14v48z" fill="#6BAF5B" stroke="${K}" stroke-width="2.5"/>
    <g stroke="${G2}" stroke-width="1.6" stroke-linecap="round"><path d="M40 28l-3-2M50 34l3-2M40 66l-3 2M52 70l3 1"/></g>
    <circle cx="45" cy="14" r="5" fill="${PINK}" stroke="${K}" stroke-width="1.6"/>${cute(45, 50, .6)}${pot('#E07A4F')}`);
  nat('sprout', 'ต้นอ่อน', '0 0 90 118', `
    <path d="M45 78V46" stroke="${G2}" stroke-width="4" stroke-linecap="round"/>
    <path d="M45 54Q26 54 20 36q20-2 25 18zM45 46q18 0 24-18-20-2-24 18z" fill="${G}" stroke="${G2}" stroke-width="2" stroke-linejoin="round"/>
    ${pot(GOLD)}${cute(45, 96, .8)}`);

  /* ---------- ข้อความ ---------- */
  const word = (id, name, vb, svg) => add(id, name, vb, svg, 'words');
  const burst = (n, ro, ri, cx, cy) => starPts(cx, cy, ro, ri, n);
  word('w-hello', 'ป้ายชื่อ HELLO', '0 0 150 100', `
    <rect x="4" y="4" width="142" height="92" rx="12" fill="${R}" stroke="${K}" stroke-width="2.5"/>
    ${T(75, 30, 'HELLO, I’M', 20, W, { w: 118, ls: 1 })}
    <rect x="14" y="40" width="122" height="46" rx="6" fill="${W}"/>${T(75, 71, 'Trying my best', 20, K, { w: 108, font: FH, wt: 400 })}`);
  word('w-stay-weird', 'STAY WEIRD', '0 0 160 76', `<ellipse cx="80" cy="38" rx="76" ry="34" fill="${CREAM}" stroke="${K}" stroke-width="3"/><ellipse cx="80" cy="38" rx="68" ry="26" fill="none" stroke="${K}" stroke-width="1.5"/>${T(80, 47, 'STAY WEIRD', 24, K, { w: 116 })}`);
  word('w-good-things', 'Good Things Coming', '0 0 120 112', `<rect x="4" y="4" width="112" height="104" rx="4" fill="${R}"/>${T(60, 38, 'Good', 26, CREAM, { font: FH, wt: 400 })}${T(60, 67, 'Things', 26, CREAM, { font: FH, wt: 400 })}${T(60, 96, 'Coming', 26, CREAM, { font: FH, wt: 400 })}`);
  word('w-do-best', 'DO YOUR BEST!', '0 0 150 90', `<path d="M14 6h122q10 0 10 10v44q0 10-10 10H62l-20 16 3-16H14Q4 70 4 60V16Q4 6 14 6z" fill="${B}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>${T(75, 46, 'DO YOUR BEST!', 20, W, { w: 122 })}`);
  word('w-breathe', 'just breathe', '0 0 120 76', `<path d="${CLOUD}" fill="${PINK}" stroke="#C25A86" stroke-width="3"/>${T(62, 55, 'just breathe', 17, '#7A2350', { w: 84, font: FH, wt: 400 })}`);
  const ribbon = (id, name, txt, c, dark, fg) => word(id, name, '0 0 170 64', `
    <path d="M2 20h24v34H2l9-17zM168 20h-24v34h24l-9-17z" fill="${dark}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M20 46l8 8V46zM150 46l-8 8V46z" fill="${K}" opacity=".45"/>
    <rect x="20" y="8" width="130" height="38" fill="${c}" stroke="${K}" stroke-width="2.5"/>${T(85, 34, txt, 20, fg, { w: 112 })}`);
  ribbon('w-got-this', 'YOU GOT THIS', 'YOU GOT THIS', GOLD, '#C9962A', K);
  ribbon('w-done-th', 'งานเสร็จแล้ว', 'งานเสร็จแล้ว!', '#3FA66B', '#2C7A4D', W);
  word('w-deadline', 'DEADLINE!!', '0 0 130 110', `<polygon points="${burst(18, 54, 40, 65, 55)}" fill="${YEL}" stroke="${R}" stroke-width="3" stroke-linejoin="round"/>${T(65, 62, 'DEADLINE!!', 18, R, { w: 82, tr: 'rotate(-8 65 55)' })}`);
  word('w-new', 'NEW!', '0 0 100 100', `<polygon points="${burst(16, 47, 35, 50, 50)}" fill="${R}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>${T(50, 59, 'NEW!', 25, W, { tr: 'rotate(-10 50 50)' })}`);
  word('w-fighting', 'สู้ๆ นะ!', '0 0 130 110', `<polygon points="${burst(18, 54, 42, 65, 55)}" fill="${PINK}" stroke="#C25A86" stroke-width="3" stroke-linejoin="round"/>${T(65, 64, 'สู้ๆ นะ!', 26, '#7A2350', { w: 84, tr: 'rotate(-6 65 55)' })}`);
  word('w-great', 'เก่งมาก!', '0 0 130 124', `<polygon points="${starPts(65, 66, 62, 34)}" fill="${GOLD}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>${T(65, 76, 'เก่งมาก!', 21, K, { w: 62 })}`);
  word('w-done', 'DONE ✓', '0 0 100 100', `<circle cx="50" cy="50" r="46" fill="#E9F6EE" stroke="#1C7448" stroke-width="4"/><circle cx="50" cy="50" r="38" fill="none" stroke="#1C7448" stroke-width="1.6" stroke-dasharray="3 3"/>${T(50, 47, 'DONE', 22, '#1C7448')}<path d="M37 58l9 9 18-18" fill="none" stroke="#1C7448" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);
  word('w-ok', 'OK!', '0 0 90 90', `<circle cx="45" cy="45" r="41" fill="${B}" stroke="${K}" stroke-width="3"/><circle cx="45" cy="45" r="34" fill="none" stroke="${W}" stroke-width="1.6"/>${T(45, 55, 'OK!', 28, W)}`);
  word('w-coffee', 'COFFEE FIRST', '0 0 160 56', `<rect x="3" y="3" width="154" height="50" rx="25" fill="#6B4226" stroke="${K}" stroke-width="2.5"/>
    <path d="M18 20h18v14q0 7-7 7h-4q-7 0-7-7z" fill="${W}"/><path d="M36 24q8 0 6 7-2 4-6 4" stroke="${W}" stroke-width="3" fill="none"/>${T(98, 34.5, 'COFFEE FIRST', 17, CREAM, { w: 100 })}`);
  word('w-rest', 'พักก่อนนะ', '0 0 120 76', `<path d="${CLOUD}" fill="${LAV}" stroke="#6B57A8" stroke-width="3"/>${T(62, 56, 'พักก่อนนะ', 19, '#3B2A72', { w: 84 })}`);
  word('w-monday', 'MONDAY MOOD', '0 0 140 72', `<rect x="3" y="3" width="134" height="66" rx="6" fill="${NAVY}" stroke="${K}" stroke-width="2.5"/>${T(70, 34, 'MONDAY', 24, YEL, { w: 110 })}${T(70, 57, 'MOOD', 16, W, { ls: 6 })}`);
  word('w-thanks', 'THANK YOU', '0 0 150 60', `<rect x="3" y="3" width="144" height="54" rx="27" fill="${PINK}" stroke="#C25A86" stroke-width="2.5"/><rect x="9" y="9" width="132" height="42" rx="21" fill="none" stroke="${W}" stroke-width="2" stroke-dasharray="4 4"/>${T(75, 38, 'THANK YOU', 19, '#7A2350', { w: 104 })}`);
  word('w-urgent', 'ด่วน!', '0 0 112 76', `<g transform="rotate(-6 56 38)"><rect x="6" y="10" width="100" height="56" rx="6" fill="${W}" fill-opacity=".9" stroke="${R}" stroke-width="4"/><rect x="12" y="16" width="88" height="44" rx="4" fill="none" stroke="${R}" stroke-width="1.6"/>${T(56, 50, 'ด่วน!', 28, R)}</g>`);
  word('w-meeting', 'Meeting', '0 0 110 112', `
    <rect x="8" y="16" width="94" height="90" fill="#FFE97A" stroke="#D9B93C" stroke-width="1.5"/>
    <rect x="34" y="6" width="42" height="18" fill="${PINK}" opacity=".85" transform="rotate(-5 55 15)"/>
    ${T(55, 58, 'Meeting', 22, K, { font: FH, wt: 400, w: 80 })}<path d="M24 70h62M24 86h62" stroke="#E0C24C" stroke-width="1.6"/>${T(55, 84, '10:00', 15, R, { font: FM })}`);
  word('w-today', 'TODAY', '0 0 140 46', `<path d="${tapePath(140, 46)}" fill="${MINT}" opacity=".95"/>${T(70, 30, 'TODAY ✶', 17, '#1E5A47', { font: FM, w: 100 })}`);

  /* ---------- แสตมป์ ป้าย เทป ---------- */
  const st = (id, name, vb, svg) => add(id, name, vb, svg, 'stamp');
  const HOLES = (() => { let h = ''; for (let y = 4; y <= 96; y += 7.6) h += `<circle cx="0" cy="${f(y)}" r="3.2"/><circle cx="84" cy="${f(y)}" r="3.2"/>`; for (let x = 4; x <= 80; x += 7.6) h += `<circle cx="${f(x)}" cy="0" r="3.2"/><circle cx="${f(x)}" cy="100" r="3.2"/>`; return `<g fill="#000">${h}</g>`; })();
  const stamp = (id, name, bg, art, val, vc = K) => st(id, name, '0 0 84 100', `<defs><mask id="nwl-${id}-m"><rect width="84" height="100" fill="#fff"/>${HOLES}</mask></defs>
    <rect width="84" height="100" fill="${W}" mask="url(#nwl-${id}-m)"/><rect x="8" y="8" width="68" height="84" fill="${bg}"/>${art}${T(71, 21, val, 11, vc, { a: 'end', font: FM })}`);
  stamp('stamp-cat', 'แสตมป์แมว', '#F6D9A8', `<path d="M60 86q16 0 12-18" fill="none" stroke="${K}" stroke-width="4" stroke-linecap="round"/><path d="M28 88q-6-26 6-40l-2-14 8 8q8-3 16 0l8-8-2 14q12 14 6 40z" fill="${K}"/><g fill="${GOLD}"><circle cx="38" cy="50" r="2.4"/><circle cx="50" cy="50" r="2.4"/></g>`, '25');
  stamp('stamp-mountain', 'แสตมป์ภูเขา', '#BFE1F2', `<circle cx="56" cy="32" r="9" fill="#FFB547"/><path d="M8 92V70l18-26 14 18 12-16 24 30v16z" fill="#5E8C6A"/><path d="M26 44l-6 9 6-3 4 4zM52 46l-5 7 5-2 4 3z" fill="${W}"/><path d="M8 92V80q20-8 34 0t34 0v12z" fill="#7FB08A"/>`, '10');
  stamp('stamp-flower', 'แสตมป์ดอกไม้', '#F7E3EC', `<path d="M42 54v34" stroke="${G}" stroke-width="3.5"/><path d="M42 82q-14-4-16-18 12 4 16 18zM42 78q14-4 16-16-12 2-16 16z" fill="${G}"/><path d="M28 30q2 20 14 22 12-2 14-22l-7 7-7-13-7 13z" fill="#E8463A" stroke="#A3261C" stroke-width="1.6" stroke-linejoin="round"/>`, '8');
  stamp('stamp-sea', 'แสตมป์ทะเล', '#FCEBD0', `<circle cx="30" cy="34" r="10" fill="#F28C28"/><path d="M8 62q8-6 17 0t17 0 17 0 17 0v30H8z" fill="#4F86C6"/><path d="M8 74q8-6 17 0t17 0 17 0 17 0v18H8z" fill="#2F5F9E"/><path d="M48 60l8-22 8 22z" fill="${W}" stroke="${K}" stroke-width="1.2"/><path d="M44 60h24l-4 5H48z" fill="${R}"/>`, '15');
  stamp('stamp-moon', 'แสตมป์พระจันทร์', NAVY, `<path d="M52 24a24 24 0 1 0 18 38 20 20 0 1 1-18-38z" fill="${CREAM}"/><g fill="${GOLD}"><polygon points="${starPts(26, 30, 5, 2)}"/><polygon points="${starPts(62, 78, 4, 1.6)}"/><polygon points="${starPts(20, 74, 3.5, 1.4)}"/></g>`, '50', W);
  stamp('stamp-love', 'แสตมป์หัวใจ', '#FDE2E4', `<path d="${HEART}" fill="${R}" transform="translate(18 26) scale(.48)"/>${T(42, 82, 'LOVE', 13, R, { font: FM, ls: 2 })}`, '1');
  st('envelope', 'จดหมาย', '0 0 120 84', `<defs><pattern id="nwl-air" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="${W}"/><rect width="5" height="16" fill="${R}"/><rect x="8" width="5" height="16" fill="#2F5FB3"/></pattern></defs>
    <rect x="3" y="3" width="114" height="78" rx="4" fill="url(#nwl-air)" stroke="#C9CED4" stroke-width="1.5"/><rect x="10" y="10" width="100" height="64" fill="#FBF7EE"/>
    <path d="M10 10l50 34 50-34" fill="none" stroke="#D9CFBF" stroke-width="2"/>
    <path d="${HEART}" fill="${R}" transform="translate(50 32) scale(.2)"/>
    <path d="M22 60h40M22 66h30" stroke="#C9BFAE" stroke-width="2"/><rect x="88" y="16" width="16" height="20" fill="${PINK}" stroke="${W}" stroke-width="1.5"/>`);
  const BARS = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2];
  st('barcode', 'บาร์โค้ด', '0 0 140 64', `<rect x="3" y="3" width="134" height="58" rx="4" fill="${W}" stroke="${K}" stroke-width="2"/>
    <g fill="${K}">${(() => { let x = 12, h = ''; BARS.forEach((w, i) => { if (i % 2 === 0) h += `<rect x="${f(x)}" y="12" width="${f(w * 1.15)}" height="32"/>`; x += w * 1.15 + 1; }); return h; })()}</g>
    ${T(36, 55, '2027 0101 04', 8, K, { font: FM, w: 48 })}${T(108, 32, 'NWL', 22, K, { w: 48 })}${T(108, 50, 'TASK', 13, K, { ls: 3 })}`);
  st('luggage-tag', 'ป้ายกระเป๋า', '0 0 140 70', `<path d="M30 6h102q5 0 5 5v48q0 5-5 5H30L6 46V24z" fill="${CREAM}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="22" cy="35" r="5" fill="${W}" stroke="${K}" stroke-width="2"/><path d="M22 35Q10 12 3 4" fill="none" stroke="${R}" stroke-width="2.4" stroke-linecap="round"/>
    ${T(84, 36, 'BKK', 26, R, { ls: 2 })}${T(84, 54, 'SEAT 12A', 11, K, { font: FM })}`);
  st('city', 'ป้ายเมือง', '0 0 150 76', `<rect x="3" y="3" width="144" height="70" rx="4" fill="${YEL}" stroke="${K}" stroke-width="2.5"/>
    ${T(75, 40, 'BANGKOK', 28, K, { w: 126 })}<path d="M12 50h126" stroke="${K}" stroke-width="1.5"/>${T(75, 65, 'THAILAND · TH', 12, K, { font: FM, ls: 1 })}`);
  tape('tape-mint', 'เทปมิ้นต์จุด', `<pattern id="nwl-tape-mint" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${MINT}"/><circle cx="4" cy="4" r="2" fill="${W}"/><circle cx="11" cy="11" r="2" fill="${W}"/></pattern>`);
  tape('tape-yellow', 'เทปตารางเหลือง', ging('nwl-tape-yellow', '#E8B92E', '#FFF6D6'));
  tape('tape-blue', 'เทปริ้วฟ้า', `<pattern id="nwl-tape-blue" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${W}"/><rect width="5" height="10" fill="#7FA8E8"/></pattern>`);
  tape('tape-flower', 'เทปลายดอก', `<pattern id="nwl-tape-flower" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="${CREAM}"/>${petalsAt(6, 6, 3, R)}${petalsAt(16, 15, 2.6, '#E59A4C')}</pattern>`);

  /* ---------- ของใช้ & เรโทร ---------- */
  const thing = (id, name, vb, svg) => add(id, name, vb, svg, 'retro');
  thing('cassette', 'เทปคาสเซ็ต', '0 0 130 84', `<rect x="3" y="3" width="124" height="78" rx="8" fill="${PINK}" stroke="${K}" stroke-width="2.5"/>
    <rect x="14" y="11" width="102" height="42" rx="4" fill="${W}" stroke="${K}" stroke-width="1.5"/>${T(65, 25, 'MIX · 01', 10, K, { font: FM, w: 70 })}
    <rect x="34" y="31" width="62" height="16" rx="8" fill="#3A3A3A"/><g fill="${W}" stroke="${K}" stroke-width="1.5"><circle cx="46" cy="39" r="6"/><circle cx="84" cy="39" r="6"/></g>
    <path d="M30 81l6-18h58l6 18" fill="#E98FAA" stroke="${K}" stroke-width="2"/><g fill="${K}"><circle cx="10" cy="10" r="1.8"/><circle cx="120" cy="10" r="1.8"/><circle cx="10" cy="74" r="1.8"/><circle cx="120" cy="74" r="1.8"/></g>`);
  thing('camera', 'กล้องถ่ายรูป', '0 0 120 90', `<path d="M20 24v-10h24v10" fill="#3A3A3A" stroke="${K}" stroke-width="2"/>
    <rect x="6" y="22" width="108" height="62" rx="10" fill="#EDE6D8" stroke="${K}" stroke-width="2.5"/><rect x="7.5" y="40" width="105" height="28" fill="#3A3A3A"/>
    <rect x="80" y="10" width="26" height="13" rx="2" fill="#F7F7F7" stroke="${K}" stroke-width="2"/><circle cx="98" cy="32" r="4" fill="${R}"/>
    <circle cx="60" cy="54" r="24" fill="#2B2B2B" stroke="${K}" stroke-width="2.5"/><circle cx="60" cy="54" r="15" fill="#4A6FA5"/><circle cx="60" cy="54" r="7" fill="#1E2B47"/><circle cx="54" cy="48" r="4" fill="${W}" opacity=".7"/>`);
  thing('cd', 'แผ่นซีดี', '0 0 100 100', `<defs>${lin('nwl-cd', ['#F6D2F2', '#BDE3FF', '#D8F7C9', '#FFF1B8', '#F9C9D9', '#C9D2FF'])}</defs>
    <circle cx="50" cy="50" r="47" fill="url(#nwl-cd)" stroke="#AEB4BC" stroke-width="2"/>
    <path d="M50 3a47 47 0 0 1 33 14L50 50zM50 97a47 47 0 0 1-33-14L50 50z" fill="${W}" opacity=".45"/>
    <circle cx="50" cy="50" r="15" fill="#E9EDF1" stroke="#AEB4BC" stroke-width="2"/><circle cx="50" cy="50" r="6" fill="#C9CED4" stroke="#AEB4BC" stroke-width="1.5"/>`);
  thing('computer', 'คอมพิวเตอร์เรโทร', '0 0 100 104', `<rect x="10" y="6" width="80" height="64" rx="8" fill="#E8E1CF" stroke="${K}" stroke-width="2.5"/>
    <rect x="18" y="14" width="64" height="44" rx="4" fill="#5FB3A8"/>${cute(50, 34, 1, W)}<circle cx="76" cy="64" r="2.2" fill="${R}"/>
    <path d="M36 70h28l4 10H32z" fill="#D8CFB8" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
    <rect x="10" y="82" width="80" height="18" rx="4" fill="#E8E1CF" stroke="${K}" stroke-width="2"/>
    <g fill="#C9BFA8">${Array.from({ length: 8 }, (_, i) => `<rect x="${16 + i * 9}" y="86" width="7" height="4" rx="1"/><rect x="${16 + i * 9}" y="92" width="7" height="4" rx="1"/>`).join('')}</g>`);
  thing('game', 'เครื่องเกมพกพา', '0 0 130 70', `<rect x="3" y="3" width="124" height="64" rx="30" fill="${LAV}" stroke="${K}" stroke-width="2.5"/>
    <rect x="38" y="12" width="54" height="42" rx="5" fill="#2B2B2B"/><rect x="43" y="17" width="44" height="32" rx="2" fill="#9ED9C0"/>
    <g fill="${R}">${['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'].map((row, j) => [...row].map((c, i) => c === 'X' ? `<rect x="${54.5 + i * 3}" y="${23.5 + j * 3}" width="3" height="3"/>` : '').join('')).join('')}</g>
    <path d="M14 32h6v-6h6v6h6v6h-6v6h-6v-6h-6z" fill="${K}"/>
    <circle cx="104" cy="29" r="5" fill="${PINK}" stroke="${K}" stroke-width="1.5"/><circle cx="114" cy="39" r="5" fill="${YEL}" stroke="${K}" stroke-width="1.5"/>`);
  thing('pencil', 'ดินสอ', '0 0 140 40', `<path d="M30 8h86v24H30z" fill="${YEL}" stroke="${K}" stroke-width="2.5"/><path d="M30 16h86M30 24h86" stroke="#E0B32E" stroke-width="2"/>
    <rect x="114" y="8" width="10" height="24" fill="#C9CED4" stroke="${K}" stroke-width="2"/><path d="M124 8h8q6 0 6 6v12q0 6-6 6h-8z" fill="${PINK}" stroke="${K}" stroke-width="2"/>
    <path d="M30 8 6 20l24 12z" fill="#F3D9B1" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 16 6 20l8 4z" fill="#3A3A3A"/>`);
  thing('paperclip', 'คลิปหนีบกระดาษ', '0 0 40 100', `<path d="M28 30v50q0 12-10 12T8 80V20Q8 6 20 6t12 14v56q0 6-6 6t-6-6V30" fill="none" stroke="#E86A92" stroke-width="5" stroke-linecap="round"/><path d="M28 30v50q0 12-10 12T8 80V20Q8 6 20 6t12 14v56q0 6-6 6t-6-6V30" fill="none" stroke="${W}" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>`);
  thing('pushpin', 'หมุดปัก', '0 0 60 100', `<path d="M30 60v36" stroke="${SIL}" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="30" cy="60" rx="22" ry="7" fill="#B5172C" stroke="${K}" stroke-width="2"/><path d="M21 58l3-24h12l3 24z" fill="${R}" stroke="${K}" stroke-width="2"/>
    <circle cx="30" cy="24" r="16" fill="${R}" stroke="${K}" stroke-width="2"/><ellipse cx="24" cy="18" rx="5" ry="3" fill="${W}" opacity=".6" transform="rotate(-30 24 18)"/>`);
  thing('headphones', 'หูฟัง', '0 0 110 90', `<path d="M18 58V46Q18 10 55 10t37 36v12" fill="none" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M18 58V46Q18 10 55 10t37 36v12" fill="none" stroke="${PINK}" stroke-width="4.5" stroke-linecap="round"/>
    <rect x="6" y="48" width="24" height="36" rx="11" fill="${PINK}" stroke="${K}" stroke-width="2.5"/><rect x="80" y="48" width="24" height="36" rx="11" fill="${PINK}" stroke="${K}" stroke-width="2.5"/>
    <rect x="26" y="53" width="8" height="26" rx="4" fill="#3A3A3A"/><rect x="76" y="53" width="8" height="26" rx="4" fill="#3A3A3A"/>`);
  thing('film', 'ฟิล์ม', '0 0 150 54', `<rect x="3" y="3" width="144" height="48" fill="#1E1E1E"/>
    <g fill="${W}">${Array.from({ length: 12 }, (_, i) => `<rect x="${8 + i * 12}" y="7" width="6" height="5" rx="1"/><rect x="${8 + i * 12}" y="42" width="6" height="5" rx="1"/>`).join('')}</g>
    ${[['#F7B9C8', '#9EC3EE'], ['#FFE08A', '#F28C28'], ['#9ED9C0', '#5B8DEF'], ['#F4A6B8', '#D7263D']].map((c, i) => `<rect x="${10 + i * 34}" y="16" width="30" height="22" fill="${c[0]}"/><circle cx="${20 + i * 34}" cy="25" r="4" fill="${c[1]}"/>`).join('')}`);
  thing('glasses', 'แว่นตา', '0 0 120 54', `<path d="M14 24 4 16M106 24l10-8" stroke="${K}" stroke-width="4" stroke-linecap="round"/>
    <g fill="#BDE3FF" fill-opacity=".5" stroke="${K}" stroke-width="4"><circle cx="32" cy="30" r="18"/><circle cx="88" cy="30" r="18"/></g>
    <path d="M50 28q10-8 20 0" fill="none" stroke="${K}" stroke-width="4"/><path d="M24 22l8-4M80 22l8-4" stroke="${W}" stroke-width="2.4" stroke-linecap="round"/>`);

  /* ---------- แล็บ & งาน ---------- */
  const lab = (id, name, vb, svg) => add(id, name, vb, svg, 'lab');
  lab('microscope', 'กล้องจุลทรรศน์', '0 0 90 110', `<rect x="10" y="94" width="70" height="12" rx="4" fill="${NAVY}" stroke="${K}" stroke-width="2.5"/>
    <path d="M58 94V64q0-20-14-30" fill="none" stroke="${NAVY}" stroke-width="12" stroke-linecap="round"/>
    <rect x="18" y="66" width="40" height="7" rx="2" fill="${SIL}" stroke="${K}" stroke-width="2"/>
    <rect x="24" y="14" width="14" height="44" rx="3" fill="#E9EDF1" stroke="${K}" stroke-width="2.5" transform="rotate(-20 31 36)"/>
    <rect x="28" y="2" width="14" height="10" rx="2" fill="${NAVY}" stroke="${K}" stroke-width="2" transform="rotate(-20 35 7)"/>
    <rect x="35" y="56" width="8" height="10" fill="${SIL}" stroke="${K}" stroke-width="1.5"/><circle cx="62" cy="62" r="7" fill="${GOLD}" stroke="${K}" stroke-width="2"/>`);
  const FLASK = 'M30 8h20v28l24 52q4 10-8 10H14q-12 0-8-10l24-52z';
  lab('flask', 'ขวดทดลอง', '0 0 80 104', `<path d="${FLASK}" fill="#EAF6FB"/><path d="M18 62h44l14 26q4 10-8 10H12q-12 0-8-10z" fill="${PINK}"/>
    <g fill="${W}" opacity=".8"><circle cx="30" cy="74" r="3"/><circle cx="46" cy="68" r="2.2"/><circle cx="52" cy="84" r="2.6"/></g>
    <path d="${FLASK}" fill="none" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/><rect x="27" y="2" width="26" height="10" rx="2" fill="#C98A42" stroke="${K}" stroke-width="2"/>${cute(40, 82, .75)}`);
  lab('test-tubes', 'หลอดทดลอง', '0 0 100 100', `${[[20, PINK], [42, MINT], [64, YEL]].map(([x, c]) => `<path d="M${x} 10h16v62q0 8-8 8t-8-8z" fill="#EAF6FB" stroke="${K}" stroke-width="2"/><path d="M${x + 1} 44h14v28q0 7-7 7t-7-7z" fill="${c}"/>`).join('')}
    <rect x="10" y="56" width="80" height="10" rx="2" fill="#C98A42" stroke="${K}" stroke-width="2"/><rect x="14" y="88" width="72" height="8" rx="2" fill="#C98A42" stroke="${K}" stroke-width="2"/>
    <rect x="12" y="62" width="6" height="30" fill="#A86A2A" stroke="${K}" stroke-width="1.6"/><rect x="82" y="62" width="6" height="30" fill="#A86A2A" stroke="${K}" stroke-width="1.6"/>`);
  lab('petri', 'จานเพาะเชื้อ', '0 0 100 100', `<circle cx="50" cy="50" r="46" fill="#EAF6FB" stroke="${SIL}" stroke-width="3"/><circle cx="50" cy="50" r="40" fill="#F7E7B6" stroke="#D8C38A" stroke-width="1.5"/>
    <g stroke="#B9A06A" stroke-width="1.2"><circle cx="36" cy="40" r="11" fill="#F2B5C4"/><circle cx="64" cy="62" r="10" fill="#C9E3A5"/><circle cx="66" cy="32" r="5" fill="${W}"/><circle cx="30" cy="66" r="6" fill="${W}"/><circle cx="50" cy="78" r="4" fill="#F2B5C4"/><circle cx="78" cy="46" r="3.5" fill="#C9E3A5"/></g>
    ${cute(36, 40, .45)}${cute(64, 62, .42)}<path d="M20 26a40 40 0 0 1 18-14" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`);
  lab('dna', 'ดีเอ็นเอ', '0 0 64 120', (() => {
    let a = '', b = '', rungs = '';
    for (let i = 0; i <= 48; i++) { const y = 6 + i * 2.25, t = i / 48 * 4 * Math.PI, x1 = 32 + Math.sin(t) * 22, x2 = 32 - Math.sin(t) * 22; a += (i ? 'L' : 'M') + f(x1) + ' ' + f(y); b += (i ? 'L' : 'M') + f(x2) + ' ' + f(y); if (i % 4 === 2) rungs += `<path d="M${f(x1)} ${f(y)}H${f(x2)}" stroke="${i % 8 === 2 ? YEL : MINT}" stroke-width="3.5" stroke-linecap="round"/>`; }
    return `${rungs}<path d="${a}" fill="none" stroke="${PINK}" stroke-width="5.5" stroke-linecap="round"/><path d="${b}" fill="none" stroke="${B}" stroke-width="5.5" stroke-linecap="round"/>`;
  })());
  lab('capsule', 'แคปซูล', '0 0 100 66', `<g transform="rotate(-25 50 33)"><path d="M50 17H28a16 16 0 0 0 0 32h22z" fill="${R}" stroke="${K}" stroke-width="2.5"/><path d="M50 17h22a16 16 0 0 1 0 32H50z" fill="${W}" stroke="${K}" stroke-width="2.5"/><ellipse cx="30" cy="25" rx="9" ry="3" fill="${W}" opacity=".55"/></g>`);
  lab('probiotic', 'จุลินทรีย์ (บาซิลลัส)', '0 0 130 72', `<g stroke="#4FA88A" stroke-width="2.4" stroke-linecap="round" fill="none">${[26, 42, 58, 74, 90, 106].map(x => `<path d="M${x} 12q-3-5 0-9M${x} 60q3 5 0 9"/>`).join('')}<path d="M10 36q-6-2-8 2M120 36q6-2 8 2"/></g>
    <rect x="10" y="13" width="110" height="46" rx="23" fill="${MINT}" stroke="#2F7F66" stroke-width="3"/>
    <g fill="${W}" opacity=".45"><ellipse cx="30" cy="26" rx="8" ry="4"/><ellipse cx="98" cy="46" rx="6" ry="3"/></g>${cute(65, 35, 1.2)}`);
  lab('cocci', 'จุลินทรีย์ทรงกลม', '0 0 124 64', `${[[28, 34], [62, 30], [96, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="24" fill="#F7A8C4" stroke="#C25A86" stroke-width="2.6"/>`).join('')}${cute(28, 34, .55)}${cute(62, 30, .55)}${cute(96, 34, .55)}`);
  lab('clipboard', 'คลิปบอร์ดเช็กลิสต์', '0 0 80 104', `<rect x="6" y="10" width="68" height="90" rx="6" fill="#C98A42" stroke="${K}" stroke-width="2.5"/><rect x="14" y="20" width="52" height="72" rx="2" fill="${W}"/>
    <rect x="26" y="4" width="28" height="14" rx="4" fill="${SIL}" stroke="${K}" stroke-width="2"/>
    ${[32, 50, 68].map((y, i) => `<rect x="20" y="${y}" width="9" height="9" rx="1.5" fill="none" stroke="${K}" stroke-width="1.6"/><path d="M34 ${y + 5}h24" stroke="#C9CED4" stroke-width="2.4" stroke-linecap="round"/>${i < 2 ? `<path d="M21 ${y + 4}l3 4 7-9" fill="none" stroke="#1C7448" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : ''}`).join('')}`);
  lab('laptop', 'แล็ปท็อปกราฟ', '0 0 120 84', `<rect x="18" y="6" width="84" height="56" rx="5" fill="#3A3A3A" stroke="${K}" stroke-width="2.5"/><rect x="24" y="12" width="72" height="44" rx="2" fill="#F7FAF9"/>
    ${[[34, 30, B], [48, 20, G], [62, 36, O], [76, 14, R]].map(([x, h, c]) => `<rect x="${x}" y="${50 - h}" width="10" height="${h}" rx="1.5" fill="${c}"/>`).join('')}<path d="M28 50h64" stroke="#C9CED4" stroke-width="1.5"/>
    <path d="M6 66h108l-6 12H12z" fill="#C9CED4" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>`);
  lab('calendar', 'ปฏิทิน', '0 0 90 96', `<rect x="5" y="12" width="80" height="80" rx="8" fill="${W}" stroke="${K}" stroke-width="2.5"/>
    <path d="M5 20q0-8 8-8h64q8 0 8 8v14H5z" fill="${R}" stroke="${K}" stroke-width="2.5"/>
    <g fill="${SIL}" stroke="${K}" stroke-width="1.5"><rect x="22" y="4" width="6" height="16" rx="3"/><rect x="62" y="4" width="6" height="16" rx="3"/></g>
    ${T(45, 30, 'DEC', 11, W, { font: FM, ls: 2 })}${T(45, 78, '31', 38, K)}`);
  lab('molecule', 'โมเลกุล', '0 0 110 92', `<g stroke="${K}" stroke-width="3"><path d="M22 62 48 42 76 54 96 30M48 42l12-24M76 54l-20 22"/></g>
    ${[[22, 62, 11, B], [48, 42, 13, PINK], [76, 54, 11, MINT], [96, 30, 8, YEL], [60, 18, 8, LAV], [56, 76, 9, O]].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${K}" stroke-width="2.5"/>`).join('')}${cute(48, 42, .5)}`);

  /* ---------- หมวดในถาดสติกเกอร์ ---------- */
  const CATS = [
    { id: 'pop', name: 'ป๊อป' }, { id: 'star', name: 'ดาว·หัวใจ' }, { id: 'animal', name: 'สัตว์' }, { id: 'food', name: 'ของกิน' },
    { id: 'nature', name: 'ธรรมชาติ' }, { id: 'words', name: 'ข้อความ' }, { id: 'stamp', name: 'แสตมป์·เทป' }, { id: 'retro', name: 'ของใช้' }, { id: 'lab', name: 'แล็บ·งาน' }
  ];
  const CAT0 = {
    star: ['star', 'star-gold', 'star-doodle', 'evil-star', 'heart', 'heart-check', 'heart-pink'],
    animal: ['butterfly', 'cat'], food: ['cherry', 'coffee'], nature: ['daisy', 'rose', 'moon'], stamp: ['ticket'], retro: ['polaroid']
  };
  S.forEach(s => { if (!s.cat) s.cat = s.id.startsWith('tape-') ? 'stamp' : (Object.keys(CAT0).find(k => CAT0[k].includes(s.id)) || 'pop'); });

  const byId = Object.fromEntries(S.map(s => [s.id, s]));
  const html = id => {
    const s = byId[id];
    return s ? `<svg class="st-svg" viewBox="${s.vb}" aria-hidden="true" focusable="false">${s.svg}</svg>` : '';
  };
  window.NWLStickers = { list: S, byId, html, cats: CATS };
})();
