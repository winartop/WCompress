// Logika kompresi murni: tanpa DOM/Canvas, jadi bisa dites di Node.
// Bagian yang butuh browser (decode/encode gambar) disuntikkan lewat `deps`.

const TEXT_EXTS = new Set(["txt", "csv", "json", "svg", "log", "md", "xml", "html", "css", "js", "tsv", "yaml", "yml", "ini", "sql"]);
const OFFICE_EXTS = new Set(["docx", "pptx", "xlsx"]);
const MEDIA_EXTS = new Set(["mp4", "mov", "mkv", "avi", "webm", "m4v", "wmv", "mp3", "wav", "m4a", "flac", "aac", "ogg"]);
const MAX_UNZIPPED = 500 * 1024 * 1024; // batas bom ZIP

// Dari yang paling bagus ke paling kecil: [lebar maksimal px, kualitas JPEG]
export const LEVELS = [[2560, 85], [1920, 75], [1600, 65], [1280, 55], [1024, 45]];
// Mode "isi": mulai dari kualitas dan resolusi lebih tinggi, supaya hasil mendekati batas, bukan jauh di bawahnya.
const LEVELS_FILL = [[4096, 95], ...LEVELS];
// Mode tanpa target: selalu dikompres satu kali dengan pengaturan tetap.
export const MODES = { balanced: [1920, 75], max: [1280, 55] };
// PNG datar (screenshot/grafik) tetap PNG berpalet: [jumlah warna, lebar maksimal px].
const PNG_MODES = { balanced: [256, 2560], max: [64, 1600] };

const ext = (name) => name.toLowerCase().split(".").pop();
export const ascii = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));

/** Kenali jenis dari ISI file (ekstensi hanya untuk membedakan Office/teks). */
export function detect(b, name = "") {
  if (b[0] === 0xff && b[1] === 0xd8) return "image";
  if (b[0] === 0x89 && ascii(b, 1, 3) === "PNG") return "image";
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP") return "image";
  if (ascii(b, 0, 2) === "BM" && ext(name) === "bmp") return "image";
  if (ascii(b, 4, 4) === "ftyp" && /^(heic|heix|hevc|mif1|msf1|avif)$/.test(ascii(b, 8, 4))) return "image"; // dibuka bila browser mampu
  if (ascii(b, 0, 4) === "%PDF") return "pdf";
  if (ascii(b, 0, 2) === "PK") return OFFICE_EXTS.has(ext(name)) ? "office" : "zip";
  if (MEDIA_EXTS.has(ext(name))) return "media";
  return TEXT_EXTS.has(ext(name)) ? "text" : "other";
}

/**
 * Cari hasil terbaik yang muat di `target` byte.
 * encode(scale, quality) -> Promise<Uint8Array>. Kualitas dicari dengan binary search;
 * kalau kualitas minimum masih kebesaran, skala diperkecil berdasarkan rasio ukuran.
 */
export async function shrinkToFit(encode, target, { startScale = 1, minScale = 0.1, lo = 40, hi = 90 } = {}) {
  let scale = startScale;
  for (;;) {
    let best = null, l = lo, h = hi;
    while (l <= h) {
      const q = (l + h) >> 1, d = await encode(scale, q);
      if (d.length <= target) { best = d; l = q + 1; } else h = q - 1;
    }
    if (best) return best;
    const smallest = await encode(scale, lo);
    if (scale <= minScale) return smallest; // sudah sekecil batas; terima apa adanya
    scale = Math.max(minScale, scale * Math.min(0.9, Math.max(0.5, Math.sqrt(target / smallest.length) * 0.97)));
  }
}

/** Coba level dari terbaik ke terkecil sampai muat; kembalikan hasil terakhir yang dicoba. */
async function tryLevels(build, target, levels = LEVELS) {
  let out;
  for (const [w, q] of levels) {
    out = await build(w, q);
    if (out.length <= target) break;
  }
  return out;
}

