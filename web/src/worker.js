// Worker klasik: UMD dimuat dengan importScripts, modul ES lewat import() dinamis.
self.window = self; // UPNG.js membaca window.pako
importScripts("../vendor/fflate.js", "../vendor/pako-shim.js", "../vendor/UPNG.js");
const mods = Promise.all([import("./core.js"), import("./canvas.js")]);

onmessage = async ({ data: { id, bytes, name, opts } }) => {
  try {
    const [{ compress }, { openImage, recode, recodeRaw }] = await mods;
    const deps = {
      fflate: self.fflate, openImage, recode, recodeRaw,
      loadPDFLib: async () => { importScripts("../vendor/pdf-lib.min.js"); return self.PDFLib; },
      onStep: (() => { let n = 0; return () => postMessage({ id, step: ++n }); })(),
    };
    const result = await compress(deps, bytes, name, opts);
    postMessage({ id, result }, [result.data.buffer]);
  } catch (e) {
    postMessage({ id, error: String(e?.message || e) });
  }
};
