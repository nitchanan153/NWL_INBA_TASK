/* ตั้งธีมสีก่อนหน้าเว็บแสดง (กันสีกะพริบตอนเปิด) — ค่าจริงอยู่ในข้อมูลของแอป (state.prefs) */
try {
  var p = localStorage.getItem('nwl-task-palette');
  if (p && /^[a-z]+$/.test(p)) document.documentElement.setAttribute('data-palette', p);
} catch (e) { /* storage ถูกบล็อก */ }
