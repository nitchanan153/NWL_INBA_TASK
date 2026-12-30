/* ตั้งธีมสีก่อนหน้าเว็บแสดง (กันสีกะพริบตอนเปิด) — ค่าจริงอยู่ในข้อมูลของแอป (state.prefs) */
try {
  var p = localStorage.getItem('nwl-task-palette');
  if (p && /^[a-z]+$/.test(p)) document.documentElement.setAttribute('data-palette', p);
} catch (e) { /* storage ถูกบล็อก */ }
/* ก่อนหน้าเว็บแสดง: โหมดปากกา (ดูทีละวัน ช่องเขียนใหญ่) และหน้าปกสมุด — กันหน้ากระพริบตอนเปิด */
try {
  var root = document.documentElement;
  if (localStorage.getItem('nwl-task-pen') === '1') root.classList.add('pen', 'cards');
  else if (window.matchMedia && matchMedia('(max-width: 640px)').matches) root.classList.add('cards');
  if (localStorage.getItem('nwl-task-cover') !== '0') root.classList.add('cover-boot');
} catch (e) { /* storage ถูกบล็อก */ }
