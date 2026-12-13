// Kolam Web Worker kecil: antrean, paralel, kemajuan, dan pembatalan. Tidak tahu apa pun soal kompresi,
// jadi bisa dipakai ulang dan dites di Node dengan Worker tiruan.

export const CANCELLED = "cancelled";

export class Pool {
  /** @param size jumlah worker paralel  @param make () => Worker  @param idleMs worker menganggur dihentikan setelah ini (membebaskan memori WASM) */
  constructor(size, make, idleMs = 30000) {
    Object.assign(this, { size, make, idleMs, idle: [], queue: [], active: 0, nextId: 1, timer: null });
  }

  /**
   * @param prepare () => Promise<{payload, transfer?}>  dipanggil baru saat ada worker kosong (hemat memori)
   * @param hooks   { onStart?(), onStep?(n) }
   * @returns { promise, cancel() }
   */
  submit(prepare, hooks = {}) {
    const task = { id: this.nextId++, prepare, hooks, done: false, worker: null };
    task.promise = new Promise((resolve, reject) => Object.assign(task, { resolve, reject }));
    this.queue.push(task);
    queueMicrotask(() => this.#pump());
    return { promise: task.promise, cancel: () => this.#cancel(task) };
  }

  #pump() {
    while (this.active < this.size && this.queue.length) {
      const task = this.queue.shift();
      this.active++;
      task.worker = this.idle.pop() || this.make();
      this.#run(task);
    }
  }

  async #run(task) {
    const w = task.worker;
    try {
      const { payload, transfer = [] } = await task.prepare();
      if (task.done) return; // dibatalkan saat menyiapkan file
      w.onmessage = ({ data: m }) => {
        if (task.done) return;
        if ("step" in m) return task.hooks.onStep?.(m.step);
        this.#release(task, w, true);
        "error" in m ? task.reject(new Error(m.error)) : task.resolve(m.result);
      };
      w.onerror = (e) => { if (task.done) return; this.#release(task, w, false); task.reject(new Error("worker")); };
      task.hooks.onStart?.();
      w.postMessage({ id: task.id, ...payload }, transfer);
    } catch (e) {
      if (!task.done) { this.#release(task, w, true); task.reject(e); }
    }
  }

  #release(task, w, reuse) {
    task.done = true;
    this.active--;
    w.onmessage = w.onerror = null;
    if (reuse) this.idle.push(w); else w.terminate();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (!this.active) this.idle.splice(0).forEach((x) => x.terminate()); }, this.idleMs);
    this.timer.unref?.(); // jangan menahan proses Node yang selesai
    queueMicrotask(() => this.#pump());
  }

  #cancel(task) {
    if (task.done) return;
    const i = this.queue.indexOf(task);
    if (i >= 0) { this.queue.splice(i, 1); task.done = true; return task.reject(new Error(CANCELLED)); }
    this.#release(task, task.worker, false); // sedang jalan: hentikan worker-nya, yang baru dibuat bila perlu
    task.reject(new Error(CANCELLED));
  }
}
