# Arsitektur Backend — Absensi

Dokumen ini isinya status backend TIAP endpoint yang dipanggil app ini (`app.js`). Dibuat setelah insiden 2026-09-22: `submitAbsensi` diam-diam sempat nunjuk ke backend Vercel yang gagal untuk sebagian karyawan, dan baru kebuka lewat komplain karyawan — bukan lewat monitoring. Lihat aturan di bagian bawah supaya ini gak kejadian lagi.

## Dua repo GitHub — JANGAN salah edit

- **`hrKulturama/ABSENSI`** (repo ini) — **DIPAKAI**, ini yang aktif dan disebar ke seluruh karyawan sekarang. GitHub Pages: `https://hrkulturama.github.io/ABSENSI/`.
- **`oqaja/ABSENSI`** — **SUDAH TIDAK DIPAKAI**, peninggalan dari sebelum migrasi hosting ke akun `hrkulturama`. Repo & GitHub Pages lama-nya sengaja dibiarkan hidup sebagai rollback plan, TAPI tidak ada karyawan yang memakainya lagi. Kalau mau ubah apa pun soal Absensi, editnya di `hrKulturama/ABSENSI`, bukan di sini.

## Status tiap endpoint

| Endpoint | Backend saat ini | Status | Terakhir diverifikasi |
|---|---|---|---|
| `getKaryawan` | Vercel (`absensi-backend-ruby.vercel.app`) | Lengkap & terverifikasi — respons identik byte-for-byte dengan Apps Script | 2026-09-22 |
| `getProfil` | Vercel | Lengkap & terverifikasi — auth (token invalid → UNAUTHORIZED) konsisten dengan Apps Script | 2026-09-22 |
| `getAbsensi` | Vercel | Lengkap & terverifikasi — auth konsisten dengan Apps Script; sebelumnya (Tahap 2) sudah diverifikasi identik byte-for-byte dengan data asli | 2026-09-22 |
| `getLeaderboard` | Vercel | Lengkap & terverifikasi — auth konsisten dengan Apps Script; sebelumnya (Tahap 2) sudah diverifikasi identik dengan data asli | 2026-09-22 |
| `getPayroll` | Vercel | Lengkap & terverifikasi — auth konsisten dengan Apps Script; sebelumnya sudah diverifikasi identik byte-for-byte | 2026-09-22 |
| `getPayrollSemua` | Vercel (`/api/hr?action=getPayrollSemua`) | Lengkap & terverifikasi — auth konsisten dengan Apps Script | 2026-09-22 |
| `getRekapHR` | Vercel (`/api/hr?action=getRekapHR`) | Lengkap & terverifikasi — auth konsisten dengan Apps Script | 2026-09-22 |
| `getKaryawanHR` | Vercel (`/api/hr?action=getKaryawanHR`) | Lengkap & terverifikasi — auth konsisten dengan Apps Script | 2026-09-22 |
| `getLaporanTemplate` | Vercel (`/api/hr?action=getLaporanTemplate`) | Lengkap & terverifikasi — auth konsisten dengan Apps Script | 2026-09-22 |
| `simpanLaporanTemplate` | Vercel (`/api/hr`, POST) | Ada, kode lengkap (bukan stub) — belum ada tes live baru hari ini (POST tersimpan, resiko nulis CONFIG asli kalau dites sembarangan). Sudah pernah dites simpan+baca sukses saat Tahap 4 | 2026-09-14 (Tahap 4) |
| `hitungUlangSemuaSkor` | Vercel (`/api/hr`, POST) | Ada, kode lengkap (bukan stub) — belum dites ulang hari ini (POST ini menulis ulang seluruh sheet SKOR, sengaja gak diulang tanpa alasan). Sudah pernah dites identik 100% dengan data asli semua karyawan saat Tahap 4 | 2026-09-14 (Tahap 4) |
| `resetPin` | Vercel (`/api/hr`, POST) | Ada, kode lengkap secara struktur (pola sama persis dengan `simpanPinHash` yang sudah tervalidasi di `daftar`) — Dikonfirmasi berjalan oleh pemilik (dicoba langsung dari app, 2026-12-29) — bukan dites lewat curl oleh Claude | 2026-12-29 (konfirmasi pemilik) |
| `tambahKaryawan` | Vercel (`/api/hr`, POST) — **endpoint baru**, tidak pernah ada di Apps Script | Lengkap & terverifikasi live (deployment `dpl_DvvXY9K7nnGFdoF3StkJkbenLYYU`) pakai baris fiktif: tanpa token / token palsu → UNAUTHORIZED; tambah berhasil (nama dirapikan + dikapitalkan, PIN kosong, langsung bisa `daftar` lewat Apps Script); duplikat, role tidak valid, karakter aneh, nama kosong → ditolak; nama dengan riwayat lama → `RIWAYAT_ADA` tanpa menulis apa pun. Jalur `konfirmasiRiwayat: true` memakai fungsi tulis yang sama dengan tambah biasa — tidak dites live karena berarti menambahkan ulang karyawan asli | 2026-11-02 |
| `hapusKaryawan` | Vercel (`/api/hr`, POST) — **endpoint baru**, tidak pernah ada di Apps Script | Lengkap & terverifikasi live (deployment `dpl_D42qSPkMx22DT7DRsopkrd1b2iXm`) pakai baris fiktif `TES HAPUS KARYAWAN`: tanpa token / token palsu / token milik orang yang sudah dihapus → UNAUTHORIZED; nama tidak ada → error jelas; hapus diri sendiri → ditolak; hapus berhasil (nama dicocokkan trim + case-insensitive). Tolak-hapus-hr-terakhir & pengaman baris-bergeser dites lewat dry-run lokal pakai data sheet asli (fungsi hapus di-stub) — sengaja TIDAK dites live karena harus menyasar HR asli. Lihat catatan di bawah | 2026-11-02 |
| `resetPinSendiri` | Vercel (`/api/resetPinSendiri`, POST) — **endpoint baru** | **Live di production sejak 2026-12-29.** Terverifikasi: tanpa token / token palsu → UNAUTHORIZED, 3 file kunci tetap 404. **Jalur sukses (PIN benar-benar terhapus di sheet) BELUM dites ke spreadsheet asli** — tes lewat app pakai baris fiktif. | 2026-12-29 (hanya jalur ditolak) |
| `ubahRole` | Vercel (`/api/hr`, POST) — **action baru** | **Live di production sejak 2026-12-29**, dengan penjaga: role harus valid, tolak kalau hr/admin jadi nol, tolak ubah role akun sendiri (token HR-key dikecualikan). 17/17 tes lokal (tanpa spreadsheet) lulus. **Jalur sukses (tulis kolom B di sheet asli) BELUM dites.** | 2026-12-29 (hanya jalur ditolak) |
| `getAbsenTimHariIni` | Vercel (`/api/getAbsenTimHariIni`, GET) — **endpoint baru** | **Live di production sejak 2026-12-29.** Terverifikasi: tanpa token / token palsu → UNAUTHORIZED. **Isi data (tanpa field sensitif, Sakit → Tidak masuk, admin tidak ikut) BELUM dites ke spreadsheet asli.** Cache 45 detik per instance server. | 2026-12-29 (hanya jalur ditolak) |
| `getKarakter` | Vercel (`/api/getKarakter`, GET, publik) — **endpoint baru** | **Live di production** (deployment `dpl_Fgy5GNDPxxde8MDvihDdecYmTMUx`). Diuji tanpa token oleh Claude Code; penulisan nyata ke kolom D belum dikonfirmasi pemilik lewat sheet. | 2026-12-29 |
| `setKarakter` | Vercel (`/api/setKarakter`, POST) — **endpoint baru** | **Live di production** (deployment yang sama). Sama: tes penulisan nyata ke sheet `KARYAWAN` kolom D belum dikonfirmasi. | 2026-12-29 |
| `getSlipGajiPdf` | Vercel | Lengkap & terverifikasi — auth konsisten dengan Apps Script; render PDF sudah dites match dengan `getPayroll` saat Tahap 4 | 2026-09-22 |
| `daftar` | Apps Script (`SCRIPT_URL`) | Lengkap — tidak pernah masuk scope migrasi | — |
| `login` | Apps Script (`SCRIPT_URL`) | Lengkap — tidak pernah masuk scope migrasi | — |
| `hrLogin` | Apps Script (`SCRIPT_URL`) | Lengkap — tidak pernah masuk scope migrasi | — |
| `submitAbsensi` | **Apps Script (`SCRIPT_URL`)** — sengaja TETAP di sini, lihat keputusan di bawah | Lengkap (sistem lama, sudah bertahun-tahun jalan) | — |

