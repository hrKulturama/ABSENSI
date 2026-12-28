# Arsitektur Backend — Absensi

Dokumen ini isinya status backend TIAP endpoint yang dipanggil app ini (`app.js`, `produksi.html`). Dibuat setelah insiden 2026-09-22: `submitAbsensi` diam-diam sempat nunjuk ke backend Vercel yang gagal untuk sebagian karyawan, dan baru kebuka lewat komplain karyawan — bukan lewat monitoring. Lihat aturan di bagian bawah supaya ini gak kejadian lagi.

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
| `resetPin` | Vercel (`/api/hr`, POST) | Ada, kode lengkap secara struktur (pola sama persis dengan `simpanPinHash` yang sudah tervalidasi di `daftar`) — **TAPI belum pernah dites reset PIN beneran secara live** (cuma jalur error yang pernah dites). Resiko dianggap rendah tapi belum diverifikasi penuh | belum pernah (code review only) |
| `tambahKaryawan` | Vercel (`/api/hr`, POST) — **endpoint baru**, tidak pernah ada di Apps Script | Lengkap & terverifikasi live (deployment `dpl_DvvXY9K7nnGFdoF3StkJkbenLYYU`) pakai baris fiktif: tanpa token / token palsu → UNAUTHORIZED; tambah berhasil (nama dirapikan + dikapitalkan, PIN kosong, langsung bisa `daftar` lewat Apps Script); duplikat, role tidak valid, karakter aneh, nama kosong → ditolak; nama dengan riwayat lama → `RIWAYAT_ADA` tanpa menulis apa pun. Jalur `konfirmasiRiwayat: true` memakai fungsi tulis yang sama dengan tambah biasa — tidak dites live karena berarti menambahkan ulang karyawan asli | 2026-11-02 |
| `hapusKaryawan` | Vercel (`/api/hr`, POST) — **endpoint baru**, tidak pernah ada di Apps Script | Lengkap & terverifikasi live (deployment `dpl_D42qSPkMx22DT7DRsopkrd1b2iXm`) pakai baris fiktif `TES HAPUS KARYAWAN`: tanpa token / token palsu / token milik orang yang sudah dihapus → UNAUTHORIZED; nama tidak ada → error jelas; hapus diri sendiri → ditolak; hapus berhasil (nama dicocokkan trim + case-insensitive). Tolak-hapus-hr-terakhir & pengaman baris-bergeser dites lewat dry-run lokal pakai data sheet asli (fungsi hapus di-stub) — sengaja TIDAK dites live karena harus menyasar HR asli. Lihat catatan di bawah | 2026-11-02 |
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

Catatan: `kreatif.html` dan bagian dashboard Produksi di `produksi.html` (`APPS_SCRIPT_URL`/`APPS_SCRIPT_URL_DASHBOARD`) manggil project Apps Script **LAIN** (dashboard Kreatif), di luar scope dokumen ini — bukan bagian dari sistem Absensi/Code.js yang dibahas di sini.

Catatan: tab **Dashboard** di app ini (`dashboard.js`, page `#page-dashboard` di `index.html` — Kontrol Upload: status upload YT/IG/TT dari tab KALENDER KONTEN, DASHBOARD KULTURAMA V1) manggil project Apps Script **ketiga** yang standalone (`KONTROL_API_URL` di `dashboard.js`, kodenya di `apps-script/kontrol-upload.gs`). Nav-nya cuma muncul buat role kreatif/hr/admin. `kontrol.html` sekarang cuma redirect ke `index.html#dashboard`. Auth pakai token login Absensi yang sama (role kreatif/hr/admin), diverifikasi dengan `HR_TOKEN_SECRET` — nilainya HARUS sama dengan project Absensi & Kreatif-Produksi Report Backend; kalau secret diganti, ganti juga di project ini. Juga di luar scope dokumen ini.

## Keputusan: `submitAbsensi` TETAP di Apps Script

Diputuskan 2026-09-22, sadar — bukan kelupaan atau technical debt yang belum sempat dikerjakan.

**Kronologi singkat:** `submitAbsensi` sempat dipindah ke backend Vercel (implementasi lengkap, sudah lewat verifikasi paralel sebelumnya), tapi gagal live untuk sebagian karyawan sehingga absen mereka tidak tercatat selama beberapa jam. Langsung di-rollback balik ke Apps Script (`SCRIPT_URL`) di commit `306fdfc`.

**Kenapa gak dicoba lagi:** Alasan awal migrasi ke Vercel (Apps Script kerasa lambat) sebagian besar sudah teratasi lewat optimasi lain (materialized view sheet `SKOR`, baca-2-tahap di beberapa endpoint) yang dikerjakan jauh sebelum eksperimen Vercel ini ada. Resiko melanjutkan migrasi alur paling kritis ini (satu-satunya jalur karyawan mencatat kehadiran, sekaligus upload foto ke Drive) tidak sebanding dengan manfaatnya sekarang.

**Status endpoint di Vercel:** `/api/submitAbsensi` **tidak dihapus**, tapi dinonaktifkan — sekarang selalu balikin HTTP 410 dengan pesan error jelas (`ENDPOINT_DISABLED`) kalau kepanggil, bukan lagi memproses request. Implementasi lengkapnya (yang sempat gagal live) disimpan di `reference/submitAbsensi.reference.js` di repo `Absensi-Vercel` untuk referensi nanti kalau migrasi ini mau dicoba lagi — file itu sengaja ditaruh di luar folder `api/` supaya Vercel tidak menjadikannya endpoint aktif.

Di frontend (`app.js`), satu-satunya jalur `submitAbsensi()` mengarah ke `SCRIPT_URL`. Tidak ada sisa kode yang masih memanggil `VERCEL_BACKEND_URL` untuk aksi ini.

## Catatan: layar izin kamera + lokasi (frontend saja)

Layar sambutan `#izinGate` (`index.html`, logikanya `cekIzinPertama()` / `izinMinta()` di `app.js`) muncul SEKALI setelah login pertama di sebuah HP, untuk meminta izin kamera lalu lokasi lewat tombol "Izinkan". Tidak ada perubahan backend dan tidak ada endpoint baru. Penanda "sudah ditampilkan" disimpan di `localStorage` (`absensi_izin_v1`); kalau Permissions API bilang kamera dan lokasi sudah `granted`, layarnya tidak ditampilkan sama sekali. Permintaan izin di alur absen (`getLocation()`, `startCamera()`) tidak diubah. Tidak ada izin "foto/galeri" karena web tidak punya izin itu — foto absen diambil lewat kamera. Untuk tes tampilan: buka app dengan `?izin=1` (misal `.../ABSENSI/?izin=1`), lalu login pakai PIN — layarnya dipaksa muncul walau izin sudah ada atau penanda sudah di-set.

## Aturan wajib ke depannya

**Kalau ada endpoint yang dipindah backend-nya (Apps Script ↔ Vercel), file ini WAJIB diupdate di commit yang sama — jangan dipisah, jangan ditunda.**

Insiden 2026-09-22 terjadi justru karena migrasi endpoint berjalan diam-diam tanpa dokumentasi terpusat yang gampang dicek — sampai ada yang komplain baru ketahuan separuh sistem sudah pindah backend. Update tabel di atas setiap kali:
- Endpoint baru dipindah ke Vercel, atau dibalikin ke Apps Script.
- Status verifikasi suatu endpoint berubah (baru dites live, atau ditemukan bug).
- Ada endpoint baru ditambahkan ke salah satu backend.
