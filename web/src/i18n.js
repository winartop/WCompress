// Dua bahasa: Indonesia (id) dan English (en).
// - Teks statis: sumbernya HTML itu sendiri (Indonesia); kamus EN di bawah hanya berisi terjemahannya.
//   Elemen ditandai data-i18n="kunci" (isi) dan data-i18n-attr="atribut:kunci;..." (aria-label, title, dll).
// - Teks dinamis (dibuat oleh JS): kamus DYN punya kedua bahasa, dipakai lewat t("kunci", {var}).

export const EN = {
  title: "File Compressor — free, no upload, works offline",
  desc: "Shrink images, PDF, Word, Excel, PowerPoint, ZIP and text files right in your browser. Your files are never uploaded.",
  brand: "File Compressor",
  install: "Install app", installLabel: "Install app",
  themeLabel: "Switch between light and dark theme", themeTitle: "Switch theme",
  langLabel: "Ganti ke Bahasa Indonesia",
  h1: "Shrink file sizes in seconds",
  lead: "Images, PDF, Word, Excel, PowerPoint, ZIP and text.",
  trust1: "Free", trust2: "Files are not uploaded to the internet", trust3: "Works without internet",
  s1: 'Choose the result you want <span class="opt">(optional)</span>',
  modes: "Compression mode", m1: "Balanced", m2: "Maximum", m3: "Size limit",
  or: "or", kbLabel: "Maximum size in KB",
  fill: "Fill up to the limit", fillHint: "Highest possible quality, as close to the chosen size as possible. Slower.",
  s2: "Choose files",
  drop1: "Drag files here, or click to choose", drop2: "Many files at once are fine. On a computer, you can also paste with Ctrl+V.", dropLabel: "Choose files to compress",
  results: "Results", all: "Download all (ZIP)", clear: "Clear all", empty: "Compressed files will appear here.",
  emptyTitle: "No files selected yet", localNote: "Everything runs 100% locally in your browser.",
  cmpLabel: "Compare before and after", close: "Close", orig: "Original", res: "Result", range: "Drag to compare original and result",
  gTitle: "Quick guide",
  g1: "Choose the result you want. <b>Balanced</b> keeps quality, <b>Maximum</b> shrinks as much as possible, <b>Size limit</b> is for requirements like 500 KB.",
  g2: "Drag files into the box, or click it and pick files from your device.",
  g3: "Wait for the <b>Download</b> button, then save the result.",
  g4: "Check the result before sending it, especially for important documents. The <b>Delete</b> button clears the list.",
  fTitle: "Frequently asked questions",
  q1: "Are my files uploaded to a server?",
  a1: "<p><b>No.</b> Everything happens in the browser on your device. Files are never sent to the internet, so it is safe for personal documents such as ID cards or diplomas.</p>",
  q2: "What is the difference between Balanced, Maximum and Size limit?",
  a2: "<p><b>Balanced:</b> images are resized to about 1920 pixels at quality 75. They stay sharp and the size usually drops a lot.</p><p><b>Maximum:</b> images are resized to about 1280 pixels at quality 55. Smallest size, slightly lower quality.</p><p><b>Size limit:</b> the app looks for the highest quality that still fits the limit you choose. Turn on <b>Fill up to the limit</b> for a result as close to that limit as possible, at the highest possible quality.</p><p>Screenshots and graphics stay PNG and stay sharp. Photos become JPG.</p>",
  q3: "Which file types are supported?",
  a3: "<p><b>Images</b> (JPG, PNG, WEBP, BMP): the result is JPG, or PNG for screenshots and graphics.</p><p><b>PDF</b>: the images inside are recompressed; text stays sharp and selectable.</p><p><b>Word, Excel, PowerPoint, ZIP</b>: images inside are recompressed; everything else is unchanged.</p><p><b>Text and other types</b> (TXT, CSV, JSON, etc.): wrapped in a ZIP without changing the content.</p><p><b>HEIC photos (iPhone)</b> open if your browser supports them (Safari, iPhone, Mac). In other browsers, convert to JPG first.</p><p><b>Video and audio</b> are not supported yet.</p>",
  q4: "Why didn't the result get smaller or reach the limit?",
  a4: "<p>Files that are already compressed (for example a text-only PDF, or an already small image) have almost no room to shrink. Try <b>Maximum</b> or raise the limit. The app always tells you honestly.</p>",
  q5: "Why does a PNG sometimes become a JPG?",
  a5: "<p><b>Screenshots and graphics</b> stay PNG (colors are reduced, text stays sharp, transparency is kept). <b>Photos</b> become JPG because JPG is much smaller for photos. In JPG, transparent areas become white.</p>",
  q6: "Does it work offline?",
  a6: "<p>Yes. Open this site once while online, and the app is saved on your device and keeps working offline.</p>",
  q7: "How do I install it as an app?",
  a7: "<p><b>Windows / Mac / Chromebook:</b> open this site in Chrome or Edge, then click the <b>Install app</b> button at the top, or the install icon in the address bar. The app appears in your Start Menu and opens like a normal program, without a .exe file.</p><p><b>Android:</b> in Chrome, tap the ⋮ menu, then <b>Install app</b> or <b>Add to Home screen</b>.</p><p><b>iPhone / iPad:</b> in Safari, tap Share, then <b>Add to Home Screen</b>.</p>",
  q8: "Is there a file size limit?",
  a8: "<p>200 MB per file. Very large files can make the browser feel slow, especially on phones.</p>",
  q9: "My PDF or document is password-protected.",
  a9: "<p>The app can't process a locked PDF. Remove the password first, then try again.</p>",
  q10: "Is it free and open source?",
  a10: "<p>Yes. The app is free and uses the MIT license, so anyone may study and use the source code.</p>",
  footer: "Made by <b>Winarto</b> · Free and open source (MIT license)",
};

