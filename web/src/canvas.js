import { ascii } from "./core.js";
// Decode/encode gambar. Satu-satunya tempat yang menyentuh API gambar browser.
// Jalan di thread utama maupun di Web Worker (OffscreenCanvas bila ada).
// JPEG: mozjpeg (WASM, ~38% lebih kecil pada kualitas setara). PNG datar: UPNG berpalet. Cadangan: encoder bawaan browser.

const makeCanvas = (w, h) =>
  typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });

const toBlob = (c, type, q) =>
  c.convertToBlob ? c.convertToBlob({ type, quality: q }) : new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), type, q));
const toBytes = async (blob) => new Uint8Array(await blob.arrayBuffer());

const isPng = (b) => b[0] === 0x89 && ascii(b, 1, 3) === "PNG";
const isHeic = (b) => ascii(b, 4, 4) === "ftyp" && /^(heic|heix|hevc|mif1|msf1)$/.test(ascii(b, 8, 4));

// ---------- mozjpeg (dimuat saat pertama dipakai, bukan saat halaman dibuka) ----------
let moz;
const mozjpeg = () => (moz ??= import("../vendor/mozjpeg/mozjpeg_enc.js").then((m) => m.default({ noInitialRun: true })).catch(() => null));
const MOZ = { baseline: false, arithmetic: false, progressive: true, optimize_coding: true, smoothing: 0, color_space: 3, quant_table: 3,
  trellis_multipass: false, trellis_opt_zero: false, trellis_opt_table: false, trellis_loops: 1, auto_subsample: true, chroma_subsample: 2, separate_chroma_quality: false };

const pixels = (canvas) => canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);

async function encodeJpeg(canvas, q) {
  const m = await mozjpeg();
  if (!m) return toBytes(await toBlob(canvas, "image/jpeg", q / 100));
  const { data, width, height } = pixels(canvas);
  return new Uint8Array(m.encode(data, width, height, { ...MOZ, quality: q, chroma_quality: q })); // salinan, bukan tampilan memori WASM
}

// ---------- PNG datar (screenshot/grafik): ribuan warna unik, foto puluhan ribu ----------
const FLAT_MAX_COLORS = 6000;
function isFlat(canvas) {
  const { data } = pixels(canvas);
  const step = Math.max(1, Math.floor(data.length / 4 / 400000)) * 4, seen = new Set();
  for (let i = 0; i < data.length; i += step) {
    seen.add((data[i] << 24) | (data[i + 1] << 16) | (data[i + 2] << 8) | data[i + 3]);
    if (seen.size > FLAT_MAX_COLORS) return false;
  }
  return true;
}

// PNG berpalet lewat UPNG: jauh lebih kecil untuk screenshot dan tetap tajam, transparansi terjaga.
const quantizePng = (canvas, colors) => {
  const { data, width, height } = pixels(canvas);
  return new Uint8Array(globalThis.UPNG.encode([data.buffer], width, height, colors));
};

async function draw(bmp, scale, whiteBg) {
  const c = makeCanvas(Math.max(1, Math.round(bmp.width * scale)), Math.max(1, Math.round(bmp.height * scale)));
  const x = c.getContext("2d");
  if (whiteBg) { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); } // JPEG tak punya transparansi
  x.drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}

const decode = (data, type) => createImageBitmap(new Blob([data], type ? { type } : undefined)); // EXIF diputar otomatis

export async function openImage(bytes) {
  let bmp;
  try { bmp = await decode(bytes); } catch {
    throw new Error(isHeic(bytes) ? "heic" : "badimage"); // kode, diterjemahkan oleh UI (i18n.js)
  }
  const info = {
    width: bmp.width, height: bmp.height,
    encode: async (s, q) => encodeJpeg(await draw(bmp, s, true), q),
  };
  // PNG datar: tawarkan jalur PNG berpalet agar teks tetap tajam.
  if (globalThis.UPNG && isPng(bytes) && isFlat(await draw(bmp, 1, false))) {
    info.quantize = async (colors, maxW) => quantizePng(await draw(bmp, Math.min(1, maxW / bmp.width), false), colors);
  }
  return info;
}

export async function recode(data, mime, maxW, q) {
  let bmp;
  try { bmp = await decode(data, mime); } catch { return null; } // gagal decode: biarkan asli
  const c = await draw(bmp, Math.min(1, maxW / bmp.width), mime === "image/jpeg");
  const png = mime === "image/png" && globalThis.UPNG && isFlat(c) ? quantizePng(c, q >= 75 ? 256 : q >= 55 ? 128 : 64) : null;
  const out = { data: mime === "image/jpeg" ? await encodeJpeg(c, q) : png || (await toBytes(await toBlob(c, mime))), width: c.width, height: c.height };
  bmp.close();
  return out;
}

/** Piksel RGB mentah (gambar Flate di PDF) -> JPEG. */
export async function recodeRaw(rgb, w, h, maxW, q) {
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) { rgba[j] = rgb[i]; rgba[j + 1] = rgb[i + 1]; rgba[j + 2] = rgb[i + 2]; rgba[j + 3] = 255; }
  const bmp = await createImageBitmap(new ImageData(rgba, w, h));
  const c = await draw(bmp, Math.min(1, maxW / w), true);
  bmp.close();
  return { data: await encodeJpeg(c, q), width: c.width, height: c.height };
}
