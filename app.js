// URL dasar Apps Script (TANPA query string di sini, query ditambahkan saat fetch)
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxDjfUyqGAaSfJxBHZ2ULgXyttVSgTJFBt9D8KF6m-wvbcNEzEbol9DbtzzPoxMXP79/exec';

// Backend baru (Vercel + Sheets API langsung, skip lapisan eksekusi Apps
// Script). TAHAP 2 migrasi: baru getKaryawan/getProfil/getAbsensi/getLeaderboard
// yang dialihkan ke sini (udah diverifikasi paralel identik dengan Apps
// Script) — endpoint lain (submit absensi, login, payroll, dll) TETAP di
// SCRIPT_URL sampai tahap migrasinya masing-masing selesai & diverifikasi.
const VERCEL_BACKEND_URL = 'https://absensi-backend-ruby.vercel.app/api';

// Kode QR resmi kantor. HARUS sama persis dengan VALID_QR_CODE di Code.gs,
// dipakai untuk validasi instan di HP begitu QR selesai discan (sebelum lanjut ke step lokasi/foto).
const VALID_QR_CODE = 'MABES-SHOEPOLICE';

// Area kantor buat cek "di luar area" (cuma untuk absen yang wajib scan QR kantor).
// Isi KANTOR_LAT & KANTOR_LNG dengan koordinat kantor biar cek aktif; null = cek dimatikan.
// Di luar radius, absen TIDAK ditolak: orangnya boleh lanjut dan absennya ditandai ke HR.
const KANTOR_LAT = -6.9426868, KANTOR_LNG = 107.6120565, KANTOR_RADIUS_M = 150; // Mabes Shoepolice, Jl. Kembar VII No.3B, Bandung
// Nomor WhatsApp HR buat tombol "Chat HR" di layar gagal (format 62812xxxx, tanpa +).
// Kosong = WhatsApp kebuka tanpa nomor tujuan, orangnya pilih sendiri kontaknya.
const HR_WA_NOMOR = '6285183027929';

const GREETINGS = [
  { text: "Di era AI kayak sekarang, yang paling dibutuhin tetep manusia yang konsisten. Lo salah satunya! 💪", emoji: "🤖" },
  { text: "Inflasi boleh naik, tapi semangat lo jangan ikut-ikutan. Tetap gas hari ini!", emoji: "📈" },
  { text: "Dunia lagi berubah cepet banget — yang adaptif yang survive. Lo udah di sini, itu udah langkah pertama!", emoji: "🌍" },
  { text: "Remote work atau onsite, yang penting effort-nya nyata. Hadir hari ini = bukti lo serius!", emoji: "💻" },
  { text: "Di tengah ketidakpastian ekonomi global, orang yang tetap produktif adalah yang paling kuat!", emoji: "🌐" },
  { text: "Teknologi terus maju, tapi attitude yang bagus gak bisa digantiin robot manapun!", emoji: "🦾" },
  { text: "Social media penuh drama, tapi lo pilih fokus kerja. Itu class tersendiri!", emoji: "📵" },
  { text: "Mental health itu penting. Hadir hari ini = jaga diri = investasi jangka panjang!", emoji: "🧠" },
  { text: "Kreator konten lagi booming, tapi foundasi-nya tetap disiplin. Kayak lo!", emoji: "🎬" },
  { text: "Kolaborasi antar manusia tetap jadi kunci di era otomasi. Semangat kerja tim!", emoji: "🤝" },
  { text: "Hustle culture makin ke sini makin sadar: konsistensi > intensitas!", emoji: "⚡" },
  { text: "Sustainability bukan cuma soal lingkungan, tapi juga soal energi lo sehari-hari. Jaga ritme!", emoji: "♻️" },
  { text: "Di zaman scrolling tanpa henti, kemampuan buat fokus itu superpower. Lo lagi melatihnya!", emoji: "🎯" },
  { text: "Ekonomi kreatif Indonesia lagi naik daun — dan lo bagian dari ekosistemnya!", emoji: "🇮🇩" },
  { text: "Gak semua orang bisa bangun pagi dan langsung bergerak. Lo bisa — itu beda!", emoji: "🌅" },
  { text: "Digitalisasi lagi nge-push semua sektor — termasuk dunia kerja lo. Stay relevant!", emoji: "📱" },
  { text: "Dunia pasca pandemi ngajarin satu hal: yang flexible yang bertahan. Lo udah buktiin itu!", emoji: "🌱" },
  { text: "Skill gap lagi jadi isu global, tapi orang yang mau hadir dan belajar gak akan pernah ketinggalan!", emoji: "📚" },
  { text: "Kepercayaan dibangun dari hal kecil — dan absen tepat waktu adalah salah satunya!", emoji: "🔑" },
  { text: "Gen Z udah reshape dunia kerja. Lebih authentic, lebih impact-driven. Lo terlahir di era yang tepat!", emoji: "✨" },
  { text: "Di era information overload, orang yang bisa eksekusi itu langka. Jadilah yang langka!", emoji: "💎" },
  { text: "Supply chain global lagi volatile, tapi semangat kerja lo gak perlu ikut fluktuasi!", emoji: "📦" },
  { text: "Yang genuine yang bertahan — termasuk soal etos kerja!", emoji: "🌿" },
  { text: "Side hustle lagi ngetrend, tapi main job tetap pondasi utama. Jaga yang ini dulu!", emoji: "🏗️" },
  { text: "Semua butuh disiplin yang sama. Sip, lo udah on track!", emoji: "🎯" },
  { text: "Wellbeing di tempat kerja jadi prioritas global. Lo hadir hari ini — itu bentuk self-respect!", emoji: "❤️" },
  { text: "Bulan ini masih panjang, tapi setiap hari yang lo isi itu ngumpulin poin kemenangan kecil!", emoji: "🏆" },
  { text: "Global talent competition semakin ketat, tapi yang paling dicari tetap: yang bisa diandalkan!", emoji: "🌟" },
  { text: "Harga-harga naik tapi harga dirimu jangan turun. Tetap kerja keras!", emoji: "💪" },
  { text: "Dunia kerja hybrid udah jadi normal baru — yang penting output-nya. Dan lo udah mulai!", emoji: "🖥️" },
  { text: "Leadership bukan soal jabatan, tapi soal konsistensi. Dan lo lagi ngebuktiin itu sekarang!", emoji: "👑" },
];

// Icon per jenis absen, dipakai di kartu Riwayat Absensi
const JENIS_ICON = {
  'Absen Masuk': '🟢',
  'Absen Pulang': '🔴',
  'Ijin dari Kantor': '📝',
  'Dinas Lapangan dari Rumah': '🚗',
  'Ijin dari Rumah': '📝',
  'Pulang dari Luar': '🔚',
  'Sakit': '🤒'
};

// STATE
let nama = '';
let jenisAbsen = '', butuhQr = false, butuhKeterangan = false, isSakit = false;
let keterangan = '', screenshotBase64 = '', qrResult = '';
let latitude = '', longitude = '', photoBase64 = '';
let stream = null, html5QrCode = null;
// Layar gagal & kirim ulang: lokasiJauhM = jarak (m) kalau absen ditandai "di luar area";
// waktuTekan = jam saat Kirim dipencet; kirimUlang = true kalau sempat gagal kirim karena sinyal.
let lokasiJauhM = 0, waktuTekan = null, kirimUlang = false, gagalKode = '', gagalAt = '', gagalUlang = null;
let absensiCache = null;

// Status absen HARI INI milik user yang lagi login — dipakai buat nyoroti
// tombol yang disarankan & buat pop-up konfirmasi kalau pilihannya kelihatan
// gak masuk akal (misal Absen Masuk lagi padahal tadi udah, atau Absen Pulang
// padahal belum pernah Absen Masuk hari ini).
let statusAbsenHariIni = { hasMasuk: false, hasPulang: false, hasDinas: false, masukRow: null, pulangRow: null };
let sudahAbsenHariIni = false; // status absen hari ini, dipakai buat auto-hide card countdown

// ===== LAZY-LOAD LIBRARY EKSTERNAL =====
// html5-qrcode & chart.js sengaja gak dimuat di index.html lagi (lihat komentar
// di sana) — dimuat di sini, on-demand, cuma pas fiturnya beneran dipakai.
const HTML5_QRCODE_URL = 'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js';
const CHART_JS_URL = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';
const _loadedScripts = new Set();

function loadScriptOnce(url) {
  if (_loadedScripts.has(url)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => { _loadedScripts.add(url); resolve(); };
    s.onerror = () => reject(new Error('Gagal memuat library: ' + url));
    document.head.appendChild(s);
  });
}

// Restart animasi CSS di suatu elemen. CSS animation gak otomatis ulang cuma
// karena isi/teks elemennya diganti — perlu dicabut classnya, paksa reflow
// (baca offsetWidth), baru dipasang lagi.
function restartAnimasi(el, className) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}


function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) & 0xffffffff;
  return Math.abs(h);
}
function getWaktu() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat Pagi ☀️';
  if (h < 15) return 'Selamat Siang 🌤️';
  if (h < 18) return 'Selamat Sore 🌇';
  return 'Selamat Malam 🌙';
}
function isLambat(jam, menit) {
  return jam > 8 || (jam === 8 && menit > 5);
}

// NAV
// ===== PILIHAN KARAKTER (disimpan di server: kolom D sheet KARYAWAN) =====
// getKarakter publik (tanpa token), jadi bisa dipanggil sebelum login. Hasil terakhir disimpan di HP
// supaya karakter langsung benar saat app dibuka, lalu disegarkan di latar belakang.
const KARAKTER_LS = 'absensi_karakter_map';
let karakterMuatTerakhir = 0, karakterSedangMuat = null;
(function () {
  try { if (window.Karakter) Karakter.setPilihan(JSON.parse(localStorage.getItem(KARAKTER_LS) || '{}')); } catch (e) {}
})();
function muatKarakterPilihan(paksa) {
  if (!window.Karakter) return Promise.resolve(false);
  if (karakterSedangMuat) return karakterSedangMuat;
  if (!paksa && Date.now() - karakterMuatTerakhir < 60 * 1000) return Promise.resolve(false);
  karakterSedangMuat = (async () => {
    try {
      const res = await fetch(VERCEL_BACKEND_URL + '/getKarakter');
      const data = await res.json();
      if (data.result !== 'success' || !data.data || typeof data.data !== 'object' || Array.isArray(data.data)) return false;
      karakterMuatTerakhir = Date.now();
      const sebelum = JSON.stringify(Karakter.pilihan());
      Karakter.setPilihan(data.data);
      const sesudah = JSON.stringify(Karakter.pilihan());
      try { localStorage.setItem(KARAKTER_LS, sesudah); } catch (e) {}
      if (sebelum !== sesudah) { gambarUlangHalamanAktif(); return true; }
      return false;
    } catch (e) { return false; }
    finally { karakterSedangMuat = null; }
  })();
  return karakterSedangMuat;
}
function gambarUlangHalamanAktif() {
  const p = document.querySelector('.page.active');
  const id = p ? p.id.replace('page-', '') : '';
  if (id === 'home') renderHome();
  else if (id === 'leaderboard') renderLeaderboard();
  else if (id === 'profil') renderProfil();
  else if (id === 'tim') renderTim();
}

// ----- Layar "Pilih karakter" -----
let kPilih = null, kAwal = null, kSimpanJalan = false, kFilter = 'semua';
function kTampilMsg(t, ok) {
  const m = document.getElementById('kMsg');
  m.textContent = t || '';
  m.className = 'kmsg' + (t ? (ok ? ' ok' : ' err') : '');
}
const K_FILTER = [['semua', 'Semua'], ['L', 'Cowok'], ['P', 'Cewek']];
function renderKarakterChips() {
  document.getElementById('kChips').innerHTML = K_FILTER.map(([k, l]) =>
    `<button type="button" data-f="${k}" aria-pressed="${k === kFilter}" onclick="kSetFilter('${k}')">${l}</button>`).join('');
}
function kSetFilter(k) { kFilter = k; renderKarakterChips(); renderKarakterGrid(); }
function renderKarakterGrid() {
  const n = Karakter.jumlah();
  let html = '';
  for (let i = 0; i < n; i++) {
    if (kFilter !== 'semua' && Karakter.gender(i) !== kFilter) continue;
    const pemilik = Karakter.pemilik(i, nama);
    html += `<button type="button" class="kopt${i === kPilih ? ' on' : ''}${pemilik ? ' taken' : ''}" data-i="${i}" ${pemilik ? 'disabled' : ''} onclick="pilihKarakterNo(${i})" aria-pressed="${i === kPilih}" aria-label="${escapeHtml(Karakter.namaIdx(i))}${pemilik ? ', dipakai ' + escapeHtml(pemilik) : ''}">
      ${Karakter.tileIdx(i, 'biasa', null, 64, 'kt-opt')}
      <small>${pemilik ? escapeHtml(pemilik) : escapeHtml(Karakter.namaIdx(i))}</small>
    </button>`;
  }
  document.getElementById('kGrid').innerHTML = html;
  renderKarakterPrev();
}
function renderKarakterPrev() {
  const lw = Karakter.lawan(kPilih);
  const tukar = lw === null ? '' :
    `<button type="button" class="pill kswap" onclick="pilihKarakterNo(${lw}, true)">Lihat versi ${Karakter.gender(lw) === 'P' ? 'cewek' : 'cowok'}</button>`;
  document.getElementById('kPrev').innerHTML =
    `<div class="kbig">${Karakter.besarIdx(kPilih, 'senang')}</div><div class="kname">${escapeHtml(Karakter.namaIdx(kPilih))}</div>${tukar}`;
  document.getElementById('kSimpan').disabled = kSimpanJalan || kPilih === kAwal;
}
function pilihKarakterNo(i, dariTukar) {
  if (kSimpanJalan) return;
  kPilih = i; kTampilMsg('');
  // Kalau filter lagi "Cowok" lalu pindah ke versi cewek, filter ikut pindah supaya pilihannya tetap kelihatan di grid.
  if (dariTukar && kFilter !== 'semua' && Karakter.gender(i) !== kFilter) { kFilter = Karakter.gender(i); renderKarakterChips(); renderKarakterGrid(); return; }
  document.querySelectorAll('#kGrid .kopt').forEach(b => {
    const on = Number(b.dataset.i) === i;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  });
  renderKarakterPrev();
}
function bukaPilihKarakter() {
  if (!window.Karakter || !Karakter.siap()) { alert('Karakter belum siap dimuat. Coba lagi sebentar.'); return; }
  if (!getToken()) { sesiHabis(); return; }
  kAwal = Karakter.index(nama); kPilih = kAwal; kSimpanJalan = false; kTampilMsg('');
  const sudahPilih = Object.prototype.hasOwnProperty.call(Karakter.pilihan(), nama.trim().toLowerCase());
  document.getElementById('kOtomatis').style.display = sudahPilih ? '' : 'none';
  kFilter = 'semua'; renderKarakterChips(); renderKarakterGrid();
  document.getElementById('karakterSheet').style.display = 'block';
  document.body.style.overflow = 'hidden';
  // Segarkan daftar siapa yang sudah pakai karakter apa.
  muatKarakterPilihan(true).then(berubah => {
    if (berubah && document.getElementById('karakterSheet').style.display !== 'none') renderKarakterGrid();
  });
}
function tutupPilihKarakter() {
  document.getElementById('karakterSheet').style.display = 'none';
  document.body.style.overflow = '';
}
async function kirimKarakter(nomorAtauNull) {
  if (kSimpanJalan) return;
  const token = getToken();
  if (!token) { tutupPilihKarakter(); sesiHabis(); return; }
  kSimpanJalan = true; kTampilMsg('Menyimpan…', true);
  document.getElementById('kSimpan').disabled = true;
  try {
    const res = await fetch(VERCEL_BACKEND_URL + '/setKarakter', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token, karakter: nomorAtauNull })
    });
    const data = await res.json();
    if (data.code === 'UNAUTHORIZED') { tutupPilihKarakter(); sesiHabis(); return; }
    if (data.result === 'success') {
      const peta = Karakter.pilihan(), k = nama.trim().toLowerCase();
      if (nomorAtauNull === null) delete peta[k]; else peta[k] = nomorAtauNull;
      Karakter.setPilihan(peta);
      try { localStorage.setItem(KARAKTER_LS, JSON.stringify(Karakter.pilihan())); } catch (e) {}
      tutupPilihKarakter();
      gambarUlangHalamanAktif();
      return;
    }
    if (data.code === 'SUDAH_DIPAKAI') {
      kTampilMsg(data.message || 'Karakter ini sudah dipakai teman. Pilih yang lain.', false);
      await muatKarakterPilihan(true);
      renderKarakterGrid();
    } else if (data.code === 'KARAKTER_TIDAK_VALID') {
      kTampilMsg('Karakter ini belum bisa dipakai, server belum diperbarui. Coba karakter lain dulu.', false);
    } else {
      kTampilMsg(data.message || 'Gagal menyimpan karakter. Coba lagi.', false);
    }
  } catch (e) {
    kTampilMsg('Gagal menghubungi server. Cek internet lalu coba lagi.', false);
  } finally {
    kSimpanJalan = false;
    if (document.getElementById('karakterSheet').style.display !== 'none') renderKarakterPrev();
  }
}
function simpanKarakter() { if (kPilih !== null && kPilih !== kAwal) kirimKarakter(kPilih); }
function kembaliOtomatis() { kirimKarakter(null); }

function goPage(page) {
  if (page === 'home' || page === 'leaderboard' || page === 'profil' || page === 'tim') muatKarakterPilihan();
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  const navEl = document.getElementById('nav-' + page);
  if (navEl) navEl.classList.add('active'); // page-absen sengaja gak punya tombol nav lagi
  if (page === 'home') renderHome();
  if (page === 'absen') initAbsenPage();
  if (page === 'leaderboard') renderLeaderboard();
  if (page === 'profil') renderProfil();
  if (page === 'tim') renderTim();
  window.scrollTo(0, 0);
}

// ===== ABSEN TIM HARI INI (semua karyawan boleh lihat jam absen rekan, HARI INI saja) =====
// Server cuma ngirim nama + jenis absen + jam (tanpa lokasi, foto, QR, keterangan; "Sakit" disamarkan
// jadi "Tidak masuk"). Data dikelompokkan per orang di server.
let timCache = null, timCacheTime = 0;
const TIM_TTL_MS = 60 * 1000;

// ===== AVATAR KARAKTER =====
// Satu pintu untuk semua avatar: kalau data karakter belum siap, otomatis jatuh ke inisial.
function avatarKarakter(namaKar, st, px, cls) {
  if (!window.Karakter) return '<span class="kt kt-inisial ' + (cls || '') + '" style="width:' + px + 'px;height:' + px + 'px">' + escapeHtml((namaKar || '?').charAt(0).toUpperCase()) + '</span>';
  const w = st ? Karakter.dariStatus(st) : { mood: 'biasa', warna: null };
  return Karakter.tile(namaKar, w.mood, w.warna, px, cls);
}

function timStatus(absen) {
  const by = j => absen.find(r => r.jenisAbsen === j);
  const masuk = by('Absen Masuk'), dinas = by('Dinas Lapangan dari Rumah');
  const pulang = by('Absen Pulang') || by('Pulang dari Luar');
  const sep = pisahIjinCatatan(absen.slice().sort((x, y) => (x.jam - y.jam) || (x.menit - y.menit)));
  let teks, cls, urut, mood, kode;
  if (masuk) {
    teks = 'Masuk ' + fmtJamRow(masuk); cls = 'ok'; urut = masuk.jam * 60 + masuk.menit;
    // Telat cuma kalau tidak ada ijin yang mendahului (sama seperti hitungStatAbsen).
    const telat = !sep.catatan.length && isLambat(masuk.jam, masuk.menit);
    mood = telat ? 'kaget' : 'senang'; kode = telat ? 'telat' : 'tepat';
  }
  else if (dinas) { teks = 'Dinas lapangan ' + fmtJamRow(dinas); cls = 'info'; urut = dinas.jam * 60 + dinas.menit; mood = 'senang'; kode = 'dinas'; }
  else if (by('Tidak masuk') || by('Sakit')) { teks = 'Tidak masuk'; cls = 'warn'; urut = 2000; mood = 'sakit'; kode = 'sakit'; }
  else if (absen.some(r => JENIS_IJIN.includes(r.jenisAbsen))) { teks = 'Ijin'; cls = 'info'; urut = 1500; mood = 'biasa'; kode = 'ijin'; }
  else { teks = 'Belum absen'; cls = 'kosong'; urut = 3000; mood = 'tidur'; kode = 'belum'; }
  const dasar = kode;
  if (pulang && (masuk || dinas)) { mood = 'sip'; kode = 'pulang'; }
  return { teks, cls, urut, mood, kode, dasar, pulang: pulang ? fmtJamRow(pulang) : '', catatan: sep.catatan.map(c => c.teks) };
}

// Status tim hari ini per nama (lowercase) — dipakai Home & Papan buat ekspresi/warna karakter.
const statusTimByNama = {};
function catatStatusTim(data) {
  (data || []).forEach(k => { statusTimByNama[String(k.nama || '').trim().toLowerCase()] = timStatus(k.absen || []); });
}
async function ambilTim(paksa) {
  if (!paksa && timCache && Date.now() - timCacheTime < TIM_TTL_MS) return { ok: true, data: timCache };
  try {
    const res = await fetch(VERCEL_BACKEND_URL + '/getAbsenTimHariIni?token=' + encodeURIComponent(getToken()), { redirect: 'follow' });
    const data = await res.json();
    if (data.result !== 'success') return { ok: false, code: data.code, message: data.message };
    timCache = data.data || []; timCacheTime = Date.now();
    catatStatusTim(timCache);
    return { ok: true, data: timCache };
  } catch (e) { return { ok: false, net: true }; }
}
const jamSaja = st => (st.teks.match(/\d{2}:\d{2}/) || [''])[0];

function renderTimList(data) {
  const saya = (localStorage.getItem('absensi_nama') || '').trim().toLowerCase();
  const rows = data.map(k => ({ nama: k.nama, st: timStatus(k.absen || []) }))
    .sort((a, b) => (a.st.urut - b.st.urut) || a.nama.localeCompare(b.nama));
  const sudah = rows.filter(r => r.st.cls === 'ok' || r.st.cls === 'info').length;
  const belum = rows.filter(r => r.st.cls === 'kosong').length;
  document.getElementById('timRingkas').textContent = rows.length
    ? (sudah + ' sudah absen · ' + belum + ' belum absen') : '';
  document.getElementById('timList').innerHTML = rows.length ? rows.map(r => `<div class="row tim-item${r.nama.trim().toLowerCase() === saya ? ' saya' : ''}">
      ${avatarKarakter(r.nama, r.st, 50, 'kt-tim')}
      <div class="x tim-info">
        <b class="tim-nama">${escapeHtml(r.nama)}${r.nama.trim().toLowerCase() === saya ? ' <span class="tim-kamu">kamu</span>' : ''}</b>
        ${r.st.catatan.map(t => '<div class="riwayat-note">📝 ' + escapeHtml(t) + '</div>').join('')}
      </div>
      <div class="tim-status ${r.st.cls}">${escapeHtml(r.st.teks)}${r.st.pulang ? '<div class="tim-pulang">Pulang ' + r.st.pulang + '</div>' : ''}</div>
    </div>`).join('') : '<div class="riwayat-empty">Belum ada data.</div>';
}

async function renderTim(paksa) {
  const loading = document.getElementById('timLoading'), errBox = document.getElementById('timError');
  const hari = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][new Date().getDay()];
  const now = new Date();
  document.getElementById('timTanggal').textContent = hari + ', ' + now.getDate() + ' ' + HR_BULAN_NAMES[now.getMonth()] + ' ' + now.getFullYear();
  if (!paksa && timCache && Date.now() - timCacheTime < TIM_TTL_MS) { errBox.innerHTML = ''; renderTimList(timCache); return; }
  loading.style.display = 'block'; errBox.innerHTML = '';
  const r = await ambilTim(paksa);
  loading.style.display = 'none';
  if (!r.ok) {
    if (r.code === 'UNAUTHORIZED') { sesiHabis(); return; }
    errBox.innerHTML = r.net
      ? '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>'
      : '<div class="status-box status-fail">⚠️ ' + escapeHtml(r.message || 'Gagal memuat data tim.') + '</div>';
    return;
  }
  renderTimList(r.data);
}