export const DYN = {
  id: {
    "mode.balanced": "Seimbang", "mode.max": "Maksimal", "mode.target": "Batas ukuran",
    "badge.target": "Target: {kb} · {mode}", "badge.mode": "Mode: {mode}",
    "empty.sub": "Mode aktif saat ini: {mode}. Daftar file dan tombol unduh akan muncul otomatis di sini setelah file dipilih.",
    "hint.balanced": "Kualitas tetap bagus, ukuran turun banyak. Cocok untuk kebanyakan kebutuhan.",
    "hint.max": "Ukuran sekecil mungkin. Gambar sedikit lebih lembut.",
    "hint.target": "Untuk syarat unggah, misalnya maksimal 500 KB. Pilih batasnya di bawah.",
    "st.wait": "Menunggu giliran…", "st.run": "Mengompres…", "st.step": "Mengompres… (percobaan {n})",
    "st.unchanged": "Sudah di bawah target, tidak diubah",
    "st.nogain": "Tidak ada bagian yang bisa diperkecil di file ini, jadi file asli dipakai",
    "st.saved": "hemat {pct}%", "st.zip": "dibungkus ZIP, isi file tidak berubah",
    "st.miss": "hemat {pct}%, belum mencapai target. Coba target lebih besar",
    "btn.cancel": "Batal", "btn.compare": "Bandingkan", "btn.dl": "Unduh", "btn.del": "Hapus", "btn.delAria": "Hapus dari daftar",
    "btn.thumb": "Bandingkan dengan aslinya", "btn.thumbAria": "Bandingkan sebelum dan sesudah", "bar.aria": "Ukuran akhir {pct}% dari asli",
    "err.media": "Video dan audio belum bisa dikompres di versi web ini.",
    "err.heic": "Foto HEIC belum bisa dibuka di browser ini. Buka di Safari (iPhone/Mac), atau ubah dulu ke JPG.",
    "err.badimage": "Gambar rusak atau formatnya tidak didukung browser ini.",
    "err.toobig": "File terlalu besar (maksimal {mb} MB).",
    "err.encrypted": "PDF terkunci password.",
    "err.zipbomb": "Isi ZIP terlalu besar.",
    "err.pdfload": "Gagal memuat modul PDF. Periksa koneksi lalu coba lagi.",
    "err.worker": "Pemroses gagal dimuat. Muat ulang halaman.",
    "err.empty": "File kosong (0 byte).",
    "err.generic": "Gagal diproses. File mungkin rusak.",
  },
  en: {
    "mode.balanced": "Balanced", "mode.max": "Maximum", "mode.target": "Size limit",
    "badge.target": "Target: {kb} · {mode}", "badge.mode": "Mode: {mode}",
    "empty.sub": "Current mode: {mode}. The file list and download buttons will appear here automatically once you choose files.",
    "hint.balanced": "Keeps quality high while cutting the size a lot. Good for most needs.",
    "hint.max": "Smallest possible size. Images get slightly softer.",
    "hint.target": "For upload requirements, such as a 500 KB maximum. Choose the limit below.",
    "st.wait": "Waiting in queue…", "st.run": "Compressing…", "st.step": "Compressing… (attempt {n})",
    "st.unchanged": "Already under the limit, left unchanged",
    "st.nogain": "Nothing in this file can be made smaller, so the original is kept",
    "st.saved": "saved {pct}%", "st.zip": "wrapped in a ZIP, contents unchanged",
    "st.miss": "saved {pct}%, but the limit was not reached. Try a larger limit",
    "btn.cancel": "Cancel", "btn.compare": "Compare", "btn.dl": "Download", "btn.del": "Delete", "btn.delAria": "Remove from list",
    "btn.thumb": "Compare with the original", "btn.thumbAria": "Compare before and after", "bar.aria": "Final size is {pct}% of the original",
    "err.media": "Video and audio can't be compressed in this web version yet.",
    "err.heic": "HEIC photos can't be opened in this browser. Open it in Safari (iPhone/Mac), or convert it to JPG first.",
    "err.badimage": "The image is damaged or its format isn't supported by this browser.",
    "err.toobig": "The file is too large (maximum {mb} MB).",
    "err.encrypted": "The PDF is password-protected.",
    "err.zipbomb": "The ZIP contents are too large.",
    "err.pdfload": "Couldn't load the PDF module. Check your connection and try again.",
    "err.worker": "The processor failed to load. Reload the page.",
    "err.empty": "The file is empty (0 bytes).",
    "err.generic": "Processing failed. The file may be damaged.",
  },
};

