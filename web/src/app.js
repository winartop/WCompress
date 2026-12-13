// UI: mode, antrean file, daftar hasil, pratinjau. Kompresi: core.js (logika), canvas.js (gambar), pool.js + worker.js (paralel).
import { Pool, CANCELLED } from "./pool.js";
import { compress } from "./core.js";
import { openImage, recode, recodeRaw } from "./canvas.js";
import { t, getLang, setLang, ERROR_CODES } from "./i18n.js";

const $ = (id) => document.getElementById(id);
const MAX_MB = 200, MIN_KB = 20;
const fmt = (n) => (n >= 1048576 ? (n / 1048576).toFixed(2) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
const ICON = {
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

function el(tag, props = {}, html) {
  const n = Object.assign(document.createElement(tag), props);
  if (html) n.innerHTML = html;
  return n;
}

// ---------- Pemroses: Web Worker paralel; bila tak didukung, thread utama satu per satu ----------
const loadScript = (src) => new Promise((ok, fail) => document.head.append(Object.assign(document.createElement("script"), { src, onload: ok, onerror: () => fail(new Error("pdfload")) })));
const mainDeps = { fflate: window.fflate, openImage, recode, recodeRaw, loadPDFLib: () => (window.PDFLib ? window.PDFLib : loadScript("vendor/pdf-lib.min.js").then(() => window.PDFLib)) };
const pool = typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined"
  ? new Pool(Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)), () => new Worker("src/worker.js"))
  : null;
let mainChain = Promise.resolve();

/** Mulai memproses satu file. File baru dibaca ke memori saat gilirannya tiba. */
function start(file, opts, hooks) {
  const read = async () => {
    if (!file.size) throw new Error("empty");
    if (file.size > MAX_MB * 1048576) throw new Error("toobig");
    return new Uint8Array(await file.arrayBuffer());
  };
  if (pool) return pool.submit(async () => { const bytes = await read(); return { payload: { bytes, name: file.name, opts }, transfer: [bytes.buffer] }; }, hooks);
  let cancelled = false;
  const promise = (mainChain = mainChain.then(async () => {
    if (cancelled) throw new Error(CANCELLED);
    hooks.onStart?.();
    return compress({ ...mainDeps, onStep: (() => { let n = 0; return () => hooks.onStep?.(++n); })() }, await read(), file.name, opts);
  }));
  mainChain = promise.catch(() => {});
  return { promise, cancel: () => { cancelled = true; } };
}

// ---------- Mode & target ----------
const MODES = ["balanced", "max", "target"];
let mode = MODES.includes(localStorage.getItem("mode")) ? localStorage.getItem("mode") : "balanced";
const target = $("target");

function setMode(m) {
  mode = m;
  localStorage.setItem("mode", m);
  document.querySelectorAll("#modes button").forEach((b) => b.setAttribute("aria-checked", b.dataset.mode === m));
  $("modeHint").textContent = t("hint." + m);
  $("targetBox").hidden = m !== "target";
  paintTarget();
}
/** Badge + ringkasan di kartu Hasil */
function paintTarget() {
  // kalau cocok chip, pakai labelnya ("1 MB")
  const kb = target.value || "500", chip = document.querySelector(`#chips button[data-kb="${kb}"]`);
  const size = chip ? chip.textContent : `${kb} KB`, name = t("mode." + mode);
  $("badge").textContent = mode === "target" ? t("badge.target", { kb: size, mode: name }) : t("badge.mode", { mode: name });
  $("emptySub").textContent = t("empty.sub", { mode: mode === "target" ? `${name} (${size})` : name });
}
const syncChips = () => document.querySelectorAll("#chips button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.kb === target.value));
document.querySelectorAll("#modes button").forEach((b) => (b.onclick = () => setMode(b.dataset.mode)));
document.querySelectorAll("#chips button").forEach((b) => (b.onclick = () => { target.value = b.dataset.kb; syncChips(); paintTarget(); }));
target.oninput = () => { syncChips(); paintTarget(); };
setMode(mode);
syncChips();

// ---------- Input file ----------
const drop = $("drop"), pick = $("pick"), list = $("list");
drop.onclick = () => pick.click();
drop.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick.click(); } };
pick.onchange = () => { add(pick.files); pick.value = ""; };
drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); };
drop.ondragleave = () => drop.classList.remove("over");
drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("over"); add(e.dataTransfer.files); };
addEventListener("paste", (e) => { if (e.clipboardData.files.length) add(e.clipboardData.files); });