/** ZIP/Office: kompres ulang gambar di dalamnya, bungkus ulang. recode -> {data} | null */
export async function processZip(fflate, bytes, recode, maxW, q) {
  let total = 0;
  const files = fflate.unzipSync(bytes, {
    filter: (f) => { total += f.originalSize; if (total > MAX_UNZIPPED) throw new Error("zip-bomb"); return true; },
  });
  const out = {};
  for (const [name, data] of Object.entries(files)) {
    const e = ext(name), isImg = e === "jpg" || e === "jpeg" || e === "png";
    let d = data;
    if (isImg) {
      const r = await recode(data, e === "png" ? "image/png" : "image/jpeg", maxW, q);
      if (r && r.data.length < data.length) d = r.data;
    }
    out[name] = [d, { level: isImg ? 0 : 9 }]; // gambar sudah terkompresi: jangan di-deflate lagi
  }
  return fflate.zipSync(out);
}

// shortcut: hanya gambar RGB/Gray 8-bit tanpa Decode/Mask. Flate harus RGB tanpa predictor (piksel mentah); CMYK dan predictor dibiarkan, tambah bila perlu.
// Mengembalikan "dct" | "flate" | false.
function imageKind(PDFLib, doc, obj) {
  const { PDFName, PDFRawStream, PDFArray, PDFNumber } = PDFLib, d = obj.dict, g = (k) => d.get(PDFName.of(k));
  if (!(obj instanceof PDFRawStream) || g("Subtype") !== PDFName.of("Image") || g("Decode") || g("Mask")) return false;
  const f = g("Filter"), dct = f === PDFName.of("DCTDecode");
  if (!dct && !(f === PDFName.of("FlateDecode") && !g("DecodeParms") && g("BitsPerComponent")?.asNumber?.() === 8)) return false;
  const cs = doc.context.lookup(g("ColorSpace")); // sering berupa rujukan ke objek lain ("9 0 R"), bukan nama langsung
  let comps;
  if (cs instanceof PDFArray) { // ICCBased: lihat jumlah komponen
    const icc = doc.context.lookup(cs.get(1));
    if (cs.get(0) !== PDFName.of("ICCBased") || !icc?.dict) return false;
    const n = icc.dict.get(PDFName.of("N"));
    comps = n instanceof PDFNumber ? n.asNumber() : 0;
  } else comps = cs === PDFName.of("DeviceRGB") ? 3 : cs === PDFName.of("DeviceGray") ? 1 : 0;
  return dct ? (comps === 3 || comps === 1) && "dct" : comps === 3 && "flate";
}

export async function processPdf(PDFLib, bytes, recode, maxW, q, fflate, recodeRaw) {
  const { PDFDocument, PDFName, PDFNumber } = PDFLib;
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    const kind = imageKind(PDFLib, doc, obj);
    if (!kind) continue;
    const d = obj.dict, w = d.get(PDFName.of("Width")).asNumber(), h = d.get(PDFName.of("Height")).asNumber();
    let r;
    if (kind === "dct") r = await recode(obj.contents, "image/jpeg", maxW, q);
    else {
      let raw;
      try { raw = fflate.unzlibSync(obj.contents); } catch { continue; }
      if (raw.length !== w * h * 3 || !recodeRaw) continue; // ukuran tak cocok: bukan RGB mentah, biarkan
      r = await recodeRaw(raw, w, h, maxW, q);
    }
    if (!r || r.data.length >= obj.contents.length) continue;
    obj.contents = r.data;
    d.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
    d.set(PDFName.of("Width"), PDFNumber.of(r.width));
    d.set(PDFName.of("Height"), PDFNumber.of(r.height));
    d.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
    d.set(PDFName.of("BitsPerComponent"), PDFNumber.of(8));
    d.set(PDFName.of("Length"), PDFNumber.of(r.data.length));
  }
  if (fflate) { // lossless: kompres ulang aliran Flate (konten, font) dengan level 9
    for (const [, obj] of doc.context.enumerateIndirectObjects()) {
      if (!obj.contents || obj.dict.get(PDFName.of("Filter")) !== PDFName.of("FlateDecode")) continue;
      try {
        const re = fflate.zlibSync(fflate.unzlibSync(obj.contents), { level: 9 });
        if (re.length < obj.contents.length) { obj.contents = re; obj.dict.set(PDFName.of("Length"), PDFNumber.of(re.length)); }
      } catch { /* aliran tak standar: biarkan */ }
    }
  }
  return doc.save({ useObjectStreams: true });
}