export const ERROR_CODES = new Set(Object.keys(DYN.id).filter((k) => k.startsWith("err.")).map((k) => k.slice(4)));

let lang = globalThis.document?.documentElement.lang === "en" ? "en" : "id"; // ?. agar bisa diimpor oleh tes Node
export const getLang = () => lang;

/** Teks dinamis; {nama} diganti dari vars. Kunci tak dikenal dikembalikan apa adanya. */
export const t = (key, vars = {}) =>
  (DYN[lang][key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

const original = new WeakMap(); // teks Indonesia asli tiap elemen (diambil dari HTML saat pertama kali)

/** Terapkan bahasa ke seluruh teks statis, <title>, dan meta description. */
export function setLang(next) {
  lang = next === "en" ? "en" : "id";
  document.documentElement.lang = lang;
  localStorage.setItem("lang", lang);
  for (const el of document.querySelectorAll("[data-i18n], [data-i18n-attr]")) {
    const orig = original.get(el) ?? original.set(el, { html: el.innerHTML, attrs: {} }).get(el);
    if (el.dataset.i18n) el.innerHTML = lang === "en" ? EN[el.dataset.i18n] : orig.html;
    for (const pair of (el.dataset.i18nAttr || "").split(";").filter(Boolean)) {
      const [attr, key] = pair.split(":");
      orig.attrs[attr] ??= el.getAttribute(attr);
      el.setAttribute(attr, lang === "en" ? EN[key] : orig.attrs[attr]);
    }
  }
  const idTitle = (original.idTitle ??= document.title), idDesc = (original.idDesc ??= document.querySelector('meta[name="description"]').content);
  document.title = lang === "en" ? EN.title : idTitle;
  document.querySelector('meta[name="description"]').content = lang === "en" ? EN.desc : idDesc;
}
