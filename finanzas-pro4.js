/* Cotización aprobada → documento interno, cobro real y cartera.
   No transmite documentos electrónicos ni registra como cobrado el saldo pendiente. */
(function(){
'use strict';
const estados=['aprobada','produccion','instalada'];
const pagos=q=>store.ingresos.filter(i=>i.cotId===q.id&&i.cobrado!==false&&ING_VENTA.includes(i.tipo));
const abonado=q=>pagos(q).reduce((s,i)=>s+(+i.valor||0)+(+i.rete||0)+(+i.reteica||0),0);
const documento=q=>store.ventas.find(v=>v.cotId===q.id&&v.estado!=='anulada');
const puedeCobrar=()=>['admin','contador','auxiliar'].includes(rolActual());
const puedeConvertir=()=>['admin','contador','auxiliar','usuario'].includes(rolActual());
function fechaEntrega(v){const q=quotes.find(x=>x.id===v.cotId);if(!q?.f_instalada)return '';const sello=String(q.f_instalada);let f=sello.slice(0,10);if(sello.includes('T')){const P=Object.fromEntries(new Intl.DateTimeFormat('en',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(sello)).map(p=>[p.type,p.value]));f=P.year+'-'+P.month+'-'+P.day}return f<v.f?v.f:f}
Object.assign(PUC_BASE,{'2705':'Ingresos diferidos de trabajos facturados pendientes de entrega','270505':'Trabajos facturados pendientes de entregar'});
TIPOS_COMP.ER='Ingreso por entrega de obra';
ASIENTO_HOOKS.unshift(add=>{for(const v of store.ventas){if(v.estado!=='contabilizada'||v.reconocimiento!=='entrega')continue;const f=fechaEntrega(v);if(!f)continue;
 let base=FPRO.calcVenta(v).base;
 for(const n of store.notasdoc.filter(n=>n.ref===v.id&&n.estado==='contabilizada'&&n.f<=f))base+=(n.tipo==='NCV'?-1:n.tipo==='NDV'?1:0)*FPRO.calcNota(n).base;
 if(base>0)add('ER',f,'Entrega de obra · '+v.num,v.cliente,[{cta:'270505',d:base},{cta:v.lineas[0]?.cta||mapa('venta'),c:base,cc:v.cc||'PROD'}],{col:'ventas',id:v.id+'|entrega'},{cot:v.cotId});
}});
// falta del anticipo pactado en una cotización que ya está en ventas (0 si ya abonó)
function falta(q,v){if(!q)return 0;const d=documento(q);if(!d||d.estado!=='contabilizada'||v&&v.id!==d.id)return 0;const total=FPRO.calcVenta(d).total,pct=d.condicionesPago?.porcentajeInicial??q.condicionesPago?.porcentajeInicial;return pct===undefined?0:Math.max(0,Math.round(total*pct/100)-abonado(q))}
const marca=(q,v)=>falta(q,v)>0?' <span class="pill st-produccion" title="La venta está creada, pero el cliente no ha completado el abono">Esperando abono</span>':'';
const puedeQuitar=()=>['admin','contador'].includes(rolActual());
async function quitarVenta(datos){
 if(modo==='compartido')return db.quitarVenta(datos);
 return atomico(async()=>{const q=quotes.find(q=>q.id===datos.cotId),f=new Date().toISOString();
  for(const v of store.ventas.filter(v=>v.cotId===q.id&&v.estado!=='anulada'))await guardarDoc('ventas',v.id,{...v,estado:'anulada',anuladaF:f});
  const o=otDeCot(q.id);if(o)await actualizarOT(o,{estado:'anulada',anulada:{f,por:null,motivo:'El cliente no hizo el abono'}},'OT anulada');
  for(const k of ['conversionVentaId','condicionesPago','f_aprobada','f_produccion'])delete q[k];q.estado=datos.estado;q['f_'+datos.estado]=f;render();return {ok:true}});
}
// devuelve true si la cotización está en ventas (y por eso se abrió la ventana o el aviso)
function quitar(id,estado='enviada'){const q=quotes.find(q=>q.id===id),v=q&&documento(q);if(!v)return false;
 const pag=store.ingresos.filter(i=>i.cotId===id||i.ventaId===v.id).length;
 if(!puedeQuitar()){toast(q.numero+' ya está en ventas. Solo el administrador o el contador la pueden quitar.');return true}
 if(pag){toast(q.numero+' ya tiene pagos registrados en Finanzas: no se puede quitar de ventas.');return true}
 const d=document.createElement('dialog');d.className='dlg-desc';d.id='cot-quitar';
 d.innerHTML=`<h2>¿Quitar ${esc(q.numero)} de ventas?</h2><p>${esc([q.producto,q.cliente?.nombre].filter(Boolean).join(' · '))} · ${cop(FPRO.calcVenta(v).total)}</p><p>Sale de las cuentas por cobrar y la cotización vuelve a <b>${esc(ESTADO_NOMBRE[estado])}</b>. Si el cliente se decide después, la apruebas otra vez. El documento ${esc(v.num||'')} queda anulado en el historial.</p><p id="cot-quitar-error" role="alert" style="color:#b03a2e"></p>
 <button class="btn peligro" data-si>Sí, quitar de ventas</button><button class="btn ghost" data-no>Cancelar</button>`;
 const clave=crypto.randomUUID();
 d.addEventListener('click',async e=>{if(e.target.closest('[data-no]'))return d.close();const b=e.target.closest('[data-si]');if(!b)return;b.disabled=true;
  try{await quitarVenta({cotId:id,estado,clave});d.close();toast(q.numero+' salió de ventas y quedó como '+ESTADO_NOMBRE[estado]);render()}catch(err){d.querySelector('#cot-quitar-error').textContent=err.msg||err.message||'No se pudo quitar';b.disabled=false}});
 d.addEventListener('close',()=>d.remove());document.body.appendChild(d);d.showModal();return true;
}
// registrar el abono que llegó después, sin salir de la cotización
function abrirAbono(id){const q=quotes.find(q=>q.id===id),v=q&&documento(q);if(!v||!puedeCobrar())return;
 const saldo=Math.max(0,FPRO.saldoVenta(v)),f0=falta(q);const d=document.createElement('dialog');d.className='dlg-desc';d.id='cot-abono';
 d.innerHTML=`<form><h2>Registrar abono de ${esc(q.numero)}</h2><p>${esc(q.cliente?.nombre||'')} · por cobrar ${cop(saldo)}</p><div class="fields" style="margin:0;grid-template-columns:1fr">
 <label class="f">Dinero recibido<input name="valor" type="number" min="1" step="1" max="${saldo}" value="${f0||saldo}" required><small>${f0?'Falta del anticipo: '+cop(f0):'Saldo pendiente: '+cop(saldo)}</small></label>
 <label class="f">Fecha en que entró<input name="f" type="date" value="${hoyISO()}" max="${hoyISO()}" required></label>
 <label class="f">Caja o banco donde entró<select name="cuenta" required><option value="">Seleccionar</option>${cuentasActivas().map(c=>`<option value="${esc(c.id)}">${esc(nombreCuenta(c.id))}</option>`).join('')}</select></label></div>
 <p id="cot-abono-error" role="alert" style="color:#b03a2e"></p><button type="submit" class="btn primary" style="text-align:center">Guardar abono</button><button type="button" class="btn ghost" data-no style="text-align:center">Cancelar</button></form>`;
 const form=d.querySelector('form'),els=form.elements;
 form.addEventListener('submit',async e=>{e.preventDefault();const b=form.querySelector('[type=submit]');b.disabled=true;
  try{await guardarDoc('ingresos',null,FPRO.abonoDe(v,+els.valor.value,els.f.value,els.cuenta.value,''));d.close();toast('Abono registrado: '+cop(+els.valor.value));render()}catch(err){d.querySelector('#cot-abono-error').textContent=err.msg||err.message||'No se pudo guardar';b.disabled=false}});
 d.querySelector('[data-no]').onclick=()=>d.close();d.addEventListener('close',()=>d.remove());document.body.appendChild(d);d.showModal();
}
async function convertir(datos){
 if(modo==='compartido')return db.convertirCotizacion(datos);
 const q=quotes.find(q=>q.id===datos.cotId);if(!q||!estados.includes(q.estado))throw {msg:'Primero aprueba la cotización'};
 const ya=documento(q);if(ya)return {ok:true,existente:true,documentos:[{col:'ventas',id:ya.id,data:ya}]};
 const total=Math.round(totalDe(q)),previo=abonado(q),recibido=+datos.recibido,pct=+datos.porcentaje;
 if(!Number.isSafeInteger(recibido)||recibido<0||previo+recibido>total)throw {msg:'Revisa el abono: no puede superar el saldo'};
 if(recibido&&!puedeCobrar())throw {msg:'El contador o auxiliar confirma el dinero recibido'};
 if(recibido&&!store.cuentas.some(c=>c.id===datos.cuenta&&c.activa!==false))throw {msg:'Elige una caja o banco activo'};
 if(mesCerrado(datos.fecha))throw {msg:'La fecha pertenece a un mes cerrado'};
 const pactado=Math.round(total*pct/100);if(previo+recibido<pactado&&!datos.autorizaInicio)throw {msg:'Confirma que se permite iniciar sin el anticipo completo'};
 return atomico(async()=>{const nv=store.ventas.filter(v=>v.cotId===q.id).length,id='cot-'+q.id+(nv?'-'+(nv+1):''),condiciones={porcentajeInicial:pct,anticipoPactado:pactado,abonadoAlConvertir:previo+recibido,inicioSinCompletar:previo+recibido<pactado,f:datos.fecha};
 const num=await FPRO.tomarNumero('CB',datos.fecha);
 await guardarDoc('ventas',id,{f:datos.fecha,estado:'contabilizada',tipoDoc:'CB',num:num.num,cliente:q.cliente?.nombre||'',cotId:q.id,cc:q.cc||'PROD',forma:'k:30',venc:datos.entrega||'',origen:'cotizacion-aprobada',reconocimiento:'entrega',conIva:false,lineas:[{cta:'4120',desc:'Fabricación e instalación según cotización '+q.numero,cant:1,pu:total,ivaT:0}],ret:[],fe:{estado:'no'},condicionesPago:condiciones});
 if(recibido)await guardarDoc('ingresos','abono-'+q.id,{f:datos.fecha,tipo:'saldo',valor:recibido,cuenta:datos.cuenta,cotId:q.id,ventaId:id,cliente:q.cliente?.nombre||'',concepto:'Abono inicial · '+q.numero,cobrado:true,causado:false,rete:0,reteica:0});
 q.conversionVentaId=id;q.condicionesPago=condiciones;
 return {ok:true,documentos:[{col:'ventas',id,data:store.ventas.find(v=>v.id===id)}]};});
}
function resumen(q){const v=documento(q),fa=falta(q),pag=store.ingresos.some(i=>i.cotId===q.id||v&&i.ventaId===v.id),total=v?FPRO.calcVenta(v).total:Math.round(totalDe(q)),cob=abonado(q),p=q.condicionesPago?.porcentajeInicial??60;
 return `<div class="panel" id="cot-fin-resumen"><h2>Venta y pagos del trabajo${marca(q)}</h2><div class="kpis">${kpi('Total del trabajo',cop(total),'Cotización '+esc(q.numero))}${kpi('Cobrado',cop(cob),'Dinero y retenciones aplicados')}${kpi('Pendiente',cop(Math.max(0,total-cob)),'Por cobrar; no está en caja ni bancos')}</div>${v?`<p>Está en Finanzas como ${esc(v.num||'')}. Abono acordado: ${esc(p)} % (${cop(Math.round(total*p/100))}).${fa?` Falta por abonar <b>${cop(fa)}</b>.`:''}</p>${!cob&&puedeCobrar()?'<div class="notice ojo" style="margin:8px 0">Todavía <b>no hay ningún abono registrado</b>. Si el cliente ya pagó, pulse <b>Registrar abono</b>: ahí se descuenta del total y queda el saldo pendiente.</div>':''}`:'<div class="notice ojo" style="margin:10px 0">Está aprobada, pero <b>todavía no está en ventas</b>. Pásala para verla en Finanzas, aunque el cliente no haya abonado.</div>'}${v?.reconocimiento==='entrega'?`<p class="who">${fechaEntrega(v)?'Trabajo entregado: ingreso reconocido en contabilidad.':'Trabajo pendiente de entrega: el ingreso contable está diferido. Cobrar no equivale a entregar.'}</p>`:''}${!v&&puedeConvertir()?`<button class="btn primary" data-cot-convertir="${esc(q.id)}">Pasar a ventas</button>`:v&&puedeCobrar()?`<div class="row" style="gap:8px;flex-wrap:wrap">${total-cob>0?`<button class="btn primary" data-cot-abono="${esc(q.id)}">Registrar ${fa?'abono':'pago'}</button>`:''}<button class="btn" data-cot-finanzas="${esc(v.id)}">Ver en Finanzas</button>${!pag&&puedeQuitar()&&q.estado!=='instalada'?`<button class="btn ghost danger" data-cot-quitar="${esc(q.id)}">No abonó: quitar de ventas</button>`:''}</div>`:''}</div>`;
}
// Ventana de pago. Con op.aprobar se abre ANTES de aprobar: la cotización queda aprobada solo al confirmar aquí
// (con el pago o sin él); "Cancelar" la deja como estaba. Devuelve true si la ventana se abrió.
function abrir(id,op={}){const q=quotes.find(q=>q.id===id),apr=typeof op.aprobar==='function';
 if(!q||!puedeConvertir()||(apr?q.interna:!estados.includes(q.estado)))return false;
 if(documento(q)){if(apr)return false;toast('Esta cotización ya tiene un documento de venta. Los próximos abonos se registran en Finanzas.');return false}
 document.getElementById('cot-conversion')?.remove();
 const d=document.createElement('dialog');d.id='cot-conversion';d.style.cssText='width:min(640px,94vw);max-height:90vh;overflow:auto;border:1px solid #cbd5e1;border-radius:12px;padding:24px;color:#1b2329';
 const total=Math.round(totalDe(q)),previo=abonado(q),pct0=q.pago?.pct??q.condicionesPago?.porcentajeInicial??60;let aprobada=!apr;
 d.innerHTML=`<form><h2>${apr?`Aprobar ${esc(q.numero)}`:`Pasar ${esc(q.numero)} a ventas`}</h2><p>Queda como venta en Finanzas. Lo que no hayan pagado aparece en cuentas por cobrar. No se envía a la DIAN.</p><p>Cliente: <b>${esc(q.cliente?.nombre||'—')}</b> · Total: <b>${cop(total)}</b> · Abonos anteriores: <b>${cop(previo)}</b></p>
 <p style="margin:0 0 6px"><b>¿Cómo paga?</b></p><div class="row" style="gap:6px;margin-bottom:12px;flex-wrap:wrap" role="group" aria-label="Forma de pago"><button type="button" class="chip" data-pct="60">60 % / 40 %</button><button type="button" class="chip" data-pct="100">Pago total</button><button type="button" class="chip" data-pct="otro">Otro porcentaje</button></div><p class="who" style="margin:-6px 0 12px">Esto solo deja escrito el acuerdo con el cliente. <b>No registra dinero.</b></p>
 ${puedeCobrar()?'<p style="margin:0 0 6px"><b>¿El cliente ya entregó plata?</b> (obligatorio)</p><div class="row" style="gap:6px;margin-bottom:12px;flex-wrap:wrap" role="group" aria-label="Abono"><button type="button" class="chip" data-ab="si">Sí, ya abonó</button><button type="button" class="chip" data-ab="no">No, abona después</button></div><p class="who" id="cot-ab-ayuda" style="margin:-6px 0 12px"></p>':''}
 <div class="fields"><label class="f">Anticipo acordado (%)<input name="porcentaje" type="number" min="0" max="100" step="0.01" value="${esc(pct0)}" required></label><label class="f">Fecha de la venta<input name="fecha" type="date" value="${hoyISO()}" required></label>
 <label class="f" data-dinero>Dinero recibido ahora<input name="recibido" type="number" min="0" step="1" max="${Math.max(0,total-previo)}" value="0" required><small>No repitas los abonos anteriores.</small></label>
 <label class="f" data-dinero>Caja o banco donde entró<select name="cuenta"><option value="">Seleccionar</option>${cuentasActivas().map(c=>`<option value="${esc(c.id)}">${esc(nombreCuenta(c.id))}</option>`).join('')}</select></label>
 <label class="f">Entrega prevista (opcional)<input name="entrega" type="date" min="${hoyISO()}"></label></div>
 <p id="cot-calculo" role="status" style="font-weight:600"></p>
 <p id="cot-error" role="alert" style="color:#b03a2e"></p><div class="row" style="justify-content:flex-end;margin-top:16px;gap:8px;flex-wrap:wrap">${apr?'<button type="button" class="btn ghost" data-cancelar="1">Cancelar (no aprobar)</button><button type="submit" class="btn primary">Aprobar y crear la venta</button>':'<button type="button" class="btn" data-cancelar="1">Ahora no</button><button type="submit" class="btn primary">Pasar a ventas</button>'}</div></form>`;
 const form=d.querySelector('form'),els=form.elements;
 let ab=puedeCobrar()?'':'no';
 const anticipo=()=>String(Math.max(0,Math.round(total*(+els.porcentaje.value)/100)-previo));
 const actualizar=()=>{d.querySelectorAll('[data-dinero]').forEach(x=>x.hidden=ab!=='si');const ay=d.querySelector('#cot-ab-ayuda');if(ay)ay.textContent=ab==='si'?'Escriba cuánto entregó y en qué caja o banco entró. Eso se descuenta del total.':ab==='no'?'Todo queda pendiente por cobrar. Cuando pague, entre a la cotización y pulse «Registrar abono».':'Elija una opción.';d.querySelectorAll('[data-ab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ab===ab)));const pct=+els.porcentaje.value,rec=+els.recibido.value;d.querySelector('#cot-calculo').textContent=`Anticipo acordado: ${cop(Math.round(total*pct/100))}${pct<100?` · a la entrega: ${cop(total-Math.round(total*pct/100))}`:''}. Cobrado al guardar: ${cop(previo+rec)}. Pendiente total: ${cop(Math.max(0,total-previo-rec))}.`;els.cuenta.required=rec>0;
  d.querySelectorAll('[data-pct]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pct==='otro'?pct!==60&&pct!==100:+b.dataset.pct===pct)))};
 // aprueba una sola vez; si luego falla la venta, la cotización ya queda aprobada y se puede volver a intentar
 const aprobar=async()=>{if(aprobada)return true;if(!(await op.aprobar()))throw {msg:'No se pudo aprobar la cotización'};aprobada=true;
  const c=form.querySelector('[data-cancelar]');if(c)c.textContent='Cerrar';form.querySelector('[type=submit]').textContent='Crear la venta';return true};
 form.addEventListener('input',actualizar);
 form.addEventListener('click',async e=>{
  if(e.target.closest('[data-cancelar]'))d.close();
  const p=e.target.closest('[data-pct]');if(p){if(p.dataset.pct==='otro'){els.porcentaje.focus();els.porcentaje.select()}else els.porcentaje.value=p.dataset.pct;if(ab==='si')els.recibido.value=anticipo();actualizar()}
  const a=e.target.closest('[data-ab]');if(a){ab=a.dataset.ab;els.recibido.value=ab==='si'?anticipo():'0';actualizar();if(ab==='si')els.recibido.select()}
 });
 form.addEventListener('submit',async e=>{e.preventDefault();const boton=form.querySelector('[type=submit]');boton.disabled=true;d.querySelector('#cot-error').textContent='';
  if(!ab){d.querySelector('#cot-error').textContent='Diga si el cliente ya entregó plata o si abona después.';boton.disabled=false;return}
  if(ab==='si'&&!(+els.recibido.value>0)){d.querySelector('#cot-error').textContent='Escriba cuánto dinero entregó el cliente.';boton.disabled=false;return}
  if(+els.recibido.value>0&&!els.cuenta.value){d.querySelector('#cot-error').textContent='Elige la caja o banco donde entró el dinero.';boton.disabled=false;return}
  try{await aprobar();await convertir({cotId:id,porcentaje:+els.porcentaje.value,recibido:+els.recibido.value,cuenta:els.cuenta.value,fecha:els.fecha.value,entrega:els.entrega.value,autorizaInicio:true,clave:crypto.randomUUID()});d.close();render();toast((apr?q.numero+' aprobada. ':'')+'Ya está en ventas. Lo que falta por pagar quedó en cuentas por cobrar.')}catch(err){d.querySelector('#cot-error').textContent=(aprobada&&apr?'La cotización quedó aprobada, pero la venta no se creó: ':'')+(err.msg||err.message||'No se pudo guardar');boton.disabled=false}});
 d.addEventListener('close',()=>{d.remove();if(apr)render()});document.body.appendChild(d);actualizar();d.showModal();return true;
}
let abrirVentaId=new URLSearchParams(location.search).get("venta");
const original=render;render=function(){const r=original.apply(this,arguments);if(abrirVentaId&&store.ventas.some(v=>v.id===abrirVentaId)){const id=abrirVentaId;abrirVentaId=null;vista="ventas";FPRO.ver(id);return r}if(vista==='detalle'){const q=quotes.find(q=>q.id===detalleId),m=document.getElementById('main');if(q&&estados.includes(q.estado)&&m&&!document.getElementById('cot-fin-resumen'))(m.querySelector('.head')||m).insertAdjacentHTML(m.querySelector('.head')?'afterend':'beforeend',resumen(q))}return r};
document.addEventListener('click',e=>{const c=e.target.closest('[data-cot-convertir]');if(c)abrir(c.dataset.cotConvertir);const qv=e.target.closest('[data-cot-quitar]');if(qv)quitar(qv.dataset.cotQuitar);const ba=e.target.closest('[data-cot-abono]');if(ba)abrirAbono(ba.dataset.cotAbono);const v=e.target.closest('[data-cot-finanzas]');if(v){if(SOLO_FIN){vista='ventas';FPRO.ver(v.dataset.cotFinanzas)}else{const params=new URLSearchParams({app:'finanzas',venta:v.dataset.cotFinanzas});if(SIMU){params.set('sim','1');params.set('rol',rolActual())}const w=window.open(location.pathname+'?'+params,'tekalum-finanzas');if(!w)toast('Permite abrir la ventana de Finanzas');else w.focus()}}});
window.COTFIN={quitar,marca,falta,abrir,convertir,fechaEntrega,resumen,abonado};
})();