Endpoint publik `getKaryawan` gak butuh token. Semua endpoint lain butuh token valid (hasil `login`/`hrLogin`) — sudah dicek: token tidak valid ditolak dengan pesan `UNAUTHORIZED` yang identik di Apps Script maupun Vercel, jadi tidak ada endpoint yang diam-diam menerima request tanpa otentikasi.

## Catatan `tambahKaryawan`

- Menambah 1 baris di `KARYAWAN`: Nama | Role | PIN kosong (kolom A–C saja). Karyawan lalu daftar PIN sendiri lewat alur `daftar` biasa (Apps Script).
- Nama dirapikan di server: spasi ganda jadi satu, trim, huruf kapital. Hanya huruf, angka, spasi, `.`, `'`, `-` yang diterima (maks 60 karakter). Role wajib salah satu dari: hr, kreatif, produksi, manager, markom, admin (admin sengaja boleh — keputusan 2026-11-02).
- Nama yang sudah ada (dicocokkan `normalNama`) ditolak.
- Kalau nama punya jejak di `DATABASE` (kolom B) atau `GAJI` (kolom A), server balikin `code: 'RIWAYAT_ADA'` dan TIDAK menulis apa pun; frontend minta konfirmasi HR, lalu kirim ulang dengan `konfirmasiRiwayat: true`. Tujuannya biar orang baru yang kebetulan bernama sama tidak diam-diam mewarisi riwayat orang lain.
- Sisa resiko: dua HR menambah nama yang sama di detik yang sama bisa menghasilkan baris dobel (cek duplikat & append tidak dikunci). Dianggap dapat diterima untuk volume pemakaian sekarang.