// ===== SLIP GAJI SAYA (buat semua karyawan, bukan cuma HR) =====
function bukaSlipGajiSaya() {
  goPage('slip-gaji');
  initSlipGajiFilter();
  loadSlipGajiSaya();
}

function initSlipGajiFilter() {
  const selBulan = document.getElementById('sgBulan');
  const inputTahun = document.getElementById('sgTahun');
  if (selBulan.options.length === 0) {
    HR_BULAN_NAMES.forEach((nm, idx) => {
      const opt = document.createElement('option');
      opt.value = idx + 1;
      opt.textContent = nm;
      selBulan.appendChild(opt);
    });
  }
  const now = new Date();
  if (!selBulan.value) selBulan.value = now.getMonth() + 1;
  if (!inputTahun.value) inputTahun.value = now.getFullYear();
}

async function loadSlipGajiSaya() {
  const loading = document.getElementById('sgLoadingBox');
  const errBox = document.getElementById('sgErrorBox');
  const content = document.getElementById('sgContent');
  loading.style.display = 'block';
  errBox.innerHTML = '';
  content.style.display = 'none';

  const month = document.getElementById('sgBulan').value;
  const year = document.getElementById('sgTahun').value;

  try {
    // Nama TIDAK dikirim di URL — server ambil dari token sendiri, jadi gak
    // ada cara buat minta lihat gaji orang lain walau parameter-nya diutak-atik.
    const url = VERCEL_BACKEND_URL + '/getPayroll?month=' + month + '&year=' + year + '&token=' + encodeURIComponent(getToken());
    const res = await fetch(url, { redirect: 'follow' });
    const data = await res.json();
    loading.style.display = 'none';

    if (data.code === 'UNAUTHORIZED') { sesiHabis(); return; }

    if (data.result !== 'success') {
      errBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Belum ada data gaji buat bulan ini.') + '</div>';
      return;
    }

    document.getElementById('sgGajiPokok').textContent = fmtRupiah(data.gajiPokok);
    document.getElementById('sgTunjanganTetap').textContent = fmtRupiah(data.tunjanganTetap);
    document.getElementById('sgSkorLabel').textContent = 'Skor rata-rata (' + data.jumlahHariAbsen + ' hari absen)';
    document.getElementById('sgSkor').textContent = data.skorRataRata;
    document.getElementById('sgTunjanganKehadiran').textContent = fmtRupiah(data.tunjanganKehadiranAktual) + ' / ' + fmtRupiah(data.tunjanganKehadiranDasar);
    document.getElementById('sgJamLembur').textContent = data.totalJamLembur + ' jam';
    document.getElementById('sgTotalLembur').textContent = fmtRupiah(data.totalLembur);
    document.getElementById('sgTotalGaji').textContent = fmtRupiah(data.totalGaji);
    document.getElementById('sgCatatan').textContent = data.catatan || '';
    document.getElementById('sgPdfStatus').innerHTML = '';
    content.style.display = 'block';
  } catch (e) {
    loading.style.display = 'none';
    errBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
  }
}

async function unduhSlipGajiSaya() {
  const statusBox = document.getElementById('sgPdfStatus');
  const month = document.getElementById('sgBulan').value;
  const year = document.getElementById('sgTahun').value;
  statusBox.innerHTML = '<div class="status-box status-ok"><span class="spinner-inline"></span>Membuat PDF...</div>';

  try {
    // Sama kayak di atas — nama gak dikirim, diambil dari token sendiri di server.
    const url = VERCEL_BACKEND_URL + '/getSlipGajiPdf?month=' + month + '&year=' + year + '&token=' + encodeURIComponent(getToken());
    const res = await fetch(url, { redirect: 'follow' });
    const data = await res.json();

    if (data.code === 'UNAUTHORIZED') { sesiHabis(); return; }

    if (data.result !== 'success') {
      statusBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Gagal bikin PDF') + '</div>';
      return;
    }

    const byteChars = atob(data.base64);
    const byteNumbers = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
    const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'application/pdf' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = data.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);

    statusBox.innerHTML = '<div class="status-box status-ok">✅ PDF terunduh</div>';
  } catch (e) {
    statusBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
  }
}

// Masuk ke "Mode HR" DI DALAM app ini (bukan pindah ke file hr.html lagi).
// HR key + token dari server tetap jadi lapisan keamanan beneran; ini cuma jalan pintas.
function masukModeHR() {
  hrEnsureInit();
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-hr-root').classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  window.scrollTo(0, 0);

  // Akun ber-role "hr" langsung masuk; yang lain tetap lewat gerbang HR key.
  // Server tetap memeriksa ulang tokennya di tiap permintaan data.
  if (tokenHR()) {
    hrGoPage('home');
    hrLoadToday();
    hrLoadRekap();
  } else {
    hrGoPage('gate');
  }
}

// Keluar dari Mode HR, balik ke tab Profil biasa
function keluarModeHR() {
  goPage('profil');
}

// ===== Nav Profil: 1x klik = ke halaman Profil, 3x klik cepat (<600ms) = masuk Mode HR =====
// Sengaja gak ada indikator visual apa pun di UI (biar HR key + token yang jadi lapisan
// keamanan beneran, ini cuma jalan pintas biar HR gak perlu ngetik/inget URL terpisah).
(function setupNavProfilTripleTap() {
  const el = document.getElementById('nav-profil');
  const TAP_WINDOW_MS = 600;
  let tapCount = 0;
  let resetTimer = null;

  el.addEventListener('click', () => {
    tapCount++;
    clearTimeout(resetTimer);

    if (tapCount >= 3) {
      tapCount = 0;
      if (navigator.vibrate) navigator.vibrate(30);
      masukModeHR();
      return;
    }

    // Tunggu sebentar, siapa tau ada klik berikutnya nyusul (jadi bagian dari triple tap).
    // Kalau gak ada, baru dianggap klik tunggal biasa -> pindah ke Profil.
    resetTimer = setTimeout(() => {
      tapCount = 0;
      goPage('profil');
    }, TAP_WINDOW_MS);
  });
})();

// =====================================================================
// ===== SESI: token, nama, role =======================================
// =====================================================================
// PIN sekarang diverifikasi di SERVER. Yang disimpan di HP cuma token
// hasil login (berlaku 12 jam), bukan PIN-nya. Jadi nama di dropdown
// gak bisa lagi dipakai buat "jadi" orang lain.

function getToken() { return localStorage.getItem('absensi_token') || ''; }
function getRole()  { return localStorage.getItem('absensi_role')  || ''; }

function simpanSesi(data) {
  localStorage.setItem('absensi_token', data.token);
  localStorage.setItem('absensi_nama', data.nama);
  localStorage.setItem('absensi_role', data.role || '');
  nama = data.nama;

  // Mulai narik data Home DI SINI JUGA, sebelum gerbang PIN ketutup dan
  // sebelum renderHome() sempet dipanggil — bukan nunggu Home kebuka baru
  // mulai fetch. Begitu Home beneran kebuka, fetchAbsensi/fetchLeaderboard
  // (yang udah dikasih pengaman anti-dobel-panggil di atas) tinggal numpang
  // ke request yang udah/lagi jalan ini, gak mulai dari nol lagi.
  const now = new Date();
  fetchAbsensi(nama, now.getMonth() + 1, now.getFullYear());
  fetchLeaderboard();
}

function hapusSesi() {
  localStorage.removeItem('absensi_token');
  localStorage.removeItem('absensi_role');
  sessionStorage.removeItem('app_gate_unlocked');
}

// Dipanggil kalau server bilang token gak berlaku lagi (kadaluarsa / PIN direset HR).
function sesiHabis() {
  hapusSesi();
  absensiCache = null;
  leaderboardCache = null;
  cekAppGate();
}

// Pembungkus fetch GET: token ikut otomatis, sesi habis ketahuan otomatis.
async function apiGet(action, params) {
  let url = SCRIPT_URL + '?action=' + action + '&token=' + encodeURIComponent(getToken());
  for (const k in (params || {})) {
    url += '&' + k + '=' + encodeURIComponent(params[k]);
  }
  const res = await fetch(url);
  const data = await res.json();
  if (data.code === 'UNAUTHORIZED') { sesiHabis(); throw new Error('Sesi habis'); }
  return data;
}

async function apiPost(body) {
  const res = await fetch(SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body)
  });
  return res.json();
}


// =====================================================================
// ===== APP GATE (wajib login/daftar dulu begitu app dibuka) ==========
// =====================================================================
// Nge-gate SELURUH app (Home/Papan/Profil ikut kekunci). Setelah PIN benar,
// statusnya disimpan di sessionStorage — gak perlu login ulang tiap pindah
// tab, tapi wajib login lagi kalau app ditutup & dibuka ulang.

let daftarNamaCache = null;

// Ambil daftar nama dari server buat isi dropdown (belum butuh token).
async function muatDaftarNama() {
  const sel = document.getElementById('gateNamaSelect');
  try {
    const res = await fetch(VERCEL_BACKEND_URL + '/getKaryawan');
    const data = await res.json();
    if (data.result !== 'success') throw new Error(data.message);

    daftarNamaCache = data.data;
    sel.innerHTML = '<option value="">— Pilih nama —</option>';
    data.data.forEach(k => {
      const opt = document.createElement('option');
      opt.value = k.nama;
      // Nama yang sudah dipakai orang lain ditandai, biar gak salah pilih.
      opt.textContent = k.nama + (k.terdaftar ? ' (sudah terdaftar)' : '');
      opt.disabled = k.terdaftar;
      sel.appendChild(opt);
    });
  } catch (err) {
    sel.innerHTML = '<option value="">Gagal memuat — cek koneksi</option>';
    document.getElementById('gateRegisterErrorBox').innerHTML =
      '<div class="status-box status-fail">Tidak bisa menghubungi server. Cek koneksi internet, lalu buka ulang app.</div>';
  }
}

function cekAppGate() {
  const gate = document.getElementById('appGate');
  const savedNama = localStorage.getItem('absensi_nama');
  const sudahUnlock = sessionStorage.getItem('app_gate_unlocked') === '1';

  // Sudah login di sesi ini DAN token masih tersimpan -> lewat.
  if (sudahUnlock && getToken()) {
    gate.classList.remove('active');
    return;
  }

  gate.classList.add('active');
  document.getElementById('gateRegisterErrorBox').innerHTML = '';
  document.getElementById('gateLoginErrorBox').innerHTML = '';

  if (savedNama) {
    tampilkanKartuLogin(savedNama);
  } else {
    tampilkanKartuDaftar();
  }
}

function tampilkanKartuLogin(namaTersimpan) {
  document.getElementById('gateCardLogin').style.display = 'block';
  document.getElementById('gateCardRegister').style.display = 'none';
  document.getElementById('appGate').classList.add('gate-login');
  document.getElementById('gateWelcomeText').textContent = 'Halo, ' + namaTersimpan;
  document.getElementById('gatePinChar').innerHTML = '<img class="lg" src="img/logo-y.png" width="118" height="101" alt="Shoe Police">' +
    ((window.Karakter && Karakter.besar) ? '<div class="pin-arch">' + Karakter.besar(namaTersimpan, 'biasa') + '</div>' : '');
  document.getElementById('gatePinLogin').value = '';
  gatePinSinkron();
}

function tampilkanKartuDaftar() {
  document.getElementById('gateCardRegister').style.display = 'block';
  document.getElementById('gateCardLogin').style.display = 'none';
  document.getElementById('appGate').classList.remove('gate-login');
  if (!daftarNamaCache) muatDaftarNama();
}

function bukaGerbangApp() {
  sessionStorage.setItem('app_gate_unlocked', '1');
  document.getElementById('appGate').classList.remove('active');
  cekIzinPertama();
}

// =====================================================================
// ===== LAYAR IZIN KAMERA + LOKASI (sekali, setelah login pertama) ====
// =====================================================================
// Cuma frontend. Layar ini TIDAK menggantikan permintaan izin di alur absen
// (getLocation / startCamera tetap jalan seperti biasa) — ini cuma supaya
// pop-up izin muncul di awal, bukan tiba-tiba pas lagi mau absen.
// Izin foto sengaja gak ada: foto absen diambil lewat kamera, dan web gak
// punya izin "galeri" terpisah.

const IZIN_FLAG_KEY = 'absensi_izin_v1';

function izinSudahDitandai() {
  try { return localStorage.getItem(IZIN_FLAG_KEY) === '1'; } catch (e) { return false; }
}
function izinTandai() {
  try { localStorage.setItem(IZIN_FLAG_KEY, '1'); } catch (e) { /* storage gagal: app tetap jalan */ }
}

// true kalau Permissions API bilang izin ini sudah 'granted'. Di browser yang
// gak mendukung (misal kamera di iOS Safari) hasilnya false, bukan error.
async function izinSudahGranted(nama) {
  try {
    if (!navigator.permissions || !navigator.permissions.query) return false;
    const r = await navigator.permissions.query({ name: nama });
    return r.state === 'granted';
  } catch (e) { return false; }
}

async function cekIzinPertama() {
  try {
    // Link tes: buka app dengan ?izin=1 untuk MEMAKSA layar ini muncul saat login
    // (berguna buat ngecek tampilan, atau nunjukin ke karyawan baru), walau
    // izinnya sudah pernah diberikan atau layarnya sudah pernah ditampilkan.
    const paksa = /[?&]izin=1(&|$)/.test(location.search);
    if (paksa) { izinTampilkan(); return; }
    if (izinSudahDitandai()) return;
    const [kamera, lokasi] = await Promise.all([izinSudahGranted('camera'), izinSudahGranted('geolocation')]);
    if (kamera && lokasi) { izinTandai(); return; }
    izinTampilkan();
  } catch (e) { /* jangan sampai ganggu login */ }
}

function izinTampilkan() {
  izinRenderStatus('izinStatusKamera', '');
  izinRenderStatus('izinStatusLokasi', '');
  document.getElementById('izinPetunjuk').innerHTML = '';
  const utama = document.getElementById('izinBtnUtama');
  utama.textContent = 'Izinkan'; utama.disabled = false;
  utama.onclick = izinMinta;
  const lewati = document.getElementById('izinBtnLewati');
  lewati.style.display = 'block'; lewati.textContent = 'Nanti saja';
  document.getElementById('izinGate').classList.add('active');
}

function izinTutup() {
  izinTandai();
  document.getElementById('izinGate').classList.remove('active');
}

// hasil: 'ok' | 'ditolak' | 'gagal'
function izinRenderStatus(id, hasil) {
  const el = document.getElementById(id);
  const peta = {
    ok:      { teks: '✓ Diizinkan', cls: 'ok' },
    ditolak: { teks: '✗ Ditolak',   cls: 'fail' },
    gagal:   { teks: '⚠ Gagal',     cls: 'fail' }
  };
  const p = peta[hasil];
  el.textContent = p ? p.teks : '';
  el.className = 'izin-status' + (p ? ' ' + p.cls : '');
}

function izinMintaKamera() {
  return new Promise((resolve) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { resolve('gagal'); return; }
    navigator.mediaDevices.getUserMedia({ video: true })
      .then((s) => { s.getTracks().forEach((t) => t.stop()); resolve('ok'); })
      .catch((e) => {
        const n = e && e.name;
        resolve(n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError' ? 'ditolak' : 'gagal');
      });
  });
}
function izinMintaLokasi() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) { resolve('gagal'); return; }
    navigator.geolocation.getCurrentPosition(
      () => resolve('ok'),
      (err) => resolve(err && err.code === 1 ? 'ditolak' : 'gagal'),
      { timeout: 10000, maximumAge: 60000 }
    );
  });
}

