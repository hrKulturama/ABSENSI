/* Varian cowo/cewe untuk karakter yang sudah ada. Dimuat setelah karakter-data.js.
   Tiap karakter asli (nomor 0-59) dibuatkan lawan jenisnya, ditambahkan di belakang daftar (nomor 60 dst).
   Nomor 0-59 TIDAK berubah, jadi pilihan karakter yang sudah tersimpan di server tetap aman.
   Pasangan yang sudah ada dari awal (Jawa dan Putri Jawa, Bali dan Penari Bali) tidak dibuat dobel.
   Varian dirakit dari bagian-bagian karakter aslinya (lapisan a = belakang, b = alis, c = depan),
   jadi gaya gambarnya sama persis. */
(function () {
  var D = window.KARAKTER_DATA;
  if (!D || D.A) return;
  var C = D.C;
  D.A = C.length;                      // jumlah karakter asli
  var GELAP = '#1d1519';

  // Cewek menurut gambarnya (bukan cuma flag mata). 53 (Diné) berambut panjang dan berkalung manik.
  function cewek(i) { return !!C[i].l || i === 53; }
  // Sudah punya pasangan di daftar asli.
  var SUDAH = { 1: 1, 2: 1, 3: 1, 4: 1 };

  var KUPING_DALAM = /(<path d="M180 132 Q188 132 185 144"[^>]*\/>)/;                 // garis dalam telinga
  var ANTING = /<circle cx="186" cy="161" r="[\d.]+"[^>]*\/>/g;
  var JENGGOT = /<path d="M(103 163|94 184|72 172|64 156)[^"]*"[^>]*\/>|<circle [^>]*r="1\.3"[^>]*\/>/g;

  function warnaJenggot(a) {
    var m = /<path d="M(?:103 163|94 184|72 172|64 156)[^"]*"[^>]*?fill="(#[0-9a-fA-F]+)"/.exec(a) || /<circle [^>]*r="1\.3"[^>]*?fill="(#[0-9a-fA-F]+)"/.exec(a);
    return m ? m[1] : null;
  }
  function tebalAlis(b, f) { return b.replace(/stroke-width="([\d.]+)"/g, function (_, w) { return 'stroke-width="' + f(parseFloat(w)) + '"'; }); }
  function sisip(a, h) { return a.replace(/^(<g[^>]*>)/, '$1' + h); }

  // ---------- bagian cewek ----------
  function rambutPanjang(w) { return '<path d="M66 110 C54 40 196 36 196 116 C196 170 210 200 202 246 L72 246 C62 200 70 160 66 110Z" fill="' + w + '" stroke="' + GELAP + '" stroke-width="4"/>'; }
  function bunga(w) {
    var s = '', k, a;
    for (k = 0; k < 5; k++) { a = k * 72 * Math.PI / 180; s += '<circle cx="' + (172 + 8.5 * Math.sin(a)).toFixed(1) + '" cy="' + (100 - 8.5 * Math.cos(a)).toFixed(1) + '" r="6.2" fill="' + w + '" stroke="' + GELAP + '" stroke-width="2.2"/>'; }
    return s + '<circle cx="172" cy="100" r="4" fill="#ffd23f" stroke="' + GELAP + '" stroke-width="2"/>';
  }
  var WARNA_BUNGA = ['#ff8fab', '#fff', '#ff6f91', '#ffb3c7'];
  // Warna rambut belakang kalau tidak bisa ditebak dari jenggot.
  var RAMBUT = { 0: '#7a4a2b', 26: '#4a4a52', 53: GELAP };

  function jadiCewek(i) {
    var c = C[i], a = c.a, w = warnaJenggot(a) || RAMBUT[i] || GELAP;
    a = a.replace(JENGGOT, '');
    a = sisip(a, rambutPanjang(w));
    a = a.replace(KUPING_DALAM, '$1<circle cx="186" cy="161" r="5" fill="#f5b921" stroke="' + GELAP + '" stroke-width="2.5"/>');
    return {
      n: c.n + ' (cewek)', r: c.r, e: c.e, l: 1, g: c.g, m: (c.bd || !c.m) ? 'lip' : c.m, bd: '',
      a: a, b: tebalAlis(c.b, function (x) { return Math.min(x, 3.4); }),
      c: c.c + bunga(WARNA_BUNGA[i % 4]), o: i
    };
  }

  // ---------- bagian cowok ----------
  var SISI = '<path d="M160 100 L181 100 L181 136 L168 136 Q166 118 160 100Z" fill="' + GELAP + '" stroke="' + GELAP + '" stroke-width="4"/>';
  function rambutPendek(w) { return '<path d="M58 112 C52 66 86 50 122 50 C164 50 190 74 182 114 Q176 94 160 90 Q140 100 120 92 Q96 100 76 92 Q62 98 58 112Z" fill="' + w + '" stroke="' + GELAP + '" stroke-width="4"/>'; }
  function ikat(w, t) {
    return '<path d="M58 112 C50 70 80 44 122 44 C166 44 190 72 182 112 Q120 90 58 112Z" fill="' + w + '" stroke="' + GELAP + '" stroke-width="4"/>' +
      '<path d="M59 100 Q120 86 181 100 L181 113 Q120 101 59 113Z" fill="' + t + '" stroke="' + GELAP + '" stroke-width="3.5"/>' +
      '<path d="M176 92 L212 68 L204 102 L218 120 L180 110Z" fill="' + w + '" stroke="' + GELAP + '" stroke-width="4"/>';
  }
  function doppi() {
    return '<path d="M64 110 L74 66 Q122 54 170 66 L180 110 Q122 96 64 110Z" fill="#1b1b22" stroke="' + GELAP + '" stroke-width="4"/>' +
      '<path d="M68 98 Q122 84 176 98" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="5 7" stroke-linecap="round"/>';
  }
  function kalpak() {
    return '<path d="M64 114 C58 80 74 34 122 30 C170 34 186 80 180 114 Q122 100 64 114Z" fill="#f3f0e8" stroke="' + GELAP + '" stroke-width="4"/>' +
      '<path d="M62 102 Q122 88 182 102 L181 116 Q122 102 63 116Z" fill="#1b1b22" stroke="' + GELAP + '" stroke-width="3.5"/>';
  }
  function fila(w) {
    return '<path d="M62 112 C56 70 100 42 150 54 C188 64 192 98 181 114 Q122 96 62 112Z" fill="' + w + '" stroke="' + GELAP + '" stroke-width="4"/>' +
      '<path d="M64 100 Q122 86 181 102 L181 114 Q122 98 62 114Z" fill="#7a1747" stroke="' + GELAP + '" stroke-width="3"/>';
  }
  function topiPipih(w) {
    return '<path d="M60 112 C56 78 88 60 124 60 C160 60 186 80 181 112 Q122 96 60 112Z" fill="' + w + '" stroke="' + GELAP + '" stroke-width="4"/>' +
      '<circle cx="122" cy="58" r="5" fill="' + w + '" stroke="' + GELAP + '" stroke-width="3"/>' +
      '<path d="M54 114 Q60 102 92 104 L178 108 Q176 120 120 118 Q80 120 54 114Z" fill="#2a2a33" stroke="' + GELAP + '" stroke-width="3.5"/>';
  }
  function ushanka() {
    var s = '<path d="M56 116 C48 66 90 36 122 36 C158 36 194 66 184 116 Q122 100 56 116Z" fill="#8a5a3a" stroke="' + GELAP + '" stroke-width="4"/>', k;
    for (k = 0; k < 7; k++) s += '<circle cx="' + (68 + k * 18) + '" cy="' + (106 - Math.sin(k / 6 * Math.PI) * 8).toFixed(1) + '" r="9" fill="#f3ead8" stroke="' + GELAP + '" stroke-width="3"/>';
    return s;
  }
  function topiLebar(w) {
    return '<path d="M28 108 Q122 86 216 108 Q122 130 28 108Z" fill="' + w + '" stroke="' + GELAP + '" stroke-width="4"/>' +
      '<path d="M70 106 L76 60 Q122 50 168 60 L174 106Q122 116 70 106Z" fill="' + w + '" stroke="' + GELAP + '" stroke-width="4"/>' +
      '<path d="M72 96 Q122 108 172 96" fill="none" stroke="#c8202f" stroke-width="6"/>';
  }
  function hachimaki(w) {
    return rambutPendek(w) + '<path d="M58 98 Q122 82 182 98 L182 111 Q122 95 58 111Z" fill="#fff" stroke="' + GELAP + '" stroke-width="3.5"/><circle cx="122" cy="98" r="7" fill="#d6332b"/>';
  }
  function bulu(w, pita) {
    return rambutPendek(w) + '<path d="M58 100 Q122 86 182 100 L182 112 Q122 98 58 112Z" fill="' + pita + '" stroke="' + GELAP + '" stroke-width="3.5"/>' +
      '<path d="M150 82 C168 44 188 32 200 18 C198 44 186 70 158 90Z" fill="#fff" stroke="' + GELAP + '" stroke-width="3.5"/>';
  }
  function pita(w, p) {
    return rambutPendek(w) + '<path d="M58 100 Q122 86 182 100 L182 112 Q122 98 58 112Z" fill="' + p + '" stroke="' + GELAP + '" stroke-width="3.5"/>';
  }
  function kufi() {
    return '<path d="M64 110 C62 76 88 58 122 58 C156 58 182 76 180 110 Q122 96 64 110Z" fill="#fff" stroke="' + GELAP + '" stroke-width="4"/>' +
      '<path d="M66 98 Q122 84 178 98" fill="none" stroke="#c9d6e3" stroke-width="3"/>';
  }
  function sanggul(w) {
    return rambutPendek(w) + '<circle cx="122" cy="46" r="15" fill="' + w + '" stroke="' + GELAP + '" stroke-width="4"/>' +
      '<path d="M112 34 C104 8 122 -2 132 10 C128 20 124 28 120 38Z" fill="#fff" stroke="' + GELAP + '" stroke-width="3"/>';
  }
  // Resep cowok per karakter cewek: 'asli' = pakai topi/penutup kepala aslinya, 'dari' = pinjam dari karakter cowok sebudaya,
  // selain itu = topi baru.
  var RESEP = {
    5: ['baru', function () { return ikat('#1b1b22', '#f5b921'); }],
    15: ['asli'],
    16: ['baru', function () { return ikat('#ff8fab', '#ffcf33'); }],
    17: ['baru', function () { return rambutPendek(GELAP); }],
    18: ['baru', function () { return ikat('#22336b', '#cfd8e3'); }],
    19: ['baru', function () { return hachimaki(GELAP); }],
    23: ['baru', function () { return pita('#2a1a14', '#38a3a5'); }],
    25: ['baru', function () { return rambutPendek(GELAP); }],
    28: ['baru', function () { return doppi(); }],
    29: ['baru', function () { return kalpak(); }],
    32: ['dari', 31],
    34: ['dari', 8],
    35: ['dari', 36],
    37: ['baru', function () { return fila('#d6246e'); }],
    40: ['baru', function () { return kufi(); }],
    42: ['baru', function () { return bulu(GELAP, '#c8202f'); }],
    43: ['baru', function () { return topiPipih('#1f9a7f'); }],
    45: ['baru', function () { return topiPipih('#1b1b22'); }],
    46: ['baru', function () { return rambutPendek('#c98a2e'); }],
    47: ['baru', function () { return ushanka(); }],
    49: ['baru', function () { return topiLebar('#1b1b22'); }],
    52: ['asli'],
    53: ['baru', function () { return sanggul(GELAP); }],
    55: ['baru', function () { return kufi(); }],
    57: ['baru', function () { return sanggul('#1d1519'); }],
    58: ['baru', function () { return rambutPendek(GELAP); }]
  };

  function jadiCowok(i) {
    var c = C[i], a = c.a, r = RESEP[i] || ['baru', function () { return rambutPendek(GELAP); }], cc, k;
    // Semua yang tergambar sebelum leher = rambut belakang (panjang, sanggul, kepang, hiasan): dibuang.
    k = a.indexOf('<path d="M108 176 L108 222');
    if (k > 0) a = /^<g[^>]*>/.exec(a)[0] + a.slice(k);
    a = a.replace(ANTING, '');
    if (r[0] === 'asli') {
      // buang kepang/jalinan rambut (elips gelap + ujung kepang) tapi tetap pakai topinya
      cc = c.c.replace(/<ellipse [^>]*fill="#1d1519"[^>]*\/>/g, '').replace(/<path d="M[-\d ]+252 l[^>]*\/>/g, '');
    } else if (r[0] === 'dari') {
      cc = C[r[1]].c;
    } else {
      cc = SISI + r[1]();
    }
    return {
      n: c.n + ' (cowok)', r: c.r, e: c.e, l: 0, g: c.g, m: c.m === 'lip' ? 'smile' : c.m, bd: '',
      a: a, b: tebalAlis(c.b, function (x) { return Math.max(x, 5); }), c: cc, o: i
    };
  }

  // ---------- rakit ----------
  var lawan = {}, gender = {}, i, v;
  for (i = 0; i < D.A; i++) gender[i] = cewek(i) ? 'P' : 'L';
  gender[1] = 'L'; gender[2] = 'P'; gender[3] = 'L'; gender[4] = 'P';
  lawan[1] = 2; lawan[2] = 1; lawan[3] = 4; lawan[4] = 3;
  for (i = 0; i < D.A; i++) {
    if (SUDAH[i]) continue;
    v = cewek(i) ? jadiCowok(i) : jadiCewek(i);
    C.push(v);
    lawan[i] = C.length - 1; lawan[C.length - 1] = i;
    gender[C.length - 1] = cewek(i) ? 'L' : 'P';
  }
  D.lawan = lawan; D.gender = gender;
})();