## Catatan `hapusKaryawan`

- Yang dihapus HANYA 1 baris di sheet `KARYAWAN` (`deleteDimension`). `DATABASE`, `SKOR`, `GAJI` tidak disentuh — riwayat tetap ada, dan kalau nama yang sama ditambahkan lagi (dicocokkan pakai `normalNama`: trim + case-insensitive), riwayat lamanya nyambung lagi.
- Validasi di server: token wajib `isHrToken` (sama dengan `resetPin`); tolak hapus akun yang sedang login (cek `nama` di token — token dari HR key tidak mewakili karyawan mana pun, jadi cek ini dilewati untuknya); tolak kalau target satu-satunya role `hr` (role `admin` tidak dihitung); sebelum hapus, sel nama di baris target dibaca ULANG dan harus masih cocok — kalau barisnya bergeser karena edit bersamaan, batal.
- Sisa resiko: jeda milidetik antara baca ulang dan `deleteDimension` tidak dikunci (Sheets API tidak punya lock yang dipakai bareng `LockService` Apps Script). Dianggap dapat diterima — kemungkinannya sangat kecil dan kalaupun kejadian, yang bergeser cuma posisi baris.
- Token karyawan non-HR yang dihapus tidak langsung mati sampai kedaluwarsa (login baru sudah ditolak Apps Script: "Nama tidak terdaftar"). Untuk role hr/admin aksesnya langsung hilang karena role dibaca ulang dari sheet.
- Backend Vercel (`../Absensi-Vercel`) BUKAN repo git — perubahan backend hanya tercatat lewat deployment Vercel, bukan commit.

## Kontrak endpoint baru (2026-12-29) — sudah live di backend

Semua respons memakai bentuk yang sama dengan endpoint lain: `{ result: 'success' | 'error', message?, code? }`, dan token tidak valid/kedaluwarsa → `code: 'UNAUTHORIZED'`.