function izinPetunjukHtml(kamera, lokasi) {
  const ditolak = [];
  if (kamera === 'ditolak') ditolak.push('Kamera');
  if (lokasi === 'ditolak') ditolak.push('Lokasi');
  if (!ditolak.length) return '';
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
              (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const cara = ios
    ? 'Buka <b>Pengaturan</b> HP, cari <b>Safari</b> (atau app ini kalau sudah ditambahkan ke Layar Utama), lalu izinkan <b>' + ditolak.join(' dan ') + '</b>.'
    : 'Ketuk ikon <b>gembok</b> (atau titik tiga) di browser, pilih <b>Izin</b>, lalu izinkan <b>' + ditolak.join(' dan ') + '</b>.';
  return '<div class="izin-petunjuk">Izin ' + ditolak.join(' dan ') + ' ditolak, jadi pop-up-nya tidak bisa muncul lagi. ' + cara + '</div>';
}

// Dipanggil dari tombol "Izinkan" — HARUS dari tap langsung (iOS menolak prompt tanpa gestur).
async function izinMinta() {
  const utama = document.getElementById('izinBtnUtama');
  const lewati = document.getElementById('izinBtnLewati');
  utama.disabled = true; utama.textContent = 'Meminta izin…';
  lewati.style.display = 'none';

  const kamera = await izinMintaKamera();
  izinRenderStatus('izinStatusKamera', kamera);
  const lokasi = await izinMintaLokasi();
  izinRenderStatus('izinStatusLokasi', lokasi);

  document.getElementById('izinPetunjuk').innerHTML = izinPetunjukHtml(kamera, lokasi);
  utama.disabled = false;

  if (kamera === 'ok' && lokasi === 'ok') {
    utama.textContent = 'Lanjut';
    utama.onclick = izinTutup;
  } else if (kamera === 'gagal' || lokasi === 'gagal') {
    // 'gagal' (bukan ditolak) masih mungkin berhasil kalau dicoba lagi
    utama.textContent = 'Coba lagi';
    utama.onclick = izinMinta;
    lewati.style.display = 'block'; lewati.textContent = 'Lanjut saja';
  } else {
    // ada yang ditolak: pop-up gak bisa muncul lagi, cukup petunjuk + lanjut
    utama.textContent = 'Lanjut';
    utama.onclick = izinTutup;
  }
}

// --- DAFTAR: set PIN pertama kali (PIN dikirim ke server, disimpan sebagai hash) ---
async function gateDaftarDevice() {
  const btn = event && event.target ? event.target : null;
  const namaPilih = document.getElementById('gateNamaSelect').value;
  const pin1 = document.getElementById('gatePinSetup1').value.trim();
  const pin2 = document.getElementById('gatePinSetup2').value.trim();
  const err = document.getElementById('gateRegisterErrorBox');
  err.innerHTML = '';

  if (!namaPilih) { err.innerHTML = '<div class="status-box status-fail">Pilih nama dulu</div>'; return; }
  if (!/^\d{4}$/.test(pin1)) { err.innerHTML = '<div class="status-box status-fail">PIN harus 4 digit angka</div>'; return; }
  if (pin1 !== pin2) { err.innerHTML = '<div class="status-box status-fail">PIN tidak cocok</div>'; return; }

  if (btn) { btn.disabled = true; btn.textContent = 'Mendaftarkan…'; }
  try {
    const data = await apiPost({ action: 'daftar', nama: namaPilih, pin: pin1 });
    if (data.result !== 'success') {
      err.innerHTML = '<div class="status-box status-fail">' + escapeHtml(data.message) + '</div>';
      return;
    }
    simpanSesi(data);
    bukaGerbangApp();
    renderHome();
  } catch (e) {
    err.innerHTML = '<div class="status-box status-fail">Gagal menghubungi server. Cek koneksi internet.</div>';
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Daftarkan HP Ini'; }
  }
}

// --- Keypad PIN di layar (menulis ke input #gatePinLogin, logika login tetap sama) ---
let gatePinSibuk = false;
function gatePinSinkron() {
  const inp = document.getElementById('gatePinLogin');
  const v = (inp.value || '').replace(/\D/g, '').slice(0, 4);
  if (inp.value !== v) inp.value = v;
  document.querySelectorAll('#gatePinDots i').forEach((d, i) => d.classList.toggle('on', i < v.length));
  if (v.length === 4) setTimeout(gatePinKirim, 140);
}
function gatePinKey(k) {
  const inp = document.getElementById('gatePinLogin');
  if (k === 'del') inp.value = inp.value.slice(0, -1);
  else if (inp.value.length < 4) inp.value += k;
  gatePinSinkron();
}
async function gatePinKirim() {
  if (gatePinSibuk) return;
  const inp = document.getElementById('gatePinLogin');
  if (!/^\d{4}$/.test((inp.value || '').trim())) return;
  gatePinSibuk = true;
  document.getElementById('gateCardLogin').classList.add('sibuk');
  try { await gateVerifikasiPin(); }
  finally {
    gatePinSibuk = false;
    document.getElementById('gateCardLogin').classList.remove('sibuk');
    // Masih di layar PIN = gagal. Kosongkan supaya bisa ketik ulang.
    if (document.getElementById('appGate').classList.contains('active') && document.getElementById('gateCardLogin').style.display !== 'none') {
      inp.value = '';
      gatePinSinkron();
      const d = document.getElementById('gatePinDots');
      d.classList.remove('goyang'); void d.offsetWidth; d.classList.add('goyang');
    }
  }
}
// Ketik pakai keyboard fisik (laptop) tanpa harus fokus ke input.
document.addEventListener('keydown', e => {
  const gate = document.getElementById('appGate');
  if (!gate || !gate.classList.contains('active')) return;
  if (document.getElementById('gateCardLogin').style.display === 'none') return;
  if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (/^\d$/.test(e.key)) gatePinKey(e.key);
  else if (e.key === 'Backspace') gatePinKey('del');
});

// --- LOGIN: PIN dicek di server, dapat token baru ---
async function gateVerifikasiPin() {
  const btn = (typeof event !== 'undefined' && event && event.target && event.target.classList && event.target.classList.contains('btn')) ? event.target : null;
  const pinInput = document.getElementById('gatePinLogin').value.trim();
  const savedNama = localStorage.getItem('absensi_nama');
  const err = document.getElementById('gateLoginErrorBox');
  err.innerHTML = '';

  if (!/^\d{4}$/.test(pinInput)) { err.innerHTML = '<div class="status-box status-fail">PIN harus 4 digit angka</div>'; return; }

  if (btn) { btn.disabled = true; btn.textContent = 'Memeriksa…'; }
  try {
    const data = await apiPost({ action: 'login', nama: savedNama, pin: pinInput });

    if (data.result !== 'success') {
      // PIN direset HR -> arahkan ke form daftar ulang
      if (data.message === 'BELUM_DAFTAR') {
        localStorage.removeItem('absensi_nama');
        daftarNamaCache = null;
        tampilkanKartuDaftar();
        document.getElementById('gateRegisterErrorBox').innerHTML =
          '<div class="status-box status-fail">PIN kamu sudah direset HR. Silakan pilih nama dan buat PIN baru.</div>';
        return;
      }
      err.innerHTML = '<div class="status-box status-fail">' + escapeHtml(data.message) + '</div>';
      return;
    }

    simpanSesi(data);
    bukaGerbangApp();
    renderHome();
  } catch (e) {
    err.innerHTML = '<div class="status-box status-fail">Gagal menghubungi server. Cek koneksi internet.</div>';
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Masuk'; }
  }
}


// INIT
window.addEventListener('DOMContentLoaded', () => {
  nama = localStorage.getItem('absensi_nama') || '';
  muatKarakterPilihan();
  cekAppGate();
  updateCountdownCard();
  renderHome();
  initAbsenPage();
});

// ===== HOME (+ KALENDER) =====
async function renderHome() {
  nama = localStorage.getItem('absensi_nama') || '';
  const now = new Date();
  const jamH = now.getHours();
  const sapa = jamH < 11 ? 'Pagi' : jamH < 15 ? 'Siang' : jamH < 18 ? 'Sore' : 'Malam';
  const HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  const BLN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  document.getElementById('greetingNama').textContent = nama ? sapa + ', ' + nama : 'Hei!';
  document.getElementById('homeTanggal').textContent = HARI[now.getDay()] + ', ' + now.getDate() + ' ' + BLN[now.getMonth()] + ' ' + now.getFullYear();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  document.getElementById('countdownNum').textContent = lastDay - now.getDate();
  renderHomeMemuat();

  // Rank, tim, dan absen hari ini masing-masing manggil endpoint BEDA dan gak saling butuh,
  // jadi distart bareng (paralel) lalu ditunggu.
  const rankPromise = renderHomeRank();
  const timPromise = renderHomeTim();
  await renderTodayAbsen();
  await Promise.all([rankPromise, timPromise]);
}

function fmtJam(jam, menit) {
  return String(jam).padStart(2, '0') + ':' + String(menit).padStart(2, '0');
}

// Countdown ke batas absen 08:05, Senin-Sabtu. Minggu disembunyikan.
// Auto-hide juga kalau: user sudah absen apapun hari ini, ATAU sekarang sudah >= 10:00.
function updateCountdownCard() {
  const card = document.getElementById('countdownAbsenCard');
  if (!card) return;
  const now = new Date();
  const day = now.getDay(); // 0 = Minggu

  const batasFitur = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0); // batas fitur 10:00

  // sembunyikan kalau hari Minggu, user udah absen hari ini, atau udah lewat jam 10:00
  if (day === 0 || sudahAbsenHariIni || now >= batasFitur) {
    card.style.display = 'none';
    return;
  }
  card.style.display = 'block';

  const label = document.getElementById('countdownAbsenLabel');
  const timeEl = document.getElementById('countdownAbsenTime');
  const deadline = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 5, 0);
  const diff = deadline - now;

  if (diff <= 0) {
    card.classList.add('countdown-late');
    label.textContent = 'Batas absen masuk (08:05)';
    timeEl.textContent = '⚠️ Sudah lewat batas';
  } else {
    card.classList.remove('countdown-late');
    const totalSec = Math.floor(diff / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    label.textContent = 'Sisa waktu sebelum batas absen (08:05)';
    timeEl.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
}
setInterval(updateCountdownCard, 1000);

// ===== HERO HOME =====
// Warna hero, ekspresi karakter, balon ucapan, tombol aksi, dan panel masuk/pulang/poin semuanya
// diturunkan dari data absen hari ini yang sudah dimuat. Murni tampilan: tidak ada request baru,
// dan hitungan poin tetap memakai computeDailyScore (tidak diubah).
const HERO_WARNA = { belum: '#ffc131', telat: '#ff8a5c', tepat: '#8fd694', ijin: '#b9a5f2', sakit: '#7cc6fe', dinas: '#4fb8a8', pulang: '#f7a8c4', netral: '#ffc131' };
const BATAS_MASUK_MENIT = 8 * 60 + 5;
let homeMood = { mood: 'biasa', kode: 'netral' };

function durTeks(m) {
  m = Math.max(0, Math.round(m));
  const h = Math.floor(m / 60), mm = m % 60;
  return (h ? h + ' jam ' : '') + ((mm || !h) ? mm + ' menit' : '').trim();
}
function langitHtml() {
  const now = new Date(), t = now.getHours() * 60 + now.getMinutes();
  const q = Math.min(1, Math.max(0, (t - 390) / 720)), mal = t >= 1065 || t < 360;
  const x = 6 + q * 78, y = 128 - Math.sin(q * Math.PI) * 52;
  const awan = '<path d="M14 34a12 12 0 011-24 17 17 0 0132-3 13 13 0 0117 27z" fill="#fff" stroke="#1c2d28" stroke-width="3" stroke-linejoin="round"/>';
  const sinar = Array.from({ length: 8 }, (_, i) => '<path d="M0-21v-6" stroke="#1c2d28" stroke-width="3.4" stroke-linecap="round" transform="rotate(' + (i * 45) + ')"/>').join('');
  const bendaLangit = mal
    ? '<path d="M6-20a20 20 0 100 40 16 16 0 010-40z" fill="#fff" stroke="#1c2d28" stroke-width="3" stroke-linejoin="round"/>'
    : '<g>' + sinar + '</g><circle r="15" fill="#fff6d8" stroke="#1c2d28" stroke-width="3"/>';
  return '<svg class="sun" width="54" height="54" viewBox="-27 -27 54 54" style="left:calc(' + x + '% - 27px);top:' + (y - 27) + 'px">' + bendaLangit + '</svg>' +
    '<svg class="cl" width="74" height="38" viewBox="0 0 74 38" style="left:0;top:84px">' + awan + '</svg>' +
    '<svg class="cl b" width="54" height="28" viewBox="0 0 74 38" style="left:0;top:118px">' + awan + '</svg>';
}
function karakterBesarHtml(namaKar, mood, cls) {
  if (!window.Karakter || !Karakter.siap()) return avatarKarakter(namaKar, null, 120, cls || '');
  return '<div class="rx"><div class="bob">' + Karakter.besar(namaKar, mood) + '</div></div>';
}
function colekKarakter(btn) {
  const rx = btn && btn.querySelector('.rx'); if (!rx) return;
  rx.classList.remove('hop'); void rx.offsetWidth; rx.classList.add('hop');
  try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {}
}
// Dipakai tombol di Home: buka halaman absen, pastikan status hari ini segar (biar peringatan
// "sudah absen masuk" tetap akurat), lalu langsung mulai alur jenis yang dipilih.
async function mulaiAbsenCepat(jenis, perluQr, perluKet, sakit) {
  goPage('absen');
  try { await refreshStatusAbsenHariIni(); } catch (e) { /* tetap lanjut, pilihJenis punya default aman */ }
  pilihJenis(jenis, perluQr, perluKet, sakit);
}
const IKON_QR = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M8 12h8"/></svg>';
const IKON_PIN = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2"/></svg>';

function setHeroTampil(warna, mood, kode, judul, isi, aksiHtml) {
  const box = document.getElementById('homeHeroBox');
  box.style.background = warna;
  document.getElementById('homeSky').innerHTML = langitHtml();
  document.getElementById('homeHeroJudul').textContent = judul;
  document.getElementById('homeHeroIsi').textContent = isi;
  document.getElementById('homeHeroChar').innerHTML = karakterBesarHtml(nama || 'Tamu', mood);
  document.getElementById('homeAksi').innerHTML = aksiHtml || '';
  homeMood = { mood, kode };
}
function renderHomeMemuat() {
  const box = document.getElementById('homeHeroBox'); if (!box) return;
  setHeroTampil(HERO_WARNA.netral, 'biasa', 'netral', nama ? 'Sebentar ya' : 'Halo!', nama ? 'Lagi ngecek absen hari ini' : 'Daftarkan HP dulu di layar masuk', '');
}

function renderHomeHero(todayRows) {
  const box = document.getElementById('homeHeroBox'); if (!box) return;
  if (!nama) { renderHomeMemuat(); return; }
  const now = new Date(), menitSkrg = now.getHours() * 60 + now.getMinutes();
  const st = timStatus(todayRows);
  let judul, isi, mood = st.mood, kode = st.kode, warna;
  const sisa = BATAS_MASUK_MENIT - menitSkrg;
  const masukRow = todayRows.find(r => r.jenisAbsen === 'Absen Masuk');
  const skor = (() => { try { return computeDailyScore(todayRows); } catch (e) { return null; } })();

  if (kode === 'belum') {
    if (now.getDay() === 0) { judul = 'Hari Minggu'; isi = 'Libur, santai dulu'; mood = 'sip'; kode = 'netral'; }
    else if (sisa >= 0) { judul = durTeks(sisa); isi = 'lagi sebelum batas absen 08:05'; mood = sisa > 45 ? 'tidur' : 'biasa'; }
    else { judul = 'Lewat ' + durTeks(-sisa); isi = 'Tetap absen ya, biar kecatat'; mood = 'kaget'; kode = 'telat'; }
  }
  else if (kode === 'tepat' || kode === 'telat' || (kode === 'pulang' && masukRow)) {
    const dasar = st.dasar;
    if (st.catatan.length && masukRow) { judul = 'Udah masuk'; isi = st.catatan[0]; }
    else if (kode === 'pulang') { judul = 'Sampai besok!'; isi = 'Absen hari ini lengkap'; }
    else if (dasar === 'telat') { judul = 'Telat ' + durTeks(masukRow.jam * 60 + masukRow.menit - BATAS_MASUK_MENIT); isi = 'Masuk ' + fmtJamRow(masukRow) + (skor != null ? ', dapat ' + skor + ' poin' : ''); }
    else { judul = 'Mantap!'; isi = 'Masuk ' + fmtJamRow(masukRow) + (skor != null ? ', dapat ' + skor + ' poin' : ''); }
  }
  else if (kode === 'dinas') { judul = 'Lagi dinas'; isi = 'Jangan lupa Pulang dari Luar'; }
  else if (kode === 'sakit') { judul = 'Cepat sembuh'; isi = 'Istirahat dulu ya'; }
  else if (kode === 'ijin') { judul = 'Ijin tercatat'; isi = 'Absen Masuk kalau udah sampai'; }
  else { judul = 'Sampai besok!'; isi = 'Absen hari ini lengkap'; }
  warna = HERO_WARNA[kode] || HERO_WARNA.netral;

  // ----- tombol aksi: satu yang utama, sisanya di bawahnya -----
  const lain = '<button class="btn w s" onclick="goPage(\'absen\')">Dinas, ijin, atau sakit</button>';
  const ada = j => todayRows.some(r => r.jenisAbsen === j);
  const sudahMasuk = !!masukRow, sudahPulang = ada('Absen Pulang');
  const mendesak = (st.kode === 'belum' || st.kode === 'ijin') && sisa <= 15 && sisa >= -60;
  let aksi = '';
  if (st.kode === 'belum' || st.kode === 'ijin') {
    aksi = '<button class="btn cta' + (mendesak ? ' now' : '') + '" onclick="mulaiAbsenCepat(\'Absen Masuk\',true,false,false)">' + IKON_QR + 'Absen Masuk</button>' + (st.kode === 'belum' ? lain : '');
  } else if (st.kode === 'dinas') {
    aksi = '<button class="btn" onclick="mulaiAbsenCepat(\'Pulang dari Luar\',false,true,false)">' + IKON_PIN + 'Pulang dari Luar</button>';
  } else if (sudahMasuk && !sudahPulang) {
    aksi = '<button class="btn' + (menitSkrg < 1020 ? ' w' : '') + '" onclick="mulaiAbsenCepat(\'Absen Pulang\',true,false,false)">' + IKON_QR + 'Absen Pulang</button>' +
      (st.catatan.length ? '' : '<button class="btn w s" onclick="mulaiAbsenCepat(\'Ijin dari Kantor\',true,true,false)">Ijin keluar kantor</button>');
  }
  setHeroTampil(warna, mood, kode, judul, isi, aksi);
  const say = document.getElementById('homeSay');
  say.classList.toggle('urg', mendesak);

  // catatan ijin (kalau ada)
  const cat = document.getElementById('homeCatatan');
  if (st.catatan.length) { cat.innerHTML = '<span><b>Catatan ijin</b><br>' + st.catatan.map(escapeHtml).join('<br>') + '</span>'; cat.style.display = 'flex'; }
  else { cat.style.display = 'none'; cat.innerHTML = ''; }

  // poin hari ini
  const punyaPoin = ['tepat', 'telat', 'pulang', 'dinas', 'sakit'].includes(kode);
  document.getElementById('homePoinHariIni').textContent = punyaPoin && skor != null ? skor : '--';
}

// Ringkasan absen pertama & terakhir hari ini
async function renderTodayAbsen() {
  const wrap = document.getElementById('todaySummaryWrap');
  if (!nama) {
    renderHomeHero([]);
    wrap.style.display = 'none';
    sudahAbsenHariIni = false;
    updateCountdownCard();
    return;
  }
  wrap.style.display = 'grid';

  const now = new Date();
  const absensi = await fetchAbsensi(nama, now.getMonth() + 1, now.getFullYear());
  const todayRows = absensi
    .filter(r => r.tanggal === now.getDate())
    .slice()
    .sort((a, b) => (a.jam !== b.jam ? a.jam - b.jam : a.menit - b.menit));

  const masukEl = document.getElementById('todayMasukJam');
  const pulangEl = document.getElementById('todayPulangJam');

  sudahAbsenHariIni = todayRows.length > 0; // set status sebelum refresh card
  renderHomeHero(todayRows);

  if (todayRows.length) {
    const first = todayRows[0];
    const last = todayRows[todayRows.length - 1];
    masukEl.textContent = fmtJam(first.jam, first.menit);
    pulangEl.textContent = todayRows.length > 1 ? fmtJam(last.jam, last.menit) : '--:--';
  } else {
    masukEl.textContent = '--:--';
    pulangEl.textContent = '--:--';
  }

  updateCountdownCard(); // refresh card countdown setelah tau status absen hari ini
}

// ABSEN
function initAbsenPage() {
  const savedNama = localStorage.getItem('absensi_nama');
  document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));

  // Kalau app-level gate udah unlock (PIN sudah diverifikasi pas buka app),
  // gak perlu minta PIN lagi di tab Absen — langsung ke pemilihan jenis absen.
  const sudahUnlock = sessionStorage.getItem('app_gate_unlocked') === '1';
  if (savedNama && sudahUnlock) {
    nama = savedNama;
    showAbsenStep(2);
    refreshStatusAbsenHariIni(); // async — nyorot tombol begitu data hari ini kebaca
    return;
  }

  if (savedNama) {
    nama = savedNama;
    document.getElementById('welcomeText').textContent = 'Selamat datang, ' + savedNama + '! 👋';
    document.getElementById('step1login').classList.add('active');
    document.getElementById('pinLogin').value = '';
    document.getElementById('loginErrorBox').innerHTML = '';
  } else {
    document.getElementById('step1register').classList.add('active');
  }
}
function showAbsenStep(id) {
  document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
  document.getElementById('step' + id).classList.add('active');
  perbaruiBarAbsen(String(id));
  if (String(id) === '2') isiTileJenis();
}
// Tile karakter kamu di tiap pilihan jenis absen (ekspresi & warna ikut jenisnya).
function isiTileJenis() {
  const nm = localStorage.getItem('absensi_nama') || '';
  document.querySelectorAll('#step2 .opt').forEach(b => {
    const t = b.querySelector('.optt');
    if (t) t.innerHTML = window.Karakter ? Karakter.tile(nm, b.dataset.mood, b.dataset.warna, 62, 'kt-opt') : '';
  });
}
// Langkah absen sesuai jenis yang dipilih (id step di index.html):
// keterangan (2b), bukti sakit (2c), scan QR (3), lokasi (4), selfie (5).
function langkahAbsen() {
  const l = [];
  if (butuhKeterangan) l.push('2b');
  if (isSakit) l.push('2c');
  if (butuhQr) l.push('3');
  l.push('4');
  if (!isSakit) l.push('5');
  return l;
}
// Judul + bar langkah di atas halaman absen. Layar selesai (6) pakai layar penuh tanpa bar;
// layar gagal ('Gagal') nandain langkah tempat masalahnya dengan warna merah.
function perbaruiBarAbsen(id) {
  const bar = document.getElementById('absenStepBar');
  const n = document.getElementById('absenStepN');
  const judul = document.getElementById('absenJudul');
  if (!bar || !n || !judul) return;
  document.getElementById('page-absen').classList.toggle('fin-mode', id === '6');
  const langkah = langkahAbsen();
  const idx = langkah.indexOf(id === 'Gagal' ? gagalAt : id);
  if (idx >= 0) {
    judul.textContent = jenisAbsen || 'Absensi';
    n.textContent = (idx + 1) + '/' + langkah.length;
    bar.style.display = 'grid';
    bar.style.gridTemplateColumns = 'repeat(' + langkah.length + ', 1fr)';
    bar.innerHTML = langkah.map((_, i) =>
      '<i class="' + (i <= idx ? 'on' : '') + (i === idx ? ' cur' : '') + (i === idx && id === 'Gagal' ? ' bad' : '') + '"></i>').join('');
  } else {
    judul.textContent = 'Absensi';
    n.textContent = '';
    bar.style.display = 'none';
  }
}
// Login/daftar sekarang cuma ada SATU pintu: app gate di awal app.
// Dua fungsi ini dulu punya jalur PIN sendiri yang dicek di HP — itu sudah
// dicabut, karena PIN wajib diverifikasi server. Kalau step lama ini
// sempat kebuka, arahkan balik ke gate.
function daftarDevice() { cekAppGate(); }
function verifikasiPin() { cekAppGate(); }
function jamLabel(row) {
  return String(row.jam).padStart(2, '0') + ':' + String(row.menit).padStart(2, '0');
}

// Ambil ulang data absensi HARI INI (selalu fresh, gak pakai cache bulan lain)
// buat nentuin tombol mana yang disarankan & buat cek konflik pas milih jenis.
async function refreshStatusAbsenHariIni() {
  const now = new Date();
  // Dulu di sini ada 2 "absensiCache = null" (sebelum & sesudah fetch) buat
  // maksa selalu ambil data baru — itu yang bikin tab Absen diam-diam
  // ngehapus cache yang harusnya bisa dipakai bareng sama Profil/Leaderboard,
  // biang keladi kenapa pindah tab abis dari sini masih kerasa lag. Sekarang
  // dibiarin aja, cache TTL 60 detik udah cukup buat jaga kesegarannya —
  // dan begitu ada absen baru masuk, submitAbsensi tetap nge-null-in cache
  // secara eksplisit di titik yang beneran perlu.
  const rows = await fetchAbsensi(nama, now.getMonth() + 1, now.getFullYear());
  const todayRows = (rows || []).filter(r => r.tanggal === now.getDate());

  statusAbsenHariIni = {
    hasMasuk: todayRows.some(r => r.jenisAbsen === 'Absen Masuk'),
    hasPulang: todayRows.some(r => r.jenisAbsen === 'Absen Pulang'),
    hasDinas: todayRows.some(r => r.jenisAbsen === 'Dinas Lapangan dari Rumah'),
    masukRow: todayRows.find(r => r.jenisAbsen === 'Absen Masuk') || null,
    pulangRow: todayRows.find(r => r.jenisAbsen === 'Absen Pulang') || null
  };
  terapkanSaranJenisAbsen();
}

// Nyorot tombol yang paling masuk akal buat diklik. Ini cuma NUDGE VISUAL —
// tombol lain tetap aktif normal, biar tetap fleksibel buat kasus di luar
// kebiasaan (misal shift malam, atau emang perlu absen dua kali).
function terapkanSaranJenisAbsen() {
  const btnMasuk = document.getElementById('jenisBtnMasuk');
  const btnPulang = document.getElementById('jenisBtnPulang');
  if (!btnMasuk || !btnPulang) return;

  btnMasuk.classList.remove('disarankan');
  btnPulang.classList.remove('disarankan');

  if (!statusAbsenHariIni.hasMasuk && !statusAbsenHariIni.hasDinas) {
    btnMasuk.classList.add('disarankan');
  } else if (statusAbsenHariIni.hasMasuk && !statusAbsenHariIni.hasPulang) {
    btnPulang.classList.add('disarankan');
  }
}

// Chip "lagi ngapain" — dipasang di step QR/GPS/selfie biar keliatan terus,
// jadi kalau baru sadar salah pilih pas udah di tengah proses, masih bisa balik.
function updateJenisChip() {
  const icon = JENIS_ICON[jenisAbsen] || '📌';
  const html = `${icon} ${escapeHtml(jenisAbsen)} <span class="ganti-link" onclick="showAbsenStep(2)">Ganti</span>`;
  ['chipJenis2b', 'chipJenis2c', 'chipJenis3', 'chipJenis4', 'chipJenis5'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  });
  const selfieLabel = document.getElementById('selfieInfoText');
  if (selfieLabel) selfieLabel.textContent = 'Ambil foto selfie — ' + jenisAbsen;
}

function pilihJenis(jenis, perluQr, perluKeterangan, sakitMode) {
  // Cek konflik SEBELUM apa pun diubah — kalau user batal, state lama gak keganggu.
  if (jenis === 'Absen Masuk' && statusAbsenHariIni.hasMasuk) {
    const jamStr = statusAbsenHariIni.masukRow ? ' jam ' + jamLabel(statusAbsenHariIni.masukRow) : '';
    if (!confirm('Kamu sudah Absen Masuk hari ini' + jamStr + '.\n\nYakin mau Absen Masuk lagi?')) return;
  }
  if (jenis === 'Absen Pulang') {
    if (statusAbsenHariIni.hasPulang) {
      const jamStr = statusAbsenHariIni.pulangRow ? ' jam ' + jamLabel(statusAbsenHariIni.pulangRow) : '';
      if (!confirm('Kamu sudah Absen Pulang hari ini' + jamStr + '.\n\nYakin mau Absen Pulang lagi?')) return;
    } else if (!statusAbsenHariIni.hasMasuk && !statusAbsenHariIni.hasDinas) {
      if (!confirm('Kamu belum tercatat Absen Masuk hari ini.\n\nYakin mau Absen Pulang?')) return;
    }
  }

  jenisAbsen = jenis; butuhQr = perluQr; butuhKeterangan = perluKeterangan; isSakit = sakitMode;
  screenshotBase64 = ''; keterangan = '';
  lokasiJauhM = 0; waktuTekan = null; kirimUlang = false;
  document.getElementById('keteranganInput').value = '';
  document.getElementById('keteranganErrorBox').innerHTML = '';
  document.getElementById('uploadErrorBox').innerHTML = '';
  document.getElementById('uploadArea').textContent = '📎 Tap untuk pilih gambar';
  document.getElementById('uploadArea').classList.remove('has-file');
  document.getElementById('screenshotPreview').style.display = 'none';
  updateJenisChip();
  if (butuhKeterangan) { showAbsenStep('2b'); } else { lanjutSetelahKeterangan(); }
}
function submitKeterangan() {
  keterangan = document.getElementById('keteranganInput').value.trim();
  const err = document.getElementById('keteranganErrorBox');
  if (!keterangan) { err.innerHTML = '<div class="status-box status-fail">Keterangan wajib diisi</div>'; return; }
  err.innerHTML = '';
  if (isSakit) { showAbsenStep('2c'); } else { lanjutSetelahKeterangan(); }
}
function previewScreenshot(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    screenshotBase64 = e.target.result;
    document.getElementById('screenshotPreview').src = screenshotBase64;
    document.getElementById('screenshotPreview').style.display = 'block';
    document.getElementById('uploadArea').textContent = '✅ ' + file.name;
    document.getElementById('uploadArea').classList.add('has-file');
  };
  reader.readAsDataURL(file);
}
function submitScreenshot() {
  const err = document.getElementById('uploadErrorBox');
  if (!screenshotBase64) { err.innerHTML = '<div class="status-box status-fail">Screenshot wajib diupload</div>'; return; }
  err.innerHTML = ''; lanjutSetelahKeterangan();
}
function lanjutSetelahKeterangan() {
  if (butuhQr) { showAbsenStep(3); startQrScanner(); }
  else { qrResult = ''; showAbsenStep(4); getLocation(); }
}
async function startQrScanner() {
  await loadScriptOnce(HTML5_QRCODE_URL);
  if (html5QrCode) { try { html5QrCode.stop(); } catch(e){} }
  html5QrCode = new Html5Qrcode("qr-reader");
  html5QrCode.start({ facingMode:"environment" }, { fps:10, qrbox:220 },
    (decodedText) => {
      qrResult = decodedText;
      html5QrCode.stop().catch(() => {});

      // Validasi QR LANGSUNG di HP (client-side), sebelum lanjut ke step lokasi/foto.
      // Kalau QR yang discan bukan QR resmi kantor, batalkan absen ini dan
      // otomatis balik ke pemilihan jenis absen (bukan lanjut submit dengan status "TIDAK VALID").
      if (decodedText === VALID_QR_CODE) {
        document.getElementById('qrResultBox').innerHTML = '<div class="status-box status-ok">✅ QR terbaca &amp; valid</div>';
        restartAnimasi(document.getElementById('qr-reader'), 'qr-sukses');
        setTimeout(() => { showAbsenStep(4); getLocation(); }, 800);
      } else {
        document.getElementById('qrResultBox').innerHTML = '';
        qrResult = '';
        tampilGagal('qr', { at: '3', ulang: () => { showAbsenStep(3); startQrScanner(); } });
      }
    }, () => {}
  ).catch(err => {
    document.getElementById('qrResultBox').innerHTML = '';
    tampilGagal('kam', { at: '3', ulang: () => { showAbsenStep(3); startQrScanner(); } });
  });
}

