/* ---------- Documento técnico: desglose interno completo de una cotización (para informes y gerencia) ---------- */
(function(){
const H=x=>{const v=Math.round((+x||0)*100)/100;return v.toLocaleString("es-CO",{maximumFractionDigits:2})+" h"};
const P=x=>(Math.round((+x||0)*100)/100).toLocaleString("es-CO",{maximumFractionDigits:2})+" %";
const C=x=>cop(Math.round(+x||0));
const fila=(t,v,nota,cl)=>`<tr${cl?` class="${cl}"`:""}><td>${t}${nota?`<div class="n">${nota}</div>`:""}</td><td class="r">${v}</td></tr>`;
const filaU=(t,u,tot,nota,cl)=>`<tr${cl?` class="${cl}"`:""}><td>${t}${nota?`<div class="n">${nota}</div>`:""}</td><td class="r">${u}</td><td class="r">${tot}</td></tr>`;

function nombreIt(it){return (PRODUCTOS[it.producto]?.nombre||"Trabajo")+(it.ubicacion?" · "+esc(it.ubicacion):"")}
function medidasIt(it){const s=[];if(+it.ancho&&+it.alto&&!PRODUCTOS[it.producto]?.servicio)s.push(`${n0.format(+it.ancho)} × ${n0.format(+it.alto)} mm`);if(it.sistema&&precios.sistemas?.[it.sistema]?.nombre)s.push(esc(precios.sistemas[it.sistema].nombre));if(it.color&&precios.colores?.[it.color]?.nombre)s.push(esc(precios.colores[it.color].nombre));if(it.vidrio&&precios.vidrios?.[it.vidrio]?.nombre)s.push("vidrio "+esc(precios.vidrios[it.vidrio].nombre));return s.join(" · ")}

function bloqueItem(it,c,i){
  const op=precios.operacion,t=tarifasTaller(precios),n=c.cant,m=it.margen??op.margen,u=x=>C(x),T=x=>C(x*n);
  const mat=c.cPerfil+c.cVidrio+c.cAcc,ganU=c.venta-c.directo;
  let dib="";try{dib=dibujo(it,{w:130,h:105,cotas:false})}catch{}
  return `<section class="it"><div class="it-cab">${dib?`<div class="it-dib">${dib}</div>`:""}<div><h3>${i+1}. ${nombreIt(it)} <span class="q">× ${n0.format(n)}</span></h3>${medidasIt(it)?`<div class="n">${medidasIt(it)}</div>`:""}</div></div>
  <table><thead><tr><th>Concepto</th><th class="r">Por unidad</th><th class="r">Total (× ${n0.format(n)})</th></tr></thead><tbody>
  ${filaU("Perfiles",u(c.cPerfil),T(c.cPerfil),c.barras?`${n0.format(c.barras)} barra${c.barras===1?"":"s"} · ${n2.format(c.mPerfil)} m de perfil`:`${n2.format(c.mPerfil)} m de perfil`)}
  ${c.cVidrio?filaU("Vidrio",u(c.cVidrio),T(c.cVidrio),`${n2.format(c.m2)} m²`):""}
  ${c.cAcc?filaU("Herrajes y accesorios",u(c.cAcc),T(c.cAcc)):""}
  ${c.cIva?filaU("IVA de los materiales",u(c.cIva),T(c.cIva),P(it.iva)+" que cobra el proveedor"):""}
  ${filaU("<b>Suma de los materiales</b>",u(mat+c.cIva),T(mat+c.cIva),"","sub")}
  ${c.cFlete?filaU("Flete de compra",u(c.cFlete),T(c.cFlete),P(op.fletePct)):""}
  ${filaU("Mano de obra del taller",u(c.cFab),T(c.cFab),`${H(c.hFab)} por unidad × ${C(t.hObrero)} la hora`)}
  ${c.cCons?filaU("Consumibles",u(c.cCons),T(c.cCons),"discos, brocas, lijas, limpieza, embalaje"):""}
  ${filaU("Jefe de producción",u(c.cJefe),T(c.cJefe),`${P(op.pctJefe)} sobre materiales y mano de obra`)}
  ${filaU("Administración",u(c.cAdm),T(c.cAdm),`${H(c.hFab+c.hInst)} × ${C(t.hAdm)} la hora (arriendo, servicios, nómina)`)}
  ${filaU("<b>Costo directo</b>",u(c.directo),T(c.directo),"","sub")}
  ${filaU("Ganancia",u(ganU),T(ganU),`${P(m)} sobre el costo directo`)}
  ${filaU("<b>Precio de fabricación</b>",u(c.venta),T(c.venta),"","sub")}
  ${c.inst?filaU("Instalación (se cobra)",u(c.inst),T(c.inst),`cuesta ${C(c.cInst)} por unidad: ${H(c.hInst)} × ${C(t.hObrero)}`):""}
  ${filaU("<b>Precio al cliente</b>",u(c.unit),`<b>${T(c.unit)}</b>`,"","tot")}
  </tbody></table></section>`;
}

function bloqueLibre(q,K){
  const L=lineasDe(q),v=K.v,T=K.T||{};
  const mats=L.filter(l=>tipoLinea(l)==="mat"),otras=L.filter(l=>tipoLinea(l)!=="mat");
  return `<section class="it"><h3>Cotización libre: lista de materiales</h3>
  <table><thead><tr><th>Material</th><th class="r">Cantidad</th><th class="r">Valor unitario</th><th class="r">Total</th></tr></thead><tbody>
  ${mats.map(l=>`<tr><td>${esc(l.desc)}${l.desp?`<div class="n">incluye ${P(l.desp)} de desperdicio</div>`:""}</td><td class="r">${n2.format(l.cant)} ${esc(l.unidad||"")}</td><td class="r">${C(l.pu)}</td><td class="r">${C(l.total)}</td></tr>`).join("")}
  <tr class="sub"><td colspan="3"><b>Suma de la lista</b></td><td class="r"><b>${C(K.M)}</b></td></tr></tbody></table>
  <h3 style="margin-top:14px">Costos y ganancia</h3><table><tbody>
  ${fila("Materiales",C(K.mat))}
  ${K.moL?fila("Mano de obra escrita en la lista",C(K.moL)):""}
  ${K.flete?fila("Flete de compra",C(K.flete),P(T.flete)):""}
  ${fila("Mano de obra del taller",C(v.mo),`${H(v.hF)} × ${C(T.hObrero)} la hora`)}
  ${v.cons?fila("Consumibles",C(v.cons)):""}
  ${fila("Jefe de producción",C(K.jefe),`${P(v.jefe)} sobre materiales y mano de obra`)}
  ${fila("Administración",C(v.adm),`${H(v.hF+K.hI)} × ${C(T.hAdm)} la hora`)}
  ${fila("<b>Costo directo</b>",C(K.directo),"","sub")}
  ${fila("Ganancia",C(K.gan),`${P(v.margen)} sobre el costo directo`)}
  ${v.inst?fila("Instalación (se cobra)",C(v.inst),`cuesta ${C(K.cInst)}: ${H(K.hI)} × ${C(T.hObrero)}`):""}
  ${fila("<b>Precio al cliente</b>",`<b>${C(K.venta)}</b>`,Math.round(K.venta)!==Math.round(K.directo+K.gan+(v.inst||0))?"valor final ajustado a mano":"","tot")}
  </tbody></table>
  ${otras.length?`<h3 style="margin-top:14px">Otros cobros de la lista</h3><table><tbody>${otras.map(l=>fila(`${esc(l.desc)} <span class="n">(${n2.format(l.cant)} ${esc(l.unidad||"")})</span>`,C(l.total))).join("")}</tbody></table>`:""}</section>`;
}

function html(q){
  const r=calcQuote(q,precios),K=r.libre;
  let hF=0,hI=0,mat=0,jefe=0,mo=0,adm=0,gan=0,cons=0,ivaM=0,fl=0;
  for(const {it,c} of r.items){const n=c.cant;hF+=c.hFab*n;hI+=c.hInst*n;mat+=(c.cPerfil+c.cVidrio+c.cAcc)*n;ivaM+=c.cIva*n;jefe+=c.cJefe*n;mo+=(c.cFab+c.cInst)*n;adm+=c.cAdm*n;cons+=c.cCons*n;fl+=c.cFlete*n;gan+=(c.venta-c.directo)*n}
  if(K){hF+=K.v.hF;hI+=K.hI;mat+=K.M;jefe+=K.jefe;mo+=K.v.mo+K.cInst;adm+=K.v.adm;cons+=K.v.cons;fl+=K.flete;gan+=K.gan}
  const pctU=r.total?r.utilidad/r.total*100:0,cli=q.cliente||{};
  const kp=(t,v,s)=>`<div class="k"><div class="e">${t}</div><div class="v">${v}</div>${s?`<div class="n">${s}</div>`:""}</div>`;
  return `<!doctype html><html lang="es" data-theme="light"><head><meta charset="utf-8"><title>${esc(q.numero)} - documento tecnico</title><style>${[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules].map(r=>r.cssText)}catch{return []}}).join(" ")}</style><style>
  *{box-sizing:border-box}body{background:#fff;font:13px/1.45 system-ui,Segoe UI,Arial,sans-serif;color:#1c2430;margin:0;padding:24px}
  header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:2px solid #1d3557;padding-bottom:10px;margin-bottom:14px}
  header img{height:46px}h1{font-size:20px;margin:0}h2{font-size:15px;margin:18px 0 8px;color:#1d3557}h3{font-size:14px;margin:0 0 4px}
  .tag{display:inline-block;background:#e8eef6;color:#1d3557;border:1px solid #b9c8dc;border-radius:6px;padding:2px 8px;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
  .n{color:#5d6778;font-size:11.5px}.q{color:#5d6778;font-weight:400}
  .ks{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.k{border:1px solid #d5dbe0;border-radius:8px;padding:8px 10px}.k .e{font-size:11px;color:#5d6778;text-transform:uppercase;letter-spacing:.04em}.k .v{font-size:17px;font-weight:700;font-variant-numeric:tabular-nums}
  table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th{text-align:left;font-size:11px;color:#5d6778;text-transform:uppercase;letter-spacing:.03em;border-bottom:1px solid #c9d1d9;padding:5px 6px}
  td{padding:5px 6px;border-bottom:1px solid #eef1f4;vertical-align:top}.r{text-align:right;white-space:nowrap}
  tr.sub td{background:#f4f6f8}tr.tot td{background:#e8eef6;font-size:14px;border-top:1.5px solid #1d3557}
  .it{border:1px solid #d5dbe0;border-radius:8px;padding:8px 10px;margin-bottom:10px;break-inside:avoid}td{padding:4px 6px}.fin{break-inside:avoid}
  .it-cab{display:flex;gap:16px;align-items:flex-start;margin-bottom:8px}.it-dib{flex:none;width:120px;border:1px solid #eef1f4;border-radius:6px;padding:4px;background:#fff}.it-dib svg{width:100%;height:auto;display:block}
  .cols{display:grid;grid-template-columns:1fr 1fr;gap:14px}footer{margin-top:18px;color:#5d6778;font-size:11px;border-top:1px solid #d5dbe0;padding-top:8px}
  @media print{body{padding:0}}</style></head><body>
  <header><div><img src="${logoNegocio()}" alt=""><div style="margin-top:6px"><span class="tag">Documento técnico · uso interno</span></div></div>
   <div style="text-align:right"><h1>${esc(q.numero)}</h1><div>${esc(cli.nombre||"Sin nombre")}${cli.telefono?" · "+esc(cli.telefono):""}</div><div class="n">${fecha(q.creada)}${creador(q)?" · creada por "+creador(q):""} · estado: ${esc((ESTADOS.find(e=>e.id===q.estado)||{}).nombre||q.estado||"")}</div><div class="n">Impreso el ${fecha(new Date().toISOString())}</div></div></header>
  <h2>Resumen</h2>
  <div class="ks">${kp("Precio al cliente",C(r.total),r.desc?`con descuento de ${C(r.desc)}`:"sin IVA")}${kp("Costo total",C(r.costo),"materiales, mano de obra y gastos")}${kp("Utilidad",C(r.utilidad),P(pctU)+" del precio")}${kp("Horas",H(hF+hI),`taller ${H(hF)} · instalación ${H(hI)}`)}</div>
  <div class="cols" style="margin-top:12px"><table><tbody>
   ${fila("Materiales",C(mat))}${ivaM?fila("IVA de los materiales",C(ivaM)):""}${fl?fila("Flete de compra",C(fl)):""}
   ${fila("Mano de obra (taller e instalación)",C(mo),H(hF+hI))}${cons?fila("Consumibles",C(cons)):""}
   ${fila("Jefe de producción",C(jefe))}${fila("Administración",C(adm))}
   ${r.flete.valor?fila("Transporte / entrega",C(r.flete.valor),"se cobra a costo"):""}
   ${fila("<b>Costo total</b>",`<b>${C(r.costo)}</b>`,"","sub")}</tbody></table>
   <table><tbody>
   ${fila("Subtotal",C(r.subtotal))}${r.desc?fila(`Descuento (${P(q.descuento)})`,"− "+C(r.desc)):""}
   ${fila("<b>Precio al cliente</b>",`<b>${C(r.total)}</b>`,"las ventas no llevan IVA","sub")}
   ${fila("<b>Utilidad</b>",`<b>${C(r.utilidad)}</b>`,P(pctU)+" del precio al cliente (incluye lo que deja la instalación)","tot")}</tbody></table></div>
  ${r.items.length?`<h2>Detalle por trabajo</h2>${r.items.map(({it,c},i)=>bloqueItem(it,c,i)).join("")}`:""}
  ${K?`<h2>Cotización libre</h2>${bloqueLibre(q,K)}`:""}
  <div class="fin"><h2>Tarifas usadas</h2><table><tbody>
   ${fila("Hora de mano de obra",C(tarifasTaller(precios).hObrero))}${fila("Hora de administración",C(tarifasTaller(precios).hAdm))}
   ${fila("Jefe de producción",P(precios.operacion.pctJefe))}${fila("Ganancia (margen)",P(precios.operacion.margen))}
   ${+precios.operacion.cobrarBarras?fila("Perfiles","se cobran barras completas"):fila("Desperdicio de perfil",P(precios.operacion.desperdicio))}</tbody></table>
  <footer>Documento interno de TEKALUM. No se entrega al cliente: muestra costos, horas y ganancia.</footer></div>
  </body></html>`;
}

function imprimir(q){
  const f=document.createElement("iframe");f.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";f.setAttribute("aria-hidden","true");
  document.body.appendChild(f);const w=f.contentWindow;w.document.open();w.document.write(html(q).replace("</head>","<style>@page{size:letter;margin:12mm}</style></head>"));w.document.close();
  setTimeout(()=>{try{w.focus();w.print()}catch{toast("No se pudo abrir la impresión")}setTimeout(()=>f.remove(),60000)},800);
}
window.TECNICO={html,imprimir};
})();
