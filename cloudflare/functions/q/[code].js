// Enlace de una etiqueta QR: /q/M001 -> abre el sistema en esa etiqueta (la app lee ?q=).
// Si la app ya está instalada, el service worker responde antes y la página lee la ruta /q/... directamente.
export function onRequest({ params, request }) {
  const c = String(params.code || "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 20);
  return Response.redirect(new URL("/?q=" + encodeURIComponent(c), request.url).toString(), 302);
}