// Reset ringan: balik ke step pemilihan jenis absen (step2) tanpa perlu login PIN ulang.
// Dipakai saat QR yang discan terbukti tidak valid.
function kembaliKePemilihanJenis() {
  if (html5QrCode) { try { html5QrCode.stop(); } catch(e){} }
  qrResult = ''; keterangan = ''; screenshotBase64 = ''; photoBase64 = '';
  lokasiJauhM = 0; waktuTekan = null; kirimUlang = false;
  document.getElementById('qrResultBox').innerHTML = '';
  document.getElementById('locationResultBox').innerHTML = '';
  showAbsenStep(2);
}
// Jarak dua titik (meter), rumus haversine.
function jarakMeter(lat1, lng1, lat2, lng2) {
  const R = 6371000, r = x => x * Math.PI / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}
// Setelah lokasi beres (di area, atau di luar area tapi orangnya pilih "tetap absen"): lanjut ke selfie / kirim.
function lanjutSetelahLokasi() {
  if (isSakit) { submitAbsensi(); }
  else { showAbsenStep(5); startCamera(); }
}
function getLocation() {
  lokasiJauhM = 0;
  const ulang = () => { showAbsenStep(4); getLocation(); };
  if (!navigator.geolocation) { tampilGagal('gps', { at: '4', ulang }); return; }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      latitude = pos.coords.latitude; longitude = pos.coords.longitude;
      document.getElementById('locationResultBox').innerHTML =
        '<div class="status-box status-ok">📍 ' + latitude.toFixed(5) + ', ' + longitude.toFixed(5) + '</div>';
      // Di luar area kantor: bukan ditolak, tapi absennya ditandai ke HR (kalau orangnya mau lanjut).
      if (butuhQr && KANTOR_LAT != null && KANTOR_LNG != null) {
        const jarak = jarakMeter(latitude, longitude, KANTOR_LAT, KANTOR_LNG);
        if (jarak > KANTOR_RADIUS_M) { tampilGagal('jauh', { at: '4', jarak, ulang }); return; }
      }
      setTimeout(lanjutSetelahLokasi, 800);
    },
    () => { tampilGagal('gps', { at: '4', ulang }); },
    { enableHighAccuracy:true, timeout:10000 }
  );
}
function startCamera() {
  navigator.mediaDevices.getUserMedia({ video: { facingMode:"user" } })
    .then((s) => { stream = s; document.getElementById('camera-view').srcObject = stream; })
    .catch(() => { tampilGagal('kam', { at: '5', ulang: () => { showAbsenStep(5); startCamera(); } }); });
}
function capturePhoto() {
  const video = document.getElementById('camera-view');
  const canvas = document.getElementById('canvas');
  canvas.width = video.videoWidth; canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  photoBase64 = canvas.toDataURL('image/jpeg', 0.7);
  restartAnimasi(document.getElementById('cameraFlash'), 'flash');
  document.getElementById('captured-photo').src = photoBase64;
  document.getElementById('captured-photo').style.display = 'block';
  video.style.display = 'none';
  document.getElementById('captureBtn').style.display = 'none';
  document.getElementById('retakeBtn').style.display = 'block';
  document.getElementById('submitBtn').style.display = 'block';
}
function retakePhoto() {
  document.getElementById('camera-view').style.display = 'block';
  document.getElementById('captured-photo').style.display = 'none';
  document.getElementById('captureBtn').style.display = 'block';
  document.getElementById('retakeBtn').style.display = 'none';
  document.getElementById('submitBtn').style.display = 'none';
  photoBase64 = '';
}
// Penanda absen janggal. Disimpan di kolom keterangan (tanpa ubah backend), dibaca HR di "Perlu dicek".
const RE_PENANDA = /\s*\[(LUAR AREA (\d+) m|TEKAN KIRIM (\d\d:\d\d))\]/g;
function bersihKet(k) { return String(k || '').replace(RE_PENANDA, '').trim(); }
function ketUntukHR(k) {
  return String(k || '')
    .replace(/\s*\[LUAR AREA (\d+) m\]/g, (m, j) => ' ⚠️ Absen ' + j + ' m dari kantor.')
    .replace(/\s*\[TEKAN KIRIM (\d\d:\d\d)\]/g, (m, j) => ' ⚠️ Pencet Kirim jam ' + j + ', baru sampai karena sinyal putus.').trim();
}
function penandaDariRows(rows) {
  const o = [];
  (rows || []).forEach(r => {
    const k = String(r.keterangan || '');
    const j = k.match(/\[LUAR AREA (\d+) m\]/), t = k.match(/\[TEKAN KIRIM (\d\d:\d\d)\]/);
    if (j) o.push('Absen ' + j[1] + ' m dari kantor');
    if (t) o.push('Pencet Kirim jam ' + t[1] + ', kirimnya telat');
  });
  return o;
}
function jamHHMM(d) { return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

function submitAbsensi() {
  const submitBtn = document.getElementById('submitBtn');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Mengirim...'; }
  if (isSakit) document.getElementById('locationResultBox').innerHTML += '<div class="status-box status-ok" style="margin-top:8px">Mengirim data...</div>';
  // Jam saat Kirim pertama dipencet. Kalau kirimnya gagal (sinyal putus) lalu diulang, HR dikasih tahu
  // lewat penanda di keterangan: jam server = jam sampai, jam tekan = jam yang tertulis di penanda.
  if (!waktuTekan) waktuTekan = new Date();
  const ketKirim = [keterangan,
    lokasiJauhM ? '[LUAR AREA ' + lokasiJauhM + ' m]' : '',
    kirimUlang ? '[TEKAN KIRIM ' + jamHHMM(waktuTekan) + ']' : ''].filter(Boolean).join(' ');
  // Identitas dikirim lewat token, BUKAN lewat nama. Server yang menentukan
  // absen ini tercatat atas nama siapa — jadi absen gak bisa dititipin.
  //
  // ROLLBACK: submitAbsensi dibalikin ke SCRIPT_URL (Apps Script) karena
  // backend Vercel gagal buat sebagian karyawan. VERCEL_BACKEND_URL tetap
  // dipakai endpoint lain yang sudah terverifikasi jalan normal.
  fetch(SCRIPT_URL, {
    method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
    body: JSON.stringify({ token: getToken(), jenisAbsen, keterangan: ketKirim, isSakit, latitude, longitude, qrResult, butuhQr,
      photoBase64: isSakit ? '' : photoBase64, screenshotBase64: isSakit ? screenshotBase64 : '' })
  })
  .then(res => res.json())
  .then(data => {
    if (stream) stream.getTracks().forEach(t => t.stop());
    absensiCache = null;
    leaderboardCache = null; // absen baru = skor leaderboard ikut berubah, jangan pake cache lama

    // Token kadaluarsa di tengah jalan -> minta PIN lagi, absen belum tercatat.
    if (data.code === 'UNAUTHORIZED') {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '✅ Submit Absensi'; }
      alert('Sesi kamu sudah habis. Masukkan PIN lagi, lalu ulangi absen.');
      sesiHabis();
      return;
    }

    const statusBox = document.getElementById('finalStatus');
    let ok = false, pesan = '';
    if (data.result === 'success') {
      ok = true;
      document.getElementById('finalEmoji').textContent = isSakit ? '🤒' : (butuhQr && data.qrStatus !== 'VALID') ? '⚠️' : '✅';
      if (isSakit) { statusBox.className = 'status-box status-ok'; statusBox.textContent = 'Absensi Sakit berhasil! Semoga cepat sembuh 🙏'; }
      else if (!butuhQr) { statusBox.className = 'status-box status-ok'; statusBox.textContent = '✅ Absensi (' + jenisAbsen + ') berhasil!'; }
      else {
        statusBox.className = 'status-box ' + (data.qrStatus === 'VALID' ? 'status-ok' : 'status-fail');
        statusBox.textContent = data.qrStatus === 'VALID' ? '✅ Absensi berhasil! QR valid.' : '⚠️ Absensi tercatat, QR tidak valid.';
      }
      if (butuhQr && data.qrStatus !== 'VALID') pesan = 'QR tidak valid, HR akan cek.';
    } else {
      pesan = data.message || '';
      document.getElementById('finalEmoji').textContent = '❌';
      statusBox.className = 'status-box status-fail'; statusBox.textContent = 'Gagal: ' + data.message;
    }
    isiSelesai(ok, pesan);
    showAbsenStep(6);
    waktuTekan = null; kirimUlang = false; lokasiJauhM = 0;
  })
  .catch(() => {
    // Sinyal putus / server nggak kejangkau. QR, lokasi, foto, dan jam tekan masih disimpan di HP,
    // jadi "Kirim ulang" cuma ngirim lagi tanpa ngulang apa pun.
    kirimUlang = true;
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '✅ Submit Absensi'; }
    tampilGagal('net', { at: isSakit ? '4' : '5', ulang: submitAbsensi });
  });
}

// ===== LAYAR SELESAI (kotak sepatu + label) =====
const BARCODE_SVG = (() => {
  let x = 0, o = '', q = 5;
  while (x < 300) { q = (q * 73 + 41) % 97; const w = 1.5 + q % 4 * 1.4; o += 'M' + x + ' 0h' + w + 'v30h-' + w + 'z'; x += w + 1.6 + q % 3 * 1.5; }
  return '<svg class="bc" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true"><path d="' + o + '" fill="#1c2d28"/></svg>';
})();
const LOGO_D = '<img class="lg" src="img/logo-d.png" width="88" height="75" alt="">';
const HARI_NAMA = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function isiSelesai(ok, pesan) {
  const tekan = waktuTekan || new Date(), jam = jamHHMM(tekan), menit = tekan.getHours() * 60 + tekan.getMinutes();
  const sekarang = new Date();
  let kode = 'tepat', mood = 'senang', judul = '', sub = '', jl = 'Masuk', stamp = '';
  if (!ok) { kode = 'gagal'; mood = 'kaget'; judul = 'Absen belum masuk'; sub = pesan || 'Coba lagi, atau hubungi HR.'; jl = 'Jam'; }
  else {
    const j = jenisAbsen;
    if (j === 'Absen Masuk') { if (menit <= BATAS_MASUK_MENIT) { judul = 'Tepat waktu!'; stamp = 'Tepat'; } else { kode = 'telat'; mood = 'kaget'; judul = 'Kecatat, tapi telat'; stamp = 'Telat'; } }
    else if (j === 'Absen Pulang') { kode = 'pulang'; mood = 'sip'; judul = 'Hati-hati di jalan'; jl = 'Pulang'; stamp = 'Lengkap'; }
    else if (j === 'Dinas Lapangan dari Rumah') { kode = 'dinas'; judul = 'Selamat dinas'; sub = 'Pulangnya absen lagi ya.'; jl = 'Mulai'; stamp = 'Dinas'; }
    else if (j === 'Pulang dari Luar') { kode = 'pulang'; mood = 'sip'; judul = 'Dinas selesai'; jl = 'Pulang'; stamp = 'Lengkap'; }
    else if (j === 'Sakit') { kode = 'sakit'; mood = 'sakit'; judul = 'Cepat sembuh ya'; sub = 'HR udah dapat kabarnya.'; jl = 'Lapor'; }
    else if (j === 'Ijin dari Rumah') { kode = 'ijin'; mood = 'biasa'; judul = 'Ijin tercatat'; sub = 'Kalau jadi datang, tinggal Absen Masuk.'; jl = 'Ijin'; stamp = 'Ijin'; }
    else if (j === 'Ijin dari Kantor') { kode = 'ijin'; mood = 'biasa'; judul = 'Ijin tercatat'; sub = 'Keluar kantor jam ' + jam + '.'; jl = 'Ijin'; stamp = 'Ijin'; }
    else { judul = 'Absensi tercatat'; }
    if (lokasiJauhM) sub = (sub + ' Lokasinya ditandai ke HR.').trim();
    if (kirimUlang) sub = (sub + ' Kekirim jam ' + jamHHMM(sekarang) + ', HR tahu kamu pencet Kirim jam ' + jam + '.').trim();
    if (pesan) sub = (sub + ' ' + pesan).trim();
  }
  const warna = (window.Karakter && Karakter.warna[kode]) || (kode === 'gagal' ? '#ffd2cc' : '#ffc131');
  const kar = (window.Karakter && Karakter.besar) ? Karakter.besar(nama, mood) : '';
  document.getElementById('finBox').innerHTML =
    '<div class="fin" style="background:' + warna + '">' +
    '<div class="peti"><div class="don ' + (kode === 'telat' || kode === 'gagal' ? 'sad' : '') + '" id="finalChar">' + kar + '</div><div class="lid"></div><div class="box">' + LOGO_D + '<div class="sp"></div></div></div>' +
    '<div class="lbl">' + (stamp ? '<span class="stamp ' + (kode === 'telat' ? 'tl' : '') + '">' + stamp + '</span>' : '') +
    '<h2>' + escapeHtml(judul) + '</h2>' + (sub ? '<p>' + escapeHtml(sub) + '</p>' : '') +
    '<dl><div><dt>' + jl + '</dt><dd>' + jam + '</dd></div><div><dt>Hari</dt><dd>' + HARI_NAMA[sekarang.getDay()] + '</dd></div><div><dt>Tanggal</dt><dd>' +
    String(sekarang.getDate()).padStart(2, '0') + '/' + String(sekarang.getMonth() + 1).padStart(2, '0') + '</dd></div></dl>' + BARCODE_SVG + '</div>' +
    '<button class="btn" onclick="goPage(\'home\')">Kembali ke Home</button>' +
    '<button class="btn w" onclick="resetAbsen()">Absen Lagi</button>' +
    (ok && kode !== 'telat' ? confettiHtml() : '') + '</div>';
}
function confettiHtml() {
  const warna = ['#ffc131', '#1c2d28', '#fff', '#7cc6fe', '#ff8a5c', '#f7a8c4'];
  let o = '<div class="confetti" aria-hidden="true">';
  for (let i = 0; i < 26; i++) {
    o += '<i style="left:' + Math.round(Math.random() * 100) + '%;background:' + warna[i % warna.length] + ';animation-delay:' + (Math.random() * 0.9).toFixed(2) + 's;animation-duration:' + (2.2 + Math.random() * 1.6).toFixed(2) + 's;--r:' + Math.round(Math.random() * 360) + 'deg"></i>';
  }
  return o + '</div>';
}

// ===== LAYAR GAGAL TERPANDU =====
// Tiap kegagalan (QR salah, kamera ditolak, GPS mati, di luar area, sinyal putus) punya layar sendiri:
// bilang masalahnya, kasih langkah berikutnya, dan data yang sudah ada nggak perlu diulang.
const GAGAL_IKON = {
  qr: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M8 8h3v3H8zM13 13h3v3h-3zM13 8h3M8 13v3"/><path class="x" d="M5 5l14 14"/>',
  kam: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/><path class="x" d="M4 4l16 17"/>',
  gps: '<path d="M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2"/><path class="x" d="M4 3l16 18"/>',
  net: '<path d="M3 9a13 13 0 0118 0M6 13a8.5 8.5 0 0112 0M9 16.5a4 4 0 016 0M12 20h.01"/><path class="x" d="M5 4l14 17"/>'
};
const GAGAL = {
  qr: { col: '#ffc131', h: 'Itu bukan QR kantor', p: 'Cari QR yang ditempel di kantor, terus arahkan lagi.', b: 'Scan lagi', hr: 1 },
  kam: { col: '#f7a8c4', h: 'Kamera belum diizinin', how: ['Buka Setelan HP, pilih Aplikasi', 'Pilih Chrome atau Safari, buka Izin', 'Nyalain Kamera, terus balik ke sini'], b: 'Udah, coba lagi', hr: 1 },
  gps: { col: '#7cc6fe', h: 'Lokasi kamu nggak kebaca', how: ['Tarik layar dari atas', 'Nyalain Lokasi atau GPS', 'Balik ke sini'], b: 'Udah, coba lagi', hr: 1 },
  jauh: { h: 'Kamu di luar area kantor', p: 'Kalau udah di kantor, geser ke dekat jendela biar GPS-nya pas.', b: 'Cek lokasi lagi', alt: 'Tetap absen, tandai ke HR' },
  net: { col: '#b9a5f2', h: 'Belum kekirim', p: 'Sinyalnya putus. QR, lokasi, dan foto kamu masih ada, jadi nggak perlu ngulang. Jangan tutup app dulu.', b: 'Kirim ulang' }
};
function tampilGagal(kode, o) {
  o = o || {};
  const g = GAGAL[kode];
  gagalKode = kode; gagalAt = o.at || '4'; gagalUlang = o.ulang || null;
  if (html5QrCode) { try { html5QrCode.stop().catch(() => {}); } catch (e) {} }
  const kar = (mood) => (window.Karakter && Karakter.besar) ? Karakter.besar(nama, mood) : '';
  const gambar = kode === 'jauh'
    ? '<div class="view far"><svg viewBox="0 0 100 92" preserveAspectRatio="none" fill="none" stroke="#1c2d28" stroke-width="1.2" stroke-linecap="round"><path d="M42 42L72 68"/></svg>' +
      '<div class="of">Kantor</div><div class="yo">' + (window.Karakter ? Karakter.tile(nama, 'bingung', '#fff', 60) : '') + '</div><div class="m">' + (o.jarak || 0) + ' m</div></div>'
    : '<div class="view" style="background:' + g.col + '"><div class="gc">' + kar(kode === 'net' ? 'kaget' : 'bingung') + '</div><div class="prop"><svg viewBox="0 0 24 24">' + GAGAL_IKON[kode] + '</svg></div></div>';
  const jamTekan = jamHHMM(waktuTekan || new Date());
  document.getElementById('gagalBox').innerHTML = gambar +
    '<div role="alert"><h2>' + g.h + '</h2>' + (g.p ? '<p class="gp">' + g.p + '</p>' : '') + '</div>' +
    (kode === 'net' ? '<div class="lock"><span>Jam kamu pencet Kirim</span><span class="num">' + jamTekan + '</span></div>' : '') +
    (g.how ? '<ol class="how">' + g.how.map(x => '<li>' + x + '</li>').join('') + '</ol>' : '') +
    '<div class="aksi2"><button class="btn" id="gagalLagiBtn" onclick="gagalLagi()">' + g.b + '</button>' +
    (g.alt ? '<button class="btn w s" onclick="gagalTandai()">' + g.alt + '</button>' : '') +
    (g.hr ? '<button class="btn w s" onclick="gagalChatHR()">Chat HR</button>' : '') + '</div>';
  showAbsenStep('Gagal');
}
function gagalLagi() {
  const f = gagalUlang;
  if (gagalKode === 'net') {
    const b = document.getElementById('gagalLagiBtn');
    if (b) { b.disabled = true; b.textContent = 'Mengirim...'; }
  }
  if (typeof f === 'function') f();
}
// Di luar area: tetap absen, tapi ditandai ke HR (jarak ikut tersimpan di keterangan).
function gagalTandai() {
  const m = document.querySelector('#gagalBox .far .m');
  lokasiJauhM = m ? parseInt(m.textContent, 10) || 0 : 0;
  lanjutSetelahLokasi();
}
function gagalChatHR() {
  const teks = 'Halo HR, aku ' + nama + ' mau absen (' + (jenisAbsen || 'absen') + ') tapi ' + GAGAL[gagalKode].h.toLowerCase() + '.';
  window.open('https://wa.me/' + HR_WA_NOMOR + '?text=' + encodeURIComponent(teks), '_blank', 'noopener');
}
function resetAbsen() {
  if (stream) stream.getTracks().forEach(t => t.stop());
  photoBase64 = ''; qrResult = ''; keterangan = ''; screenshotBase64 = '';
  lokasiJauhM = 0; waktuTekan = null; kirimUlang = false;
  document.getElementById('captured-photo').style.display = 'none';
  document.getElementById('camera-view').style.display = 'block';
  document.getElementById('captureBtn').style.display = 'block';
  document.getElementById('retakeBtn').style.display = 'none';
  document.getElementById('submitBtn').style.display = 'none';
  document.getElementById('qrResultBox').innerHTML = '';
  document.getElementById('locationResultBox').innerHTML = '';
  initAbsenPage();
}
let resetDeviceJalan = false;
// "Ganti akun / Reset HP": PIN di server ikut dihapus (lewat token karyawan sendiri), jadi
// orangnya bisa daftar ulang dengan PIN baru di HP baru tanpa nunggu HR. Kalau server gak
// kejangkau, kita tanya dulu: reset lokal aja atau batal (jangan diam-diam ninggalin PIN lama).
async function resetDevice() {
  if (resetDeviceJalan) return;
  if (!confirm('Ganti akun / reset HP ini?\n\nPIN kamu juga ikut dihapus, jadi nanti kamu daftar ulang dengan PIN baru.')) return;
  resetDeviceJalan = true;
  let pinDihapus = false, pesanSkip = '';
  try {
    const token = getToken();
    if (!token) {
      pesanSkip = 'Sesi login kamu sudah habis, jadi PIN lama belum bisa dihapus dari server.';
    } else {
      try {
        const res = await fetch(VERCEL_BACKEND_URL + '/resetPinSendiri', {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ token })
        });
        const data = await res.json();
        if (data.result === 'success') pinDihapus = true;
        else pesanSkip = data.code === 'UNAUTHORIZED'
          ? 'Sesi login kamu sudah habis, jadi PIN lama belum bisa dihapus dari server.'
          : (data.message || 'PIN lama belum bisa dihapus dari server.');
      } catch (e) {
        if (!confirm('Gagal menghubungi server, PIN lama belum terhapus.\n\nTetap reset HP ini saja? (Kalau nanti gak bisa daftar ulang, minta HR reset PIN kamu.)')) return;
        pesanSkip = '';
      }
    }
    localStorage.removeItem('absensi_nama'); localStorage.removeItem('absensi_pin'); localStorage.removeItem('absensi_foto');
    localStorage.removeItem('absensi_token'); localStorage.removeItem('absensi_role');
    sessionStorage.removeItem('app_gate_unlocked');
    nama = ''; absensiCache = null; leaderboardCache = null;
    goPage('absen');
    cekAppGate();
    if (pesanSkip) alert(pesanSkip + '\n\nKalau nanti gak bisa daftar ulang, minta HR reset PIN kamu.');
  } finally {
    resetDeviceJalan = false;
  }
}