**`POST /api/resetPinSendiri`** — body JSON (`Content-Type: text/plain`) `{ token }`
- Token karyawan biasa (nama diambil dari token, TIDAK dari body). Menghapus hash PIN di sheet `KARYAWAN` kolom C untuk nama itu, lewat kode yang sama dengan `resetPin` (HR). Token HR-key yang tidak mewakili karyawan → error.
- Dipanggil oleh "Ganti akun / Reset HP" sebelum data lokal dihapus. Setelah PIN kosong, nama itu bisa didaftarkan ulang lewat `daftar` (sama seperti setelah reset oleh HR).

**`POST /api/hr`** action `ubahRole` — `{ action, token (HR), nama, role }`
- `role` harus salah satu dari: `produksi, kreatif, manager, markom, hr, admin` (validator yang sama dengan `tambahKaryawan`). Menulis sheet `KARYAWAN` kolom B.
- Ditolak kalau perubahan itu membuat jumlah `hr`/`admin` jadi nol (aturan sama dengan `hapusKaryawan`). Cache daftar karyawan / leaderboard dibuang. Role baru terbaca di HP orangnya setelah login ulang (role ikut di token). Tambahan: menolak mengubah role akun sendiri (nama target = nama di token; token HR-key dikecualikan), pesan "Tidak bisa mengubah role akunmu sendiri."

**`GET /api/getAbsenTimHariIni?token=`** — token karyawan mana pun
- Balikan `{ result, tanggal: 'YYYY-MM-DD' (WIB), data: [{ nama, absen: [{ jenisAbsen, jam, menit }] }] }` — HARI INI saja, satu entri per karyawan aktif (role `admin` tidak ikut), `absen` kosong kalau belum absen.
- Privasi: HANYA `jenisAbsen`, `jam`, `menit`. Tanpa keterangan, lat/lng, foto, QR, screenshot. `Sakit` dikirim sebagai `Tidak masuk`.

Catatan implementasi: token hanya berisi nama + waktu kedaluwarsa (tanpa versi/hash PIN), jadi `resetPin` maupun `resetPinSendiri` TIDAK membuat token lama mati di server — token tetap valid sampai kedaluwarsa (12 jam). Dari sisi pengguna tetap terasa ter-logout karena frontend menghapus token di HP. Pesan UNAUTHORIZED beda antar endpoint, tapi `code` sama.

## Ijin dari Rumah / Kantor = catatan (2026-12-29, hanya frontend)

Di tampilan (riwayat Profil, rekap HR, daftar tim) baris `Ijin dari Rumah` / `Ijin dari Kantor` pada hari yang ada Absen Masuk/Dinas/Sakit ditampilkan sebagai CATATAN, bukan item absen sendiri. Statistik: hari yang ada Absen Masuk dihitung HADIR saja; IJIN = hari yang cuma ada ijin; masuk telat setelah `Ijin dari Rumah` tidak dihitung terlambat (sama dengan status HR & laporan WA). **Rumus skor TIDAK diubah** (frontend `app.js` dan backend tetap identik); data di sheet `DATABASE` juga tidak berubah — absen ijin tetap tercatat sebagai baris sendiri.

Catatan (2026-12-29): halaman **Report Kreatif** (`kreatif.html`), **Report Produksi** (`produksi.html`), dan tab **Dashboard / Kontrol Upload** (`dashboard.js`, `kontrol.html`, `apps-script/kontrol-upload.gs`, page `#page-dashboard`) sudah DIHAPUS dari repo ini atas permintaan pemilik — tidak dipakai lagi. Project Apps Script yang dulu dipanggil halaman-halaman itu (Kreatif/Produksi Report Backend dan Kontrol Upload) TIDAK ikut terhapus; masih hidup di akun Google pemiliknya sampai dimatikan manual di sana. Bagian Dashboard akan dirombak.


## Keputusan: `submitAbsensi` TETAP di Apps Script

Diputuskan 2026-09-22, sadar — bukan kelupaan atau technical debt yang belum sempat dikerjakan.

**Kronologi singkat:** `submitAbsensi` sempat dipindah ke backend Vercel (implementasi lengkap, sudah lewat verifikasi paralel sebelumnya), tapi gagal live untuk sebagian karyawan sehingga absen mereka tidak tercatat selama beberapa jam. Langsung di-rollback balik ke Apps Script (`SCRIPT_URL`) di commit `306fdfc`.

