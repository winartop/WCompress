import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { detect, shrinkToFit, processZip, processPdf, compress } from "../web/src/core.js";

const require = createRequire(import.meta.url);
const fflate = require("../web/vendor/fflate.js");
const PDFLib = require("../web/vendor/pdf-lib.min.js");
const photo = new Uint8Array(readFileSync(new URL("./fixtures/photo.jpg", import.meta.url)));
const tiny = new Uint8Array(readFileSync(new URL("./fixtures/tiny.jpg", import.meta.url)));
const enc = (s) => new TextEncoder().encode(s);
const fakeRecode = async () => ({ data: tiny, width: 8, height: 8 });

test("detect: dari isi file, bukan ekstensi", () => {
  assert.equal(detect(photo, "x.txt"), "image");
  assert.equal(detect(enc("%PDF-1.7"), "x.bin"), "pdf");
  assert.equal(detect(enc("PK\x03\x04"), "a.docx"), "office");
  assert.equal(detect(enc("PK\x03\x04"), "a.zip"), "zip");
  assert.equal(detect(enc("a,b\n1,2"), "a.csv"), "text");
  assert.equal(detect(enc("BM is text"), "a.txt"), "text"); // "BM" tanpa .bmp bukan gambar
  assert.equal(detect(new Uint8Array(0), "a.xyz"), "other");
});

test("shrinkToFit: kualitas tertinggi yang muat", async () => {
  const encode = async (s, q) => ({ length: Math.round(s * s * q * 1000) });
  const r = await shrinkToFit(encode, 50000);
  assert.equal(r.length, 50000); // q=50 pada skala 1
});

test("shrinkToFit: perkecil skala bila kualitas minimum kebesaran", async () => {
  const encode = async (s, q) => ({ length: Math.round(s * s * q * 1000) });
  const r = await shrinkToFit(encode, 10000);
  assert.ok(r.length <= 10000);
});

test("shrinkToFit: berhenti di minScale walau target mustahil", async () => {
  const encode = async (s, q) => ({ length: Math.round(s * s * q * 1000) });
  const r = await shrinkToFit(encode, 1, { minScale: 0.5 });
  assert.equal(r.length, 10000); // 0.25 * 40 * 1000
});

function fakeDocx() {
  return fflate.zipSync({
    "[Content_Types].xml": [enc("<Types/>"), { level: 9 }],
    "word/document.xml": [enc("<w/>".repeat(100)), { level: 9 }],
    "word/media/image1.jpeg": [photo, { level: 0 }],
    "word/media/": [new Uint8Array(0), { level: 0 }],
  });
}

test("processZip: ganti gambar, semua entri lain utuh", async () => {
  const src = fakeDocx();
  const out = await processZip(fflate, src, fakeRecode, 1600, 65);
  const files = fflate.unzipSync(out);
  assert.deepEqual(Object.keys(files).sort(), Object.keys(fflate.unzipSync(src)).sort());
  assert.deepEqual(files["word/media/image1.jpeg"], tiny);
  assert.equal(new TextDecoder().decode(files["[Content_Types].xml"]), "<Types/>");
});

test("processZip: gambar yang hasilnya lebih besar dibiarkan", async () => {
  const out = await processZip(fflate, fakeDocx(), async () => ({ data: new Uint8Array(1e6) }), 1600, 65);
  assert.deepEqual(fflate.unzipSync(out)["word/media/image1.jpeg"], photo);
});

test("processZip: tolak bom ZIP", async () => {
  const bomb = fflate.zipSync({ "a.bin": [new Uint8Array(600 * 1024 * 1024), { level: 1 }] });
  await assert.rejects(processZip(fflate, bomb, fakeRecode, 1600, 65), /zip-bomb/);
});

async function pdfWithPhoto() {
  const doc = await PDFLib.PDFDocument.create();
  const img = await doc.embedJpg(photo);
  doc.addPage([200, 200]).drawImage(img, { x: 0, y: 0, width: 200, height: 150 });
  return doc.save();
}

test("processPdf: JPEG RGB diganti, PDF masih bisa dibuka & lebih kecil", async () => {
  const src = await pdfWithPhoto();
  const out = await processPdf(PDFLib, src, fakeRecode, 1600, 65);
  assert.ok(out.length < src.length);
  const reopened = await PDFLib.PDFDocument.load(out);
  assert.equal(reopened.getPageCount(), 1);
  const imgs = [...reopened.context.enumerateIndirectObjects()].filter(([, o]) => o.contents && o.dict.get(PDFLib.PDFName.of("Subtype")) === PDFLib.PDFName.of("Image"));
  assert.equal(imgs.length, 1);
  assert.equal(imgs[0][1].dict.get(PDFLib.PDFName.of("Width")).asNumber(), 8);
});

test("compress: file kecil dikembalikan apa adanya", async () => {
  const r = await compress({ fflate, PDFLib }, photo, "a.jpg", { mode: "target", targetBytes: 10 * 1024 * 1024 });
  assert.equal(r.status, "unchanged");
  assert.equal(r.data, photo);
});