// ---------- Daftar hasil ----------
const items = new Map(); // li -> { handle, file, name?, data?, url? }

function sync() {
  $("empty").hidden = list.children.length > 0;
  $("all").hidden = [...items.values()].filter((i) => i.data).length < 2;
  $("clear").hidden = list.children.length === 0;
}

function remove(li) {
  const it = items.get(li);
  it?.handle?.cancel();
  if (it?.url) URL.revokeObjectURL(it.url);
  items.delete(li);
  li.remove();
  sync();
}

const setStatus = (li, html) => (li.querySelector("small").innerHTML = html);
const setActions = (li, ...nodes) => { li.querySelector(".acts")?.remove(); li.append(el("div", { className: "acts" })); li.lastChild.append(...nodes); };
/** Tombol bertulisan terjemahan; kunci disimpan agar bisa diterjemahkan ulang. */
const tbtn = (k, props) => { const b = el("button", { ...props, textContent: t(k) }); b.dataset.k = k; return b; };
const deleteBtn = (li) => el("button", { className: "icon-btn", title: t("btn.del"), ariaLabel: t("btn.delAria"), onclick: () => remove(li) }, ICON.x);

function add(files) {
  const opts = mode === "target"
    ? { mode, targetBytes: Math.max(+target.value || 500, MIN_KB) * 1024, fill: $("fill").checked }
    : { mode };
  for (const file of files) {
    const li = el("li", { className: "item" }, '<div class="spin"></div><div class="name"><div class="fn"></div><small></small></div>');
    setStatus(li, t("st.wait"));
    li.querySelector(".fn").textContent = file.name;
    const handle = start(file, opts, {
      onStart: () => setStatus(li, t("st.run")),
      onStep: (n) => setStatus(li, t("st.step", { n })),
    });
    items.set(li, { handle, file });
    setActions(li, tbtn("btn.cancel", { className: "btn ghost", onclick: () => remove(li) }));
    handle.promise.then((r) => done(li, file, r), (e) => fail(li, e));
    list.prepend(li);
  }
  sync();
  if (matchMedia("(max-width:767px)").matches) $("results").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); // HP: hasil di bawah. 768 = breakpoint CSS
}

function fail(li, e) {
  if (!li.isConnected) return;
  const m = String(e.message || e);
  const code = /encrypt/i.test(m) ? "encrypted" : m === "zip-bomb" ? "zipbomb" : ERROR_CODES.has(m) ? m : "generic";
  li.querySelector(".spin")?.remove();
  li.classList.add("err");
  li.dataset.err = code; // dipakai untuk menerjemahkan ulang saat bahasa diganti
  setStatus(li, t("err." + code, { mb: MAX_MB }));
  setActions(li, deleteBtn(li));
  sync();
}

/** Teks status hasil; dipanggil lagi saat bahasa diganti. */
function paintResult(li) {
  const r = JSON.parse(li.dataset.res), saved = `<span class="save">${t("st.saved", { pct: r.pct })}</span>`;
  const note = r.status === "unchanged" ? t("st.unchanged")
    : r.status === "nogain" ? t("st.nogain")
    : r.lossless ? `${saved} · ${t("st.zip")}`
    : !r.reached ? `<span class="warn">${t("st.miss", { pct: r.pct })}</span>`
    : saved;
  setStatus(li, `${fmt(r.from)} → ${fmt(r.to)} · ${note}`);
}