**Kenapa gak dicoba lagi:** Alasan awal migrasi ke Vercel (Apps Script kerasa lambat) sebagian besar sudah teratasi lewat optimasi lain (materialized view sheet `SKOR`, baca-2-tahap di beberapa endpoint) yang dikerjakan jauh sebelum eksperimen Vercel ini ada. Resiko melanjutkan migrasi alur paling kritis ini (satu-satunya jalur karyawan mencatat kehadiran, sekaligus upload foto ke Drive) tidak sebanding dengan manfaatnya sekarang.

**Status endpoint di Vercel:** `/api/submitAbsensi` **tidak dihapus**, tapi dinonaktifkan — sekarang selalu balikin HTTP 410 dengan pesan error jelas (`ENDPOINT_DISABLED`) kalau kepanggil, bukan lagi memproses request. Implementasi lengkapnya (yang sempat gagal live) disimpan di `reference/submitAbsensi.reference.js` di repo `Absensi-Vercel` untuk referensi nanti kalau migrasi ini mau dicoba lagi — file itu sengaja ditaruh di luar folder `api/` supaya Vercel tidak menjadikannya endpoint aktif.

Di frontend (`app.js`), satu-satunya jalur `submitAbsensi()` mengarah ke `SCRIPT_URL`. Tidak ada sisa kode yang masih memanggil `VERCEL_BACKEND_URL` untuk aksi ini.

## Catatan: layar izin kamera + lokasi (frontend saja)

Layar sambutan `#izinGate` (`index.html`, logikanya `cekIzinPertama()` / `izinMinta()` di `app.js`) muncul SEKALI setelah login pertama di sebuah HP, untuk meminta izin kamera lalu lokasi lewat tombol "Izinkan". Tidak ada perubahan backend dan tidak ada endpoint baru. Penanda "sudah ditampilkan" disimpan di `localStorage` (`absensi_izin_v1`); kalau Permissions API bilang kamera dan lokasi sudah `granted`, layarnya tidak ditampilkan sama sekali. Permintaan izin di alur absen (`getLocation()`, `startCamera()`) tidak diubah. Tidak ada izin "foto/galeri" karena web tidak punya izin itu — foto absen diambil lewat kamera. Untuk tes tampilan: buka app dengan `?izin=1` (misal `.../ABSENSI/?izin=1`), lalu login pakai PIN — layarnya dipaksa muncul walau izin sudah ada atau penanda sudah di-set.

## Catatan: tema karakter kartun (frontend saja)

Tampilan app memakai tema "Absensi Karakter": `tema.css` (warna, hero, nav), `karakter-data.js` (60 karakter SVG asli), `karakter-gender.js` (merakit 56 varian cowok/cewek, nomor 60–115) dan `karakter.js` (menggambar karakter). Semuanya aset statis — **tidak ada endpoint baru, tidak ada perubahan backend, dan rumus skor tidak berubah**. Karakter tiap karyawan ditentukan dari hash nama (FNV-1a, nama huruf kecil, mod 60 — hanya 60 karakter ASLI, sengaja tidak ikut varian supaya karakter otomatis yang sudah dipakai orang tidak bergeser), jadi sama di semua HP tanpa perlu simpan apa pun di server. Foto profil (kalau ada) menggantikan karakter besar di halaman Profil. Garis tebal hanya dipakai di karakter dan tombol utama; kartu, daftar, dan tombol kedua dibedakan lewat warna isi. Identitas Shoe Police (logo `img/logo-d.png` / `img/logo-y.png`, strip polisi, layar pembuka, kotak sepatu di layar selesai) ikut di tema ini. Tile kecil (daftar/grid) memakai wajah zoom `mini()` di `karakter.js`. Untuk balik ke tema lama: hapus `<link ... tema.css>` di `index.html`.

## Kontrak: pilihan karakter (2026-12-29) — sudah live di backend

**`GET /api/getKarakter`** — publik (tanpa token), sama seperti `getKaryawan`. Balikan `{ result: 'success', data: { "<nama huruf kecil>": 0-115 } }`. Hanya yang sudah memilih yang ada di peta; sisanya jatuh ke hash nama di frontend. Disimpan di cache localStorage `absensi_karakter_map`.

