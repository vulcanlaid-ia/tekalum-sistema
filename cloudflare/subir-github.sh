#!/usr/bin/env bash
# Copia el código publicado al repositorio de GitHub, hace commit y push.
# Uso: bash subir-github.sh "mensaje del commit"   (correr desde cloudflare/)
set -e
P="$(cd "$(dirname "$0")/.." && pwd)"
R="$P/respaldos/tekalum-sistema-repo"
cd "$R"; git pull -q --rebase --autostash origin main
cp "$P/cotizador.html" "$P"/finanzas-pro*.js "$R/"
C="$P/cloudflare"; D="$R/cloudflare"
mkdir -p "$D/app"
cp "$C"/{GUIA.md,adaptador.js,construir.js,package.json,package-lock.json,schema.sql,wrangler.toml} "$C"/prueba-*.mjs "$C/subir-github.sh" "$D/"
cp -r "$C/app/." "$D/app/"; rm -rf "$D/functions"; cp -r "$C/functions" "$D/functions"
V="$(cat "$C/public/version.txt" 2>/dev/null || echo sin-version)"
git add -A
if git diff --cached --quiet; then echo "Sin cambios"; exit 0; fi
# Nunca subir claves ni datos personales (se revisa solo lo que se va a subir)
PAT='sk-ant-[a-z]+[0-9]{2}-|vulcanlaid@|59177095'
if git diff --cached -U0 -- . ':!cloudflare/subir-github.sh' | grep '^+' | grep -qE "$PAT"; then
  git reset -q; echo "ALTO: hay claves o datos personales, no se subió nada"; exit 1; fi
git commit -q -m "${1:-Publicación} (versión $V)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -q origin main && git log --oneline -1
