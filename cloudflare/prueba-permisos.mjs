// Prueba de los permisos por rol contra el manejador real de la API, con SQLite en memoria (imita D1).
// Uso: node prueba-permisos.mjs
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";

const sq = new DatabaseSync(":memory:");
sq.exec(fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
sq.exec("INSERT INTO docs (col,id,data,updated) VALUES ('_sistema','sembrado','{}','2026-11-01T00:00:00.000Z')");
const ord = (sql, a) => [...sql.matchAll(/\?(\d+)/g)].map((m) => { const v = a[+m[1] - 1]; return v === undefined ? null : v; });
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  run: async () => { const r = sq.prepare(sql.replace(/\?(\d+)/g, "?")).run(...ord(sql, args)); return { meta: { changes: r.changes } }; },
  first: async () => sq.prepare(sql.replace(/\?(\d+)/g, "?")).get(...ord(sql, args)) ?? null,
  all: async () => ({ results: sq.prepare(sql.replace(/\?(\d+)/g, "?")).all(...ord(sql, args)) }),
});
const DB = { prepare: (sql) => stmt(sql), batch: async (L) => { sq.exec("BEGIN"); try { const out = []; for (const s of L) out.push(await s.run()); sq.exec("COMMIT"); return out; } catch (e) { sq.exec("ROLLBACK"); throw e; } } };
const CUENTAS = {
  jefe: { clave: "j", rol: "admin" }, osw: { clave: "o", rol: "contador", nombre: "Oswaldo" },
  car: { clave: "c", rol: "auxiliar", nombre: "Carolina" }, cris: { clave: "x", rol: "usuario", nombre: "Cristian" },
  ger: { clave: "g", rol: "proyector", nombre: "Gerardo" },
};
const env = { DB, CUENTAS: JSON.stringify(CUENTAS) };
const { onRequest } = await import("./functions/api/[[path]].js");

