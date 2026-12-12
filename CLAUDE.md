# TEKALUM · Vidrios y estructuras

Notas para quien trabaje en este sistema (Andrés o Claude). Lee esto antes de
cambiar algo. Lo técnico de cómo está hecho el código está en `README.md`.

## Dónde vive el código
- Desde el 11 dic 2026 el código de verdad vive en GitHub, rama `main`
  (repositorio `vulcanlaid-ia/tekalum-sistema`). Ya no se publica desde el PC.
- Antes de trabajar en local: `git pull`. Al terminar: commit y `git push`
  (o un pull request). Así no se pisan los cambios hechos desde otro lado.
- La carpeta vieja del PC y `cloudflare/subir-github.sh` ya no son el camino
  para publicar. Si se vuelve a correr ese script desde la carpeta vieja, puede
  devolver archivos a una versión anterior: mejor trabajar en un clon del repo.

## Cómo se publica
- Cada push a `main` corre `.github/workflows/publicar.yml`: instala, construye
  (`node construir.js`), corre las pruebas (`npm test` en `cloudflare/`) y,
  solo si todas pasan, publica con `wrangler pages deploy` en el proyecto de
  Cloudflare Pages `vidriosyestructuras` (https://vidriosyestructuras.pages.dev).
- Necesita dos secretos del repo: `CLOUDFLARE_API_TOKEN` (permiso Cloudflare
  Pages: Edit) y `CLOUDFLARE_ACCOUNT_ID`. Sin ellos construye y prueba, pero
  no publica.
- Los pull requests solo se construyen y prueban; no publican.
- También se puede publicar a mano desde GitHub: pestaña Actions →
  "Publicar en Cloudflare" → Run workflow.
- Los secretos de la app (`APP_CLAVE`, `ANTHROPIC_API_KEY`, `CUENTAS`) viven en
  Cloudflare Pages y no se tocan al publicar.
- La base de datos de producción es D1 `vidrios-db`. Publicar no la cambia.
  Nunca escribir en ella sin el sí de Andrés.

## Datos
- El repo no lleva datos reales. `construir.js` usa
  `cloudflare/datos-iniciales-vacio.mjs` cuando no encuentra los datos reales;
  la base de producción ya fue sembrada (26 oct 2026), así que no pasa nada.
- Nunca subir claves, datos de clientes ni datos personales al repo.

## Decisiones y contexto
Anota aquí, con fecha, cada decisión sobre el sistema (qué se acordó, por qué),
para que cualquier sesión la vea antes de preparar un arreglo. Sin nombres de
clientes ni datos personales: mientras el repo sea público, cualquiera lo lee.

- 2026-12-11: el código pasa a vivir en GitHub y se publica solo desde `main`.
- 2026-12-12: la publicación automática y el arreglo de `construir.js` (usar el
  archivo de datos vacío cuando no están los reales) se traen sobre el `main`
  al día, en vez del PR #2, que había quedado atrás y habría devuelto a una
  versión anterior los arreglos de OT, pagos y solicitudes.
- 2026-12-12: la auxiliar contable no podía registrar facturas de compra de
  materiales (el ingreso a bodega y el proveedor estaban en solo lectura para su
  rol). Se le permite sumar la entrada a bodega y crear o completar el
  proveedor; no saca ni ajusta bodega y no cambia precios del catálogo.
- 2026-12-12: en el local se trabaja todo el día sin internet y se conecta al cierre. Se agregó:
  número provisional de cotización (`-P`) que el servidor vuelve definitivo y único, choque de
  cotizaciones guardado como copia aparte, "Guardar el mío" en otros choques, aviso verde "Todo
  subido y al día" y guardado permanente de la cola. Va junto con el ahorro de datos del PR #6.
  Al cierre conviene conectar todos los computadores a la vez unos minutos, para que cada uno reciba
  lo de los demás.
