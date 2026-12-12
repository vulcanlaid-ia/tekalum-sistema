// TEKALUM: se puede instalar (ícono en el escritorio) y abrir SIN internet y CON internet lenta.
// - Al abrir o dar F5 se pregunta primero la versión publicada (12 letras): si es la misma, abre la copia de este equipo; si
//   hay una nueva, se baja y se muestra de una vez. Sin internet, o si tarda mucho, abre la copia y se vuelve a preguntar en segundo
//   plano (como mucho cada 10 minutos). La página entera (unos 650 KB) solo se baja cuando la versión cambió: así se ahorran datos.
// - Los datos NO pasan por aquí: los guarda y los sube el adaptador (IndexedDB), y los pedidos a /api nunca se cachean.
const V = "tekalum-v5";
const guardarPagina = async () => { const r = await fetch("/"); if (r.ok) await (await caches.open(V)).put("/shell", r); };
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
  await self.clients.claim();
  if (!(await (await caches.open(V)).match("/shell"))) await guardarPagina().catch(() => {});   // solo si todavía no hay copia
})()));
self.addEventListener("message", (e) => { if (e.data === "guardar-pagina") e.waitUntil(guardarPagina().catch(() => {})); });
const sinConexion = () => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#1f2326;color:#fff;font:16px system-ui,sans-serif;text-align:center;padding:16px">
<div><h2>Sin conexión a internet</h2><p>Abre el sistema una vez con internet para que quede guardado en este equipo; después podrás usarlo sin conexión.</p>
<button onclick="location.reload()" style="font:inherit;padding:10px 18px;border:0;border-radius:8px;background:#0d6b73;color:#fff">Reintentar</button></div></body>`,
  { headers: { "content-type": "text/html; charset=utf-8" } });
// pregunta en segundo plano si hay una página más nueva; si la hay, la guarda y avisa a las ventanas abiertas
let revisando = null;   // si llegan varias aperturas al mismo tiempo, se revisa una sola vez
const actualizar = () => revisando ||= revisar().finally(() => { revisando = null; });
async function revisar() {
  try {
    const c = await caches.open(V), meta = await c.match("/shell-revisado");
    if (meta && Date.now() - Number(await meta.text()) < 10 * 60e3) return;   // revisada hace poco: no se vuelve a preguntar
    await c.put("/shell-revisado", new Response(String(Date.now())));        // se marca ANTES de preguntar, para no repetir
    // se pregunta la versión (12 letras) y la página entera solo se baja si de verdad hay una nueva (antes se bajaba completa, unos 650 KB, cada vez)
    const guardado = await c.match("/shell");   // la copia de AHORA (la página pudo guardar una más nueva mientras tanto)
    const nueva = guardado && await masNueva(c, guardado, 60000);
    if (nueva) for (const w of await self.clients.matchAll({ type: "window" })) w.postMessage({ tipo: "nueva-version" });
  } catch { /* sin conexión: se queda la copia */ }
}
const conTope = (ms, f) => { const a = new AbortController(), t = setTimeout(() => a.abort(), ms); return f(a.signal).finally(() => clearTimeout(t)); };
// la página publicada, solo si es distinta de la copia guardada; null si es la misma o no hay internet
async function masNueva(c, guardado, tope = 12000) {
  try {
    const v = await conTope(2500, async (signal) => { const r = await fetch("/version.txt", { cache: "no-store", signal }); return r.ok ? (await r.text()).trim() : ""; });
    if (!/^[0-9a-f]{12}$/.test(v)) return null;
    const marca = 'VYE_VERSION="' + v + '"';
    if ((await guardado.clone().text()).includes(marca)) return null;
    const html = await conTope(tope, async (signal) => { const r = await fetch("/?v=" + v, { cache: "no-store", signal }); return r.ok ? r.text() : ""; });
    if (!html.includes(marca)) return null;                                          // todavía se está publicando
    const nueva = new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
    await c.put("/shell", nueva.clone());
    return nueva;
  } catch { return null; }
}
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/") || u.pathname.startsWith("/c/")) return;
  if (u.pathname === "/version.txt" || u.searchParams.has("v")) return;   // siempre de internet: con esto la página sabe si hay una versión nueva
  if (r.mode === "navigate") {
    e.respondWith((async () => {
      const c = await caches.open(V), guardado = await c.match("/shell");
      if (guardado) { const nueva = await masNueva(c, guardado); if (nueva) return nueva; e.waitUntil(actualizar()); return guardado; }
      try {
        const res = await fetch(r);
        if (res.ok) e.waitUntil(c.put("/shell", res.clone()));                       // se guarda sin hacer esperar a la página
        return res;
      } catch { return sinConexion(); }
    })());
    return;
  }
  // íconos y manifiesto: copia en el equipo, se renueva cuando hay conexión
  e.respondWith((async () => {
    const c = await caches.open(V), guardado = await c.match(r);
    const red = fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => guardado);
    return guardado || red;
  })());
});
