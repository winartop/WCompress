// UPNG.js memanggil pako.deflate/inflate; fflate (sudah dimuat) menyediakan format zlib yang sama.
window.pako = { deflate: (d) => fflate.zlibSync(d, { level: 9 }), inflate: (d) => fflate.unzlibSync(d) };