function done(li, file, r) {
  if (!li.isConnected) return;
  const pct = Math.round((1 - r.data.length / file.size) * 100);
  li.querySelector(".spin")?.remove();
  li.dataset.res = JSON.stringify({ from: file.size, to: r.data.length, status: r.status, lossless: !!r.lossless, reached: r.reached, pct });
  paintResult(li);
  const w = Math.max(2, Math.min(100, (r.data.length / file.size) * 100));
  li.querySelector(".name").append(el("div", { className: "bar", role: "img" }, `<i style="width:${w}%"></i>`));
  Object.assign(li.querySelector(".bar").dataset, { w: Math.round(w) });
  li.querySelector(".bar").setAttribute("aria-label", t("bar.aria", { pct: Math.round(w) }));

  const url = URL.createObjectURL(new Blob([r.data]));
  Object.assign(items.get(li), { name: r.name, data: r.data, url });
  const acts = [];
  if (r.status === "ok" && /\.(jpe?g|png)$/i.test(r.name)) { // hasil gambar: ada pratinjau
    li.prepend(el("button", { className: "thumb", title: t("btn.thumb"), ariaLabel: t("btn.thumbAria"), onclick: () => compare(li) }, `<img src="${url}" alt="">`));
    acts.push(tbtn("btn.compare", { className: "btn ghost", onclick: () => compare(li) }));
  }
  acts.push(el("a", { className: "btn", href: url, download: r.name, textContent: t("btn.dl") }), deleteBtn(li));
  setActions(li, ...acts);
  sync();
}

$("clear").onclick = () => [...list.children].forEach(remove);

$("all").onclick = () => {
  const seen = new Map(), files = {};
  for (const it of items.values()) {
    if (!it.data) continue;
    const n = seen.get(it.name) || 0; // nama kembar diberi nomor
    seen.set(it.name, n + 1);
    files[n ? it.name.replace(/(\.[^.]+)?$/, ` (${n})$1`) : it.name] = [it.data, { level: 0 }];
  }
  const url = URL.createObjectURL(new Blob([window.fflate.zipSync(files)]));
  el("a", { href: url, download: "hasil-kompres.zip" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

// ---------- Pratinjau sebelum / sesudah ----------
const dlg = $("cmp");
let origUrl;
function compare(li) {
  const it = items.get(li);
  origUrl = URL.createObjectURL(it.file);
  $("cmpA").src = origUrl;
  $("cmpB").src = it.url;
  $("cmpTitle").textContent = `${it.file.name}: ${fmt(it.file.size)} → ${fmt(it.data.length)}`;
  $("cmpRange").value = 50;
  dlg.style.setProperty("--p", "50%");
  dlg.showModal();
}
$("cmpRange").oninput = (e) => dlg.style.setProperty("--p", e.target.value + "%");
$("cmpClose").onclick = () => dlg.close();
dlg.onclose = () => { URL.revokeObjectURL(origUrl); $("cmpA").removeAttribute("src"); $("cmpB").removeAttribute("src"); };
dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); }; // klik latar menutup

// ---------- Bahasa ----------
/** Teks yang dibuat JS (bukan HTML statis) diperbarui saat bahasa berganti. */
function relabel() {
  setMode(mode);
  // .on = bahasa aktif
  $("langTxt").innerHTML = ["id", "en"].map((l) => `<span${l === getLang() ? ' class="on"' : ""}>${l.toUpperCase()}</span>`).join('<span class="sep"> / </span>');
  $("lang").lang = getLang() === "en" ? "id" : "en";
  for (const li of list.children) {
    if (li.dataset.err) setStatus(li, t("err." + li.dataset.err, { mb: MAX_MB }));
    else if (li.dataset.res) paintResult(li);
    const q = (sel) => li.querySelector(sel);
    q(".bar")?.setAttribute("aria-label", t("bar.aria", { pct: q(".bar").dataset.w }));
    q(".thumb")?.setAttribute("title", t("btn.thumb"));
    q(".thumb")?.setAttribute("aria-label", t("btn.thumbAria"));
    li.querySelectorAll(".acts .icon-btn").forEach((b) => { b.title = t("btn.del"); b.setAttribute("aria-label", t("btn.delAria")); });
    li.querySelectorAll(".acts .btn").forEach((b) => { const k = b.matches("a") ? "btn.dl" : b.dataset.k; if (k) b.textContent = t(k); });
  }
}
$("lang").onclick = () => { setLang(getLang() === "en" ? "id" : "en"); relabel(); };
setLang(getLang()); // terapkan bahasa tersimpan / bahasa browser pada teks statis
relabel();

// ---------- Tema & pasang aplikasi ----------
$("theme").onclick = () => {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = t;
  localStorage.setItem("theme", t);
};
let installEvent;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvent = e; $("install").hidden = false; });
addEventListener("appinstalled", () => ($("install").hidden = true));
$("install").onclick = () => { installEvent?.prompt(); installEvent = null; $("install").hidden = true; };

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {}); // offline hanya di https/localhost
sync();