// ===== KALENDER PROFIL =====
let profilKal = { byDate: new Map(), sel: 0 };
const KAL_LABEL = { tepat: 'tepat waktu', telat: 'telat', ijin: 'ijin', sakit: 'sakit', dinas: 'dinas lapangan', belum: 'belum absen' };
const KAL_MOOD = { tepat: 'senang', telat: 'kaget', sakit: 'sakit', dinas: 'senang', ijin: 'biasa', belum: 'tidur' };
function renderKalenderProfil(absensi) {
  const grid = document.getElementById('profCal'); if (!grid) return;
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), hariIni = now.getDate();
  const lastDay = new Date(y, m + 1, 0).getDate();
  const byDate = new Map();
  (absensi || []).forEach(r => { if (!byDate.has(r.tanggal)) byDate.set(r.tanggal, []); byDate.get(r.tanggal).push(r); });
  profilKal = { byDate, sel: 0 };
  document.getElementById('profCalBulan').textContent = HR_BULAN_NAMES[m] + ' ' + y;
  const offset = (new Date(y, m, 1).getDay() + 6) % 7; // minggu mulai Senin
  let html = ['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x => '<span>' + x + '</span>').join('') + '<i></i>'.repeat(offset);
  for (let d = 1; d <= lastDay; d++) {
    const rows = byDate.get(d);
    const dasar = rows ? timStatus(rows).dasar : null;
    if (!rows || dasar === 'belum') { html += '<i>' + d + '</i>'; continue; }
    html += '<button type="button" data-cal="' + d + '" aria-pressed="false" aria-label="' + d + ' ' + HR_BULAN_NAMES[m] + ', ' + KAL_LABEL[dasar] + '" style="background:' + HERO_WARNA[dasar] + '" onclick="pilihHariKalender(' + d + ')">' + d + '</button>';
  }
  grid.innerHTML = html;
  const ada = [...byDate.keys()].filter(d => timStatus(byDate.get(d)).dasar !== 'belum');
  pilihHariKalender(byDate.has(hariIni) && ada.includes(hariIni) ? hariIni : (ada.length ? Math.max(...ada) : 0));
}
function pilihHariKalender(d) {
  profilKal.sel = d;
  document.querySelectorAll('#profCal button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.cal) === d)));
  const box = document.getElementById('profDay'); if (!box) return;
  const rows = profilKal.byDate.get(d);
  if (!d || !rows) { box.style.display = 'none'; box.innerHTML = ''; return; }
  const sorted = rows.slice().sort((a, b) => (a.jam - b.jam) || (a.menit - b.menit));
  const st = timStatus(sorted), dasar = st.dasar;
  const masuk = sorted.find(r => r.jenisAbsen === 'Absen Masuk') || sorted.find(r => r.jenisAbsen === 'Dinas Lapangan dari Rumah');
  const pulang = sorted.find(r => r.jenisAbsen === 'Absen Pulang') || sorted.find(r => r.jenisAbsen === 'Pulang dari Luar');
  const ket = sorted.filter(r => bersihKet(r.keterangan) && !JENIS_IJIN.includes(r.jenisAbsen)).map(r => bersihKet(r.keterangan));
  const poin = (() => { try { return computeDailyScore(sorted); } catch (e) { return '--'; } })();
  const baris = masuk ? 'Masuk ' + fmtJamRow(masuk) + (pulang ? ', pulang ' + fmtJamRow(pulang) : '')
    : (st.catatan[0] || ket[0] || 'Nggak ada jam masuk');
  const tambahan = [].concat(masuk ? st.catatan : [], masuk ? ket : []).map(t => '<div class="riwayat-note">📝 ' + escapeHtml(t) + '</div>').join('');
  const kal = new Date();
  box.innerHTML = avatarKarakter(nama || localStorage.getItem('absensi_nama') || '', { mood: KAL_MOOD[dasar] || 'biasa', kode: dasar }, 58, 'kt-day') +
    '<span class="dtxt"><b class="d">' + d + ' ' + HR_BULAN_NAMES[kal.getMonth()].slice(0, 3) + ', ' + KAL_LABEL[dasar] + '</b><br>' + escapeHtml(baris) + tambahan + '</span>' +
    '<span class="dpoin"><span class="num">' + poin + '</span><br><small>poin</small></span>';
  box.style.display = 'flex';
  box.classList.remove('flip'); void box.offsetWidth; box.classList.add('flip');
}

// ===== PROFIL (+ RIWAYAT ABSENSI) =====
async function renderProfil() {
  const savedNama = localStorage.getItem('absensi_nama') || '—';
  const savedFoto = localStorage.getItem('absensi_foto');
  document.getElementById('profilNama').textContent = savedNama;
  const fotoEl = document.getElementById('profilFotoEl');
  const hapusBtn = document.getElementById('hapusFotoBtn');
  if (hapusBtn) hapusBtn.style.display = savedFoto ? '' : 'none';
  if (savedFoto) { fotoEl.innerHTML = '<img class="profil-foto-img" src="' + savedFoto + '">'; }
  else { fotoEl.innerHTML = savedNama === '—' ? '' : karakterBesarHtml(savedNama, 'senang'); }
  const subEl = document.getElementById('profilSub');
  if (subEl) {
    const rl = (localStorage.getItem('absensi_role') || '').trim();
    subEl.textContent = savedNama === '—' ? '' : ((window.Karakter && Karakter.siap() ? Karakter.nama(savedNama) : 'Karyawan') + (rl ? ', tim ' + rl : ''));
  }
  if (savedFoto && savedFoto.length > FOTO_PROFIL_BATAS_CHAR) {
    kecilkanFotoProfil(savedFoto).then((kecil) => {
      try { localStorage.setItem('absensi_foto', kecil); } catch (e) { /* biarkan apa adanya */ }
      fotoEl.innerHTML = '<img class="profil-foto-img" src="' + kecil + '">';
    }).catch(() => {});
  }

  if (savedNama === '—') {
    document.getElementById('riwayatList').innerHTML = '<div class="riwayat-empty">Daftarkan HP dulu di menu Absensi.</div>';
    return;
  }

  document.getElementById('profilLoadingBox').style.display = 'block';
  const now = new Date();
  const absensi = await fetchAbsensi(savedNama, now.getMonth() + 1, now.getFullYear());
  document.getElementById('profilLoadingBox').style.display = 'none';

  // Hitung rekap
  const st = hitungStatAbsen(absensi);
  document.getElementById('statHadir').textContent = st.hadir;
  document.getElementById('statSakit').textContent = st.sakit;
  document.getElementById('statIjin').textContent = st.ijin;
  document.getElementById('statLambat').textContent = st.lambat;

  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

  // Kalender bulan ini (gantiin grafik): ketuk tanggal buat lihat jam & poin hari itu
  renderKalenderProfil(absensi);

  // Render riwayat absensi
  renderRiwayat(absensi);
}

function renderRiwayat(absensi) {
  const container = document.getElementById('riwayatList');
  const hitungEl = document.getElementById('riwayatCount');
  if (!absensi.length) {
    if (hitungEl) hitungEl.textContent = '';
    container.innerHTML = '<div class="card"><div class="riwayat-empty">Belum ada absensi bulan ini.</div></div>';
    return;
  }

  // Kelompokkan per tanggal
  const byDate = new Map();
  absensi.forEach(row => {
    if (!byDate.has(row.tanggal)) byDate.set(row.tanggal, []);
    byDate.get(row.tanggal).push(row);
  });

  if (hitungEl) hitungEl.textContent = byDate.size + ' hari';

  const dayNames = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  const now = new Date();

  // Hari terbaru ditampilkan paling atas
  const sortedDates = [...byDate.keys()].sort((a, b) => b - a);

  container.innerHTML = sortedDates.map((tgl, idx) => {
    // Di dalam satu hari, mulai dari jam paling awal (Absen Masuk dulu)
    const items = byDate.get(tgl).slice().sort((a, b) => {
      if (a.jam !== b.jam) return a.jam - b.jam;
      return a.menit - b.menit;
    });
    const dayName = dayNames[new Date(now.getFullYear(), now.getMonth(), tgl).getDay()];

    const sep = pisahIjinCatatan(items);
    const adaIjinRumah = items.some(r => r.jenisAbsen === 'Ijin dari Rumah');
    const itemsHtml = sep.items.map(row => {
      const icon = JENIS_ICON[row.jenisAbsen] || '📌';
      const jam = String(row.jam).padStart(2, '0') + ':' + String(row.menit).padStart(2, '0');
      const lambatTag = (row.jenisAbsen === 'Absen Masuk' && isLambat(row.jam, row.menit) && !adaIjinRumah)
        ? '<span class="riwayat-lambat">Terlambat</span>' : '';
      const ketHtml = bersihKet(row.keterangan)
        ? '<div class="riwayat-ket">' + escapeHtml(bersihKet(row.keterangan)) + '</div>' : '';
      return `<div class="riwayat-item">
        <div class="riwayat-icon">${icon}</div>
        <div class="riwayat-info">
          <div class="riwayat-jenis">${escapeHtml(row.jenisAbsen)}${lambatTag}</div>
          <div class="riwayat-meta">${jam}</div>
          ${ketHtml}
        </div>
      </div>`;
    }).join('');

    const catatanHtml = sep.catatan.map(c => '<div class="riwayat-note">📝 ' + escapeHtml(c.teks) + '</div>').join('');
    const jamPertama = fmtJamRow(sep.items[0]);
    const ringkasan = (sep.items.length > 1 ? `${sep.items.length} log · mulai ${jamPertama}` : jamPertama) + (sep.catatan.length ? ' · 📝' : '');
    const expandedCls = idx === 0 ? ' expanded' : ''; // hari terbaru langsung terbuka

    return `<div class="riwayat-day-card${expandedCls}">
      <div class="riwayat-day-header" onclick="this.parentElement.classList.toggle('expanded')">
        <div class="riwayat-day-title">${dayName}, Tgl ${tgl}</div>
        <div class="riwayat-day-summary">${ringkasan} <span class="riwayat-day-chevron">▾</span></div>
      </div>
      <div class="riwayat-day-body">
        ${itemsHtml}
        ${catatanHtml}
      </div>
    </div>`;
  }).join('');
}

// Card "Riwayat Absensi" di Profil: default minimize, ketuk judulnya untuk buka/tutup.
function toggleRiwayat() {
  const t = document.getElementById('riwayatToggle');
  if (!t) return;
  const terbuka = t.classList.toggle('open');
  t.setAttribute('aria-expanded', terbuka ? 'true' : 'false');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

let absensiFetchPromise = null; // request yang lagi jalan — biar gak dobel manggil bareng (prefetch pas login + render Home)
let absensiCacheTime = 0;
const CACHE_TTL_MS = 60000; // 1 menit — cukup buat mulus pindah2 tab abis login, tapi gak nyimpen data basi kelamaan

async function fetchAbsensi(nama, month, year) {
  const cacheSegar = absensiCache && (Date.now() - absensiCacheTime < CACHE_TTL_MS);
  if (cacheSegar) return absensiCache;
  if (!nama || nama === '—') return [];
  if (absensiFetchPromise) return absensiFetchPromise; // udah ada yang jalan, numpang nunggu itu aja

  absensiFetchPromise = (async () => {
    try {
      // nama TIDAK dikirim lagi — server ambil dari token, jadi gak bisa ngintip riwayat orang lain
      const url = VERCEL_BACKEND_URL + '/getAbsensi?token=' + encodeURIComponent(getToken()) + '&month=' + month + '&year=' + year;
      console.log('[fetchAbsensi] URL:', url);

      const res = await fetch(url, { redirect: 'follow' });
      const rawText = await res.text();
      console.log('[fetchAbsensi] Raw response:', rawText.substring(0, 200));

      // Kalau response bukan JSON (HTML error page), tangkap lebih jelas
      if (rawText.trim().startsWith('<')) {
        console.error('[fetchAbsensi] Response berupa HTML, bukan JSON. Apps Script belum di-update atau belum di-deploy ulang.');
        showLoadingError('⚠️ Gagal memuat data. Pastikan Apps Script sudah di-update dan di-deploy ulang.');
        return [];
      }

      const data = JSON.parse(rawText);
      console.log('[fetchAbsensi] Parsed data:', data);

      // Token kadaluarsa / PIN direset HR -> minta login lagi, bukan diam-diam kosong
      if (data.code === 'UNAUTHORIZED') { sesiHabis(); return []; }

      if (data.result === 'success') {
        absensiCache = data.data;
        absensiCacheTime = Date.now();
        return data.data;
      } else {
        console.error('[fetchAbsensi] Error dari Apps Script:', data.message);
        showLoadingError('⚠️ Error: ' + (data.message || 'Unknown error'));
      }
    } catch(e) {
      console.error('[fetchAbsensi] Fetch gagal:', e);
      showLoadingError('⚠️ Gagal koneksi ke server. Cek jaringan atau Apps Script URL.');
    } finally {
      absensiFetchPromise = null;
    }
    return [];
  })();

  return absensiFetchPromise;
}

function showLoadingError(msg) {
  ['homeLoadingBox', 'profilLoadingBox'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.textContent = msg; el.style.display = 'block'; }
  });
}

// ===== SISTEM POIN KEHADIRAN (dipakai buat Leaderboard) =====

// Absen Masuk / check-in Dinas Lapangan: makin pagi makin gede bonusnya
// <08:00 -> 100 + 1 poin per 5 menit lebih awal, BONUS DICAP MAKSIMAL 50 (jadi total max 150),
//           dicapai di 250 menit lebih awal (~03:50) — praktis gak pernah kesentuh di dunia nyata,
//           jadi efeknya bonus ini landai terus seiring makin pagi, gak mentok cepet kayak sebelumnya
// 08:00-08:05 -> turun linear 100 -> 95
// 08:05-09:00 -> turun linear 95 -> 0
// >=09:00 -> 0
function scoreAbsenMasuk(jam, menit) {
  const t = jam * 60 + menit;
  const startWork = 8 * 60;       // 08:00
  const lateSoft = 8 * 60 + 5;    // 08:05
  const lateHard = 9 * 60;        // 09:00

  if (t < startWork) {
    const earlyMinutes = startWork - t;
    const bonus = Math.min(Math.floor(earlyMinutes / 5), 50); // 1 poin tiap 5 menit, dicap di 50
    return 100 + bonus; // maksimal 150
  }
  if (t <= lateSoft) {
    const ratio = (t - startWork) / (lateSoft - startWork);
    return Math.round(100 - ratio * 5); // 100 -> 95
  }
  if (t <= lateHard) {
    const ratio = (t - lateSoft) / (lateHard - lateSoft);
    return Math.round(95 - ratio * 95); // 95 -> 0
  }
  return 0;
}

// Ijin dari Rumah: dilihat dari jam Absen Masuk susulan hari itu
// <=08:05 -> 100, 08:05-12:00 -> 100->50, 12:00-17:00 -> 50->0, >=17:00 -> 0
function scoreIjinRumahMasuk(jam, menit) {
  const t = jam * 60 + menit;
  const deadline = 8 * 60 + 5; // 08:05
  const noon = 12 * 60;        // 12:00
  const endWork = 17 * 60;     // 17:00

  if (t <= deadline) return 100;
  if (t <= noon) {
    const ratio = (t - deadline) / (noon - deadline);
    return Math.round(100 - ratio * 50); // 100 -> 50
  }
  if (t <= endWork) {
    const ratio = (t - noon) / (endWork - noon);
    return Math.round(50 - ratio * 50); // 50 -> 0
  }
  return 0;
}

// Ijin dari Kantor: makin pagi absen ijinnya makin gede potongannya
// <=08:00 -> 0, 08:00-12:00 -> 0->50, 12:00-13:00 -> flat 50, 13:00-17:00 -> 50->100, >=17:00 -> 100
function scoreIjinKantor(jam, menit) {
  const t = jam * 60 + menit;
  const startWork = 8 * 60;   // 08:00
  const noon = 12 * 60;       // 12:00
  const onePM = 13 * 60;      // 13:00
  const endWork = 17 * 60;    // 17:00

  if (t <= startWork) return 0;
  if (t >= endWork) return 100;
  if (t >= noon && t <= onePM) return 50;
  if (t < noon) {
    const ratio = (t - startWork) / (noon - startWork);
    return Math.round(ratio * 50);
  }
  const ratio = (t - onePM) / (endWork - onePM);
  return Math.round(50 + ratio * 50);
}

// Durasi kerja Dinas Lapangan (Pulang dari Luar - Dinas Lapangan dari Rumah), target 9 jam.
// Boleh lebih dari 100 kalau checkout SEBELUM jam 17:00 tapi durasinya udah lewat 9 jam
// (mulai dinasnya pagi banget). Begitu checkout jam 17:00 ke atas, dicap 100 — gak ada
// bonus lembur tambahan lagi walau durasinya jauh lebih dari 9 jam.
// Skor Dinas Lapangan dari DURASI KERJA AKTUAL (checkout - checkin), murni
// linear — 9 jam (540 menit) = 100 poin, gak ada cap di atasnya. Sebelumnya
// dicap 120, tapi itu ternyata gak adil buat yang kerja jauh lebih lama
// (14 jam cuma dapet 120, padahal proporsional harusnya ~156).
function scoreDurasiKerja(jamMulai, menitMulai, jamAkhir, menitAkhir) {
  const mulai = jamMulai * 60 + menitMulai;
  const akhir = jamAkhir * 60 + menitAkhir;
  const durasiMenit = Math.max(0, akhir - mulai);
  const target = 9 * 60; // 540 menit = basis 100 poin
  return Math.round((durasiMenit / target) * 100);
}

// ----- Ijin dari Rumah/Kantor = CATATAN di hari itu, bukan absen terpisah -----
// Kalau di hari yang sama ada Absen Masuk (atau Dinas/Sakit), baris ijin cuma ditampilkan sebagai
// catatan ("Ijin dari rumah sejak 07:10 sampai masuk 08:30"). Kalau cuma ada ijin (seharian), baris
// ijin tetap tampil sebagai item biasa. Rumus skor TIDAK diubah, ini murni soal tampilan & hitungan hari.
const JENIS_IJIN = ['Ijin dari Rumah', 'Ijin dari Kantor'];

function fmtJamRow(r) { return String(r.jam).padStart(2, '0') + ':' + String(r.menit).padStart(2, '0'); }

function teksCatatanIjin(r, masuk) {
  const jam = fmtJamRow(r);
  let t;
  if (r.jenisAbsen === 'Ijin dari Rumah') {
    if (masuk && (r.jam * 60 + r.menit) < (masuk.jam * 60 + masuk.menit)) t = 'Ijin dari rumah sejak ' + jam + ' sampai masuk ' + fmtJamRow(masuk);
    else t = 'Ijin dari rumah (dicatat ' + jam + ')';
  } else {
    t = 'Ijin dari kantor jam ' + jam;
  }
  return bersihKet(r.keterangan) ? t + ' — ' + bersihKet(r.keterangan) : t;
}

// dayRows: baris absen SATU hari, sudah urut jam. Balikin { items, catatan:[{row, teks}] }
function pisahIjinCatatan(dayRows) {
  const adaUtama = dayRows.some(r => r.jenisAbsen === 'Absen Masuk' || r.jenisAbsen === 'Dinas Lapangan dari Rumah' || r.jenisAbsen === 'Sakit');
  if (!adaUtama) return { items: dayRows, catatan: [] };
  const masuk = dayRows.find(r => r.jenisAbsen === 'Absen Masuk');
  const items = [], catatan = [];
  dayRows.forEach(r => {
    if (JENIS_IJIN.includes(r.jenisAbsen)) catatan.push({ row: r, teks: teksCatatanIjin(r, masuk) });
    else items.push(r);
  });
  return { items, catatan };
}

// Rekap hari: Hadir/Sakit/Ijin/Terlambat. Hari yang ada Absen Masuk dihitung HADIR saja (ijin ikut jadi
// catatan, tidak dihitung dobel). IJIN = hari yang cuma ada ijin. Masuk telat setelah "Ijin dari Rumah"
// tidak dihitung terlambat (sama seperti status HR & laporan WA).
function hitungStatAbsen(rows) {
  const hadir = new Set(), sakit = new Set(), ijinAda = new Set(), ijinRumah = new Set(), lambat = new Set(), ijin = new Set();
  rows.forEach(r => {
    const t = r.tanggal, j = r.jenisAbsen;
    if (j === 'Absen Masuk' || j === 'Dinas Lapangan dari Rumah') hadir.add(t);
    else if (j === 'Sakit') sakit.add(t);
    if (JENIS_IJIN.includes(j)) ijinAda.add(t);
    if (j === 'Ijin dari Rumah') ijinRumah.add(t);
  });
  rows.forEach(r => {
    if (r.jenisAbsen === 'Absen Masuk' && isLambat(r.jam, r.menit) && !ijinRumah.has(r.tanggal)) lambat.add(r.tanggal);
  });
  ijinAda.forEach(t => { if (!hadir.has(t) && !sakit.has(t)) ijin.add(t); });
  return { hadir: hadir.size, sakit: sakit.size, ijin: ijin.size, lambat: lambat.size };
}

// Hitung skor satu hari berdasarkan kumpulan baris absen di hari itu
function computeDailyScore(dayRows) {
  const has = j => dayRows.some(r => r.jenisAbsen === j);
  const get = j => dayRows.find(r => r.jenisAbsen === j);

  if (has('Sakit')) return 50;

  if (has('Dinas Lapangan dari Rumah')) {
    const mulai = get('Dinas Lapangan dari Rumah');
    const akhir = get('Pulang dari Luar');
    // Belum checkout: skor sementara dari jam checkin (biar ada angka, self-correct pas nanti checkout).
    if (!akhir) return scoreAbsenMasuk(mulai.jam, mulai.menit);
    // Udah checkout: murni dari durasi kerja aktual, gak digabung sama bonus checkin lagi.
    return scoreDurasiKerja(mulai.jam, mulai.menit, akhir.jam, akhir.menit);
  }

  if (has('Ijin dari Rumah')) {
    const masuk = get('Absen Masuk');
    if (!masuk) return 0; // ijin seharian, gak ada absen masuk susulan
    return scoreIjinRumahMasuk(masuk.jam, masuk.menit);
  }

  if (has('Ijin dari Kantor')) {
    const ijin = get('Ijin dari Kantor');
    return scoreIjinKantor(ijin.jam, ijin.menit);
  }

  if (has('Absen Masuk')) {
    const masuk = get('Absen Masuk');
    return scoreAbsenMasuk(masuk.jam, masuk.menit);
  }

  return 0; // gak ada absen sama sekali hari itu (alpha)
}

// Rata-ratakan skor harian ke semua hari kerja (Senin-Sabtu) sejak Juli 2026 sampai hari ini
// Akumulasikan (jumlahkan, BUKAN rata-rata) poin harian, tapi CUMA untuk bulan berjalan.
// Reset otomatis tiap tanggal 1, biar adil buat karyawan yang baru gabung.
// Minggu bukan hari wajib: kalau ada absen di hari Minggu poinnya IKUT NAMBAH (bonus),
// kalau kosong ya cuma nambah 0 (gak ngurangin total).
function hitungTotalPoin(allData) {
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth() + 1, todayDate = now.getDate();

  const byDate = new Map();
  allData.forEach(row => {
    if (row.tahun !== y || row.bulan !== m) return; // cuma pakai data bulan ini
    const key = row.tanggal;
    if (!byDate.has(key)) byDate.set(key, []);
    byDate.get(key).push(row);
  });

  let totalScore = 0;
  for (let d = 1; d <= todayDate; d++) {
    const dayRows = byDate.get(d) || [];
    totalScore += computeDailyScore(dayRows); // hari kosong (termasuk Minggu tanpa absen) otomatis nambah 0
  }

  return totalScore;
}

// ===== LEADERBOARD =====
let leaderboardFetchPromise = null; // sama kayak absensiFetchPromise, anti-dobel-panggil bareng
let leaderboardCache = null;
let leaderboardCacheTime = 0;

async function fetchLeaderboard() {
  const cacheSegar = leaderboardCache && (Date.now() - leaderboardCacheTime < CACHE_TTL_MS);
  if (cacheSegar) return leaderboardCache;
  if (leaderboardFetchPromise) return leaderboardFetchPromise; // udah ada yang jalan, numpang situ aja

  leaderboardFetchPromise = (async () => {
    try {
      const now = new Date();
      // Kirim bulan-tahun eksplisit — server sekarang cuma balikin data bulan ini
      // (bukan seluruh histori lagi), jadi makin cepat makin lama app ini jalan.
      const url = VERCEL_BACKEND_URL + '/getLeaderboard?month=' + (now.getMonth() + 1) + '&year=' + now.getFullYear() + '&token=' + encodeURIComponent(getToken());
      const res = await fetch(url, { redirect: 'follow' });
      const rawText = await res.text();

      let data;
      try {
        data = JSON.parse(rawText);
      } catch (parseErr) {
        console.error('[fetchLeaderboard] Response BUKAN JSON — kemungkinan Apps Script belum di-deploy ulang dengan action "getLeaderboard". Raw response:', rawText.substring(0, 200));
        return { ok: false, data: [] };
      }

      if (data.result === 'success') {
        const hasil = { ok: true, data: data.data };
        leaderboardCache = hasil;
        leaderboardCacheTime = Date.now();
        return hasil;
      }

      // Token kadaluarsa / PIN direset HR -> minta login lagi
      if (data.code === 'UNAUTHORIZED') { sesiHabis(); return { ok: false, data: [], sesiHabis: true }; }

      console.error('[fetchLeaderboard] Error dari Apps Script:', data.message);
      return { ok: false, data: [] };
    } catch (e) {
      console.error('fetchLeaderboard error:', e);
      return { ok: false, data: [] };
    } finally {
      leaderboardFetchPromise = null;
    }
  })();

  return leaderboardFetchPromise;
}

