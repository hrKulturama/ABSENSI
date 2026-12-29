/* Avatar karakter kartun. Ada 60 karakter asli + varian cowok/cewe-nya (nomor 60 dst, dirakit karakter-gender.js).
   Tiap karyawan dapat 1 karakter: pilihannya sendiri (disimpan di server, lewat getKarakter/setKarakter) atau,
   kalau belum memilih, dihitung dari namanya di antara 60 karakter ASLI saja (sama di semua HP, dan tidak bergeser
   walau varian ditambah). Ekspresi ikut status absen.
   Kalau karakter-data.js belum ke-load / gagal, semua fungsi balik ke inisial nama. */
(function () {
  var D = window.KARAKTER_DATA, uid = 0;
  var MOOD = { biasa: [], tidur: ['calm', 'small'], senang: ['happy', 'grin'], kaget: ['big', 'small'], sakit: ['calm', 'small'], sip: ['wink', 'open'], bingung: ['big', 'small'] };
  // Warna latar tile per status (sama dengan prototipe "Absensi Karakter").
  var WARNA = { belum: '#fff1d0', tepat: '#8fd694', telat: '#ff8a5c', ijin: '#b9a5f2', sakit: '#7cc6fe', dinas: '#4fb8a8', pulang: '#f7a8c4', netral: '#ffc131' };
  var NETRAL_BG = ['#ffc131', '#8fd694', '#7cc6fe', '#f7a8c4', '#b9a5f2', '#ff8a5c', '#4fb8a8', '#fff1d0'];

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  // FNV-1a: sebaran lebih rata daripada hash sederhana, hasilnya stabil per nama.
  function hash(s) {
    var h = 2166136261; s = String(s).trim().toLowerCase();
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // Pilihan karakter dari server: { "nama huruf kecil": nomor }. Yang belum memilih jatuh ke hash nama.
  var PILIH = {};
  function kunci(nama) { return String(nama || '').trim().toLowerCase(); }
  function setPilihan(map) {
    PILIH = {};
    if (map && typeof map === 'object' && !Array.isArray(map)) {
      for (var n in map) { var v = map[n]; if (typeof v === 'number' && v >= 0 && v === Math.floor(v)) PILIH[kunci(n)] = v; }
    }
  }
  function pilihan() { var o = {}; for (var n in PILIH) o[n] = PILIH[n]; return o; }
  function index(nama) {
    if (!D) return 0;
    var p = PILIH[kunci(nama)];
    return (p != null && p < D.C.length) ? p : hash(nama) % (D.A || D.C.length);
  }
  // Siapa (selain 'kecuali') yang sudah memilih karakter nomor i. Balik nama (huruf kapital di awal) atau ''.
  function pemilik(i, kecuali) {
    for (var n in PILIH) if (PILIH[n] === i && n !== kunci(kecuali)) return n.replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); });
    return '';
  }

  function face(i, mood, crop) {
    var c = D.C[i], F = D.F, mm = MOOD[mood] || MOOD.biasa, e = mm[0], m = mm[1], k = 'k' + (++uid) + '_';
    var ey = '<g class="ey">' + F.eyes[e || c.e][c.l] + '</g>' + (c.g ? F.gl : '');
    var mo = m ? F.mouth[m] : (c.m ? F.mouth[c.m] : '');
    if (c.bd === 'stache' || (/full|long/.test(c.bd) && !/open|grin/.test(m || c.m))) mo = '';
    var x = '';
    if (mood === 'tidur') x = '<g font-family="Baloo 2,sans-serif" font-weight="800" fill="#1c2d28"><text class="z" x="24" y="116" font-size="28">z</text><text class="z" x="8" y="88" font-size="36">Z</text></g>';
    if (mood === 'sakit') x = '<g class="term"><g transform="rotate(24 96 188)"><rect x="50" y="183" width="54" height="11" rx="5.5" fill="#fff" stroke="#1c2d28" stroke-width="3"/><circle cx="53" cy="188.5" r="7" fill="#e23b2e" stroke="#1c2d28" stroke-width="3"/><path d="M60 188.5h22" stroke="#e23b2e" stroke-width="4"/></g></g>';
    if (mood === 'bingung') x = '<g font-family="Baloo 2,sans-serif" font-weight="800" fill="#1c2d28"><text class="q" x="22" y="150" font-size="46">?</text></g>';
    if (mood === 'kaget' && !crop) x = '<path class="drop" d="M214 84c9 13 13 19 13 26a13 13 0 01-26 0c0-7 4-13 13-26z" fill="#7cc6fe" stroke="#1c2d28" stroke-width="3.5"/>';
    return '<svg class="kf' + (crop ? '' : ' kb') + ' live m-' + mood + '" viewBox="' + (crop ? '0 0 240 250' : '0 0 240 300') + '" aria-hidden="true">' +
      (c.a + ey + c.b + mo + c.c).replace(/(id="|url\(#)c(\d)/g, '$1' + k + '$2') + x + '</svg>';
  }


  // Versi kecil (tile di daftar/grid): di-zoom ke muka, mata & mulut digedein, detail halus dibuang
  // supaya tetap kebaca di ukuran 40-60px. Karakter besar & layar pilih karakter tetap pakai face().
  var RINGKAS = [];
  function buang(h) {
    return h.replace(/<path d="M[-\d. ]+L[-\d. ]+L[-\d. ]+L[-\d. ]+Z" fill="[^"]*" stroke="none"\/>/g, '')
      .replace(/<circle [^>]*r="([\d.]+)"[^>]*stroke-width="[02]"\/>/g, function (m, q) { return +q <= 4.5 ? '' : m; });
  }
  function zoom(x, y, z, h) { return h ? '<g transform="translate(' + x + ' ' + y + ') scale(' + z + ') translate(' + (-x) + ' ' + (-y) + ')">' + h + '</g>' : ''; }
  function mini(i, mood) {
    var c = D.C[i], F = D.F, mm = MOOD[mood] || MOOD.biasa, e = mm[0], m = mm[1], k = 'k' + (++uid) + '_';
    var p = RINGKAS[i] || (RINGKAS[i] = [buang(c.a), buang(c.b), buang(c.c)]);
    var mo = m ? F.mouth[m] : (c.m ? F.mouth[c.m] : '');
    if (c.bd === 'stache' || (/full|long/.test(c.bd) && !/open|grin/.test(m || c.m))) mo = '';
    var ey = zoom(104, 138, 1.32, F.eyes[e || c.e][c.l] + (c.g ? F.gl : ''));
    return '<svg class="kf" viewBox="22 48 196 196" aria-hidden="true">' +
      (p[0] + ey + p[1] + zoom(104, 173, 1.32, mo) + p[2]).replace(/(id="|url\(#)c(\d)/g, '$1' + k + '$2') + '</svg>';
  }

  // Tile bulat-kotak berisi karakter. px = lebar; warna = latar (opsional); mood = ekspresi.
  function tile(nama, mood, warna, px, cls) {
    nama = nama || '';
    var st = 'width:' + px + 'px;height:' + px + 'px';
    if (!D) return '<span class="kt kt-inisial ' + (cls || '') + '" style="' + st + '">' + esc(nama.charAt(0).toUpperCase() || '?') + '</span>';
    var bg = warna || NETRAL_BG[(hash(nama) >>> 8) % NETRAL_BG.length];
    return '<span class="kt ' + (cls || '') + '" style="' + st + ';background:' + bg + '">' + mini(index(nama), mood || 'biasa') + '</span>';
  }

  // Versi per nomor karakter (dipakai layar "Pilih karakter").
  function tileIdx(i, mood, warna, px, cls) {
    if (!D) return '';
    var st = 'width:' + px + 'px;height:' + px + 'px';
    return '<span class="kt ' + (cls || '') + '" style="' + st + ';background:' + (warna || NETRAL_BG[i % NETRAL_BG.length]) + '">' + face(i, mood || 'biasa', true) + '</span>';
  }
  function besarIdx(i, mood) { return D ? face(i, mood || 'biasa', false) : ''; }
  function namaIdx(i) { return D && D.C[i] ? D.C[i].n : ''; }
  function jumlah() { return D ? D.C.length : 0; }
  // 'L' (cowok) atau 'P' (cewek); lawan(i) = nomor versi lawan jenisnya (atau null).
  function gender(i) { return D && D.gender ? (D.gender[i] || (D.C[i] && D.C[i].l ? 'P' : 'L')) : (D && D.C[i] && D.C[i].l ? 'P' : 'L'); }
  function lawan(i) { return D && D.lawan && D.lawan[i] != null ? D.lawan[i] : null; }

  // Dari hasil timStatus() / ringkasan hari ini -> mood + warna.
  function dariStatus(st) { return { mood: st.mood || 'biasa', warna: WARNA[st.kode] || WARNA.netral }; }

  // Karakter utuh (badan sampai kepala), dipakai di hero Home/Profil & podium.
  function besar(nama, mood) { return D ? face(index(nama), mood || 'biasa', false) : ''; }
  function namaKarakter(nama) { return D ? D.C[index(nama)].n : ''; }

  window.Karakter = { setPilihan: setPilihan, pilihan: pilihan, pemilik: pemilik, tileIdx: tileIdx, besarIdx: besarIdx, namaIdx: namaIdx, jumlah: jumlah, gender: gender, lawan: lawan, besar: besar, nama: namaKarakter, tile: tile, index: index, warna: WARNA, siap: function () { return !!D; }, dariStatus: dariStatus };
})();
