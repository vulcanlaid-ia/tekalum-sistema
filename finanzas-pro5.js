/* Cotización libre: quien cotiza escribe cualquier producto o servicio (esté o no en el catálogo), su cantidad,
   unidad y valor. Si el concepto no está en Productos y servicios, el sistema lo avisa y deja guardarlo como nuevo.
   También se elige la forma de pago (de preferencia 60 % al iniciar y 40 % a la entrega, o lo que se pacte).
   Las líneas viven en la cotización como "lineas"; calcQuote, el documento, el tiquete y WhatsApp ya las suman. */
(function(){
'use strict';
const UND=[['und','Unidad','94'],['m²','Metro cuadrado','MTK'],['m','Metro lineal','MTR'],['barra','Barra','94'],['par','Par','94'],['kg','Kilogramo','KGM'],['hora','Hora','HUR'],['día','Día','DAY'],['global','Global','94'],['servicio','Servicio','94']];
const undDeDian=c=>(UND.find(u=>u[2]===c)||UND[0])[0];
const norm=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ');
const enCatalogo=desc=>{const n=norm(desc);return n?(store.items||[]).find(x=>x.activo!==false&&norm(x.nombre)===n)||null:null};
const CATS_BASE=[{id:'fab',tipo:'producto'},{id:'serv',tipo:'servicio'},{id:'merc',tipo:'producto'}];
const cats=()=>CONT?.itemCats?.length?CONT.itemCats:CATS_BASE;
const nuevoCod=()=>{const n=(store.items||[]).map(x=>+String(x.cod||'').replace(/\D/g,'')||0);return 'P'+String(Math.max(0,...n)+1).padStart(4,'0')};
const esServicio=l=>['hora','día','servicio'].includes(l.unidad)||/instal|mano de obra|manten|repar|servicio|transporte|desmont|visita/i.test(l.desc||'');
const lineaNueva=()=>({desc:'',cant:'1',unidad:'und',pu:''});
const L=()=>{if(!Array.isArray(draft.lineas)||!draft.lineas.length)draft.lineas=[lineaNueva()];return draft.lineas};
const pctDe=()=>+(draft.pago?.pct??60);
const totLinea=l=>Math.round(cantCon(l)*(+l.pu||0));

function estado(l,j){
  if(!String(l.desc||'').trim())return '';
  const it=enCatalogo(l.desc),g=tipoLinea(l)==='mat'&&!APU.esFusion(draft)?`<div style="margin-bottom:4px">${APU.selGrupo(l,j)}</div>`:'';
  const pv=!it&&window.MATPROV?.buscar(l.desc);if(pv)return g+`<span class="who" style="color:var(--ok,#1e7d3a)">✓ ${esc(pv.prov)} · ${esc(fechaCorta(pv.fecha))} · ${cop(pv.pu)}</span>`;
  if(it)return g+`<span class="who" style="color:var(--ok,#1e7d3a)">✓ En el catálogo · ${esc(it.cod||'')}</span>`;
  return g+`<span class="who" style="color:var(--warn,#a15c00)">Nuevo: no está en el catálogo</span> <button type="button" class="btn small" data-libb="guardar-item" data-j="${j}">Guardar como producto nuevo</button>`;
}
function panel(){
  const ls=L(),p=pctDe(),otro=p!==60&&p!==100;
  return `<div class="panel" id="lib-panel"><h2>Cotización libre</h2>
  <p class="muted" style="margin:4px 0 12px;font-size:13px">Escribe los materiales con lo que te cuestan. Abajo, en <b>Ítems de la cotización</b>, se suman solos la mano de obra, el jefe de producción, la administración y el margen. Si un concepto ya es el precio para el cliente, márcalo ahí como "Ya es precio final". El <b>desperdicio</b> solo se escribe cuando pones la medida exacta, como en el vidrio; si escribes barras, déjalo vacío.</p>
  <datalist id="lib-items">${(store.items||[]).filter(x=>x.activo!==false).map(x=>`<option value="${esc(x.nombre)}">${esc((x.cod||'')+' · '+cop(x.precio))}</option>`).join('')}${(window.MATPROV?.sugeridos()||[]).map(([d,t])=>`<option value="${esc(d)}">${esc(t)}</option>`).join('')}</datalist>
  <div class="tbl-wrap"><table class="lib-tabla"><thead><tr><th>#</th><th style="min-width:220px">Producto o concepto</th><th class="r">Cant.</th><th>Unidad</th><th class="r" title="Solo si escribes la medida exacta, como en el vidrio. Si escribes barras, déjalo vacío: lo que sobra ya va en la barra.">Desp. %</th><th class="r">Valor unitario</th><th class="r">Total</th><th></th></tr></thead><tbody>
  ${ls.map((l,j)=>`<tr><td>${j+1}</td><td><input data-lib="desc" data-j="${j}" list="lib-items" value="${esc(l.desc)}" placeholder="Ej. Vidrio templado 8 mm" aria-label="Producto o concepto ${j+1}" style="width:100%"><div id="lib-e${j}" style="margin-top:4px">${estado(l,j)}</div></td>
   <td class="r" data-l="Cantidad"><input data-lib="cant" data-j="${j}" type="number" min="0" step="any" value="${esc(l.cant)}" aria-label="Cantidad ${j+1}" style="width:80px;text-align:right"></td>
   <td data-l="Unidad"><select data-lib="unidad" data-j="${j}" aria-label="Unidad ${j+1}">${UND.map(u=>`<option value="${esc(u[0])}" ${l.unidad===u[0]?'selected':''}>${esc(u[1])}</option>`).join('')}</select></td>
   <td class="r" data-l="Desperdicio %"><input data-lib="desp" data-j="${j}" type="number" min="0" max="100" step="any" value="${esc(l.desp??'')}" placeholder="0" aria-label="Desperdicio ${j+1} (%)" style="width:70px;text-align:right"></td>
   <td class="r" data-l="Valor unitario"><input data-lib="pu" data-j="${j}" type="number" min="0" step="100" value="${esc(l.pu)}" aria-label="Valor unitario ${j+1}" style="width:130px;text-align:right"></td>
   <td class="r num" data-l="Total" id="lib-t${j}">${cop(totLinea(l))}</td>
   <td class="r"><span class="acc-fila"><button type="button" class="btn-ico peligro" data-libb="quitar" data-j="${j}" aria-label="Quitar línea ${j+1}" title="Quitar línea">${ICO_BASURA}</button></span></td></tr>`).join('')}
  </tbody></table></div>
  <div class="row" style="justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn small" data-libb="mas">+ Agregar línea</button>${window.MATPROV?MATPROV.boton('Traer materiales de un proveedor'):''}<b id="lib-total">Suma de la lista: ${cop(ls.reduce((s,l)=>s+totLinea(l),0))}</b></div>
  <h3 style="margin-top:18px">Forma de pago y abono</h3>
  <div class="notice" style="margin:6px 0 10px">De preferencia <b>60 % al iniciar</b> y <b>40 % a la entrega</b>. También se puede pactar otro porcentaje o el pago total de una vez.</div>
  <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><button type="button" class="chip" data-libpct="60" aria-pressed="${p===60}">60 % / 40 %</button><button type="button" class="chip" data-libpct="100" aria-pressed="${p===100}">Pago total</button><button type="button" class="chip" data-libpct="otro" aria-pressed="${otro}">Otro porcentaje</button>
   ${otro?`<label class="f" style="margin:0;flex-direction:row;align-items:center;gap:6px">Anticipo<input id="lib-pct" data-libpct-v="1" type="number" min="0" max="100" step="1" value="${esc(p)}" style="width:80px"> %</label>`:''}</div>
  <p class="who" id="lib-pago" style="margin-top:8px">${esc(condPago(draft))}</p>
  <p class="who" style="margin-top:4px">El dinero que el cliente entregue se registra al <b>aprobar</b> la cotización: ahí se abre la ventana para anotar el abono, la fecha y la caja o banco.</p>
  </div>`;
}
// antes de guardar: quita las líneas vacías y exige cantidad y valor en las que tienen concepto
function revisar(d){
  if(!Array.isArray(d.lineas))return true;
  d.lineas=d.lineas.filter(l=>String(l.desc||'').trim()||+l.pu>0);
  const mal=d.lineas.findIndex(l=>!String(l.desc||'').trim()||!(+l.cant>0)||!(+l.pu>0));
  if(mal>=0){const l=d.lineas[mal];toast(`Línea ${mal+1} de la cotización libre: ${!String(l.desc||'').trim()?'escribe el producto o concepto':!(+l.cant>0)?'escribe la cantidad':'escribe el valor unitario'}`);modoCot='libre';render();return false}
  return true;
}
const repintar=j=>{const l=draft.lineas[j];const t=document.getElementById('lib-t'+j);if(t&&l)t.textContent=cop(totLinea(l));const tt=document.getElementById('lib-total');if(tt)tt.textContent='Suma de la lista: '+cop(draft.lineas.reduce((s,x)=>s+totLinea(x),0));
  const e=document.getElementById('lib-e'+j);if(e&&l)e.innerHTML=estado(l,j);guardarDraftLocal();if(typeof renderItems==='function')renderItems()};
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset?.lib&&Array.isArray(draft?.lineas)){const j=+t.dataset.j,l=draft.lineas[j];if(!l)return;l[t.dataset.lib]=t.value;if(t.dataset.lib==='desc'){delete l.grupo;delete l.ref}repintar(j);return}
  if(t.dataset?.libpctV&&draft){const v=Math.max(0,Math.min(100,+t.value||0));draft.pago={...(draft.pago||{}),pct:v};const p=document.getElementById('lib-pago');if(p)p.textContent=condPago(draft);guardarDraftLocal()}
});
// al terminar de escribir el concepto: si está en el catálogo, trae su precio y unidad (si aún no hay valor)
document.addEventListener('change',e=>{const t=e.target;if(t.dataset?.lib!=='desc'||!Array.isArray(draft?.lineas))return;const j=+t.dataset.j,l=draft.lineas[j];if(!l)return;
  const it=enCatalogo(l.desc);if(it){l.desc=it.nombre;l.itemId=it.id;if(!(+l.pu>0)&&+it.precio>0)l.pu=String(Math.round(+it.precio));if(it.unidad)l.unidad=undDeDian(it.unidad);render()}else{delete l.itemId;
    const pv=window.MATPROV?.buscar(l.desc);if(pv){if(pv.ref)l.ref=pv.ref;if(!(+l.pu>0))l.pu=String(pv.pu);if(UND.some(u=>u[0]===pv.unidad))l.unidad=pv.unidad;guardarDraftLocal();render();return}
    if(l.unidad==='und'&&!(+l.pu>0)&&String(l.desc).trim()){const u=APU.unidadSugerida(l),s=document.querySelector(`[data-lib="unidad"][data-j="${j}"]`);if(u){l.unidad=u;if(s)s.value=u}} // línea recién escrita: la unidad del material
    repintar(j)}});
