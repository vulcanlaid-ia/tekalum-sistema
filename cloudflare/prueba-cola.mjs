// Prueba en Node (sin Chrome) del trabajo sin internet: la cola del adaptador contra el servidor real con SQLite en memoria.
// Cubre: números provisionales de cotización, choque guardado como copia aparte, "Guardar el mío", guardado permanente y el aviso "Todo subido".
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL, fileURLToPath } from "node:url"; import { DatabaseSync } from "node:sqlite";
const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const sq = new DatabaseSync(":memory:"); sq.exec(fs.readFileSync(RAIZ + "/schema.sql", "utf8"));
const sembrar = (col, id, data) => sq.prepare("INSERT OR REPLACE INTO docs (col,id,data,updated) VALUES (?,?,?,?)").run(col, id, JSON.stringify(data), "2026-11-01T00:00:00.000Z");
sembrar("_sistema", "sembrado", {}); sembrar("config", "contable", { numAsig: {} });
sembrar("cotizaciones", "qx", { numero: "COT-0010", cliente: { nombre: "Original" }, estado: "enviada" });
sembrar("egresos", "eg1", { f: "2026-12-10", cat: "servicios", valor: 100, tercero: "Luz", pagado: false, concepto: "Luz" });
const ord = (sql, a) => [...sql.matchAll(/\?(\d+)/g)].map((m) => { const v = a[+m[1] - 1]; return v === undefined ? null : v; });
const stmt = (sql, args = []) => ({ bind: (...a) => stmt(sql, a),
  run: async () => { const r = sq.prepare(sql.replace(/\?(\d+)/g, "?")).run(...ord(sql, args)); return { meta: { changes: r.changes } }; },
  first: async () => sq.prepare(sql.replace(/\?(\d+)/g, "?")).get(...ord(sql, args)) ?? null,
  all: async () => ({ results: sq.prepare(sql.replace(/\?(\d+)/g, "?")).all(...ord(sql, args)) }) });