// Hitung & tampilkan peringkat user saat ini di card Leaderboard pada Home
async function renderHomeRank() {
  const badge = document.getElementById('homeRankNum');
  if (!badge) return;
  const info = document.getElementById('homeRankInfo');

  if (!nama) { badge.textContent = '—'; return; }

  const result = await fetchLeaderboard();
  if (!result.ok) { badge.textContent = '—'; return; }

  // Server sekarang udah ngirim poin siap pakai (dari sheet SKOR), gak perlu
  // dihitung ulang di HP lagi kayak sebelumnya.
  const ranked = [...result.data].sort((a, b) => b.poin - a.poin || a.nama.localeCompare(b.nama));

  const idx = ranked.findIndex(e => e.nama === nama);
  badge.textContent = idx === -1 ? '—' : '#' + (idx + 1);
  if (info) {
    if (idx === -1) info.textContent = 'Cek posisi kamu bulan ini';
    else if (idx === 0) info.textContent = 'Kamu paling atas bulan ini';
    else info.textContent = 'Kurang ' + (ranked[idx - 1].poin - ranked[idx].poin + 1) + ' poin buat nyalip ' + ranked[idx - 1].nama;
  }
}

// Grid "Tim hari ini" di Home (data sama dengan halaman Tim, cache 60 detik).
async function renderHomeTim() {
  const sec = document.getElementById('homeTimSec'); if (!sec) return;
  if (!nama) { sec.style.display = 'none'; return; }
  const r = await ambilTim(false);
  if (!r.ok) {
    if (r.code === 'UNAUTHORIZED') { sesiHabis(); }
    sec.style.display = 'none'; return;
  }
  const saya = nama.trim().toLowerCase();
  const rows = r.data.map(k => ({ nama: k.nama, st: timStatus(k.absen || []) }))
    .sort((a, b) => ((b.nama.trim().toLowerCase() === saya) - (a.nama.trim().toLowerCase() === saya)) || (a.st.urut - b.st.urut) || a.nama.localeCompare(b.nama));
  const masuk = rows.filter(x => !['belum', 'sakit'].includes(x.st.kode) && !(x.st.kode === 'ijin')).length;
  document.getElementById('homeTimCount').textContent = masuk + ' dari ' + rows.length + ' masuk';
  const label = st => st.kode === 'belum' ? 'Belum' : st.kode === 'sakit' ? 'Tdk masuk' : st.kode === 'ijin' ? 'Ijin' : st.kode === 'dinas' ? 'Dinas' : (jamSaja(st) || 'Masuk');
  document.getElementById('homeCrew').innerHTML = rows.map(x => {
    const kamu = x.nama.trim().toLowerCase() === saya;
    return '<div>' + avatarKarakter(x.nama, x.st, 62, 'kt-crew' + (x.st.kode === 'belum' ? ' off' : '')) + '<span class="cn">' + (kamu ? 'Kamu' : escapeHtml(x.nama)) + '</span><small>' + escapeHtml(label(x.st)) + '</small></div>';
  }).join('');
  sec.style.display = 'block';
}

async function renderLeaderboard() {
  const top3Wrap = document.getElementById('lbTop3');
  const restList = document.getElementById('lbRestList');
  const hintEl = document.getElementById('lbHint');
  if (!top3Wrap) return;
  const now = new Date();
  const bl = document.getElementById('lbBulan');
  if (bl) bl.textContent = HR_BULAN_NAMES[now.getMonth()];

  const result = await fetchLeaderboard();
  if (!result.ok) {
    top3Wrap.innerHTML = '';
    restList.innerHTML = '';
    hintEl.textContent = result.sesiHabis
      ? 'Sesi kamu sudah habis. Masukkan PIN lagi untuk melihat leaderboard.'
      : 'Leaderboard belum bisa dimuat. Cek koneksi, lalu buka ulang halaman ini.';
    hintEl.style.display = 'block';
    return;
  }
  hintEl.style.display = 'none';

  // Server sekarang udah ngirim poin siap pakai (dari sheet SKOR), gak perlu
  // dihitung ulang di HP lagi kayak sebelumnya.
  const ranked = [...result.data].sort((a, b) => b.poin - a.poin || a.nama.localeCompare(b.nama));

  const top3 = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  // Urutan tampil: rank 2 (kiri), rank 1 (tengah, paling tinggi), rank 3 (kanan)
  const displayOrder = [1, 0, 2].filter(i => top3[i]);
  const moodPodium = { 0: 'senang', 1: 'biasa', 2: 'sip' };

  top3Wrap.innerHTML = displayOrder.map(i => {
    const emp = top3[i];
    const rank = i + 1;
    const isMe = emp.nama === nama;
    return `<div class="pod-col rank-${rank}${isMe ? ' lb-me' : ''}">
      <div class="pod-char">${karakterBesarHtml(emp.nama, moodPodium[i])}</div>
      <div class="bl">${rank}<small>${isMe ? 'Kamu' : escapeHtml(emp.nama)}<br>${emp.poin}</small></div>
    </div>`;
  }).join('');

  restList.innerHTML = rest.length ? rest.map((emp, idx) => {
    const rank = idx + 4;
    const isMe = emp.nama === nama;
    const st = statusTimByNama[String(emp.nama).trim().toLowerCase()];
    const sub = st ? (st.kode === 'belum' ? 'Belum absen' : st.teks) : 'poin bulan ini';
    return `<div class="row lb-rest-item${isMe ? ' lb-me' : ''}">
      <span class="num rk">${rank}</span>
      ${avatarKarakter(emp.nama, st || null, 52, 'kt-lb')}
      <span class="x"><b>${isMe ? 'Kamu' : escapeHtml(emp.nama)}</b><small>${escapeHtml(sub)}</small></span>
      <span class="num">${emp.poin}</span>
    </div>`;
  }).join('') : '';
}

// Foto profil disimpan di localStorage (per HP). Foto asli dari kamera HP itu 3-10 MB,
// jadi kalau disimpan mentah (base64) langsung melebihi kuota localStorage (~5 MB):
// setItem melempar error di dalam callback, baris yang menampilkan foto gak pernah jalan,
// dan fotonya "gak muncul" tanpa pesan apa pun. Makanya sekarang dikecilkan dulu
// (crop tengah, kotak 320px, JPEG) jadi cuma puluhan KB, dan error penyimpanan ditangani.
const FOTO_PROFIL_UKURAN = 320;
const FOTO_PROFIL_BATAS_CHAR = 400000; // di atas ini dianggap foto lama yang kegedean

function kecilkanFotoProfil(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const sisi = Math.min(img.naturalWidth, img.naturalHeight);
        if (!sisi) { reject(new Error('foto kosong')); return; }
        const sx = (img.naturalWidth - sisi) / 2, sy = (img.naturalHeight - sisi) / 2;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = FOTO_PROFIL_UKURAN;
        canvas.getContext('2d').drawImage(img, sx, sy, sisi, sisi, 0, 0, FOTO_PROFIL_UKURAN, FOTO_PROFIL_UKURAN);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } catch (e) { reject(e); }
    };
    img.onerror = () => reject(new Error('format foto tidak didukung'));
    img.src = src;
  });
}

// --- Editor foto profil: geser (lokasi), zoom (ukuran), grid. Hasil = JPEG persegi 320px. ---
const FotoCrop = { img: null, url: '', w: 0, h: 0, V: 0, s0: 1, zoom: 1, tx: 0, ty: 0, ptrs: new Map(), lastDist: 0 };

function gantiProfilFoto(event) {
  const input = event.target;
  const file = input.files && input.files[0];
  input.value = ''; // supaya foto yang sama bisa dipilih lagi
  if (!file) return;
  bukaCropFoto(file);
}

function cropScale() { return FotoCrop.s0 * FotoCrop.zoom; }

function cropClamp() {
  const s = cropScale(), { V, w, h } = FotoCrop;
  FotoCrop.tx = Math.min(0, Math.max(V - w * s, FotoCrop.tx));
  FotoCrop.ty = Math.min(0, Math.max(V - h * s, FotoCrop.ty));
}

function cropRender() {
  const s = cropScale(), el = document.getElementById('fotoCropImg');
  el.style.width = (FotoCrop.w * s) + 'px';
  el.style.height = (FotoCrop.h * s) + 'px';
  el.style.transform = 'translate(' + FotoCrop.tx + 'px,' + FotoCrop.ty + 'px)';
  document.getElementById('fotoCropZoom').value = FotoCrop.zoom;
}

// zoom ke nilai z, titik (fx,fy) di dalam frame tetap diam (biar zoom terasa natural)
function cropSetZoom(z, fx, fy) {
  const V = FotoCrop.V;
  if (fx == null) { fx = V / 2; fy = V / 2; }
  const s = cropScale();
  const ix = (fx - FotoCrop.tx) / s, iy = (fy - FotoCrop.ty) / s;
  FotoCrop.zoom = Math.min(4, Math.max(1, z));
  const s2 = cropScale();
  FotoCrop.tx = fx - ix * s2;
  FotoCrop.ty = fy - iy * s2;
  cropClamp(); cropRender();
}

function resetCropFoto() {
  const { V, w, h } = FotoCrop;
  FotoCrop.zoom = 1;
  const s = cropScale();
  FotoCrop.tx = (V - w * s) / 2;
  FotoCrop.ty = (V - h * s) / 2;
  cropClamp(); cropRender();
}

function cropUkurFrame() {
  FotoCrop.V = document.getElementById('fotoCropFrame').clientWidth;
  FotoCrop.s0 = FotoCrop.V / Math.min(FotoCrop.w, FotoCrop.h); // "cover": sisi terpendek pas frame
}

function bukaCropFoto(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    if (!img.naturalWidth || !img.naturalHeight) { URL.revokeObjectURL(url); alert('Foto ini tidak bisa diproses. Coba pilih foto lain (JPG atau PNG).'); return; }
    Object.assign(FotoCrop, { img, url, w: img.naturalWidth, h: img.naturalHeight });
    FotoCrop.ptrs.clear();
    document.getElementById('fotoCropImg').src = url;
    document.getElementById('fotoCropBackdrop').classList.add('active');
    cropUkurFrame();
    resetCropFoto();
  };
  img.onerror = () => { URL.revokeObjectURL(url); alert('Foto ini tidak bisa diproses. Coba pilih foto lain (JPG atau PNG).'); };
  img.src = url;
}

function tutupCropFoto() {
  document.getElementById('fotoCropBackdrop').classList.remove('active');
  if (FotoCrop.url) URL.revokeObjectURL(FotoCrop.url);
  FotoCrop.url = ''; FotoCrop.img = null; FotoCrop.ptrs.clear();
  document.getElementById('fotoCropImg').removeAttribute('src');
}

// Hapus foto profil: foto cuma tersimpan di HP ini, jadi cukup buang dari sini; tampilan balik ke karakter.
function hapusFotoProfil() {
  if (!confirm('Hapus foto profil? Nanti tampilannya balik ke karaktermu.')) return;
  try { localStorage.removeItem('absensi_foto'); } catch (e) { /* abaikan */ }
  renderProfil();
}

function simpanCropFoto() {
  if (!FotoCrop.img) return;
  try {
    const s = cropScale();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = FOTO_PROFIL_UKURAN;
    const sx = -FotoCrop.tx / s, sy = -FotoCrop.ty / s, sisi = FotoCrop.V / s;
    canvas.getContext('2d').drawImage(FotoCrop.img, sx, sy, sisi, sisi, 0, 0, FOTO_PROFIL_UKURAN, FOTO_PROFIL_UKURAN);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    // Tampilkan dulu — jadi kelihatan walau penyimpanan HP penuh.
    document.getElementById('profilFotoEl').innerHTML = '<img class="profil-foto-img" src="' + dataUrl + '">';
    tutupCropFoto();
    const hb = document.getElementById('hapusFotoBtn'); if (hb) hb.style.display = '';
    try { localStorage.setItem('absensi_foto', dataUrl); }
    catch (e) { alert('Foto sudah tampil, tapi gagal disimpan di HP ini (penyimpanan penuh), jadi bisa hilang saat app ditutup.'); }
  } catch (e) {
    alert('Foto ini tidak bisa diproses. Coba pilih foto lain (JPG atau PNG).');
  }
}

(function pasangEventCropFoto() {
  document.addEventListener('DOMContentLoaded', () => {
    const frame = document.getElementById('fotoCropFrame');
    if (!frame) return;
    const posisi = (e) => { const r = frame.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    frame.addEventListener('pointerdown', (e) => {
      frame.setPointerCapture(e.pointerId);
      FotoCrop.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (FotoCrop.ptrs.size === 2) { const [a, b] = [...FotoCrop.ptrs.values()]; FotoCrop.lastDist = Math.hypot(a.x - b.x, a.y - b.y); }
    });
    frame.addEventListener('pointermove', (e) => {
      const p = FotoCrop.ptrs.get(e.pointerId);
      if (!p) return;
      if (FotoCrop.ptrs.size === 1) {
        FotoCrop.tx += e.clientX - p.x; FotoCrop.ty += e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY;
        cropClamp(); cropRender();
      } else if (FotoCrop.ptrs.size === 2) {
        p.x = e.clientX; p.y = e.clientY;
        const [a, b] = [...FotoCrop.ptrs.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (FotoCrop.lastDist > 0) {
          const r = frame.getBoundingClientRect();
          cropSetZoom(FotoCrop.zoom * dist / FotoCrop.lastDist, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        }
        FotoCrop.lastDist = dist;
      }
    });
    const lepas = (e) => { FotoCrop.ptrs.delete(e.pointerId); FotoCrop.lastDist = 0; };
    frame.addEventListener('pointerup', lepas);
    frame.addEventListener('pointercancel', lepas);
    frame.addEventListener('wheel', (e) => {
      e.preventDefault();
      const pos = posisi(e);
      cropSetZoom(FotoCrop.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08), pos.x, pos.y);
    }, { passive: false });
    document.getElementById('fotoCropZoom').addEventListener('input', (e) => cropSetZoom(parseFloat(e.target.value)));
    window.addEventListener('resize', () => {
      if (!document.getElementById('fotoCropBackdrop').classList.contains('active')) return;
      cropUkurFrame(); resetCropFoto();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.getElementById('fotoCropBackdrop').classList.contains('active')) tutupCropFoto();
    });
  });
})();

// =====================================================================
// ===== MODE HR — dulunya file terpisah hr.html, sekarang jadi mode  ====
// ===== di dalam Profil (masuk lewat triple-tap ikon Profil).        ====
// SCRIPT_URL, JENIS_ICON, isLambat(), escapeHtml() PAKAI yang sudah  ====
// dideklarasikan di atas (di bagian app absensi), sengaja gak diulang.====
// =====================================================================

const HR_BULAN_NAMES = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const HR_DAY_NAMES = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];

let hrInitialized = false;
let hrRekapCache = [];
let hrTodayCache = [];
let hrSelectedNama = '';
let hrSelectedMonth = 0, hrSelectedYear = 0, hrSelectedTanggal = null; // null = sebulan penuh, angka = 1 hari
let hrDetailFromToday = false;
let hrDetailRowsFlat = []; // row absensi lengkap (foto/lokasi/QR) yang sedang tampil di halaman Detail

// Isi dropdown bulan/tahun + label "Hari Ini" sekali aja, saat pertama kali Mode HR dibuka
function hrEnsureInit() {
  if (hrInitialized) return;
  hrInitialized = true;

  const now = new Date();
  const filterBulan = document.getElementById('hrFilterBulan');
  HR_BULAN_NAMES.forEach((b, i) => {
    const opt = document.createElement('option');
    opt.value = i + 1; opt.textContent = b;
    if (i === now.getMonth()) opt.selected = true;
    filterBulan.appendChild(opt);
  });
  document.getElementById('hrFilterTahun').value = now.getFullYear();

  document.getElementById('hrHariIniLabel').textContent =
    HR_DAY_NAMES[now.getDay()] + ', ' + now.getDate() + ' ' + HR_BULAN_NAMES[now.getMonth()] + ' ' + now.getFullYear();
}

function hrGoPage(id) {
  document.querySelectorAll('#page-hr-root .page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-hr-' + id).classList.add('active');
  if (id === 'home') hrTab(hrTabAktif);
  window.scrollTo(0, 0);
}
// Tab di header Mode HR: "Hari ini" dan "Rekap" bergantian di halaman yang sama;
// "Karyawan" dan "Payroll" membuka halamannya sendiri (fungsi lama).
let hrTabAktif = 'hari';
function hrTab(which) {
  hrTabAktif = which === 'rekap' ? 'rekap' : 'hari';
  document.getElementById('hrCardHariIni').style.display = hrTabAktif === 'hari' ? '' : 'none';
  document.getElementById('hrCardBulanan').style.display = hrTabAktif === 'rekap' ? '' : 'none';
  document.getElementById('hrTabHari').classList.toggle('on', hrTabAktif === 'hari');
  document.getElementById('hrTabRekap').classList.toggle('on', hrTabAktif === 'rekap');
}

// Tab di header Mode HR dari halaman mana pun (Karyawan, Payroll, Detail pakai header yang sama).
function hrKeTab(which) {
  if (which === 'karyawan') { hrGoToKaryawan(); return; }
  if (which === 'payroll') { hrGoToPayroll(); return; }
  hrTabAktif = which === 'rekap' ? 'rekap' : 'hari';
  hrGoPage('home');
}
// Tile karakter kecil untuk daftar HR (balik ke inisial kalau karakter belum ke-load).
function hrTile(nama, mood, warna, px) {
  return window.Karakter ? Karakter.tile(nama, mood, warna, px, 'kt-hr') : avatarKarakter(nama, null, px, 'kt-hr');
}
function hrToggleTambah() {
  const panel = document.getElementById('hrTambahPanel');
  const buka = panel.style.display === 'none';
  panel.style.display = buka ? '' : 'none';
  document.getElementById('hrTambahToggle').textContent = buka ? 'Tutup' : 'Tambah karyawan';
  if (buka) document.getElementById('hrTambahNama').focus();
}

// ===== GATE =====
async function hrCekKey() {
  const key = document.getElementById('hrKeyInput').value.trim();
  const err = document.getElementById('hrGateErrorBox');
  const btn = document.querySelector('#page-hr-gate .btn');
  if (!key) { err.innerHTML = '<div class="status-box status-fail">HR Key wajib diisi</div>'; return; }
  err.innerHTML = '';
  btn.disabled = true;
  btn.textContent = 'Memeriksa...';

  try {
    // Key cuma dikirim SEKALI di sini, lewat POST body (bukan nempel di URL).
    // Kalau cocok, server balikin token sementara yang dipakai buat semua request selanjutnya.
    const res = await fetch(SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify({ action: 'hrLogin', key: key })
    });
    const rawText = await res.text();
    if (rawText.trim().startsWith('<')) throw new Error('HTML_RESPONSE');
    const data = JSON.parse(rawText);

    if (data.result !== 'success' || !data.token) {
      err.innerHTML = '<div class="status-box status-fail">HR Key salah.</div>';
      return;
    }

    localStorage.setItem('hr_token', data.token);
    document.getElementById('hrKeyInput').value = '';
    hrGoPage('home');
    hrLoadToday();
    hrLoadRekap();
  } catch (e) {
    err.innerHTML = '<div class="status-box status-fail">⚠️ Gagal menghubungi server. Coba lagi.</div>';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Masuk';
  }
}

function hrLogout() {
  localStorage.removeItem('hr_token');
  document.getElementById('hrKeyInput').value = '';
  hrGoPage('gate');
}

// HR & admin sama-sama superuser (admin dipakai buat pihak eksternal
// yang butuh akses penuh tapi bukan karyawan). Dipakai di banyak tempat,
// jadi disatukan di sini biar konsisten.
function isSuperuserRole(role) { return role === 'hr' || role === 'admin'; }

// Dipanggil tiap kali server bilang token invalid/expired.
function hrHandleUnauthorized(errBox) {
  // Masuk lewat akun superuser (hr/admin): yang habis itu sesi utama, jadi
  // seluruh app perlu login ulang — bukan cuma Mode HR.
  if (isSuperuserRole(getRole())) {
    errBox.innerHTML = '<div class="status-box status-fail">Sesi kamu sudah habis. Masukkan PIN lagi.</div>';
    setTimeout(() => { keluarModeHR(); sesiHabis(); }, 900);
    return;
  }
  // Masuk lewat HR key: cukup ulangi login HR.
  localStorage.removeItem('hr_token');
  errBox.innerHTML = '<div class="status-box status-fail">Sesi HR berakhir. Silakan login ulang.</div>';
  setTimeout(() => hrGoPage('gate'), 900);
}

// ===== FETCH HELPER =====
// Ada dua jalan masuk ke Mode HR:
//   1. Login biasa dengan akun ber-role "hr" atau "admin" -> token utama sudah cukup
//   2. Login lewat HR key (buat yang tidak punya akun superuser) -> pakai hr_token
// Yang pertama didahulukan supaya superuser tidak perlu login dua kali.
function tokenHR() {
  if (isSuperuserRole(getRole()) && getToken()) return getToken();
  return localStorage.getItem('hr_token') || '';
}

async function hrFetchRekap(month, year) {
  const url = VERCEL_BACKEND_URL + '/hr?action=getRekapHR&token=' + encodeURIComponent(tokenHR()) + '&month=' + month + '&year=' + year;
  const res = await fetch(url, { redirect: 'follow' });
  const rawText = await res.text();
  if (rawText.trim().startsWith('<')) {
    throw new Error('HTML_RESPONSE');
  }
  return JSON.parse(rawText);
}

// ===== CARD: HARI INI =====
async function hrLoadToday() {
  const now = new Date();
  const todayDate = now.getDate();
  const loading = document.getElementById('hrHariIniLoading');
  const errBox = document.getElementById('hrHariIniErrorBox');
  const list = document.getElementById('hrHariIniList');
  loading.style.display = 'block';
  errBox.innerHTML = '';
  list.innerHTML = '';

  try {
    const data = await hrFetchRekap(now.getMonth() + 1, now.getFullYear());
    loading.style.display = 'none';

    if (data.result !== 'success') {
      if (data.code === 'UNAUTHORIZED' || data.message === 'Unauthorized') {
        hrHandleUnauthorized(errBox);
      } else {
        errBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Error') + '</div>';
      }
      return;
    }

    hrTodayCache = data.data.map(emp => ({
      nama: emp.nama,
      absensi: emp.absensi.filter(a => a.tanggal === todayDate)
    }));
    hrRenderHariIni();
  } catch (e) {
    loading.style.display = 'none';
    errBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal memuat data hari ini.</div>';
  }
}

function hrStatusHariIni(absensiHariIni) {
  const hasMasuk = absensiHariIni.some(r => r.jenisAbsen === 'Absen Masuk');
  const hasDinas = absensiHariIni.some(r => r.jenisAbsen === 'Dinas Lapangan dari Rumah');
  const hasSakit = absensiHariIni.some(r => r.jenisAbsen === 'Sakit');
  const hasIjinRumah = absensiHariIni.some(r => r.jenisAbsen === 'Ijin dari Rumah');
  const hasIjinKantor = absensiHariIni.some(r => r.jenisAbsen === 'Ijin dari Kantor');
  const masukRow = absensiHariIni.find(r => r.jenisAbsen === 'Absen Masuk');

  if (hasMasuk) {
    const jam = String(masukRow.jam).padStart(2, '0') + ':' + String(masukRow.menit).padStart(2, '0');
    const telatRaw = isLambat(masukRow.jam, masukRow.menit);
    // Kalau sebelumnya sudah "Ijin dari Rumah", masuk telat TIDAK dianggap terlambat
    if (telatRaw && hasIjinRumah) {
      return { cls: 'info', text: 'Ijin, masuk ' + jam };
    }
    return { cls: telatRaw ? 'warn' : 'ok', text: (telatRaw ? 'Telat, masuk ' : 'Hadir ') + jam };
  }
  if (hasDinas) return { cls: 'info', text: 'Dinas Lapangan (tanpa Absen Masuk)' };
  if (hasSakit) return { cls: 'warn', text: 'Sakit' };
  if (hasIjinRumah || hasIjinKantor) return { cls: 'info', text: 'Ijin' };
  return { cls: 'warn', text: 'Belum absen' };
}

const HR_GRUP = [
  { kode: 'belum', judul: 'Belum absen', warna: '#fff1d0' },
  { kode: 'tepat', judul: 'Tepat waktu', warna: '#8fd694' },
  { kode: 'telat', judul: 'Telat', warna: '#ff8a5c' },
  { kode: 'ijin', judul: 'Ijin', warna: '#b9a5f2' },
  { kode: 'dinas', judul: 'Dinas', warna: '#4fb8a8' },
  { kode: 'sakit', judul: 'Tidak masuk / sakit', warna: '#7cc6fe' }
];