**`POST /api/setKarakter`** — body JSON (`Content-Type: text/plain`) `{ token, karakter: 0-115 | null }` (0–59 karakter asli, 60–115 varian cowok/cewek. **Backend yang masih membatasi 0–59 akan menolak nomor 60+ dengan `KARAKTER_TIDAK_VALID`**; frontend menampilkan pesan "belum bisa dipakai, server belum diperbarui"). Nama diambil dari token, bukan dari body. `null` = kembali ke karakter otomatis (kolom dikosongkan). Menulis sheet `KARYAWAN` kolom D. Error: `KARAKTER_TIDAK_VALID`, `SUDAH_DIPAKAI` (karakter sudah dipilih orang lain), `UNAUTHORIZED`. Risiko yang diketahui: dua orang memilih karakter yang sama persis bersamaan, dan cache 60 detik per instance.

Batas Vercel Hobby = 12 function; endpoint baru harus digabung ke file yang ada.

## Catatan: Mode HR halaman anak + pilih jenis absen (frontend saja, 2026-12-29)

Halaman Detail karyawan, Kelola Karyawan, dan Review Payroll memakai header gelap yang sama dengan Mode HR (`.hr-head` + tab Hari ini / Rekap / Karyawan / Payroll, navigasi lewat `hrKeTab()`), dan nav bawah disembunyikan selama Mode HR (`body:has(#page-hr-root.active)`). Daftar karyawan dan payroll memakai tile karakter (`hrTile()`). Form "Tambah karyawan" tertutup sampai tombolnya diketuk. Layar pilih jenis absen memakai kartu `.opt` dengan tile karakter sendiri. Tombol "Hapus foto" di Profil cuma membuang `absensi_foto` dari HP (foto memang tidak pernah dikirim ke server). **Tidak ada endpoint baru dan tidak ada perubahan backend.**

## Catatan: layar gagal terpandu + penanda di keterangan (frontend saja, 2026-12-29)

Alur absen punya layar khusus untuk lima kegagalan (`tampilGagal()` di `app.js`): QR salah, kamera ditolak, GPS mati, di luar area kantor, sinyal putus. **Tidak ada endpoint baru dan tidak ada perubahan backend.** `submitAbsensi` tetap di Apps Script dan body-nya sama; bedanya hanya isi kolom `keterangan` yang bisa diberi penanda teks:

- `[LUAR AREA 240 m]` — orangnya memilih "Tetap absen, tandai ke HR" saat jaraknya di luar radius kantor. Absen TIDAK ditolak. Cek jarak hanya aktif untuk jenis absen yang wajib scan QR, dan hanya kalau `KANTOR_LAT` / `KANTOR_LNG` di `app.js` diisi (default `null` = cek mati). Radius `KANTOR_RADIUS_M` = 150.
- `[TEKAN KIRIM 07:58]` — pengiriman sempat gagal karena sinyal putus lalu "Kirim ulang"; angkanya jam Kirim pertama dipencet. **Jam yang tercatat di sheet tetap jam server saat data sampai** (backend belum menerima jam dari HP). Jadi penanda ini hanya memberi tahu HR, belum mengubah jam hitungan skor.

Di sisi karyawan penanda dibuang dari tampilan (`bersihKet()`); di Mode HR dibaca sebagai bagian "Perlu dicek" di tab Hari ini (`penandaDariRows()`) dan ditampilkan lebih ramah di detail (`ketUntukHR()`). Tombol "Chat HR" memakai `HR_WA_NOMOR` (default kosong = WhatsApp terbuka tanpa nomor tujuan).

## Aturan wajib ke depannya

**Kalau ada endpoint yang dipindah backend-nya (Apps Script ↔ Vercel), file ini WAJIB diupdate di commit yang sama — jangan dipisah, jangan ditunda.**

Insiden 2026-09-22 terjadi justru karena migrasi endpoint berjalan diam-diam tanpa dokumentasi terpusat yang gampang dicek — sampai ada yang komplain baru ketahuan separuh sistem sudah pindah backend. Update tabel di atas setiap kali:
- Endpoint baru dipindah ke Vercel, atau dibalikin ke Apps Script.
- Status verifikasi suatu endpoint berubah (baru dites live, atau ditemukan bug).
- Ada endpoint baru ditambahkan ke salah satu backend.
