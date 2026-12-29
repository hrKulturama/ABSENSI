/* Avatar karakter kartun. Tiap karyawan dapat 1 dari 60 karakter (dihitung dari namanya,
   jadi sama di semua HP tanpa perlu data dari server). Ekspresi ikut status absen.
   Kalau karakter-data.js belum ke-load / gagal, semua fungsi balik ke inisial nama. */
(function () {
  var D = window.KARAKTER_DATA, uid = 0;
  var MOOD = { biasa: [], tidur: ['calm', 'small'], senang: ['happy', 'grin'], kaget: ['big', 'small'], sakit: ['calm', 'small'], sip: ['wink', 'open'] };
  // Warna latar tile per status (sama dengan prototipe "Absensi Karakter").
  var WARNA = { belum: '#fff1d0', tepat: '#8fd694', telat: '#ff8a5c', ijin: '#b9a5f2', sakit: '#7cc6fe', dinas: '#4fb8a8', pulang: '#f7a8c4', netral: '#ffc845' };
  var NETRAL_BG = ['#ffc845', '#8fd694', '#7cc6fe', '#f7a8c4', '#b9a5f2', '#ff8a5c', '#4fb8a8', '#fff1d0'];

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  // FNV-1a: sebaran lebih rata daripada hash sederhana, hasilnya stabil per nama.
  function hash(s) {
    var h = 2166136261; s = String(s).trim().toLowerCase();
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function index(nama) { return D ? hash(nama) % D.C.length : 0; }

  function face(i, mood, crop) {
    var c = D.C[i], F = D.F, mm = MOOD[mood] || MOOD.biasa, e = mm[0], m = mm[1], k = 'k' + (++uid) + '_';
    var ey = '<g class="ey">' + F.eyes[e || c.e][c.l] + '</g>' + (c.g ? F.gl : '');
    var mo = m ? F.mouth[m] : (c.m ? F.mouth[c.m] : '');
    if (c.bd === 'stache' || (/full|long/.test(c.bd) && !/open|grin/.test(m || c.m))) mo = '';
    var x = '';
    if (mood === 'tidur') x = '<g font-family="Baloo 2,sans-serif" font-weight="800" fill="#1d1519"><text class="z" x="24" y="116" font-size="28">z</text><text class="z" x="8" y="88" font-size="36">Z</text></g>';
    if (mood === 'sakit') x = '<g class="term"><g transform="rotate(24 96 188)"><rect x="50" y="183" width="54" height="11" rx="5.5" fill="#fff" stroke="#1d1519" stroke-width="3"/><circle cx="53" cy="188.5" r="7" fill="#e23b2e" stroke="#1d1519" stroke-width="3"/><path d="M60 188.5h22" stroke="#e23b2e" stroke-width="4"/></g></g>';
    if (mood === 'kaget' && !crop) x = '<path class="drop" d="M214 84c9 13 13 19 13 26a13 13 0 01-26 0c0-7 4-13 13-26z" fill="#7cc6fe" stroke="#1d1519" stroke-width="3.5"/>';
    return '<svg class="kf' + (crop ? '' : ' kb') + ' live m-' + mood + '" viewBox="' + (crop ? '0 0 240 250' : '0 0 240 300') + '" aria-hidden="true">' +
      (c.a + ey + c.b + mo + c.c).replace(/(id="|url\(#)c(\d)/g, '$1' + k + '$2') + x + '</svg>';
  }

  // Tile bulat-kotak berisi karakter. px = lebar; warna = latar (opsional); mood = ekspresi.
  function tile(nama, mood, warna, px, cls) {
    nama = nama || '';
    var st = 'width:' + px + 'px;height:' + px + 'px';
    if (!D) return '<span class="kt kt-inisial ' + (cls || '') + '" style="' + st + '">' + esc(nama.charAt(0).toUpperCase() || '?') + '</span>';
    var bg = warna || NETRAL_BG[(hash(nama) >>> 8) % NETRAL_BG.length];
    return '<span class="kt ' + (cls || '') + '" style="' + st + ';background:' + bg + '">' + face(index(nama), mood || 'biasa', true) + '</span>';
  }

  // Dari hasil timStatus() / ringkasan hari ini -> mood + warna.
  function dariStatus(st) { return { mood: st.mood || 'biasa', warna: WARNA[st.kode] || WARNA.netral }; }

  // Karakter utuh (badan sampai kepala), dipakai di hero Home/Profil & podium.
  function besar(nama, mood) { return D ? face(index(nama), mood || 'biasa', false) : ''; }
  function namaKarakter(nama) { return D ? D.C[index(nama)].n : ''; }

  window.Karakter = { besar: besar, nama: namaKarakter, tile: tile, index: index, warna: WARNA, siap: function () { return !!D; }, dariStatus: dariStatus };
})();