function hrRenderHariIni() {
  const container = document.getElementById('hrHariIniList');
  const split = document.getElementById('hrSplit');
  const jam = document.getElementById('hrJam');
  if (jam) { const n = new Date(); jam.textContent = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); }
  if (!hrTodayCache.length) {
    if (split) split.innerHTML = '';
    const cb = document.getElementById('hrCek'); if (cb) cb.innerHTML = '';
    container.innerHTML = '<div class="riwayat-empty">Tidak ada data karyawan.</div>';
    return;
  }
  const sorted = [...hrTodayCache].sort((a, b) => a.nama.localeCompare(b.nama));
  const grup = {};
  sorted.forEach(emp => {
    const ts = timStatus(emp.absensi || []);
    const k = ts.dasar || ts.kode;
    (grup[k] = grup[k] || []).push({ emp, ts });
  });
  if (split) {
    split.innerHTML = HR_GRUP.filter(g => (grup[g.kode] || []).length)
      .map(g => `<span style="flex:${grup[g.kode].length};background:${g.warna}" title="${g.judul}">${grup[g.kode].length}</span>`).join('');
  }
  // "Perlu dicek": absen dari luar area kantor atau yang kirimnya telat karena sinyal putus.
  const perluDicek = sorted.map(emp => ({ emp, tanda: penandaDariRows(emp.absensi) })).filter(x => x.tanda.length);
  const cekHtml = perluDicek.length
    ? `<section class="cek"><div class="sp"></div><div class="h"><h3>Perlu dicek</h3><span>${perluDicek.length} orang</span></div>` +
      perluDicek.map(({ emp, tanda }) => `<button type="button" class="row" onclick="hrOpenDetailFromToday('${escapeHtml(emp.nama)}')">${avatarKarakter(emp.nama, timStatus(emp.absensi || []), 50, 'kt-hr')}<span class="x"><b>${escapeHtml(emp.nama)}</b><small>${tanda.map(escapeHtml).join('<br>')}</small></span></button>`).join('') + '</section>'
    : '';
  const cekBox = document.getElementById('hrCek');
  if (cekBox) cekBox.innerHTML = cekHtml;
  container.innerHTML = HR_GRUP.filter(g => (grup[g.kode] || []).length).map(g => {
    const rows = grup[g.kode].map(({ emp, ts }) => {
      const st = hrStatusHariIni(emp.absensi);
      return `<div class="hr-emp-item" onclick="hrOpenDetailFromToday('${escapeHtml(emp.nama)}')">
      <div class="hr-emp-avatar">${avatarKarakter(emp.nama, ts, 52, 'kt-hr')}</div>
      <div class="hr-emp-info">
        <div class="hr-emp-nama">${escapeHtml(emp.nama)}</div>
        <div class="hr-emp-stats"><span class="${st.cls}">${st.text}</span></div>
      </div>
      <div class="hr-emp-arrow">›</div>
    </div>`;
    }).join('');
    return `<div class="hr-grup"><div class="h"><h3>${g.judul}</h3><span>${grup[g.kode].length} orang</span></div>${rows}</div>`;
  }).join('');
}

function hrOpenDetailFromToday(nama) {
  hrDetailFromToday = true;
  const now = new Date();
  const emp = hrTodayCache.find(e => e.nama === nama);
  hrShowDetail(nama, emp ? emp.absensi : [], now.getMonth() + 1, now.getFullYear(), now.getDate());
}

// ===== CARD: REKAP BULANAN =====
function hrResetFilterTanggal() {
  document.getElementById('hrFilterTanggal').value = '';
  document.getElementById('hrResetTanggalBtn').style.display = 'none';
  hrLoadRekap();
}

async function hrLoadRekap() {
  const tanggalInput = document.getElementById('hrFilterTanggal').value; // format yyyy-mm-dd atau ''
  let month, year, tanggalFilter = null;

  if (tanggalInput) {
    const parts = tanggalInput.split('-');
    year = parseInt(parts[0]);
    month = parseInt(parts[1]);
    tanggalFilter = parseInt(parts[2]);
    document.getElementById('hrResetTanggalBtn').style.display = 'block';
  } else {
    month = parseInt(document.getElementById('hrFilterBulan').value);
    year = parseInt(document.getElementById('hrFilterTahun').value);
    document.getElementById('hrResetTanggalBtn').style.display = 'none';
  }

  hrSelectedMonth = month; hrSelectedYear = year; hrSelectedTanggal = tanggalFilter;

  const listLoadingBox = document.getElementById('hrListLoadingBox');
  const listErrorBox = document.getElementById('hrListErrorBox');
  const empList = document.getElementById('hrEmpList');
  listLoadingBox.style.display = 'block';
  listErrorBox.innerHTML = '';
  empList.innerHTML = '';

  try {
    const data = await hrFetchRekap(month, year);
    listLoadingBox.style.display = 'none';

    if (data.result !== 'success') {
      if (data.code === 'UNAUTHORIZED' || data.message === 'Unauthorized') {
        hrHandleUnauthorized(listErrorBox);
      } else {
        listErrorBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Error') + '</div>';
      }
      return;
    }

    hrRekapCache = data.data.map(emp => ({
      nama: emp.nama,
      absensi: tanggalFilter ? emp.absensi.filter(a => a.tanggal === tanggalFilter) : emp.absensi
    }));
    hrRenderEmpList();
  } catch (e) {
    listLoadingBox.style.display = 'none';
    listErrorBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
  }
}

function hrHitungStat(absensi) {
  return hitungStatAbsen(absensi);
}

function hrRenderEmpList() {
  const container = document.getElementById('hrEmpList');
  if (!hrRekapCache.length) {
    container.innerHTML = '<div class="riwayat-empty">Tidak ada data karyawan.</div>';
    return;
  }
  const sorted = [...hrRekapCache].sort((a, b) => a.nama.localeCompare(b.nama));
  container.innerHTML = sorted.map(emp => {
    const stat = hrHitungStat(emp.absensi);
    const kosongTag = stat.hadir === 0 && stat.sakit === 0 && stat.ijin === 0
      ? '<span class="warn">Tidak ada absen</span>' : '';
    return `<div class="hr-emp-item" onclick="hrOpenDetailFromRekap('${escapeHtml(emp.nama)}')">
      <div class="hr-emp-avatar">${avatarKarakter(emp.nama, null, 42, 'kt-hr')}</div>
      <div class="hr-emp-info">
        <div class="hr-emp-nama">${escapeHtml(emp.nama)}</div>
        <div class="hr-emp-stats">
          ${kosongTag || ('Hadir ' + stat.hadir + ' • Sakit ' + stat.sakit + ' • Ijin ' + stat.ijin + (stat.lambat ? ' • <span class="warn">Telat ' + stat.lambat + '</span>' : ''))}
        </div>
      </div>
      <div class="hr-emp-arrow">›</div>
    </div>`;
  }).join('');
}

function hrOpenDetailFromRekap(nama) {
  hrDetailFromToday = false;
  const emp = hrRekapCache.find(e => e.nama === nama);
  hrShowDetail(nama, emp ? emp.absensi : [], hrSelectedMonth, hrSelectedYear, hrSelectedTanggal);
}

// ===== DETAIL KARYAWAN (dipakai oleh kedua card) =====
function hrShowDetail(nama, absensi, month, year, tanggal) {
  hrSelectedNama = nama;
  document.getElementById('hrDetailNama').textContent = nama;
  document.getElementById('hrDetailAvatar').innerHTML = hrTile(nama, 'senang', '#8fd694', 96);
  document.getElementById('hrDetailPeriodeLabel').textContent = tanggal
    ? (tanggal + ' ' + HR_BULAN_NAMES[month - 1] + ' ' + year)
    : (HR_BULAN_NAMES[month - 1] + ' ' + year);

  const stat = hrHitungStat(absensi);
  document.getElementById('hrDStatHadir').textContent = stat.hadir;
  document.getElementById('hrDStatSakit').textContent = stat.sakit;
  document.getElementById('hrDStatIjin').textContent = stat.ijin;
  document.getElementById('hrDStatLambat').textContent = stat.lambat;

  hrRenderDetailRiwayat(absensi, month, year);
  hrGoPage('detail');
}

function hrBackToHome() { hrGoPage('home'); }

// ===== KELOLA PIN KARYAWAN =====
let hrKaryawanCache = [];

function hrGoToKaryawan() {
  hrGoPage('karyawan');
  hrLoadKaryawanList();
}

// ===== REVIEW PAYROLL =====
let hrPayrollCache = [];

function fmtRupiah(n) {
  return 'Rp ' + Math.round(n || 0).toLocaleString('id-ID');
}

function hrGoToPayroll() {
  hrGoPage('payroll');
  hrInitPayrollFilter();
  hrLoadPayroll();
}

function hrInitPayrollFilter() {
  const selBulan = document.getElementById('hrPayrollBulan');
  const inputTahun = document.getElementById('hrPayrollTahun');
  if (selBulan.options.length === 0) {
    HR_BULAN_NAMES.forEach((nm, idx) => {
      const opt = document.createElement('option');
      opt.value = idx + 1;
      opt.textContent = nm;
      selBulan.appendChild(opt);
    });
  }
  const now = new Date();
  if (!selBulan.value) selBulan.value = now.getMonth() + 1;
  if (!inputTahun.value) inputTahun.value = now.getFullYear();
}

async function hrLoadPayroll() {
  const loading = document.getElementById('hrPayrollLoadingBox');
  const errBox = document.getElementById('hrPayrollErrorBox');
  const listBox = document.getElementById('hrPayrollList');
  const totalCard = document.getElementById('hrPayrollTotalCard');
  loading.style.display = 'block';
  errBox.innerHTML = '';
  listBox.innerHTML = '';
  totalCard.style.display = 'none';

  const month = document.getElementById('hrPayrollBulan').value;
  const year = document.getElementById('hrPayrollTahun').value;

  try {
    const url = VERCEL_BACKEND_URL + '/hr?action=getPayrollSemua&month=' + month + '&year=' + year + '&token=' + encodeURIComponent(tokenHR());
    const res = await fetch(url, { redirect: 'follow' });
    const data = await res.json();
    loading.style.display = 'none';

    if (data.result !== 'success') {
      if (data.code === 'UNAUTHORIZED' || data.message === 'Unauthorized') {
        hrHandleUnauthorized(errBox);
      } else {
        errBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Error') + '</div>';
      }
      return;
    }

    hrPayrollCache = data.data || [];
    hrRenderPayrollList();
  } catch (e) {
    loading.style.display = 'none';
    errBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
  }
}

function hrRenderPayrollList() {
  const listBox = document.getElementById('hrPayrollList');
  const totalCard = document.getElementById('hrPayrollTotalCard');
  const totalNum = document.getElementById('hrPayrollTotalNum');
  const totalSub = document.getElementById('hrPayrollTotalSub');

  const valid = hrPayrollCache.filter(e => !e.error);
  const bermasalah = hrPayrollCache.filter(e => e.error);

  if (valid.length) {
    const grandTotal = valid.reduce((sum, e) => sum + e.totalGaji, 0);
    totalNum.textContent = fmtRupiah(grandTotal);
    totalSub.textContent = valid.length + ' karyawan'
      + (bermasalah.length ? ' • ' + bermasalah.length + ' belum ada data gaji' : '');
    totalCard.style.display = 'block';
  } else {
    totalCard.style.display = 'none';
  }

  const sorted = [...valid].sort((a, b) => a.nama.localeCompare(b.nama));

  let html = sorted.map((e, idx) => {
    const namaSafe = escapeHtml(e.nama);
    return `<div class="hr-payroll-item" id="hrPayrollItem${idx}">
      <div class="hr-payroll-head" onclick="hrTogglePayrollDetail(${idx})">
        <div class="hr-py-av">${hrTile(e.nama, 'biasa', '#fff1d0', 50)}</div>
        <div class="hr-py-info">
          <div class="hr-payroll-nama">${namaSafe}</div>
          <div class="hr-py-sub">Pokok ${fmtRupiah(e.gajiPokok)}</div>
        </div>
        <div class="hr-payroll-total">${fmtRupiah(e.totalGaji)}</div>
        <span class="hr-payroll-chevron" aria-hidden="true">▾</span>
      </div>
      <div class="hr-payroll-detail">
        <div class="hr-payroll-row"><span>Gaji Pokok</span><span>${fmtRupiah(e.gajiPokok)}</span></div>
        <div class="hr-payroll-row"><span>Tunjangan Tetap</span><span>${fmtRupiah(e.tunjanganTetap)}</span></div>
        <div class="hr-payroll-row"><span>Skor rata-rata (${e.jumlahHariAbsen} hari absen)</span><span>${e.skorRataRata}</span></div>
        <div class="hr-payroll-row"><span>Tunjangan Kehadiran</span><span>${fmtRupiah(e.tunjanganKehadiranAktual)} / ${fmtRupiah(e.tunjanganKehadiranDasar)}</span></div>
        <div class="hr-payroll-row"><span>Jam Lembur</span><span>${e.totalJamLembur} jam</span></div>
        <div class="hr-payroll-row"><span>Total Lembur</span><span>${fmtRupiah(e.totalLembur)}</span></div>
        <div class="hr-payroll-row total-row"><span>Total Gaji</span><span>${fmtRupiah(e.totalGaji)}</span></div>
        <div class="info-text" style="text-align:left; margin-top:8px; font-size:12px">${escapeHtml(e.catatan || '')}</div>
        <button class="btn s" style="margin-top:10px" onclick="event.stopPropagation(); hrUnduhSlipGaji('${namaSafe.replace(/'/g, "\\'")}', ${e.bulan}, ${e.tahun}, ${idx})">Unduh PDF Slip Gaji</button>
        <div id="hrPdfStatus${idx}"></div>
      </div>
    </div>`;
  }).join('');

  if (bermasalah.length) {
    html += bermasalah.map(e => `<div class="hr-payroll-item hr-py-bad">
      <div class="hr-payroll-head">
        <div class="hr-py-av">${hrTile(e.nama, 'bingung', '#e4dad5', 50)}</div>
        <div class="hr-py-info">
          <div class="hr-payroll-nama">${escapeHtml(e.nama)}</div>
          <div class="hr-payroll-warn">${escapeHtml(e.error)}</div>
        </div>
      </div>
    </div>`).join('');
  }

  listBox.innerHTML = html || '<div class="riwayat-empty">Belum ada karyawan di sistem.</div>';
}

function hrTogglePayrollDetail(idx) {
  const el = document.getElementById('hrPayrollItem' + idx);
  if (el) el.classList.toggle('open');
}

async function hrUnduhSlipGaji(nama, month, year, idx) {
  const statusBox = document.getElementById('hrPdfStatus' + idx);
  if (statusBox) statusBox.innerHTML = '<div class="status-box status-ok"><span class="spinner-inline"></span>Membuat PDF...</div>';

  try {
    const url = VERCEL_BACKEND_URL + '/getSlipGajiPdf?nama=' + encodeURIComponent(nama) + '&month=' + month + '&year=' + year + '&token=' + encodeURIComponent(tokenHR());
    const res = await fetch(url, { redirect: 'follow' });
    const data = await res.json();

    if (data.result !== 'success') {
      if (statusBox) statusBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Gagal bikin PDF') + '</div>';
      return;
    }

    // Base64 -> Blob -> trigger download, tanpa nyimpen apa pun ke server.
    const byteChars = atob(data.base64);
    const byteNumbers = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
    const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'application/pdf' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = data.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);

    if (statusBox) statusBox.innerHTML = '<div class="status-box status-ok">✅ PDF terunduh</div>';
  } catch (e) {
    if (statusBox) statusBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
  }
}

async function hrLoadKaryawanList() {
  const loading = document.getElementById('hrKrLoadingBox');
  const errBox = document.getElementById('hrKrErrorBox');
  const listBox = document.getElementById('hrKrList');
  loading.style.display = 'block';
  errBox.innerHTML = '';
  listBox.innerHTML = '';

  try {
    const url = VERCEL_BACKEND_URL + '/hr?action=getKaryawanHR&token=' + encodeURIComponent(tokenHR());
    const res = await fetch(url, { redirect: 'follow' });
    const data = await res.json();
    loading.style.display = 'none';

    if (data.result !== 'success') {
      if (data.code === 'UNAUTHORIZED' || data.message === 'Unauthorized') {
        hrHandleUnauthorized(errBox);
      } else {
        errBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Error') + '</div>';
      }
      return;
    }

    hrKaryawanCache = data.data; // [{ nama, role, terdaftar }]
    hrRenderKaryawanList();
  } catch (e) {
    loading.style.display = 'none';
    errBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
  }
}

const HR_ROLES = ['produksi', 'kreatif', 'manager', 'markom', 'hr', 'admin'];

function hrRoleSelectHtml(k) {
  const roles = HR_ROLES.includes(k.role) || !k.role ? HR_ROLES : [k.role, ...HR_ROLES]; // role di luar daftar tetap tampil
  const opts = (k.role ? '' : '<option value="" selected>—</option>') + roles.map(r =>
    '<option value="' + escapeHtml(r) + '"' + (r === k.role ? ' selected' : '') + '>' + escapeHtml(r) + '</option>').join('');
  const namaAttr = escapeHtml(k.nama).replace(/"/g, '&quot;');
  return '<select class="hr-kr-role-select" aria-label="Role ' + namaAttr + '" data-nama="' + namaAttr + '" onchange="hrUbahRole(this.dataset.nama, this)">' + opts + '</select>';
}

// Ubah role = tulis ulang kolom B di sheet KARYAWAN (server). Role baru kebaca di HP orangnya
// setelah dia login ulang (role ikut di token). Server nolak kalau bikin HR/admin habis.
async function hrUbahRole(nama, selEl) {
  const item = hrKaryawanCache.find(k => k.nama === nama);
  const lama = (item && item.role) || '';
  const baru = selEl.value;
  if (!baru || baru === lama) { selEl.value = lama; return; }
  if (!confirm('Ubah role "' + nama + '"\ndari "' + (lama || '—') + '" jadi "' + baru + '"?\n\nBerlaku setelah orangnya login ulang.')) { selEl.value = lama; return; }

  const errBox = document.getElementById('hrKrErrorBox');
  errBox.innerHTML = '';
  selEl.disabled = true;
  try {
    const res = await fetch(VERCEL_BACKEND_URL + '/hr', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'ubahRole', token: tokenHR(), nama, role: baru })
    });
    const data = await res.json();
    if (data.result !== 'success') {
      selEl.value = lama; selEl.disabled = false;
      if (data.code === 'UNAUTHORIZED' || data.message === 'Unauthorized') hrHandleUnauthorized(errBox);
      else errBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Gagal mengubah role.') + '</div>';
      return;
    }
    if (item) item.role = baru;
    leaderboardCache = null; leaderboardCacheTime = 0; hrRekapCache = []; hrTodayCache = [];
    hrRenderKaryawanList();
    errBox.innerHTML = '<div class="status-box status-ok">✅ ' + escapeHtml(data.message || ('Role ' + nama + ' jadi ' + baru + '.')) + '</div>';
  } catch (e) {
    selEl.value = lama; selEl.disabled = false;
    errBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
  }
}

function hrRenderKaryawanList() {
  const container = document.getElementById('hrKrList');
  const q = (document.getElementById('hrKrSearch').value || '').trim().toLowerCase();

  const filtered = hrKaryawanCache.filter(k => k.nama.toLowerCase().includes(q));
  if (!filtered.length) {
    container.innerHTML = '<div class="riwayat-empty">' + (hrKaryawanCache.length ? 'Tidak ada nama yang cocok.' : 'Belum ada karyawan terdaftar di sheet KARYAWAN.') + '</div>';
    return;
  }

  const sorted = [...filtered].sort((a, b) => a.nama.localeCompare(b.nama));
  container.innerHTML = sorted.map(k => {
    const namaSafe = escapeHtml(k.nama);
    const badgePin = k.terdaftar
      ? '<span class="hr-kr-pin-badge terdaftar">PIN aktif</span>'
      : '<span class="hr-kr-pin-badge kosong">Belum daftar PIN</span>';
    return `<div class="hr-kr-item">
      <div class="hr-kr-av">${hrTile(k.nama, 'biasa', k.terdaftar ? '#8fd694' : '#fff1d0', 52)}</div>
      <div class="hr-kr-info">
        <div class="hr-kr-nama">${namaSafe}</div>
        <div class="hr-kr-meta">${badgePin}</div>
      </div>
      <div class="hr-kr-aksi">
        ${hrRoleSelectHtml(k)}
        <button class="hr-kr-reset-btn" ${k.terdaftar ? '' : 'disabled'} onclick="hrResetPinKaryawan('${namaSafe.replace(/'/g, "\\'")}')">Reset PIN</button>
        <button class="hr-kr-reset-btn hapus" data-nama="${namaSafe.replace(/"/g, '&quot;')}" onclick="hrHapusKaryawan(this.dataset.nama, this)">Hapus</button>
      </div>
    </div>`;
  }).join('');
}

async function hrHitungUlangSemuaSkor(btnEl) {
  const now = new Date();
  const konfirmasi = confirm(
    'Hitung ulang skor SEMUA karyawan buat bulan ' + HR_BULAN_NAMES[now.getMonth()] + ' ' + now.getFullYear() + '?\n\n' +
    'Ini bakal nimpa semua angka yang sekarang ada di sheet SKOR bulan ini, dihitung ulang pakai formula skor yang aktif SEKARANG. ' +
    'Biasanya dipakai abis formula skor diubah, biar semua orang langsung ke-update serentak.'
  );
  if (!konfirmasi) return;

  const teksAsli = btnEl.textContent;
  btnEl.disabled = true;
  btnEl.textContent = 'Menghitung...';

  try {
    const res = await fetch(VERCEL_BACKEND_URL + '/hr', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'hitungUlangSemuaSkor', token: tokenHR() })
    });
    const data = await res.json();

    if (data.result !== 'success') {
      if (data.code === 'UNAUTHORIZED' || data.message === 'Unauthorized') {
        alert('Sesi HR habis, silakan masuk Mode HR lagi.');
      } else {
        alert('Gagal: ' + (data.message || 'Error tidak diketahui'));
      }
      return;
    }

    // Leaderboard & Home rank di HP siapa pun yang lagi buka bisa aja masih
    // nyimpen cache lama — paksa refresh biar gak nampilin angka yang baru
    // aja ditimpa server.
    leaderboardCache = null;

    alert('Selesai! ' + data.jumlahKaryawan + ' karyawan sudah dihitung ulang buat bulan ' + data.bulan + '/' + data.tahun + '.');
  } catch (e) {
    alert('Gagal koneksi ke server.');
  } finally {
    btnEl.disabled = false;
    btnEl.textContent = teksAsli;
  }
}

async function hrResetPinKaryawan(nama) {
  const konfirmasi = confirm(
    'Reset PIN "' + nama + '"?\n\n' +
    'Orang ini akan langsung ter-logout dari HP-nya dan wajib daftar ulang PIN baru dari awal. Aksi ini tidak bisa dibatalkan.'
  );
  if (!konfirmasi) return;

  const errBox = document.getElementById('hrKrErrorBox');
  errBox.innerHTML = '';

  try {
    const res = await fetch(VERCEL_BACKEND_URL + '/hr', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'resetPin', token: tokenHR(), nama })
    });
    const data = await res.json();

    if (data.result !== 'success') {
      if (data.code === 'UNAUTHORIZED' || data.message === 'Unauthorized') {
        hrHandleUnauthorized(errBox);
      } else {
        errBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Gagal reset PIN.') + '</div>';
      }
      return;
    }

    // Perbarui status di cache lokal tanpa perlu fetch ulang semuanya
    const item = hrKaryawanCache.find(k => k.nama === nama);
    if (item) item.terdaftar = false;
    hrRenderKaryawanList();
  } catch (e) {
    errBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
  }
}