test("compress: teks jadi ZIP lossless yang bisa dibuka lagi", async () => {
  const text = enc("baris,data\n".repeat(5000));
  const r = await compress({ fflate }, text, "data.csv", { mode: "balanced" });
  assert.equal(r.status, "ok");
  assert.equal(r.name, "data.csv.zip");
  assert.deepEqual(fflate.unzipSync(r.data)["data.csv"], text);
});

test("compress: file acak (tak bisa diperkecil) -> nogain, bukan hasil lebih besar", async () => {
  const noise = new Uint8Array(5000).map(() => Math.random() * 256);
  const r = await compress({ fflate }, noise, "x.bin", { mode: "balanced" });
  assert.equal(r.status, "nogain");
  assert.equal(r.data, noise);
});

test("compress: gambar lewat openImage palsu mencapai target", async () => {
  const openImage = async () => ({ width: 4000, height: 3000, encode: async (s, q) => new Uint8Array(Math.round(s * s * q * 1000)) });
  const big = new Uint8Array([0xff, 0xd8, 0xff, ...new Uint8Array(3_000_000)]);
  const r = await compress({ openImage }, big, "foto.jpg", { mode: "target", targetBytes: 500 * 1024 });
  assert.equal(r.status, "ok");
  assert.ok(r.reached && r.data.length <= 500 * 1024);
  assert.equal(r.name, "foto_compressed.jpg");
});

test("compress: mode seimbang tetap mengompres file yang sudah kecil (tidak 'sudah di bawah target')", async () => {
  const pdf = await pdfWithPhoto();
  const r = await compress({ PDFLib, recode: fakeRecode }, pdf, "a.pdf", { mode: "balanced" });
  assert.equal(r.status, "ok");
  assert.ok(r.data.length < pdf.length);
});

test("compress: mode maksimal memakai pengaturan lebih kecil daripada seimbang", async () => {
  const seen = [];
  const openImage = async () => ({ width: 4000, height: 3000, encode: async (s, q) => { seen.push([s, q]); return new Uint8Array(1000); } });
  const big = new Uint8Array([0xff, 0xd8, 0xff, ...new Uint8Array(100_000)]);
  await compress({ openImage }, big, "a.jpg", { mode: "balanced" });
  await compress({ openImage }, big, "a.jpg", { mode: "max" });
  assert.ok(seen[1][0] < seen[0][0] && seen[1][1] < seen[0][1]);
});

test("compress: video ditolak dengan pesan jelas, bukan 'hemat 0%'", async () => {
  await assert.rejects(compress({ fflate }, enc("....ftypqt"), "post 4.mov", { mode: "balanced" }), { message: "media" });
});

test("compress: hemat <3% dianggap nogain", async () => {
  const almost = new Uint8Array(100_000).map((_, i) => (i * 7919) % 251); // hampir tak terkompresi
  const r = await compress({ fflate }, almost, "x.bin", { mode: "balanced" });
  assert.ok(r.status === "nogain" || r.data.length <= almost.length * 0.97);
});

test("canvas.js & app modul bisa dimuat (tanpa error sintaks)", async () => {
  const m = await import("../web/src/canvas.js"); // API browser hanya dipakai di dalam fungsi, jadi aman diimpor di Node
  assert.equal(typeof m.openImage, "function");
  assert.equal(typeof m.recode, "function");
});

const flatImg = (png) => async () => ({ width: 2000, height: 3000, quantize: async () => png, encode: async () => new Uint8Array(900_000) });
const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, ...new Uint8Array(500_000)]);

test("compress: screenshot PNG datar tetap PNG berpalet bila lebih kecil", async () => {
  const r = await compress({ openImage: flatImg(new Uint8Array(100_000)) }, pngBytes, "shot.png", { mode: "balanced" });
  assert.equal(r.name, "shot_compressed.png");
  assert.equal(r.data.length, 100_000);
});

test("compress: PNG berpalet yang tidak menghemat dilewati, jatuh ke JPEG", async () => {
  const deps = { openImage: async () => ({ width: 2000, height: 3000, quantize: async () => new Uint8Array(499_000), encode: async () => new Uint8Array(100_000) }) };
  const r = await compress(deps, pngBytes, "shot.png", { mode: "balanced" });
  assert.equal(r.name, "shot_compressed.jpg");
});

test("compress: target tidak tercapai oleh PNG berpalet -> jatuh ke JPEG", async () => {
  const deps = { openImage: async () => ({ width: 2000, height: 3000, quantize: async () => new Uint8Array(150_000), encode: async () => new Uint8Array(60_000) }) };
  const r = await compress(deps, pngBytes, "shot.png", { mode: "target", targetBytes: 100_000 });
  assert.equal(r.name, "shot_compressed.jpg");
  assert.ok(r.data.length <= 100_000);
});

