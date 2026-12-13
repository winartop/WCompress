import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { EN, DYN, ERROR_CODES, t } from "../web/src/i18n.js";

const html = fs.readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
const read = (f) => fs.readFileSync(new URL("../web/src/" + f, import.meta.url), "utf8");

test("setiap data-i18n di index.html punya terjemahan English", () => {
  const keys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1])
    .concat([...html.matchAll(/data-i18n-attr="([^"]+)"/g)].flatMap((m) => m[1].split(";").map((p) => p.split(":")[1])));
  assert.ok(keys.length > 30);
  assert.deepEqual(keys.filter((k) => !(k in EN)), []);
});

test("kamus dinamis id dan en punya kunci yang sama", () => {
  assert.deepEqual(Object.keys(DYN.id).sort(), Object.keys(DYN.en).sort());
});

test("t() mengganti variabel dan mengembalikan kunci tak dikenal", () => {
  assert.equal(t("st.saved", { pct: 42 }), "hemat 42%");
  assert.equal(t("tidak.ada"), "tidak.ada");
});

test("kode galat yang dilempar kode sumber semuanya punya terjemahan", () => {
  const thrown = [...(read("core.js") + read("pool.js") + read("app.js")).matchAll(/new Error\("([a-z]+)"\)/g)].map((m) => m[1]);
  assert.deepEqual(thrown.filter((c) => !ERROR_CODES.has(c) && !["encode", "zip-bomb"].includes(c)), []);
  assert.ok(/isHeic\(bytes\) \? "heic" : "badimage"/.test(read("canvas.js")));
});