const CUENTAS = { jefe: { clave: "j", rol: "admin", nombre: "Jefe" }, otro: { clave: "o", rol: "admin", nombre: "Otro" } };
const env = { DB: { prepare: (s) => stmt(s), batch: async (L) => { sq.exec("BEGIN"); try { for (const s of L) await s.run(); sq.exec("COMMIT"); } catch (e) { sq.exec("ROLLBACK"); throw e; } } }, CUENTAS: JSON.stringify(CUENTAS) };
const { onRequest } = await import(pathToFileURL(path.join(RAIZ, "functions/api/[[path]].js")).href);
let enLinea = true;
const servidor = async (u, metodo, ruta, body) => { const p = ruta.replace(/^\/api\//, "").split("?")[0].split("/").map(decodeURIComponent);
  return onRequest({ request: Object.assign(new Request("http://x" + ruta, { method: metodo, headers: { "x-usuario": u, "x-clave": CUENTAS[u].clave, "x-sid": "s", "content-type": "application/json" }, body }), { cf: {} }), env, params: { path: p } }); };
globalThis.fetch = async (url, o = {}) => { if (!enLinea) throw new TypeError("Failed to fetch"); const u = String(url); if (!u.startsWith("/api")) return new Response("", { status: 404 });
  const h = o.headers || {}; const r = await servidor(h["x-usuario"] || "jefe", o.method || "GET", u, o.body); return r; };
// ---- navegador mínimo ----
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
globalThis.localStorage = mem(); globalThis.sessionStorage = mem(); localStorage.setItem("vye-usuario", "jefe"); localStorage.setItem("vye-clave", "j");
const stores = { kv: new Map(), cola: new Map() }; let auto = 0;
const req = (fn) => { const q = {}; queueMicrotask(() => { q.result = fn(); q.onsuccess && q.onsuccess(); }); return q; };
const db = { transaction: (st) => { const s = stores[st], t = {}; const os = { get: (k) => req(() => structuredClone(s.get(k))), getAll: () => req(() => [...s.values()].map((v) => structuredClone(v))),
  put: (v, k) => req(() => { const key = st === "cola" ? v.n : k; s.set(key, structuredClone(v)); return key; }), add: (v) => req(() => { const n = ++auto; s.set(n, structuredClone({ ...v, n })); return n; }), delete: (k) => req(() => s.delete(k)) };
  t.objectStore = () => os; setTimeout(() => setTimeout(() => t.oncomplete && t.oncomplete(), 0), 0); return t; } };
globalThis.indexedDB = { open: () => { const r = {}; setTimeout(() => { r.result = db; r.onsuccess(); }, 0); return r; } };
const porId = new Map();
const el = (tag) => { const e = { tag, style: {}, dataset: {}, children: [], set id(v) { this._id = v; }, get id() { return this._id; }, setAttribute() {}, append(...c) { this.children.push(...c); }, appendChild(c) { this.children.push(c); if (c._id) porId.set(c._id, c); return c; }, remove() { porId.delete(this._id); }, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, textContent: "", innerHTML: "" }; return e; };
let clickH = null;
globalThis.document = { body: el("body"), createElement: el, getElementById: (id) => porId.get(id) || null, addEventListener(t, f) { if (t === "click") clickH = f; }, querySelector: () => null, visibilityState: "visible", hidden: false };
document.body.appendChild = (c) => { if (c._id) porId.set(c._id, c); return c; };
globalThis.window = globalThis; globalThis.addEventListener = () => {}; globalThis.setInterval = () => 0;
Object.defineProperty(globalThis, "navigator", { value: { onLine: true, userAgent: "Node", storage: { persisted: async () => false, persist: async () => { persistPedido = true; return true; } } }, configurable: true });
let persistPedido = false; globalThis.confirm = () => true; globalThis.toast = () => {};
new Function(fs.readFileSync(RAIZ + "/adaptador.js", "utf8"))();
const dbc = await window.claude.use("db");
let fallos = 0; const ver = (n, c, x) => { console.log((c ? "OK " : "✗ ") + n + (c ? "" : "  " + JSON.stringify(x))); if (!c) fallos++; };
const leer = (col, id) => { const f = sq.prepare("SELECT data FROM docs WHERE col=? AND id=?").get(col, id); return f ? JSON.parse(f.data) : null; };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
await dbc.collection("cotizaciones").get();
ver("carga inicial con internet", leer("cotizaciones", "qx") && (await dbc.collection("cotizaciones").get()).size === 1);
// ---- sin internet todo el día ----
enLinea = false; navigator.onLine = false;
await dbc.doc("cotizaciones/qx").set({ numero: "COT-0010", cliente: { nombre: "Cambio sin internet" }, estado: "enviada" });
await dbc.doc("cotizaciones/qnueva").set({ numero: "COT-0011-P", cliente: { nombre: "Nueva sin internet" }, estado: "borrador" });
await dbc.doc("egresos/eg1").set({ f: "2026-12-10", cat: "servicios", valor: 150, tercero: "Luz", pagado: false, concepto: "Luz corregida" });
ver("quedan 3 por subir", VYE_COLA.pendientes() === 3, VYE_COLA.pendientes());
ver("pidió guardar de forma permanente", persistPedido);
// mientras tanto, otra persona con internet cambia la misma cotización y el mismo egreso
await servidor("otro", "PUT", "/api/docs/cotizaciones/qx", JSON.stringify({ numero: "COT-0010", cliente: { nombre: "Cambio de la otra persona" }, estado: "aprobada" }));
await servidor("otro", "PUT", "/api/docs/egresos/eg1", JSON.stringify({ f: "2026-12-10", cat: "servicios", valor: 120, tercero: "Luz", pagado: false, concepto: "Luz de la otra" }));
await servidor("otro", "PUT", "/api/docs/cotizaciones/qotro", JSON.stringify({ numero: "COT-0011", cliente: { nombre: "Hecha por la otra persona" }, estado: "borrador" }));
// ---- cierre: vuelve el internet ----
await esperar(10);
enLinea = true; navigator.onLine = true;
await VYE_COLA.vaciar();
const cots = sq.prepare("SELECT id, data FROM docs WHERE col='cotizaciones'").all().map((r) => ({ id: r.id, ...JSON.parse(r.data) }));
const aparte = cots.find((c) => c.aparteDe);
ver("lo de la otra persona en la cotización se respeta", leer("cotizaciones", "qx").cliente.nombre === "Cambio de la otra persona");
ver("lo de este equipo quedó como cotización aparte, en borrador", aparte && aparte.cliente.nombre === "Cambio sin internet" && aparte.estado === "borrador" && aparte.aparteDe === "COT-0010", aparte);
ver("la cotización nueva sin internet recibe número definitivo sin repetir", /^COT-\d{4}$/.test(leer("cotizaciones", "qnueva").numero) && leer("cotizaciones", "qnueva").numero !== "COT-0011", leer("cotizaciones", "qnueva").numero);
const nums = cots.map((c) => c.numero); ver("ningún número repetido", new Set(nums).size === nums.length, nums);
ver("el egreso que chocó queda para decidir (no se pierde)", VYE_COLA.fallidos() === 1 && VYE_COLA.pendientes() === 0, [VYE_COLA.fallidos(), VYE_COLA.pendientes()]);
const pill = porId.get("vye-estado");
ver("con algo por decidir, el aviso es rojo (no dice todo subido)", pill && !pill.dataset.verde && /no se pudo subir/.test(pill.textContent), pill?.textContent);
// "Guardar el mío"
const dbCola = [...stores.cola.values()].find((e) => e.estado === "fallido");
ver("el choque guardó el código 409 para ofrecer Guardar el mío", dbCola?.codigo === 409, dbCola);
// simula el botón (mismo camino que el panel)
const btn = { dataset: { vp: "mio", n: String(dbCola.n) }, closest: () => btn, textContent: "" };
await clickH({ target: btn });
await esperar(20);
ver("Guardar el mío: el egreso queda con lo de este equipo", leer("egresos", "eg1").valor === 150, leer("egresos", "eg1"));
const pill2 = porId.get("vye-estado");
ver("cierre: aviso verde 'Todo subido y al día' con la hora", VYE_COLA.pendientes() === 0 && VYE_COLA.fallidos() === 0 && pill2?.dataset.verde && /Todo subido y al día/.test(pill2.textContent), pill2?.textContent);
console.log(pill2?.textContent);
process.exit(fallos ? 1 : 0);