document.addEventListener('click',async e=>{
  const c=e.target.closest('[data-libpct]');if(c&&draft){if(c.dataset.libpct==='otro'){draft.pago={...(draft.pago||{}),pct:pctDe()===60||pctDe()===100?50:pctDe()}}else draft.pago={...(draft.pago||{}),pct:+c.dataset.libpct};guardarDraftLocal();render();if(c.dataset.libpct==='otro')setTimeout(()=>document.getElementById('lib-pct')?.select(),40);return}
  const b=e.target.closest('[data-libb]');if(!b||!draft)return;const j=+b.dataset.j;
  switch(b.dataset.libb){
    case 'mas':L().push(lineaNueva());guardarDraftLocal();render();setTimeout(()=>{const n=draft.lineas.length-1;document.querySelector(`[data-lib="desc"][data-j="${n}"]`)?.focus()},40);break;
    case 'editar':modoCot='libre';render();setTimeout(()=>{const i=document.querySelector(`[data-lib="desc"][data-j="${j}"]`);i?.scrollIntoView({block:'center'});i?.focus({preventScroll:true})},40);break;
    case 'quitar':L().splice(j,1);if(!draft.lineas.length)draft.lineas.push(lineaNueva());guardarDraftLocal();render();break;
    case 'guardar-item':{const l=draft.lineas?.[j];if(!l||!String(l.desc||'').trim())return;if(enCatalogo(l.desc)){render();return}
      const mat=tipoLinea(l)==='mat',serv=esServicio(l),C=cats(),cat=(serv?C.find(x=>x.tipo==='servicio'):C.find(x=>x.tipo!=='servicio'))||C[0],und=UND.find(u=>u[0]===l.unidad)||UND[0];
      b.disabled=true;
      try{const id=await guardarDoc('items',null,{cod:nuevoCod(),nombre:String(l.desc).trim(),tipo:serv?'servicio':'producto',cat:cat?.id||'',unidad:und[2],precio:Math.round(+l.pu||0),costo:mat?Math.round(+l.pu||0):0,...(mat?{esMaterial:true}:{}),imp:'',barras:'',desc:'',activo:true,origen:'cotizacion-libre',creado:new Date().toISOString(),por:myId||null});
        l.itemId=id;toast(`"${String(l.desc).trim()}" quedó guardado en Productos y servicios`);guardarDraftLocal();render()}
      catch(err){b.disabled=false;toast(errMsg(err))}
      break}
  }
});
// en celular cada línea se ve como una tarjeta (sin columnas escondidas a la derecha)
if(!document.getElementById("lib-css")){const st=document.createElement("style");st.id="lib-css";st.textContent=`.lib-tabla td>input,.lib-tabla td>select{padding:8px 10px;border:1px solid var(--line-strong);border-radius:8px;background:var(--surface);color:var(--fg);font:inherit;min-height:40px}
@media (max-width:760px){
.lib-tabla thead{display:none}.lib-tabla,.lib-tabla tbody{display:block;width:100%}
.lib-tabla tr{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;padding:12px 0;border-bottom:1px solid var(--line)}
.lib-tabla td{display:block;border:0!important;padding:0!important;text-align:left!important;position:static!important;box-shadow:none!important}
.lib-tabla td:first-child{display:none}.lib-tabla td:nth-child(2){grid-column:1/-1}
.lib-tabla td input,.lib-tabla td select{width:100%!important;text-align:left!important}
.lib-tabla td[data-l]::before{content:attr(data-l);display:block;font-size:12px;color:var(--muted);margin-bottom:2px}
.lib-tabla td:last-child{align-self:end;justify-self:end}}`;document.head.appendChild(st)}
window.COTLIB={panel,revisar};
})();