/**
 * Titik masuk. deps = { fflate, PDFLib, recode, openImage }
 *  opts = { mode: "balanced" | "max" | "target", targetBytes?: number, fill?: boolean }
 *  deps.onStep?.() dipanggil tiap percobaan encode (untuk indikator kemajuan)
 *  recode(data, mime, maxW, q) -> {data,width,height} | null
 *  openImage(bytes) -> {width, height, encode(scale, q) -> Uint8Array}
 * Hasil: { data, name, status: "ok"|"unchanged"|"nogain", reached: boolean, lossless?: true }
 */
export async function compress(deps, bytes, name, opts) {
  const { mode = "balanced", targetBytes = 0, fill = false } = opts;
  const step = () => deps.onStep?.();
  const kind = detect(bytes, name);
  const stem = name.replace(/\.[^.]+$/, ""), e = ext(name);
  if (kind === "media") throw new Error("media");

  const byTarget = mode === "target";
  const lossy = kind !== "text" && kind !== "other";
  if (byTarget && lossy && bytes.length <= targetBytes) return { data: bytes, name, status: "unchanged", reached: true };

  const [w, q] = MODES[mode] || [];
  let data, outName;
  if (kind === "image") {
    const img = await deps.openImage(bytes);
    const [colors, pngW] = PNG_MODES[mode] || [256, 2560];
    const png = img.quantize && (await img.quantize(colors, pngW));
    if (png && (byTarget ? png.length <= targetBytes : png.length <= bytes.length * 0.97)) {
      data = png;
      outName = `${stem}_compressed.png`;
    } else data = byTarget
      ? await shrinkToFit((s, qq) => { step(); return img.encode(s, qq); }, targetBytes, {
          startScale: fill ? 1 : Math.min(1, 1920 / img.width),
          minScale: Math.min(1, 320 / Math.min(img.width, img.height)),
          hi: fill ? 97 : 90,
        })
      : await img.encode(Math.min(1, w / img.width), q);
    outName ??= `${stem}_compressed.jpg`;
  } else if (kind === "pdf" || kind === "office" || kind === "zip") {
    const PDFLib = kind === "pdf" && (deps.PDFLib || (await deps.loadPDFLib())); // pdf-lib (525 KB) dimuat hanya saat ada PDF
    const build = (ww, qq) => { step(); return kind === "pdf" ? processPdf(PDFLib, bytes, deps.recode, ww, qq, deps.fflate, deps.recodeRaw) : processZip(deps.fflate, bytes, deps.recode, ww, qq); };
    data = byTarget ? await tryLevels(build, targetBytes, fill ? LEVELS_FILL : LEVELS) : await build(w, q);
    outName = `${stem}_compressed.${kind === "pdf" ? "pdf" : kind === "office" ? e : "zip"}`;
  } else { // teks & jenis lain: ZIP lossless, target tidak berlaku
    data = deps.fflate.zipSync({ [name]: [bytes, { level: 9 }] });
    outName = `${name}.zip`;
  }
  // Hemat kurang dari 3% dianggap tidak ada gunanya: jangan menyodorkan file yang sama dengan nama baru.
  if (data.length > bytes.length * 0.97) return { data: bytes, name, status: "nogain", reached: !byTarget || bytes.length <= targetBytes };
  return { data, name: outName, status: "ok", reached: !byTarget || !lossy || data.length <= targetBytes, ...(lossy ? {} : { lossless: true }) };
}