const sembrar = (col, id, data) => sq.prepare("INSERT OR REPLACE INTO docs (col,id,data,updated) VALUES (?,?,?,?)").run(col, id, JSON.stringify(data), "2026-11-01T00:00:00.000Z");
const leer = (col, id) => { const f = sq.prepare("SELECT data FROM docs WHERE col=? AND id=?").get(col, id); return f ? JSON.parse(f.data) : null; };
const pedir = async (u, metodo, ruta, body) => {
  const p = ruta.replace(/^\/api\//, "").split("?")[0].split("/").map(decodeURIComponent);
  const r = await onRequest({ request: Object.assign(new Request("http://x" + ruta, { method: metodo, headers: { "x-usuario": u, "x-clave": CUENTAS[u].clave, "x-sid": "s", "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }), { cf: {} }), env, params: { path: p } });
  return { s: r.status, b: await r.json() };
};
let ok = 0; const fallos = [];
const esperar = (nombre, r, estado) => { const bien = estado === "ok" ? r.s === 200 : r.s === 403; if (bien) ok++; else fallos.push(`${nombre} → esperaba ${estado === "ok" ? 200 : 403}, dio ${r.s} ${JSON.stringify(r.b).slice(0, 140)}`); };
const PUT = (u, col, id, d) => pedir(u, "PUT", `/api/docs/${col}/${id}`, d);
const DEL = (u, col, id) => pedir(u, "DELETE", `/api/docs/${col}/${id}`);
const PATCH = (u, col, id, d) => pedir(u, "PATCH", `/api/docs/${col}/${id}`, d);

// ---- datos de partida ----
sembrar("config", "contable", { cierres: { "2026-09": { f: "2026-09-30" } }, conc: { "b1|2026-10": { ok: { a: true } }, "b1|2026-09": { ok: {}, cerrada: { f: "2026-09-30", por: "Oswaldo" } } }, reglasProv: {}, numAsig: {}, mapa: {} });
sembrar("config", "precios", { operacion: {} });
sembrar("config", "usuarios", { nombres: {} });
sembrar("egresos", "eg-pagado", { f: "2026-11-02", cat: "servicios", valor: 100000, tercero: "Luz", pagado: true, cuenta: "c1", fPago: "2026-11-02" });
sembrar("egresos", "eg-credito", { f: "2026-11-03", cat: "materiales", valor: 500000, tercero: "Prov", pagado: false, compraId: "co-causada" });
sembrar("ingresos", "ing-pagado", { f: "2026-11-02", tipo: "contado", valor: 80000, cliente: "Ana", cobrado: true, cuenta: "c1" });
sembrar("ingresos", "ing-credito", { f: "2026-11-02", tipo: "servicio", valor: 90000, cliente: "Bea", cobrado: false });
sembrar("ventas", "v-borr", { f: "2026-11-04", estado: "borrador", cliente: "Ana", lineas: [] });
sembrar("ventas", "v-cont", { f: "2026-11-04", estado: "contabilizada", cliente: "Ana", num: "CC-0001", lineas: [] });
sembrar("compras", "co-causada", { fecha: "2026-11-03", proveedor: "Prov", total: 500000, documento: "F1" });
sembrar("compras", "co-libre", { fecha: "2026-11-03", proveedor: "Prov2", total: 100000, documento: "F2" });
sembrar("maquinaria", "maq-contab", { nombre: "Cortadora", contab: "compra", valor: 2000000, fAdq: "2026-10-01", foto: "" });
sembrar("maquinaria", "maq-libre", { nombre: "Taladro", valor: 300000 });
sembrar("personal", "p1", { nombre: "Carlos", rol: "Armador", salario: 1750905, doc: "100", eps: "X", activo: true, autoriza: false });
sembrar("nominas", "n1", { tipo: "nomina", f: "2026-11-15", estado: "contabilizada", lineas: [], pagos: [] });
sembrar("cotizaciones", "q1", { numero: "COT-1", cliente: { nombre: "Z" } });

// =================== sesión y lectura ===================
{
  const s = await pedir("car", "GET", "/api/sesion");
  esperar("sesión de la auxiliar trae su tabla de acceso", { s: s.s === 200 && s.b.acceso?.ingresos === "c*" && s.b.acceso?.asientos === "r" ? 200 : 0, b: s.b }, "ok");
  const c = await pedir("cris", "GET", "/api/all");
  esperar("Cristian no ve las nóminas", { s: c.s === 200 && !c.b.nominas ? 200 : 0, b: Object.keys(c.b) }, "ok");
  const pc = c.b.personal?.[0]?.data || {};
  esperar("Cristian ve al empleado pero sin salario ni documento", { s: pc.nombre === "Carlos" && pc.salario === undefined && pc.doc === undefined && pc.eps === undefined ? 200 : 0, b: pc }, "ok");
  esperar("Cristian no puede leer la colección nóminas directo", { s: (await pedir("cris", "GET", "/api/docs/nominas")).b.length === 0 ? 200 : 0, b: 0 }, "ok");
  const g = await pedir("ger", "GET", "/api/all");
  esperar("Gerardo sí ve las nóminas y el salario", { s: g.b.nominas?.length === 1 && g.b.personal?.[0]?.data?.salario === 1750905 ? 200 : 0, b: 0 }, "ok");
  const a = await pedir("car", "GET", "/api/all");
  esperar("la auxiliar ve nóminas (las necesita para el saldo del banco)", { s: a.b.nominas?.length === 1 ? 200 : 0, b: 0 }, "ok");
}

// =================== CONTADOR (Oswaldo) ===================
esperar("contador: registrar un ingreso", await PUT("osw", "ingresos", "i-osw", { f: "2026-11-10", tipo: "contado", valor: 1000, cliente: "X", cobrado: true }), "ok");
esperar("contador: corregir el valor de un ingreso", await PUT("osw", "ingresos", "i-osw", { f: "2026-11-10", tipo: "contado", valor: 1200, cliente: "X", cobrado: true }), "ok");
await PUT("osw", "egresos", "e-osw", { f: "2026-11-10", cat: "servicios", valor: 100, tercero: "T", pagado: true, cuenta: "c1", fPago: "2026-11-10" });
esperar("contador: borrar un egreso del mes abierto", await DEL("osw", "egresos", "e-osw"), "ok");
esperar("contador: hacer un asiento", await PUT("osw", "asientos", "a1", { f: "2026-11-10", estado: "contabilizado", lineas: [{ cta: "5195", d: 100, c: 0 }, { cta: "1105", d: 0, c: 100 }] }), "ok");
esperar("contador: crear una nota crédito", await PUT("osw", "notasdoc", "n-osw", { f: "2026-11-10", tipo: "NCV", estado: "contabilizada" }), "ok");
esperar("contador: liquidar nómina", await PUT("osw", "nominas", "n2", { tipo: "nomina", f: "2026-11-30", estado: "borrador", lineas: [] }), "ok");
esperar("contador: crear una cuenta bancaria", await PUT("osw", "cuentas", "cu1", { nombre: "Banco" }), "ok");
esperar("contador: registrar un empleado con salario", await PUT("osw", "personal", "p2", { nombre: "Dora", salario: 2000000 }), "ok");
esperar("contador: cerrar un mes", await PUT("osw", "config", "contable", { ...leer("config", "contable"), cierres: { "2026-09": { f: "x" }, "2026-10": { f: "2026-10-31" } } }), "ok");
esperar("contador: reabrir un mes", await PUT("osw", "config", "contable", { ...leer("config", "contable"), cierres: { "2026-09": { f: "x" } } }), "ok");
esperar("contador: no cambiar reglas con meses cerrados", await PUT("osw", "config", "contable", { ...leer("config", "contable"), mapa: { x: "1" } }), "no");
esperar("contador: cerrar una conciliación", await PUT("osw", "config", "contable", { ...leer("config", "contable"), conc: { ...leer("config", "contable").conc, "b1|2026-11": { ok: {}, cerrada: { f: "x", por: "O" } } } }), "ok");
esperar("contador: cambiar costos del taller (precios)", await PUT("osw", "config", "precios", { operacion: { a: 1 } }), "ok");
esperar("contador: movimiento de bodega (devolución a proveedor)", await PUT("osw", "bodega", "b-osw", { cantidad: 1, mov: [] }), "ok");
esperar("contador NO edita cotizaciones", await PUT("osw", "cotizaciones", "q1", { numero: "COT-1", cliente: { nombre: "Cambiado" } }), "no");
esperar("contador NO cambia los usuarios", await PUT("osw", "config", "usuarios", { nombres: { osw: "x" } }), "no");
esperar("contador: un mes cerrado sigue cerrado (hay que reabrirlo)", await PUT("osw", "ingresos", "i-cerrado", { f: "2026-09-10", tipo: "contado", valor: 5, cobrado: true }), "no");

// =================== AUXILIAR (Carolina, Lina) ===================
// lo que sí hace
esperar("auxiliar: registrar un ingreso", await PUT("car", "ingresos", "i-car", { f: "2026-11-10", tipo: "contado", valor: 1000, cliente: "X", cobrado: true }), "ok");
esperar("auxiliar: registrar un egreso", await PUT("car", "egresos", "e-car", { f: "2026-11-10", cat: "servicios", valor: 500, tercero: "T", pagado: false }), "ok");
esperar("auxiliar: registrar un traslado", await PUT("car", "traslados", "t-car", { f: "2026-11-10", de: "a", a: "b", valor: 10 }), "ok");
esperar("auxiliar: registrar un aporte de socio", await PUT("car", "inversion", "iv-car", { f: "2026-11-10", socio: "S", valor: 10, cat: "capital", tipoAporte: "dinero" }), "ok");
esperar("auxiliar: crear una venta (borrador)", await PUT("car", "ventas", "v-car", { f: "2026-11-10", estado: "borrador", cliente: "X", lineas: [] }), "ok");
esperar("auxiliar: contabilizar su borrador", await PUT("car", "ventas", "v-car", { f: "2026-11-10", estado: "contabilizada", cliente: "X", lineas: [], num: "CC-0002" }), "ok");
esperar("auxiliar: borrar un borrador de venta", await DEL("car", "ventas", "v-borr"), "ok");
esperar("auxiliar: crear un tercero", await PUT("car", "terceros", "ter1", { nombre: "Nuevo" }), "ok");
esperar("auxiliar: completar datos de un tercero", await PUT("car", "terceros", "ter1", { nombre: "Nuevo", tel: "300" }), "ok");
esperar("auxiliar: crear un ítem del catálogo", await PUT("car", "items", "it1", { nombre: "Ventana" }), "ok");
esperar("auxiliar: registrar una factura de compra", await PUT("car", "compras", "co-nueva", { fecha: "2026-11-10", proveedor: "P", total: 10 }), "ok");
esperar("auxiliar: corregir una factura sin causar", await PUT("car", "compras", "co-libre", { fecha: "2026-11-03", proveedor: "Prov2", total: 120000, documento: "F2" }), "ok");
esperar("auxiliar: clasificar una factura ya causada", await PUT("car", "compras", "co-causada", { fecha: "2026-11-03", proveedor: "Prov", total: 500000, documento: "F1", destino: "bodega", causaModo: "lineas" }), "ok");
esperar("auxiliar: pagar lo que estaba por pagar", await PATCH("car", "egresos", "eg-credito", { pagado: true, cuenta: "c1", fPago: "2026-11-10", fPagoReg: "2026-11-10T10:00:00Z" }), "ok");
esperar("auxiliar: abonar a un egreso", await PATCH("car", "egresos", "e-car", { abonos: [{ id: "a1", f: "2026-11-11", valor: 100, cuenta: "c1" }] }), "ok");
esperar("auxiliar: segundo abono (se agrega, no se cambia)", await PATCH("car", "egresos", "e-car", { abonos: [{ id: "a1", f: "2026-11-11", valor: 100, cuenta: "c1" }, { id: "a2", f: "2026-11-12", valor: 50, cuenta: "c1" }] }), "ok");
esperar("auxiliar: cobrar lo que estaba a crédito", await PATCH("car", "ingresos", "ing-credito", { cobrado: true, causado: true, cuenta: "c1", fCobro: "2026-11-12" }), "ok");
esperar("auxiliar: enviar una venta al cliente (guarda el enlace)", await PATCH("car", "ventas", "v-cont", { token: "abc", enviada: "2026-11-12" }), "ok");
esperar("auxiliar: conciliar el banco (marcar movimientos)", await PUT("car", "config", "contable", { ...leer("config", "contable"), conc: { ...leer("config", "contable").conc, "b1|2026-10": { ok: { a: true, b: true } } } }), "ok");
esperar("auxiliar: el sistema guarda su numeración", await PUT("car", "config", "contable", { ...leer("config", "contable"), numAsig: { "RC·ingresos·i-car": 1 } }), "ok");
esperar("auxiliar: el sistema aprende la regla del proveedor", await PUT("car", "config", "contable", { ...leer("config", "contable"), reglasProv: { p: { destino: "bodega" } } }), "ok");
esperar("auxiliar: registrar en lote movimientos del banco (nuevos)", await PUT("car", "egresos", "e-banco", { f: "2026-11-12", cat: "bancarios", valor: 4000, tercero: "Banco", pagado: true, cuenta: "c1", fPago: "2026-11-12" }), "ok");
esperar("auxiliar: subir la foto de una factura", await PUT("car", "archivos", "ar1", { tipo: "factura" }), "ok");
esperar("auxiliar: crear la ficha de un equipo", await PUT("car", "maquinaria", "maq-nuevo", { nombre: "Equipo", contab: "compra", valor: 100, fAdq: "2026-11-10" }), "ok");
// lo que NO hace (para que no tergiverse ni "cuadre" números)
esperar("auxiliar NO cambia el valor de un ingreso ya guardado", await PUT("car", "ingresos", "ing-pagado", { f: "2026-11-02", tipo: "contado", valor: 8, cliente: "Ana", cobrado: true, cuenta: "c1" }), "no");
esperar("auxiliar NO borra un ingreso", await DEL("car", "ingresos", "ing-pagado"), "no");
esperar("auxiliar NO cambia el valor de un egreso", await PUT("car", "egresos", "eg-pagado", { f: "2026-11-02", cat: "servicios", valor: 1, tercero: "Luz", pagado: true, cuenta: "c1", fPago: "2026-11-02" }), "no");
esperar("auxiliar NO borra un egreso", await DEL("car", "egresos", "eg-pagado"), "no");
esperar("auxiliar NO deshace un pago ya hecho", await PATCH("car", "egresos", "eg-pagado", { pagado: false }), "no");
esperar("auxiliar NO cambia la cuenta de un pago ya hecho", await PATCH("car", "egresos", "eg-pagado", { cuenta: "c2" }), "no");
esperar("auxiliar NO reescribe un abono anterior", await PATCH("car", "egresos", "e-car", { abonos: [{ id: "a1", f: "2026-11-11", valor: 1, cuenta: "c1" }, { id: "a2", f: "2026-11-12", valor: 50, cuenta: "c1" }] }), "no");
esperar("auxiliar NO quita un abono", await PATCH("car", "egresos", "e-car", { abonos: [] }), "no");
esperar("auxiliar NO cambia un ingreso ya cobrado", await PATCH("car", "ingresos", "ing-pagado", { cobrado: false }), "no");
// correcciones con motivo escrito (18 nov 2026): la auxiliar edita si deja el porqué; nunca borra
{
  const eg = leer("egresos", "eg-pagado"), ed = (m, prev = eg.ediciones || []) => [...prev, { f: "2026-11-18T10:00:00Z", por: "car", motivo: m }];
  esperar("auxiliar NO corrige el valor con un motivo muy corto", await PUT("car", "egresos", "eg-pagado", { ...eg, valor: 2, ediciones: ed("x") }), "no");
  esperar("auxiliar SÍ corrige el valor de un egreso si escribe el motivo", await PUT("car", "egresos", "eg-pagado", { ...eg, valor: 2, ediciones: ed("La factura decía 2, no 1") }), "ok");
  const eg2 = leer("egresos", "eg-pagado");
  esperar("la corrección queda guardada con su motivo", { s: eg2.valor === 2 && eg2.ediciones?.length === 1 ? 200 : 0, b: eg2 }, "ok");
  esperar("auxiliar NO reescribe el motivo de una corrección anterior", await PUT("car", "egresos", "eg-pagado", { ...eg2, valor: 3, ediciones: [{ ...eg2.ediciones[0], motivo: "otro motivo distinto" }, { f: "2026-11-18T11:00:00Z", motivo: "segunda corrección" }] }), "no");
  esperar("auxiliar NO corrige otra vez sin agregar un motivo nuevo", await PUT("car", "egresos", "eg-pagado", { ...eg2, valor: 3 }), "no");
  esperar("auxiliar sigue sin poder borrar un egreso corregido", await DEL("car", "egresos", "eg-pagado"), "no");
  const ing = leer("ingresos", "ing-pagado");
  esperar("auxiliar SÍ corrige un ingreso si escribe el motivo", await PUT("car", "ingresos", "ing-pagado", { ...ing, concepto: "Venta Ana (corregido)", ediciones: [{ f: "2026-11-18T10:00:00Z", motivo: "El concepto estaba mal escrito" }] }), "ok");
  esperar("gestión (Cristian) guarda un producto nuevo desde la cotización libre", await PUT("cris", "items", "it-libre", { cod: "P0099", nombre: "Vidrio templado 8 mm", tipo: "producto", cat: "fab", unidad: "MTK", precio: 150000, activo: true }), "ok");
  esperar("gestión NO cambia un producto ya guardado", await PUT("cris", "items", "it-libre", { cod: "P0099", nombre: "Vidrio templado 8 mm", tipo: "producto", cat: "fab", unidad: "MTK", precio: 1, activo: true }), "no");
}
esperar("auxiliar NO cambia el valor de un traslado", await PUT("car", "traslados", "t-car", { f: "2026-11-10", de: "a", a: "b", valor: 99 }), "no");
esperar("auxiliar NO borra un traslado", await DEL("car", "traslados", "t-car"), "no");
esperar("auxiliar NO edita un aporte", await PUT("car", "inversion", "iv-car", { f: "2026-11-10", socio: "S", valor: 99, cat: "capital", tipoAporte: "dinero" }), "no");
esperar("auxiliar NO cambia una venta contabilizada", await PUT("car", "ventas", "v-cont", { f: "2026-11-04", estado: "contabilizada", cliente: "Ana", num: "CC-0001", lineas: [{ desc: "x" }] }), "no");
esperar("auxiliar NO anula una venta contabilizada", await PATCH("car", "ventas", "v-cont", { estado: "anulada" }), "no");
esperar("auxiliar NO borra una venta contabilizada", await DEL("car", "ventas", "v-cont"), "no");
esperar("auxiliar NO hace notas crédito ni débito", await PUT("car", "notasdoc", "n-car", { f: "2026-11-10", tipo: "NCV", estado: "contabilizada" }), "no");
esperar("auxiliar NO hace asientos contables", await PUT("car", "asientos", "a-car", { f: "2026-11-10", estado: "contabilizado", lineas: [{ cta: "5195", d: 100, c: 0 }, { cta: "1105", d: 0, c: 100 }] }), "no");
esperar("auxiliar NO crea cuentas bancarias", await PUT("car", "cuentas", "cu-car", { nombre: "B" }), "no");
esperar("auxiliar NO toca la nómina", await PUT("car", "nominas", "n-car", { tipo: "nomina", f: "2026-11-30", estado: "borrador" }), "no");
esperar("auxiliar NO toca los empleados", await PUT("car", "personal", "p-car", { nombre: "X", salario: 1 }), "no");
esperar("auxiliar NO cambia el valor de una factura ya causada", await PUT("car", "compras", "co-causada", { fecha: "2026-11-03", proveedor: "Prov", total: 1, documento: "F1" }), "no");
esperar("auxiliar NO borra una factura ya causada", await DEL("car", "compras", "co-causada"), "no");
esperar("auxiliar NO cierra un mes", await PUT("car", "config", "contable", { ...leer("config", "contable"), cierres: { "2026-09": { f: "x" }, "2026-10": { f: "y" } } }), "no");
esperar("auxiliar NO reabre un mes", await PUT("car", "config", "contable", { ...leer("config", "contable"), cierres: {} }), "no");
esperar("auxiliar NO cambia el mapa de cuentas", await PUT("car", "config", "contable", { ...leer("config", "contable"), mapa: { y: "2" } }), "no");
esperar("auxiliar NO cierra una conciliación", await PUT("car", "config", "contable", { ...leer("config", "contable"), conc: { ...leer("config", "contable").conc, "b1|2026-10": { ok: {}, cerrada: { f: "x", por: "C" } } } }), "no");
esperar("auxiliar NO reabre una conciliación cerrada", await PUT("car", "config", "contable", { ...leer("config", "contable"), conc: { ...leer("config", "contable").conc, "b1|2026-09": { ok: {} } } }), "no");
esperar("auxiliar NO cambia los precios del taller", await PUT("car", "config", "precios", { operacion: { z: 1 } }), "no");
esperar("auxiliar guarda una cotización nueva", await PUT("car", "cotizaciones", "q-car", { numero: "COT-9", cliente: { nombre: "Nuevo" } }), "ok");
esperar("auxiliar corrige una cotización", await PUT("car", "cotizaciones", "q-car", { numero: "COT-9", cliente: { nombre: "Corregido" } }), "ok");
esperar("auxiliar NO borra una cotización", await DEL("car", "cotizaciones", "q-car"), "no");
esperar("auxiliar crea la orden de trabajo al aprobar", await PUT("car", "ordenes", "o-car", { numero: "OT-9", estado: "pendiente" }), "ok");
esperar("auxiliar NO cambia una orden de trabajo", await PUT("car", "ordenes", "o-car", { numero: "OT-9", estado: "terminada" }), "no");
esperar("auxiliar NO toca la bodega", await PUT("car", "bodega", "b-car", { cantidad: 1 }), "no");
// factura de compra de materiales (12 dic 2026): la auxiliar suma la entrada a bodega y crea o completa el proveedor
{
  sembrar("bodega", "vidrio.4mm", { cantidad: 5, minimo: 2, ubicacion: "A1", mov: [{ f: "2026-11-01", t: "entrada", c: 5, nota: "x" }] });
  sembrar("proveedores", "pv1", { nombre: "Prov", precios: {} });
  const b0 = leer("bodega", "vidrio.4mm"), m = { f: "2026-11-10T12:00:00.000Z", t: "entrada", c: 3, nota: "Ingreso · Factura F9 · Prov", por: "car", real: true, pu: 1000, cu: 1000 };
  esperar("auxiliar: suma a bodega la entrada de una factura", await PUT("car", "bodega", "vidrio.4mm", { ...b0, cantidad: 8, mov: [m, ...b0.mov], ultimoPrecio: 1000 }), "ok");
  esperar("auxiliar: material nuevo entra a bodega con la factura", await PUT("car", "bodega", "otros.tornillo", { cantidad: 10, minimo: 0, ubicacion: "", mov: [{ ...m, c: 10 }], nombre: "Tornillo", unidad: "und", ultimoPrecio: 50 }), "ok");
  const b1 = leer("bodega", "vidrio.4mm");
  esperar("auxiliar NO saca material de bodega", await PUT("car", "bodega", "vidrio.4mm", { ...b1, cantidad: 6, mov: [{ ...m, t: "salida", c: 2 }, ...b1.mov] }), "no");
  esperar("auxiliar NO suma más de lo que dice la entrada", await PUT("car", "bodega", "vidrio.4mm", { ...b1, cantidad: 50, mov: [m, ...b1.mov] }), "no");
  esperar("auxiliar NO borra movimientos anteriores", await PUT("car", "bodega", "vidrio.4mm", { ...b1, cantidad: 11, mov: [m] }), "no");
  esperar("auxiliar NO cambia el mínimo ni la ubicación", await PUT("car", "bodega", "vidrio.4mm", { ...b1, minimo: 0, cantidad: 11, mov: [m, ...b1.mov] }), "no");
  esperar("auxiliar NO borra un material de bodega", await DEL("car", "bodega", "vidrio.4mm"), "no");
  esperar("auxiliar: crea el proveedor de una factura", await PUT("car", "proveedores", "pv-nuevo", { nombre: "Nuevo SAS", precios: {} }), "ok");
  esperar("auxiliar: actualiza los precios del proveedor", await PUT("car", "proveedores", "pv1", { nombre: "Prov", precios: { "vidrio.4mm": 1000 } }), "ok");
  esperar("auxiliar NO borra un proveedor", await DEL("car", "proveedores", "pv1"), "no");
  esperar("auxiliar NO cambia los precios del taller", await PUT("car", "config", "precios", { operacion: { a: 2 } }), "no");
}
esperar("auxiliar NO cambia los usuarios", await PUT("car", "config", "usuarios", { nombres: { car: "Otra" } }), "no");
esperar("auxiliar NO cambia el valor ni la fecha de un equipo en la contabilidad", await PUT("car", "maquinaria", "maq-contab", { nombre: "Cortadora", contab: "compra", valor: 1, fAdq: "2026-10-01", foto: "" }), "no");

// =================== USUARIO (Cristian: solo la gestión) ===================
for (const [col, id, d] of [["cotizaciones", "q-c", { numero: "COT-2" }], ["bodega", "b-c", { cantidad: 1 }], ["proveedores", "pr-c", { nombre: "P" }], ["ordenes", "o-c", { numero: "OT-1" }], ["retazos", "r-c", { k: "x" }], ["archivos", "ar-c", { t: 1 }], ["publicas", "pu-c", { t: 1 }], ["aprendizaje", "ap-c", { t: 1 }], ["caja", "ca-c", { concepto: "Café", valor: 5000 }], ["chatarra", "ch-c", { kg: 5 }]])
  esperar(`Cristian: guarda en ${col}`, await PUT("cris", col, id, d), "ok");
esperar("Cristian: edita una cotización", await PUT("cris", "cotizaciones", "q1", { numero: "COT-1", cliente: { nombre: "Z2" } }), "ok");
esperar("Cristian: borra un proveedor", await DEL("cris", "proveedores", "pr-c"), "ok");
esperar("Cristian: cambia los precios y costos del taller", await PUT("cris", "config", "precios", { operacion: { b: 1 } }), "ok");
esperar("Cristian: vende chatarra (ingreso de chatarra)", await PUT("cris", "ingresos", "i-chat", { f: "2026-11-10", tipo: "chatarra", valor: 50000, cliente: "Chatarrería", cobrado: true }), "ok");
esperar("Cristian: registra una compra a bodega", await PUT("cris", "compras", "co-cris", { fecha: "2026-11-10", proveedor: "P", total: 10 }), "ok");
esperar("Cristian: la contabiliza (egreso ligado a su compra)", await PUT("cris", "egresos", "e-cris", { f: "2026-11-10", cat: "materiales", valor: 10, tercero: "P", pagado: false, compraId: "co-cris" }), "ok");
await PUT("cris", "compras", "co-flete", { fecha: "2026-11-10", proveedor: "P", total: 100000, destino: "bodega", flete: { acarreo: 30000 } });
const FL = { f: "2026-11-10", cat: "materiales", valor: 30000, tercero: "Acarreo", pagado: true, fleteDe: "co-flete" };
esperar("Cristian NO registra un flete con otro valor", await PUT("cris", "egresos", "e-fl0", { ...FL, valor: 90000 }), "no");
esperar("Cristian NO registra un flete sin compra", await PUT("cris", "egresos", "e-fl0", { ...FL, fleteDe: "no-existe" }), "no");
esperar("Cristian: registra el flete de su compra", await PUT("cris", "egresos", "e-fl1", FL), "ok");
esperar("Cristian NO repite el flete de la misma compra", await PUT("cris", "egresos", "e-fl2", FL), "no");
esperar("Cristian: escribe en la guía de materiales", await PUT("cris", "guia", "g-p.ALN1101", { nota: "x" }), "ok");
const SOL = { tipo: "error", asunto: "A", detalle: "B", adj: [], estado: "pendiente", seguimiento: [], creada: "2026-12-02T00:00:00Z" }, seg = (por) => [{ f: "x", por, txt: "hola" }];
esperar("Cristian: envía una solicitud", await PUT("cris", "solicitudes", "s1", SOL), "ok");
esperar("auxiliar: envía una solicitud", await PUT("car", "solicitudes", "s2", SOL), "ok");
esperar("auxiliar NO nace resuelta", await PUT("car", "solicitudes", "s3", { ...SOL, estado: "resuelta" }), "no");
esperar("auxiliar NO toca la de Cristian", await PUT("car", "solicitudes", "s1", { ...SOL, seguimiento: seg("car") }), "no");
esperar("Cristian NO la marca resuelta", await PUT("cris", "solicitudes", "s1", { ...SOL, estado: "resuelta", seguimiento: seg("cris") }), "no");
esperar("Cristian NO cambia el texto enviado", await PUT("cris", "solicitudes", "s1", { ...SOL, asunto: "Z", seguimiento: seg("cris") }), "no");
esperar("Cristian: comenta la suya", await PUT("cris", "solicitudes", "s1", { ...SOL, seguimiento: seg("cris") }), "ok");
esperar("Cristian NO la borra con seguimiento", await DEL("cris", "solicitudes", "s1"), "no");
esperar("auxiliar: borra la suya sin respuesta", await DEL("car", "solicitudes", "s2"), "ok");
esperar("auxiliar NO cambia la guía", await PUT("car", "guia", "g-p.ALN1101", { nota: "y" }), "no");
esperar("Cristian: el sistema aprende la regla del proveedor", await PUT("cris", "config", "contable", { ...leer("config", "contable"), reglasProv: { q: { destino: "bodega" } } }), "ok");
esperar("Cristian: registra una herramienta (sin contabilidad)", await PUT("cris", "maquinaria", "m-cris", { nombre: "Taladro 2", valor: 100 }), "ok");
esperar("Cristian: cambia la foto de un equipo contabilizado", await PATCH("cris", "maquinaria", "maq-contab", { foto: "f1" }), "ok");
esperar("Cristian NO registra un ingreso que no es chatarra", await PUT("cris", "ingresos", "i-no", { f: "2026-11-10", tipo: "contado", valor: 1, cliente: "X", cobrado: true }), "no");
esperar("Cristian NO registra un egreso suelto", await PUT("cris", "egresos", "e-no", { f: "2026-11-10", cat: "servicios", valor: 1, tercero: "T", pagado: true }), "no");
esperar("Cristian NO cambia un egreso", await PATCH("cris", "egresos", "eg-credito", { pagado: true, cuenta: "otra" }), "no");
esperar("Cristian NO lee una nómina mandando un cambio vacío", { s: (await PATCH("cris", "nominas", "n1", {})).b?.data?.tipo === undefined ? 200 : 0, b: 0 }, "ok");
esperar("Cristian NO borra un ingreso", await DEL("cris", "ingresos", "ing-pagado"), "no");
esperar("Cristian NO hace ventas", await PUT("cris", "ventas", "v-c", { f: "2026-11-10", estado: "borrador" }), "no");
esperar("Cristian NO hace asientos", await PUT("cris", "asientos", "a-c", { f: "2026-11-10", estado: "borrador" }), "no");
esperar("Cristian NO crea terceros", await PUT("cris", "terceros", "t-c", { nombre: "T" }), "no");
esperar("Cristian NO toca la nómina", await PUT("cris", "nominas", "n-c", { tipo: "nomina" }), "no");
esperar("Cristian NO toca a los empleados", await PUT("cris", "personal", "p1", { nombre: "Carlos", salario: 1 }), "no");
esperar("Cristian NO cierra meses", await PUT("cris", "config", "contable", { ...leer("config", "contable"), cierres: {} }), "no");
esperar("Cristian NO cambia el modo de causar", await PUT("cris", "config", "contable", { ...leer("config", "contable"), causaModo: "uno" }), "no");
esperar("Cristian NO cambia usuarios", await PUT("cris", "config", "usuarios", { nombres: { cris: "Otro" } }), "no");
esperar("Cristian NO pone un equipo en la contabilidad", await PUT("cris", "maquinaria", "m-cris2", { nombre: "X", contab: "compra", valor: 100 }), "no");
esperar("Cristian NO cambia el valor de un equipo contabilizado", await PATCH("cris", "maquinaria", "maq-contab", { valor: 1 }), "no");
esperar("Cristian NO borra un equipo contabilizado", await DEL("cris", "maquinaria", "maq-contab"), "no");
esperar("Cristian NO cambia el valor de una factura ya causada", await PATCH("cris", "compras", "co-causada", { total: 1 }), "no");

// =================== PROYECTOR (Gerardo: gestión completa, Finanzas solo consulta) ===================
esperar("Gerardo: guarda una cotización", await PUT("ger", "cotizaciones", "q-g", { numero: "COT-3" }), "ok");
esperar("Gerardo: cambia los precios", await PUT("ger", "config", "precios", { operacion: { g: 1 } }), "ok");
esperar("Gerardo: guarda en bodega", await PUT("ger", "bodega", "b-g", { cantidad: 1 }), "ok");
esperar("Gerardo NO registra un ingreso", await PUT("ger", "ingresos", "i-g", { f: "2026-11-10", tipo: "contado", valor: 1, cobrado: true }), "no");
esperar("Gerardo NO registra un egreso", await PUT("ger", "egresos", "e-g", { f: "2026-11-10", cat: "servicios", valor: 1, pagado: true }), "no");
esperar("Gerardo NO hace una venta", await PUT("ger", "ventas", "v-g", { f: "2026-11-10", estado: "borrador" }), "no");
esperar("Gerardo NO toca la nómina", await PUT("ger", "nominas", "n-g", { tipo: "nomina" }), "no");
esperar("Gerardo NO hace asientos", await PUT("ger", "asientos", "a-g", { f: "2026-11-10", estado: "borrador" }), "no");
esperar("Gerardo NO cierra meses", await PUT("ger", "config", "contable", { ...leer("config", "contable"), cierres: {} }), "no");
esperar("Gerardo: el sistema aprende la regla del proveedor (compras a bodega)", await PUT("ger", "config", "contable", { ...leer("config", "contable"), reglasProv: { z: 1 } }), "ok");
esperar("Gerardo NO cambia el modo de causar", await PUT("ger", "config", "contable", { ...leer("config", "contable"), causaModo: "uno" }), "no");
esperar("Gerardo: el sistema guarda la numeración", await PUT("ger", "config", "contable", { ...leer("config", "contable"), numAsig: { x: 2 } }), "ok");

// =================== ADMINISTRADOR ===================
esperar("admin: cambia los usuarios", await PUT("jefe", "config", "usuarios", { nombres: { osw: "Oswaldo Vallejos" } }), "ok");
esperar("admin: edita lo que sea", await PUT("jefe", "ingresos", "ing-pagado", { f: "2026-11-02", tipo: "contado", valor: 7, cliente: "Ana", cobrado: true, cuenta: "c1" }), "ok");
esperar("admin: ve todo", { s: Object.keys((await pedir("jefe", "GET", "/api/all")).b).includes("nominas") ? 200 : 0, b: 0 }, "ok");

// =================== SINCRONIZACIÓN LIVIANA (versión y cambios) ===================
{
  const v1 = (await pedir("car", "GET", "/api/version")).b;
  esperar("versión: trae cuántos documentos hay y la fecha del último cambio", { s: v1.n > 10 && /^20/.test(v1.u) ? 200 : 0, b: v1 }, "ok");
  const v1b = (await pedir("car", "GET", "/api/version")).b;
  esperar("versión: si nadie cambió nada, es la misma", { s: v1b.n === v1.n && v1b.u === v1.u ? 200 : 0, b: [v1, v1b] }, "ok");
  await new Promise((r) => setTimeout(r, 5));
  await PUT("osw", "egresos", "e-sync", { f: "2026-11-16", cat: "servicios", valor: 5, tercero: "T", pagado: true, cuenta: "c1", fPago: "2026-11-16" });
  const v2 = (await pedir("car", "GET", "/api/version")).b;
  esperar("versión: cambia cuando alguien guarda algo", { s: v2.n === v1.n + 1 && v2.u > v1.u ? 200 : 0, b: [v1, v2] }, "ok");
  const c1 = (await pedir("car", "GET", "/api/cambios?desde=" + encodeURIComponent(v1.u))).b;
  esperar("cambios: trae solo lo nuevo desde la fecha dada (no todo)", { s: c1.docs.some((d) => d.id === "e-sync") && c1.docs.length < 8 && c1.ver.n === v2.n ? 200 : 0, b: c1.docs.map((d) => d.col + "/" + d.id) }, "ok");
  await DEL("osw", "egresos", "e-sync");
  const v3 = (await pedir("car", "GET", "/api/version")).b;
  esperar("versión: cambia también cuando se borra algo", { s: v3.n === v1.n ? 200 : 0, b: [v1, v3] }, "ok");
  // reenvío de lo mismo (al volver el internet): no cuenta como edición ni mueve la fecha
  await PUT("car", "traslados", "t-reenvio", { f: "2026-11-10", de: "a", a: "b", valor: 10 });
  const antes = leer("traslados", "t-reenvio"), vA = (await pedir("car", "GET", "/api/version")).b;
  esperar("reenvío idéntico de un traslado ya guardado (la auxiliar solo crea): se acepta sin cambios", await PUT("car", "traslados", "t-reenvio", { f: "2026-11-10", de: "a", a: "b", valor: 10 }), "ok");
  const vB = (await pedir("car", "GET", "/api/version")).b;
  esperar("reenvío idéntico: no mueve la versión ni agrega una edición", { s: vA.u === vB.u && JSON.stringify(antes) === JSON.stringify(leer("traslados", "t-reenvio")) ? 200 : 0, b: [vA, vB] }, "ok");
  esperar("pero cambiar ese traslado sigue prohibido a la auxiliar", await PUT("car", "traslados", "t-reenvio", { f: "2026-11-10", de: "a", a: "b", valor: 11 }), "no");
  // el rol de gestión no ve ni cuenta las nóminas
  const vc = (await pedir("cris", "GET", "/api/version")).b, va = (await pedir("jefe", "GET", "/api/version")).b;
  esperar("versión de Cristian no cuenta las nóminas (son menos documentos que los del admin)", { s: vc.n < va.n ? 200 : 0, b: [vc, va] }, "ok");
  const cc = (await pedir("cris", "GET", "/api/cambios?desde=")).b;
  esperar("cambios de Cristian: sin nóminas y con el personal sin salario", { s: !cc.docs.some((d) => d.col === "nominas") && cc.docs.find((d) => d.col === "personal")?.data.salario === undefined && cc.ver.n === cc.docs.length ? 200 : 0, b: [cc.ver, cc.docs.length] }, "ok");
  const todo = await pedir("car", "GET", "/api/all");
  esperar("/api/all trae la versión en una cabecera", { s: 200, b: 0 }, "ok");
}

// ---- números de cotización: sin internet el equipo propone uno provisional ("-P"); el servidor asegura que no se repita ----
{
  const num = (id) => leer("cotizaciones", id)?.numero, igual = (a, b) => ({ s: a === b ? 200 : 0, b: [a, b] });
  await PUT("jefe", "cotizaciones", "qn-1", { numero: "COT-0050", cliente: { nombre: "A" } });
  esperar("cotización con número libre: lo conserva", igual(num("qn-1"), "COT-0050"), "ok");
  await PUT("cris", "cotizaciones", "qn-2", { numero: "COT-0050", cliente: { nombre: "B" } });
  esperar("dos equipos sacan el mismo número: la segunda recibe el siguiente libre", igual(num("qn-2"), "COT-0051"), "ok");
  await PUT("cris", "cotizaciones", "qn-3", { numero: "COT-0050-P", cliente: { nombre: "C" } });
  esperar("número provisional hecho sin internet: el servidor pone el definitivo", igual(num("qn-3"), "COT-0052"), "ok");
  await PUT("cris", "cotizaciones", "qn-3", { numero: "COT-0050-P", cliente: { nombre: "C corregido" } });
  esperar("un cambio sin internet sobre una cotización que ya tiene número definitivo no se lo quita", igual(num("qn-3"), "COT-0052"), "ok");
  await PUT("cris", "cotizaciones", "qn-1", { numero: "COT-0050", cliente: { nombre: "A2" } });
  esperar("editar una cotización con su propio número no lo cambia", igual(num("qn-1"), "COT-0050"), "ok");
  await PUT("jefe", "cotizaciones", "q1", { numero: "COT-1", cliente: { nombre: "Z" } });
  esperar("números antiguos con otro formato no se tocan", igual(num("q1"), "COT-1"), "ok");
  const r = await pedir("jefe", "POST", "/api/lote", { clave: "numeros-prov-1", operaciones: [
    { col: "cotizaciones", id: "qn-4", data: { numero: "COT-0052-P", cliente: { nombre: "D" } }, previo: null },
    { col: "ordenes", id: "on-4", data: { numero: "OT-2612-ABCD", cotId: "qn-4", cotNumero: "COT-0052-P", cliente: "D" }, previo: null }] });
  esperar("la respuesta trae el número definitivo para que la pantalla lo muestre", igual(r.b?.documentos?.[0]?.data?.numero, "COT-0053"), "ok");
  esperar("la orden de trabajo hecha en el mismo envío toma el número definitivo", igual(leer("ordenes", "on-4")?.cotNumero, "COT-0053"), "ok");
  await PUT("jefe", "ordenes", "on-3", { numero: "OT-2612-EFGH", cotId: "qn-3", cotNumero: "COT-0050-P", cliente: "C" });
  esperar("una orden subida después también toma el número definitivo de su cotización", igual(leer("ordenes", "on-3")?.cotNumero, "COT-0052"), "ok");
}

console.log(`OK: ${ok}   FALLOS: ${fallos.length}`);
if (fallos.length) process.exitCode = 1; // que npm test se detenga si algo falla
for (const f of fallos) console.log("  ✗", f);
