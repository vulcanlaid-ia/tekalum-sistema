/* Horas de cada trabajo, editables en Precios y materiales. Las usa la cotización normal (tiempoItem). */
(function(){
'use strict';
const num=x=>Math.max(0,parseFloat(String(x??'').replace(',','.'))||0);
const TRABAJOS=()=>Object.entries(PRODUCTOS).filter(([k,p])=>!p.servicio&&k!=='px');
/* ---------- Precios: tiempos de cada trabajo, editables ---------- */
function horasBase(p){const d=PRODUCTOS[p].def,t=tiempoItem({producto:p,ancho:d.ancho,alto:d.alto,cantidad:1,instalacion:true});return {f:Math.round(t.fab*100)/100,i:Math.round(t.inst*100)/100}}
// los que ya se confirmaron con el taller o con una obra medida; los demás son un estimado
const CONFIRMADO={vc:'Dicho por Cristian: una ventana, unas 2 h con instalación',vp:'Dicho por Cristian: una ventana, unas 2 h con instalación',vf:'Dicho por Cristian: una ventana, unas 2 h con instalación',pb:'Dicho por Cristian: una puerta, día y medio con instalación',pa:'Dicho por Cristian: una puerta, día y medio con instalación',pc:'Dicho por Cristian: una puerta, día y medio con instalación',pv:'Dicho por Cristian: una puerta, día y medio con instalación',dv:'Medido en la obra del mesanine'};
function panelTiempos(){
  const T=precios.operacion.tiempos||{};
  return `<div class="panel price-tbl" id="tiempos" style="grid-column:1/-1"><h2>Horas de cada trabajo</h2>
  <p class="muted" style="margin-top:-6px;font-size:13px">Horas de <b>una persona</b> para la medida de ejemplo. Para otra medida, el sistema sube o baja las horas solo. Cambia las que no se parezcan a la realidad y pulsa <b>Guardar precios</b>.</p>
  <div class="tbl-wrap"><table><thead><tr><th>Trabajo</th><th>Medida de ejemplo</th><th class="r">Horas en el taller</th><th class="r">Horas de instalación</th></tr></thead><tbody>
  ${TRABAJOS().map(([k,p])=>{const h=horasBase(k),m=T[k];return `<tr><td>${esc(p.nombre)}<div class="who" style="color:${m||CONFIRMADO[k]?'var(--ok,#1e7d3a)':'var(--warn,#a15c00)'}">${m?'Puesto por ustedes':CONFIRMADO[k]||'Estimado: falta confirmarlo'}</div></td><td class="muted">${fmtQ(p.def.ancho/1000)} × ${fmtQ(p.def.alto/1000)} m</td>
   <td class="r"><input data-tiempo="${k}|f" type="number" min="0" step="0.5" value="${h.f}" aria-label="Horas en el taller, ${esc(p.nombre)}"></td><td class="r"><input data-tiempo="${k}|i" type="number" min="0" step="0.5" value="${h.i}" aria-label="Horas de instalación, ${esc(p.nombre)}"></td></tr>`}).join('')}
  </tbody></table></div></div>`;
}
document.addEventListener('input',e=>{const k=e.target.dataset?.tiempo;if(!k)return;const [p,c]=k.split('|'),v=num(e.target.value);if(!(v>0))return;
  const T=precios.operacion.tiempos ||= {},o=T[p] ||= horasBase(p);o[c]=v});

window.MEDIDAS={panelTiempos,horasBase};
})();
