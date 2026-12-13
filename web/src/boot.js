// Dijalankan sebelum halaman digambar: tema dan bahasa sudah benar sejak frame pertama (tanpa berkedip).
// Berkas terpisah (bukan inline) agar Content-Security-Policy bisa melarang skrip inline.
(() => {
  const root = document.documentElement, store = localStorage;
  root.lang = store.getItem("lang") || ((navigator.language || "").toLowerCase().startsWith("id") ? "id" : "en");
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => (root.dataset.theme = store.getItem("theme") || (dark.matches ? "dark" : "light"));
  apply();
  dark.addEventListener("change", apply); // ikut berubah bila sistem berganti tema dan pengguna belum memilih sendiri
})();
