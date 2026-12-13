import test from "node:test";
import assert from "node:assert/strict";
import { Pool, CANCELLED } from "../web/src/pool.js";

// Worker tiruan: membalas setelah `delay` ms, menghitung 'step' sebelum selesai.
const made = [];
const fakeWorker = (delay = 5) => {
  const w = {
    terminated: false,
    postMessage({ id, n }) {
      this.t = setTimeout(() => {
        this.onmessage?.({ data: { id, step: 1 } });
        this.onmessage?.({ data: { id, result: { echo: n, worker: made.indexOf(this) } } });
      }, delay);
    },
    terminate() { this.terminated = true; clearTimeout(this.t); },
  };
  made.push(w);
  return w;
};
const job = (n) => async () => ({ payload: { n } });

test("pool: semua tugas selesai dan hasil sesuai", async () => {
  const pool = new Pool(2, () => fakeWorker());
  const rs = await Promise.all([1, 2, 3, 4, 5].map((n) => pool.submit(job(n)).promise));
  assert.deepEqual(rs.map((r) => r.echo), [1, 2, 3, 4, 5]);
});

test("pool: paralel tidak melebihi ukuran, worker dipakai ulang", async () => {
  made.length = 0;
  let maxActive = 0;
  const pool = new Pool(2, () => fakeWorker(15));
  const hs = [1, 2, 3, 4, 5, 6].map((n) => pool.submit(job(n), { onStart: () => { maxActive = Math.max(maxActive, pool.active); } }));
  await Promise.all(hs.map((h) => h.promise));
  assert.equal(maxActive, 2);
  assert.equal(made.length, 2); // 6 tugas, hanya 2 worker dibuat
});

test("pool: persiapan file baru dipanggil saat ada worker kosong (hemat memori)", async () => {
  made.length = 0;
  const prepared = [];
  const pool = new Pool(1, () => fakeWorker(10));
  const mk = (n) => async () => { prepared.push(n); return { payload: { n } }; };
  const hs = [1, 2, 3].map((n) => pool.submit(mk(n)));
  await new Promise((r) => setTimeout(r, 3));
  assert.deepEqual(prepared, [1]); // yang lain menunggu giliran
  await Promise.all(hs.map((h) => h.promise));
  assert.deepEqual(prepared, [1, 2, 3]);
});

test("pool: kemajuan (step) diteruskan ke hook", async () => {
  const steps = [];
  const pool = new Pool(1, () => fakeWorker());
  await pool.submit(job(1), { onStep: (n) => steps.push(n) }).promise;
  assert.deepEqual(steps, [1]);
});

test("pool: batal saat antre", async () => {
  const pool = new Pool(1, () => fakeWorker(20));
  const a = pool.submit(job(1)), b = pool.submit(job(2));
  b.cancel();
  await assert.rejects(b.promise, new RegExp(CANCELLED));
  assert.equal((await a.promise).echo, 1);
});

test("pool: batal saat berjalan menghentikan worker, tugas lain tetap jalan", async () => {
  made.length = 0;
  const pool = new Pool(1, () => fakeWorker(30));
  const a = pool.submit(job(1)), b = pool.submit(job(2));
  await new Promise((r) => setTimeout(r, 5));
  a.cancel();
  await assert.rejects(a.promise, new RegExp(CANCELLED));
  assert.ok(made[0].terminated);
  assert.equal((await b.promise).echo, 2);
  assert.equal(pool.active, 0);
});

test("pool: galat dari worker menolak tugas tanpa merusak antrean", async () => {
  const pool = new Pool(1, () => ({ postMessage({ id }) { setTimeout(() => this.onmessage({ data: { id, error: "rusak" } }), 1); }, terminate() {} }));
  await assert.rejects(pool.submit(job(1)).promise, /rusak/);
  await assert.rejects(pool.submit(job(2)).promise, /rusak/);
});

test("pool: worker menganggur dihentikan setelah idleMs, lalu dibuat lagi saat dibutuhkan", async () => {
  made.length = 0;
  const pool = new Pool(1, () => fakeWorker(1), 20);
  await pool.submit(job(1)).promise;
  assert.equal(made[0].terminated, false);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(made[0].terminated, true);
  assert.equal((await pool.submit(job(2)).promise).echo, 2);
  assert.equal(made.length, 2);
});