// Tambah karyawan = 1 baris baru di sheet KARYAWAN (PIN kosong, orangnya
// daftar PIN sendiri). Nama dirapikan + dikapitalkan di server. Kalau nama itu
// punya riwayat lama di DATABASE/GAJI, server balikin code RIWAYAT_ADA dan
// HR wajib konfirmasi dulu (riwayat itu bakal nyambung ke karyawan ini).
async function hrTambahKaryawan(konfirmasiRiwayat) {
  const namaEl = document.getElementById('hrTambahNama');
  const roleEl = document.getElementById('hrTambahRole');
  const btn = document.getElementById('hrTambahBtn');
  const statusBox = document.getElementById('hrTambahStatusBox');
  const nama = namaEl.value.trim();
  const role = roleEl.value;

  statusBox.innerHTML = '';
  if (!nama) { statusBox.innerHTML = '<div class="status-box status-fail">Nama wajib diisi.</div>'; return; }
  if (!role) { statusBox.innerHTML = '<div class="status-box status-fail">Pilih role dulu.</div>'; return; }

  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    const res = await fetch(VERCEL_BACKEND_URL + '/hr', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'tambahKaryawan', token: tokenHR(), nama, role, konfirmasiRiwayat: konfirmasiRiwayat === true })
    });
    const data = await res.json();

    if (data.result !== 'success') {
      if (data.code === 'UNAUTHORIZED' || data.message === 'Unauthorized') {
        hrHandleUnauthorized(statusBox);
        return;
      }
      if (data.code === 'RIWAYAT_ADA') {
        const lanjut = confirm(
          (data.message || 'Nama ini sudah punya riwayat lama.') + '\n\n' +
          'Lanjutkan HANYA kalau ini memang orang yang sama dengan pemilik riwayat itu. ' +
          'Kalau ini orang baru yang kebetulan namanya sama, batalkan lalu bedakan namanya (mis. tambah nama belakang).'
        );
        if (lanjut) return await hrTambahKaryawan(true); // await: biar finally di sini gak nyalain tombol duluan
        return;
      }
      statusBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Gagal menambah karyawan.') + '</div>';
      return;
    }

    namaEl.value = '';
    roleEl.value = '';
    // Sama kayak hapus: daftar nama, leaderboard, rekap turunan sheet KARYAWAN.
    daftarNamaCache = null;
    leaderboardCache = null;
    leaderboardCacheTime = 0;
    hrRekapCache = [];
    hrTodayCache = [];

    await hrLoadKaryawanList();
    statusBox.innerHTML = '<div class="status-box status-ok">✅ ' + escapeHtml(data.message || 'Karyawan ditambahkan.') + '</div>';
  } catch (e) {
    statusBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Tambah';
  }
}

// Hapus karyawan = cuma baris di sheet KARYAWAN. DATABASE/SKOR/GAJI gak
// disentuh server, jadi riwayatnya tetap ada. Validasi beneran (token HR,
// bukan diri sendiri, bukan hr terakhir, nama cocok) ada di server.
async function hrHapusKaryawan(nama, btnEl) {
  const konfirmasi = confirm(
    'Hapus karyawan "' + nama + '"?\n\n' +
    '• ' + nama + ' tidak akan bisa login lagi.\n' +
    '• Riwayat absensi dan gaji-nya TETAP tersimpan (tidak ikut terhapus).\n' +
    '• Kalau nanti nama yang sama ditambahkan lagi (huruf besar/kecil tidak berpengaruh), riwayat lamanya akan nyambung lagi.'
  );
  if (!konfirmasi) return;

  const errBox = document.getElementById('hrKrErrorBox');
  errBox.innerHTML = '';
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Menghapus...'; }

  try {
    const res = await fetch(VERCEL_BACKEND_URL + '/hr', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'hapusKaryawan', token: tokenHR(), nama })
    });
    const data = await res.json();

    if (data.result !== 'success') {
      if (data.code === 'UNAUTHORIZED' || data.message === 'Unauthorized') {
        hrHandleUnauthorized(errBox);
      } else {
        errBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Gagal menghapus karyawan.') + '</div>';
      }
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = 'Hapus'; }
      return;
    }

    // Daftar nama (login & Mode HR), leaderboard, dan rekap HR semuanya
    // turunan sheet KARYAWAN — buang cache-nya biar gak nampilin orang ini lagi.
    daftarNamaCache = null;
    leaderboardCache = null;
    leaderboardCacheTime = 0;
    hrRekapCache = [];
    hrTodayCache = [];

    await hrLoadKaryawanList();
    document.getElementById('hrKrErrorBox').innerHTML =
      '<div class="status-box status-ok">✅ ' + escapeHtml(data.message || 'Karyawan dihapus.') + '</div>';
  } catch (e) {
    errBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = 'Hapus'; }
  }
}

function hrRenderDetailRiwayat(absensi, month, year) {
  const container = document.getElementById('hrDetailRiwayat');
  hrDetailRowsFlat = [];
  if (!absensi.length) {
    container.innerHTML = '<div class="card"><div class="riwayat-empty">Tidak ada absensi pada periode ini.</div></div>';
    return;
  }

  const byDate = new Map();
  absensi.forEach(row => {
    if (!byDate.has(row.tanggal)) byDate.set(row.tanggal, []);
    byDate.get(row.tanggal).push(row);
  });

  const sortedDates = [...byDate.keys()].sort((a, b) => b - a);

  container.innerHTML = sortedDates.map(tgl => {
    const itemsForDay = byDate.get(tgl);
    const items = itemsForDay.slice().sort((a, b) => {
      if (a.jam !== b.jam) return a.jam - b.jam;
      return a.menit - b.menit;
    });
    const dayName = HR_DAY_NAMES[new Date(year, month - 1, tgl).getDay()];

    // Cek: dinas lapangan tanpa absen masuk di hari itu
    const hasMasuk = itemsForDay.some(r => r.jenisAbsen === 'Absen Masuk');
    const hasDinas = itemsForDay.some(r => r.jenisAbsen === 'Dinas Lapangan dari Rumah');
    const dinasBadge = (hasDinas && !hasMasuk)
      ? '<span class="riwayat-dinas-badge">Dinas Lapangan (tanpa Absen Masuk)</span>' : '';

    // Skor hari itu — pakai fungsi yang sama kayak Leaderboard, biar angkanya
    // konsisten. Satu skor per hari (bukan per baris), karena kalau ada
    // beberapa jenis absen di hari yang sama, cuma yang prioritas tertinggi
    // yang dipakai (lihat computeDailyScore).
    const skorHari = computeDailyScore(itemsForDay);
    const kelasPoin = skorHari >= 100 ? 'poin-bagus' : skorHari >= 50 ? 'poin-sedang' : 'poin-kurang';
    const poinBadge = `<span class="riwayat-poin-badge ${kelasPoin}">${skorHari} poin</span>`;

    const sep = pisahIjinCatatan(items);
    const adaIjinRumah = items.some(r => r.jenisAbsen === 'Ijin dari Rumah');
    const itemsHtml = sep.items.map(row => {
      const icon = JENIS_ICON[row.jenisAbsen] || '📌';
      const jam = String(row.jam).padStart(2, '0') + ':' + String(row.menit).padStart(2, '0');
      const lambatTag = (row.jenisAbsen === 'Absen Masuk' && isLambat(row.jam, row.menit) && !adaIjinRumah)
        ? '<span class="riwayat-lambat">Terlambat</span>' : '';
      const ketHtml = row.keterangan ? '<div class="riwayat-ket">' + escapeHtml(ketUntukHR(row.keterangan)) + '</div>' : '';

      // Simpan row lengkap (termasuk lokasi/foto/QR) ke array global, dipakai saat modal dibuka
      hrDetailRowsFlat.push(row);
      const idx = hrDetailRowsFlat.length - 1;
      const hasDetail = row.fotoSelfie || row.latitude || row.statusQr || row.screenshotBukti;
      const hintHtml = hasDetail ? '<div class="riwayat-item-hint">Ketuk untuk lihat foto & lokasi ›</div>' : '';

      return `<div class="riwayat-item clickable" onclick="hrOpenAbsenDetail(${idx})">
        <div class="riwayat-icon">${icon}</div>
        <div class="riwayat-info">
          <div class="riwayat-jenis">${escapeHtml(row.jenisAbsen)}${lambatTag}</div>
          <div class="riwayat-meta">${jam}</div>
          ${ketHtml}
          ${hintHtml}
        </div>
      </div>`;
    }).join('');

    // Ijin = catatan; tetap bisa diketuk kalau ijin itu punya foto/lokasi
    const catatanHtml = sep.catatan.map(cat => {
      hrDetailRowsFlat.push(cat.row);
      const ci = hrDetailRowsFlat.length - 1;
      const bisaDibuka = cat.row.fotoSelfie || cat.row.latitude || cat.row.statusQr || cat.row.screenshotBukti;
      return bisaDibuka
        ? `<div class="riwayat-note clickable" onclick="hrOpenAbsenDetail(${ci})">📝 ${escapeHtml(cat.teks)} ›</div>`
        : `<div class="riwayat-note">📝 ${escapeHtml(cat.teks)}</div>`;
    }).join('');

    return `<div class="riwayat-day-card">
      <div class="riwayat-day-title hr-dt-title">${dayName}, Tgl ${tgl} ${dinasBadge}${poinBadge}</div>
      ${itemsHtml}
      ${catatanHtml}
    </div>`;
  }).join('');
}

// ===== LAPORAN WA =====
function hrGreetingNow() {
  const h = new Date().getHours();
  if (h < 11) return 'Pagi';
  if (h < 15) return 'Siang';
  return 'Sore';
}

// Cache template di sesi ini biar gak fetch ulang tiap buka Laporan WA —
// di-reset (null) begitu HR nyimpen template baru dari halaman edit.
let hrLaporanTemplateCache = null;

async function hrAmbilLaporanTemplate() {
  if (hrLaporanTemplateCache) return hrLaporanTemplateCache;
  try {
    const url = VERCEL_BACKEND_URL + '/hr?action=getLaporanTemplate&token=' + encodeURIComponent(tokenHR());
    const res = await fetch(url, { redirect: 'follow' });
    const data = await res.json();
    if (data.result === 'success') {
      hrLaporanTemplateCache = data.template;
      return data.template;
    }
  } catch (e) { /* fallback ke default kalau gagal fetch */ }
  return null; // null -> pemanggil pakai fallback default-nya sendiri
}

async function hrBuildLaporanText() {
  const now = new Date();
  const tanggalLabel = now.getDate() + ' ' + HR_BULAN_NAMES[now.getMonth()] + ' ' + now.getFullYear();

  const tidakMasuk = [];
  const terlambat = [];
  const dinas = [];
  const ijin = [];

  (hrTodayCache || []).forEach(emp => {
    const absensi = emp.absensi || [];
    const hasMasuk = absensi.some(a => a.jenisAbsen === 'Absen Masuk');
    const hasDinas = absensi.some(a => a.jenisAbsen === 'Dinas Lapangan dari Rumah');
    const hasSakit = absensi.some(a => a.jenisAbsen === 'Sakit');
    const hasIjinRumah = absensi.some(a => a.jenisAbsen === 'Ijin dari Rumah');
    const hasIjinKantor = absensi.some(a => a.jenisAbsen === 'Ijin dari Kantor');
    const masukRow = absensi.find(a => a.jenisAbsen === 'Absen Masuk');

    // 1. Tidak masuk kerja: sakit, atau sama sekali tidak ada absen (masuk/dinas/ijin)
    if (hasSakit) {
      tidakMasuk.push(emp.nama + ' - Sakit');
    } else if (!hasMasuk && !hasDinas && !hasIjinRumah && !hasIjinKantor) {
      tidakMasuk.push(emp.nama);
    }

    // 2. Datang terlambat: dilihat dari jam record "Absen Masuk".
    //    Tapi kalau sebelumnya dia sudah "Ijin dari Rumah", masuk telat TIDAK
    //    dihitung terlambat (sudah dianggap masuk kategori Ijin Per jam).
    if (masukRow && isLambat(masukRow.jam, masukRow.menit) && !hasIjinRumah) {
      terlambat.push(emp.nama);
    }

    // 3. Dinas luar / WFH
    if (hasDinas) dinas.push(emp.nama);

    // 5. Ijin per jam: HANYA untuk jenis absen "Ijin dari Rumah".
    //    "Ijin dari Kantor" tidak pernah masuk kategori ini.
    if (hasIjinRumah) ijin.push(emp.nama);
  });

  const fmt = (arr) => arr.map(n => '- ' + n).join('\n');

  // Template default (dipakai kalau belum pernah di-custom / gagal fetch)
  // sengaja SAMA PERSIS format-nya kayak versi hardcode sebelumnya, biar
  // gak ada yang berubah buat HR yang belum pernah sentuh halaman edit.
  const templateDefault =
    'Selamat {{GREETING}},\n' +
    'Berikut report absensi tanggal {{TANGGAL}}:\n' +
    '1. Tidak masuk kerja ({{TIDAK_MASUK_COUNT}} orang)\n' +
    '{{TIDAK_MASUK_LIST}}\n' +
    '2. Datang terlambat ({{TERLAMBAT_COUNT}} orang)\n' +
    '{{TERLAMBAT_LIST}}\n' +
    '3. Dinas luar / WFH ({{DINAS_COUNT}} orang)\n' +
    '{{DINAS_LIST}}\n' +
    '4. Libur ganti hari Minggu (0 orang)\n' +
    '[isi manual jika ada]\n' +
    '5. Ijin Per jam ({{IJIN_COUNT}} orang)\n' +
    '{{IJIN_LIST}}';

  const template = (await hrAmbilLaporanTemplate()) || templateDefault;

  const nilai = {
    '{{GREETING}}': hrGreetingNow(),
    '{{TANGGAL}}': tanggalLabel,
    '{{TIDAK_MASUK_COUNT}}': String(tidakMasuk.length),
    '{{TIDAK_MASUK_LIST}}': fmt(tidakMasuk),
    '{{TERLAMBAT_COUNT}}': String(terlambat.length),
    '{{TERLAMBAT_LIST}}': fmt(terlambat),
    '{{DINAS_COUNT}}': String(dinas.length),
    '{{DINAS_LIST}}': fmt(dinas),
    '{{IJIN_COUNT}}': String(ijin.length),
    '{{IJIN_LIST}}': fmt(ijin)
  };

  let text = template;
  Object.keys(nilai).forEach(placeholder => {
    text = text.split(placeholder).join(nilai[placeholder]);
  });

  // Di template default, TIDAK ADA baris yang sengaja kosong — semua baris
  // isinya teks atau placeholder. Jadi kalau ada baris yang habis substitusi
  // jadi kosong (list kategori 0 orang), itu artefak, bukan spasi yang
  // disengaja — dibuang biar hasilnya identik sama versi lama (yang emang
  // gak nulis baris apa pun kalau daftarnya kosong).
  return text.split('\n').filter(line => line.trim() !== '').join('\n').trim();
}

async function hrOpenLaporanWA() {
  const text = await hrBuildLaporanText();
  document.getElementById('hrLaporanText').value = text;
  document.getElementById('hrCopyToast').textContent = '';
  hrGoPage('report');
}

function hrBackToHomeFromReport() { hrGoPage('home'); }

// ===== EDIT TEMPLATE LAPORAN WA =====
function hrGoToEditTemplate() {
  hrGoPage('template');
  hrLoadTemplateEditor();
}

async function hrLoadTemplateEditor() {
  const loading = document.getElementById('hrTemplateLoadingBox');
  const errBox = document.getElementById('hrTemplateErrorBox');
  const textarea = document.getElementById('hrTemplateText');
  const actions = document.getElementById('hrTemplateActions');
  loading.style.display = 'block';
  errBox.innerHTML = '';
  textarea.style.display = 'none';
  actions.style.display = 'none';
  document.getElementById('hrTemplateStatus').textContent = '';

  try {
    const url = VERCEL_BACKEND_URL + '/hr?action=getLaporanTemplate&token=' + encodeURIComponent(tokenHR());
    const res = await fetch(url, { redirect: 'follow' });
    const data = await res.json();
    loading.style.display = 'none';

    if (data.result !== 'success') {
      if (data.code === 'UNAUTHORIZED' || data.message === 'Unauthorized') {
        errBox.innerHTML = '<div class="status-box status-fail">⚠️ Sesi HR habis, masuk Mode HR lagi.</div>';
      } else {
        errBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Gagal memuat template.') + '</div>';
      }
      return;
    }

    hrTemplateDefaultCache = data.templateDefault;
    textarea.value = data.template;
    textarea.style.display = 'block';
    actions.style.display = 'flex';
  } catch (e) {
    loading.style.display = 'none';
    errBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
  }
}

let hrTemplateDefaultCache = null;

function hrKembalikanTemplateDefault() {
  if (!hrTemplateDefaultCache) return;
  if (!confirm('Isi kotak teks dengan template default? Perubahan ini belum tersimpan sampai kamu klik "Simpan".')) return;
  document.getElementById('hrTemplateText').value = hrTemplateDefaultCache;
}

async function hrSimpanTemplate() {
  const template = document.getElementById('hrTemplateText').value;
  const statusBox = document.getElementById('hrTemplateStatus');

  if (!template.trim()) {
    statusBox.innerHTML = '<div class="status-box status-fail">⚠️ Template gak boleh kosong.</div>';
    return;
  }

  statusBox.innerHTML = '<span class="spinner-inline"></span>Menyimpan...';

  try {
    const res = await fetch(VERCEL_BACKEND_URL + '/hr', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'simpanLaporanTemplate', token: tokenHR(), template })
    });
    const data = await res.json();

    if (data.result !== 'success') {
      statusBox.innerHTML = '<div class="status-box status-fail">⚠️ ' + escapeHtml(data.message || 'Gagal menyimpan.') + '</div>';
      return;
    }

    // Cache template di sesi Laporan WA sekarang basi, paksa fetch ulang
    // lain kali "Laporan ke WA" dibuka biar langsung kepake yang baru.
    hrLaporanTemplateCache = null;

    statusBox.innerHTML = '<div class="status-box status-ok">✅ Tersimpan</div>';
  } catch (e) {
    statusBox.innerHTML = '<div class="status-box status-fail">⚠️ Gagal koneksi ke server.</div>';
  }
}

function hrSalinLaporan() {
  const ta = document.getElementById('hrLaporanText');
  ta.focus();
  ta.select();
  ta.setSelectionRange(0, 99999);
  const toast = document.getElementById('hrCopyToast');
  navigator.clipboard.writeText(ta.value).then(() => {
    toast.textContent = '✓ Teks tersalin';
  }).catch(() => {
    try {
      document.execCommand('copy');
      toast.textContent = '✓ Teks tersalin';
    } catch (e) {
      toast.textContent = 'Gagal menyalin, silakan copy manual';
    }
  });
}

function hrKirimKeWA() {
  const text = document.getElementById('hrLaporanText').value;
  const url = 'https://wa.me/?text=' + encodeURIComponent(text);
  window.open(url, '_blank');
}

// ===== MODAL DETAIL ABSEN (foto, lokasi, status QR) =====

// Ubah link "Google Drive file" (dari file.getUrl()) jadi link gambar yang bisa
// langsung dipakai di tag <img>. Syarat: file di folder harus di-share "Anyone with the link".
function hrDriveThumbUrl(driveUrl) {
  if (!driveUrl) return '';
  const match = driveUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (!match) return driveUrl;
  return 'https://drive.google.com/thumbnail?id=' + match[1] + '&sz=w1000';
}

function hrRenderFotoBox(url, emptyText) {
  if (!url) {
    return '<div class="hr-modal-photo-empty">' + emptyText + '</div>';
  }
  const thumb = hrDriveThumbUrl(url);
  return '<img class="hr-modal-photo" src="' + thumb + '" alt="Foto absen" '
    + 'onerror="this.outerHTML=\'<div class=&quot;hr-modal-photo-empty&quot;>Foto belum bisa ditampilkan langsung. Buka manual lewat link di bawah.</div>\'">'
    + '<a class="hr-modal-link" href="' + escapeHtml(url) + '" target="_blank" rel="noopener">Buka foto asli di Google Drive ↗</a>';
}

function hrOpenAbsenDetail(idx) {
  const row = hrDetailRowsFlat[idx];
  if (!row) return;

  const jam = String(row.jam).padStart(2, '0') + ':' + String(row.menit).padStart(2, '0');
  document.getElementById('hrAmTitle').textContent = row.jenisAbsen + ' • ' + jam;

  // Foto selfie (atau screenshot kalau jenisnya Sakit dan tidak ada foto selfie)
  const isSakitRow = row.jenisAbsen === 'Sakit';
  document.getElementById('hrAmFotoBox').innerHTML = hrRenderFotoBox(
    row.fotoSelfie,
    isSakitRow ? 'Tidak ada selfie (absen Sakit).' : 'Tidak ada foto untuk absen ini.'
  );

  // Lokasi GPS
  const lokasiBox = document.getElementById('hrAmLokasiBox');
  if (row.latitude != null && row.longitude != null && row.latitude !== '' && row.longitude !== '') {
    const mapsUrl = 'https://www.google.com/maps?q=' + row.latitude + ',' + row.longitude;
    const embedUrl = 'https://maps.google.com/maps?q=' + row.latitude + ',' + row.longitude + '&z=16&output=embed';
    lokasiBox.innerHTML = `
      <iframe class="hr-modal-map" src="${embedUrl}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
      <div class="hr-modal-row"><div class="k">Latitude</div><div class="v">${escapeHtml(String(row.latitude))}</div></div>
      <div class="hr-modal-row"><div class="k">Longitude</div><div class="v">${escapeHtml(String(row.longitude))}</div></div>
      <a class="hr-modal-link" href="${mapsUrl}" target="_blank" rel="noopener">Buka lokasi di Google Maps ↗</a>`;
  } else {
    lokasiBox.innerHTML = '<div class="hr-modal-photo-empty">Lokasi tidak tercatat untuk absen ini.</div>';
  }

  // Lokasi QR Code
  const qrBox = document.getElementById('hrAmQrBox');
  if (row.statusQr || row.hasilQr) {
    const isValid = row.statusQr === 'VALID';
    qrBox.innerHTML = `
      <div class="hr-modal-row">
        <div class="k">Lokasi Scan</div>
        <div class="v">${escapeHtml(row.hasilQr || '-')}</div>
      </div>
      <div class="hr-modal-row">
        <div class="k">Validitas</div>
        <div class="v ${isValid ? 'hr-qr-valid' : 'hr-qr-invalid'}">${escapeHtml(row.statusQr || '-')}</div>
      </div>`;
  } else {
    qrBox.innerHTML = '<div class="hr-modal-photo-empty">Absen ini tidak menggunakan QR code.</div>';
  }

  // Screenshot bukti sakit
  const ssSection = document.getElementById('hrAmScreenshotSection');
  if (row.screenshotBukti) {
    ssSection.style.display = 'block';
    document.getElementById('hrAmScreenshotBox').innerHTML = hrRenderFotoBox(row.screenshotBukti, 'Tidak ada screenshot.');
  } else {
    ssSection.style.display = 'none';
  }

  // Keterangan
  const ketSection = document.getElementById('hrAmKeteranganSection');
  if (row.keterangan) {
    ketSection.style.display = 'block';
    document.getElementById('hrAmKeteranganBox').textContent = ketUntukHR(row.keterangan);
  } else {
    ketSection.style.display = 'none';
  }

  document.getElementById('hrAbsenModalBackdrop').classList.add('active');
}

function hrCloseAbsenDetail() {
  document.getElementById('hrAbsenModalBackdrop').classList.remove('active');
}

// Daftarkan service worker biar app ini bisa di-"Install" ke home screen (PWA)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((err) => console.error('SW gagal register:', err));
  });
}

// ===== LAYAR PEMBUKA (logo Shoe Police + strip polisi) =====
// Sekali per sesi buka app. Cuma hiasan: nggak nahan klik, dan hilang sendiri.
(function () {
  const sp = document.getElementById('splash');
  if (!sp) return;
  let sudah = false;
  try { sudah = sessionStorage.getItem('splash_done') === '1'; sessionStorage.setItem('splash_done', '1'); } catch (e) {}
  if (sudah) { sp.remove(); return; }
  const kurangGerak = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tutup = () => sp.remove();
  setTimeout(() => {
    if (kurangGerak || !sp.animate) return tutup();
    sp.animate({ clipPath: ['circle(120% at 50% 50%)', 'circle(0% at 50% 50%)'] }, { duration: 480, easing: 'cubic-bezier(.6,0,.8,.4)', fill: 'forwards' }).finished.then(tutup, tutup);
  }, kurangGerak ? 700 : 1500);
})();
