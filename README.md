<p align="center"><img src="web/img/icon-192.png" alt="Logo WCompress" width="120"></p>

# WCompress

**Versi 0.1.0** (rilis awal) · **[Coba sekarang → winartop.github.io/WCompress](https://winartop.github.io/WCompress/)**

Gratis, open source (MIT). Perkecil **gambar, PDF, Word/Excel/PowerPoint, ZIP, dan teks** langsung di browser.
File **tidak diunggah ke mana pun** dan, setelah dibuka sekali, aplikasi bisa dipakai **tanpa internet** (PWA).

## Tujuan

Banyak situs web (portal pendaftaran, lamaran kerja, pengajuan dokumen, email) membatasi ukuran unggahan, misalnya "maksimal 500 KB". Layanan kompres online biasanya meminta file Anda diunggah ke server orang lain, penuh iklan, atau dibatasi jumlahnya. WCompress dibuat supaya **siapa pun bisa memperkecil file sampai muat di batas itu, tanpa mengirim dokumennya ke mana pun**, termasuk dokumen pribadi seperti KTP, ijazah, slip gaji, atau hasil scan.

## Kelebihan

- **Privat**: semua proses terjadi di perangkat Anda. Tidak ada server pemrosesan, akun, atau pelacak.
- **Gratis dan open source (MIT)**: tanpa iklan, tanpa batas jumlah file, kodenya bisa diperiksa.
- **Bisa offline**: setelah dibuka sekali, jalan tanpa internet dan bisa dipasang seperti aplikasi (PWA).
- **Tepat sasaran**: mode _Batas ukuran_ mencari kualitas setinggi mungkin yang masih muat di target Anda, bukan sekadar menurunkan kualitas asal-asalan.
- **Satu alat untuk banyak jenis file**: gambar, PDF, Word/Excel/PowerPoint, ZIP, dan teks.
- **Pintar memilih cara**: screenshot dan grafik tetap PNG berpalet agar teks tajam, foto jadi JPEG (mozjpeg); gambar di dalam PDF dan Office dikompres ulang tanpa merusak teksnya.
- **Cepat dan tidak membeku**: banyak file diproses paralel di Web Worker, bisa dibatalkan, dan hasil gambar bisa dibandingkan dengan aslinya lewat penggeser.
- **Jujur**: kalau file memang tidak bisa diperkecil, aplikasi bilang begitu dan memakai file aslinya, bukan menghasilkan file yang lebih besar atau rusak.
- **Ringan dipasang**: tanpa build dan tanpa dependensi. Cukup buka situsnya, atau jalankan `python3 compress.py`.
- **Unduh fleksibel**: per file, atau semua hasil sekaligus dalam satu ZIP. Berlaku sama di versi online maupun lokal.
- **Dua bahasa**: Indonesia dan English.
- **Tampilan responsif**: dua kolom di tablet dan desktop, menumpuk rapi di HP; tema terang dan gelap (ikut sistem, bisa diganti manual).

## Pakai

Buka situs (GitHub Pages repo ini), lalu ikuti dua langkah: **1. Pilih hasil yang diinginkan** (boleh dilewati) dan **2. Pilih file** (tarik, klik, atau tempel dengan Ctrl+V). Daftar file, ukuran sebelum/sesudah, status, dan tombol unduh muncul di kartu **Hasil** di sebelahnya (di HP, di bawahnya), lengkap dengan badge target yang sedang aktif. Mode: **Seimbang** (kualitas bagus), **Maksimal** (sekecil mungkin), atau **Batas ukuran** (mis. maks. 500 KB; opsi _Isi mendekati batas_ memakai kualitas setinggi mungkin). Beberapa file diproses paralel di Web Worker (tampilan tidak membeku) dan bisa dibatalkan. Hasil gambar bisa dibandingkan dengan aslinya lewat penggeser, dan bisa dihapus satu per satu atau semuanya. Hasil diunduh **satu per satu** (tombol _Unduh_) atau **semuanya sekaligus** sebagai satu `hasil-kompres.zip`.

| Jenis                           | Cara kerja                                                                                           |
| ------------------------------- | ---------------------------------------------------------------------------------------------------- |
| JPG, WEBP, BMP, foto PNG        | Jadi JPEG (mozjpeg, WASM); cari kualitas tertinggi yang muat di target, perkecil dimensi bila perlu  |
| Screenshot / grafik PNG         | Tetap PNG berpalet (UPNG): jauh lebih kecil dan teks tetap tajam. Dikenali dari jumlah warna unik    |
| HEIC / AVIF                     | Dibuka bila browser mendukung (Safari/iPhone/Mac); selain itu ada pesan jelas                        |
| PDF                             | Kompres ulang gambar JPEG di dalamnya dan aliran Flate (lossless); teks tetap tajam dan bisa dipilih |
| DOCX, PPTX, XLSX, ZIP           | Kompres ulang gambar JPG/PNG di dalamnya (PNG datar jadi berpalet), bungkus ulang                    |
| TXT, CSV, JSON, SVG, jenis lain | Dibungkus ZIP tanpa mengubah isi (lossless)                                                          |

Jujur soal hasil: file yang sudah terkompresi (MP3, MP4, ZIP berisi file terkompresi) atau PDF/Office yang isinya hanya teks hampir tidak bisa diperkecil. Aplikasi akan mengatakannya dan memakai file asli.

## FAQ

**Apakah WCompress gratis?**
Ya, **gratis sepenuhnya**: tanpa biaya, tanpa akun, tanpa iklan, dan tanpa batas jumlah file. Kodenya open source dengan lisensi [MIT](LICENSE), jadi boleh dipelajari dan digunakan siapa saja.

**Apakah file saya diunggah ke server?**
Tidak. Semua proses terjadi di browser pada perangkat Anda, jadi aman untuk dokumen pribadi seperti KTP atau ijazah.

**Bisa dipakai tanpa internet?**
Bisa. Buka situsnya sekali saat online, lalu aplikasi tersimpan di perangkat dan tetap jalan saat offline.

**Kenapa hasilnya tidak mengecil atau belum mencapai target?**
File yang sudah terkompresi (misalnya PDF berisi teks saja atau gambar yang sudah kecil) hampir tidak punya ruang untuk diperkecil. Coba mode **Maksimal** atau naikkan batasnya.

**Ada batas ukuran file?**
Maksimal 200 MB per file. File yang sangat besar bisa membuat browser terasa lambat, terutama di HP.

**Bagaimana memasangnya sebagai aplikasi?**
Di Chrome atau Edge (komputer), klik **Pasang aplikasi**. Di Android, menu ⋮ lalu **Instal aplikasi**. Di iPhone/iPad, buka di Safari, ketuk Bagikan lalu **Tambah ke Layar Utama**.

**PDF saya terkunci password.**
PDF yang terkunci tidak bisa diproses. Buka kuncinya dulu, lalu coba lagi.

## Struktur proyek

```
compress.py          peluncur lokal (menyajikan web/)
assets/              logo sumber (resolusi penuh)
web/                 aplikasi yang dipublikasikan
  index.html         halaman utama
  manifest.webmanifest, sw.js   PWA (sw.js harus di root web/)
  src/               kode JavaScript (core, canvas, pool, worker, i18n, app, boot)
  css/               gaya (aksen hijau #157355, tema terang/gelap lewat variabel CSS)
  img/               logo dan ikon
  vendor/            library pihak ketiga (offline)
tests/               tes Node (npm test)
.github/workflows/   deploy ke GitHub Pages
```

## Jalankan lokal / kembangkan

```bash
npm run serve   # http://localhost:8000  (tanpa build, tanpa dependensi)
npm test        # tes logika inti (Node 20+)
```

- `web/src/core.js` — logika murni (deteksi jenis dari isi file, pencarian kualitas, ZIP/Office/PDF). Dites di Node.
- `web/src/pool.js` + `web/src/worker.js` — kolam Web Worker (antrean, paralel, kemajuan, batal; worker menganggur dihentikan setelah 30 detik). `pool.js` tidak tahu soal kompresi dan dites dengan Worker tiruan.
- `web/src/canvas.js` — decode/encode gambar lewat Canvas (satu-satunya tempat encoder bisa diganti). `web/src/app.js` — UI. `web/src/i18n.js` — dua bahasa (Indonesia/English): teks statis ditandai `data-i18n` di HTML, teks dinamis lewat `t()`; **menambah bahasa = menambah satu kamus di berkas itu** (ada tes yang memastikan tidak ada kunci yang terlewat). `web/css/style.css` — gaya; warna dan tema dikendalikan variabel di bagian atas, breakpoint: HP (<640px), tablet (≥768px), laptop (≥1024px). `web/src/boot.js` — pemasang tema/bahasa sebelum halaman digambar. Badge target dan ringkasan mode di kartu Hasil dirender `paintTarget()` di `app.js` (teksnya ada di kamus `DYN`). `web/sw.js` — cache offline; **naikkan `VERSION` setiap rilis**.
- `web/vendor/` — [fflate](https://github.com/101arrowz/fflate), [pdf-lib](https://github.com/Hopding/pdf-lib), [UPNG.js](https://github.com/photopea/UPNG.js) (MIT), dan [mozjpeg](https://github.com/mozilla/mozjpeg) lewat [jSquash](https://github.com/jamsinclair/jSquash) (Apache-2.0), disalin agar bisa offline.
- Deploy: push ke `main` → `.github/workflows/pages.yml` menjalankan tes lalu publish `web/` ke GitHub Pages
  (Settings → Pages → Source: **GitHub Actions**).

## Batasan yang diketahui (shortcut)

- PDF: hanya gambar JPEG RGB/Gray yang dikompres ulang (ditambah deflate ulang lossless). PDF berisi teks saja hanya turun sekitar 10–15%.
- Windows/Mac/Android: pasang lewat tombol "Pasang aplikasi" (PWA, tanpa .exe). File .exe belum ada.
- Video dan audio belum didukung (ditolak dengan pesan jelas). HEIC hanya di browser yang bisa membukanya.
- Mode "Isi mendekati batas" lebih lambat, dan pada foto penuh noise hasilnya hanya sedikit lebih dekat ke batas.
- Batas 200 MB per file. Tanpa Web Worker/OffscreenCanvas (browser lama), pemrosesan jalan di thread utama satu per satu.

## Jalankan lokal (Python)

`compress.py` hanya peluncur: menyajikan folder `web/` di `127.0.0.1` lalu membuka browser, jadi fitur dan tampilannya **sama persis** dengan versi online. Unduh hasil juga sama: diproses browser, tersimpan di folder Unduhan Anda. Tanpa pip, tanpa Ghostscript, cukup Python 3.

```bash
python3 compress.py
```

## Riwayat versi

- **0.1.0** — rilis awal: kompres gambar, PDF, Office, ZIP, dan teks di browser; mode Seimbang/Maksimal/Batas ukuran; PWA offline; Indonesia/English; tema terang/gelap; tampilan responsif.

Lisensi: MIT © 2026 Winarto