test("detect: HEIC dan AVIF dikenali dari 'ftyp', bukan ekstensi", () => {
  const ftyp = (brand) => new Uint8Array([0, 0, 0, 24, ...enc("ftyp" + brand)]);
  assert.equal(detect(ftyp("heic"), "IMG_1.HEIC"), "image");
  assert.equal(detect(ftyp("avif"), "x.bin"), "image");
  assert.equal(detect(ftyp("qt  "), "post.mov"), "media"); // MOV bukan gambar: video, ditolak
});

test("shrinkToFit: opsi 'isi' (hi lebih tinggi) mendekati batas", async () => {
  const encode = async (s, q) => ({ length: Math.round(s * s * q * 1000) });
  const normal = await shrinkToFit(encode, 95000);
  const fill = await shrinkToFit(encode, 95000, { hi: 97 });
  assert.equal(normal.length, 90000);
  assert.equal(fill.length, 95000);
});

test("compress: fill=true memakai kualitas/resolusi lebih tinggi daripada tanpa fill", async () => {
  const calls = { off: [], on: [] };
  const mk = (arr) => async () => ({ width: 4000, height: 3000, encode: async (s, q) => { arr.push([s, q]); return new Uint8Array(Math.round(s * s * q * 1000)); } });
  const big = new Uint8Array([0xff, 0xd8, 0xff, ...new Uint8Array(900_000)]);
  const target = 95_000;
  const off = await compress({ openImage: mk(calls.off) }, big, "a.jpg", { mode: "target", targetBytes: target });
  const on = await compress({ openImage: mk(calls.on) }, big, "a.jpg", { mode: "target", targetBytes: target, fill: true });
  assert.ok(on.data.length > off.data.length && on.data.length <= target);
  assert.equal(calls.on[0][0], 1); // mulai dari resolusi asli, bukan 1920 px
});

test("compress: onStep dipanggil tiap percobaan encode", async () => {
  let steps = 0;
  const openImage = async () => ({ width: 100, height: 100, encode: async (s, q) => new Uint8Array(Math.round(q * 10)) });
  const big = new Uint8Array([0xff, 0xd8, 0xff, ...new Uint8Array(100_000)]);
  await compress({ openImage, onStep: () => steps++ }, big, "a.jpg", { mode: "target", targetBytes: 500 });
  assert.ok(steps >= 5);
});

test("processPdf: deflate ulang aliran Flate tetap menghasilkan PDF valid & tak lebih besar", async () => {
  const doc = await PDFLib.PDFDocument.create();
  const page = doc.addPage();
  for (let i = 0; i < 40; i++) page.drawText("baris teks berulang ".repeat(5), { x: 10, y: 10 + i * 12, size: 8 });
  const src = await doc.save({ useObjectStreams: false });
  const a = await processPdf(PDFLib, src, fakeRecode, 1600, 65);
  const b = await processPdf(PDFLib, src, fakeRecode, 1600, 65, fflate);
  assert.ok(b.length <= a.length);
  assert.equal((await PDFLib.PDFDocument.load(b)).getPageCount(), 1);
});

test("processPdf: gambar dengan ColorSpace berupa rujukan tidak langsung ('9 0 R') tetap dikompres", async () => {
  const doc = await PDFLib.PDFDocument.create();
  const img = await doc.embedJpg(photo);
  doc.addPage([200, 200]).drawImage(img, { x: 0, y: 0, width: 200, height: 150 });
  await doc.flush(); // pdf-lib baru menulis objek gambar saat flush
  const stream = doc.context.lookup(img.ref);
  stream.dict.set(PDFLib.PDFName.of("ColorSpace"), doc.context.register(PDFLib.PDFName.of("DeviceRGB"))); // seperti PDF dari aplikasi scan
  const src = await doc.save();
  const out = await processPdf(PDFLib, src, fakeRecode, 1600, 65);
  assert.ok(out.length < src.length, "gambar harus diganti");
});

test("processPdf: gambar Flate RGB mentah (tanpa predictor) jadi JPEG dan PDF mengecil", async () => {
  const { PDFDocument, PDFName } = PDFLib, w = 64, h = 64;
  const raw = new Uint8Array(w * h * 3).map((_, i) => (i * 7) & 255);
  const doc = await PDFDocument.create();
  const ref = doc.context.register(doc.context.stream(fflate.zlibSync(raw, { level: 0 }), {
    Type: "XObject", Subtype: "Image", Width: w, Height: h, ColorSpace: "DeviceRGB", BitsPerComponent: 8, Filter: "FlateDecode",
  }));
  doc.addPage().node.set(PDFName.of("Res"), ref);
  const src = await doc.save();
  const recodeRaw = async (px, ww, hh) => { assert.equal(px.length, w * h * 3); return { data: tiny, width: 8, height: 8 }; };
  const out = await processPdf(PDFLib, src, fakeRecode, 1600, 65, fflate, recodeRaw);
  assert.ok(out.length < src.length);
  const img = [...(await PDFDocument.load(out)).context.enumerateIndirectObjects()].map(([, o]) => o).find((o) => o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image"));
  assert.equal(img.dict.get(PDFName.of("Filter")), PDFName.of("DCTDecode"));
});
