/* Horas y pagos del taller: se anota quién trabajó, en qué y cuántas horas (o el valor acordado por obra).
   1) Dice cuánto se le debe a cada persona y registra el pago como egreso (mano de obra).
   2) Compara las horas reales con las cotizadas. Nunca cambia horas ni precios sin que alguien lo confirme.
   Un registro está pagado mientras exista su egreso: si el egreso se borra en Finanzas, vuelve a quedar por pagar. */
(function(){
'use strict';
const num=x=>Math.max(0,parseFloat(String(x??'').replace(',','.'))||0),r1=x=>Math.round(x*10)/10;
const acc=(c,n)=>modo!=='compartido'||!window.VYE_SESION?.acceso||n.includes(window.VYE_SESION.acceso[c]);
const puede=()=>acc('horas',['rw']),puedePagar=()=>puede()&&['admin','contador','auxiliar'].includes(rolActual()),puedeHoras=()=>acc('config',['rw']);
const tarifaHoy=()=>Math.round(tarifasTaller(precios).hObrero);
const MODOS={horas:'Por horas',obra:'Por obra (valor acordado)',no:'No se paga por horas, solo para comparar'};
const gente=()=>store.personal.filter(p=>p.activo!==false&&p.area!=='admin'&&esReal(p)).sort((a,b)=>(a.autoriza?1:0)-(b.autoriza?1:0)||a.nombre.localeCompare(b.nombre));
const modoDe=pid=>store.personal.find(p=>p.id===pid)?.autoriza?'no':'horas'; // al jefe de producción se le paga un porcentaje
const regs=()=>(store.horas||[]).slice().sort((a,b)=>String(b.f).localeCompare(String(a.f))||String(b.creado||'').localeCompare(String(a.creado||'')));
const egDe=r=>r.egId?store.egresos.find(e=>e.id===r.egId):null,debe=r=>r.modo!=='no'&&!egDe(r);
const nuevo=()=>{const p=gente()[0]?.id||'';return {id:null,f:hoyISO(),pid:p,modo:modoDe(p),horas:'',tarifa:String(tarifaHoy()),valor:'',cotId:'',trabajo:'',nota:'',fin:false}};
let D=null,P=null;
const total=d=>d.modo==='no'?0:d.modo==='obra'?Math.round(num(d.valor)):Math.round(num(d.horas)*num(d.tarifa));

/* ---------- Trabajos: horas cotizadas y reales ---------- */
const otDe=q=>store.ordenes.find(o=>o.cotId===q.id&&o.estado!=='anulada');
const cotizadas=q=>{const o=otDe(q),e=o&&estOT(o);return (e?.horas?e:(!(q.items||[]).length&&horasLibre(q))||tiempoEstimado(q.items||[])).horas||0};
// avances de la orden que no tienen su registro de horas (los de antes)
const sueltos=o=>{const ya=new Set((store.horas||[]).filter(r=>r.otId===o.id&&r.avF).map(r=>r.avF));return (o.avances||[]).filter(a=>!ya.has(a.f)).reduce((s,a)=>s+(+a.horas||0),0)};
const deOT=o=>(store.horas||[]).filter(r=>r.otId===o.id||o.cotId&&r.cotId===o.cotId).reduce((s,r)=>s+(+r.horas||0),0)+sueltos(o);
const nomCot=q=>`${q.numero} · ${q.cliente?.nombre||'Sin nombre'}`;
const cotis=()=>quotes.filter(q=>esReal(q)&&(GANADAS.includes(q.estado)||q.estado==='enviada'||(store.horas||[]).some(r=>r.cotId===q.id)||D?.cotId===q.id)).sort((a,b)=>(GANADAS.includes(b.estado)?1:0)-(GANADAS.includes(a.estado)?1:0)||String(b.creada).localeCompare(String(a.creada)));
function trabajos(){
  const H=store.horas||[],L=[];
  for(const q of cotis()){const R=H.filter(r=>r.cotId===q.id),o=otDe(q),real=R.reduce((s,r)=>s+(+r.horas||0),0)+(o?sueltos(o):0);
    if(!real&&!R.length&&!GANADAS.includes(q.estado))continue;
    L.push({q,nom:nomCot(q),est:cotizadas(q),real,costo:R.reduce((s,r)=>s+(+r.valor||0),0),falta:R.some(r=>!(+r.horas>0)),fin:R.some(r=>r.fin)||o?.estado==='cerrada'||q.estado==='instalada'})}
  const G={};for(const r of H.filter(r=>!r.cotId||!quotes.some(q=>q.id===r.cotId))){const k=normNom(r.trabajo||'')||'-',g=G[k] ||= {nom:r.trabajo||'Sin nombre',est:0,real:0,costo:0,fin:false};g.real+=+r.horas||0;g.costo+=+r.valor||0;g.fin ||= !!r.fin}
  return [...L,...Object.values(G)];
}
// un trabajo terminado con un solo tipo de producto sirve para corregir sus horas en Precios y materiales
function corregible(t){
  if(!t.fin||!t.q||t.falta||!(t.real>0)||!puedeHoras())return null;const I=t.q.items||[],p=I[0]?.producto;
  if(!p||p==='px'||PRODUCTOS[p]?.servicio||!PRODUCTOS[p]?.def||I.some(i=>i.producto!==p)||lineasDe(t.q).length)return null;
  const e=tiempoEstimado(I).horas,x=e?t.real/e:0;if(!x||Math.abs(x-1)<=.1)return null;
  const b=MEDIDAS.horasBase(p),n={f:Math.max(.1,r1(b.f*x)),i:Math.max(.1,r1(b.i*x))};return {p,nom:PRODUCTOS[p].nombre,b,n};
}
function lectura(t){
  if(!t.est)return `<span class="muted">${t.q?'La cotización no tiene horas':'Sin cotización para comparar'}</span>`;
  if(!t.real)return '<span class="muted">Sin horas anotadas</span>';
  if(t.falta)return '<span class="muted">Faltan las horas de lo pagado por obra</span>';
  const d=Math.round((t.real/t.est-1)*100);
  if(!t.fin)return t.real>t.est?`<span style="color:var(--bad)">Ya pasó lo cotizado por ${fmtQ(r1(t.real-t.est))} h</span>`:`En proceso: quedan ${fmtQ(r1(t.est-t.real))} h`;
  return Math.abs(d)<=10?'<span style="color:var(--ok)">Terminado: salió como se cotizó</span>':d>0?`<span style="color:var(--bad)">Terminado: tomó ${d} % más</span>`:`<span style="color:var(--ok)">Terminado: tomó ${-d} % menos</span>`;
}

/* ---------- Pantalla ---------- */
const selTrab=d=>`<label class="f full">Trabajo<select data-hrf="cotId"><option value="">Otro trabajo, sin cotización</option>${cotis().map(q=>`<option value="${esc(q.id)}" ${d.cotId===q.id?'selected':''}>${esc(nomCot(q))}</option>`).join('')}</select></label>${d.cotId?'':`<label class="f full">¿Qué trabajo fue?<input data-hrf="trabajo" value="${esc(d.trabajo)}" placeholder="Ej. Arreglo del portón de El Dorado"></label>`}`;
function formulario(){
  const G=gente();
  return `<div class="panel" id="hr-form"><h2>${D.id?'Corregir registro':'Anotar trabajo'}</h2>
  <div class="fields" style="margin:0;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
    <label class="f">Fecha<input type="date" data-hrf="f" value="${esc(D.f)}" max="${hoyISO()}"></label>
    <label class="f">Quién trabajó<select data-hrf="pid">${G.map(p=>`<option value="${esc(p.id)}" ${D.pid===p.id?'selected':''}>${esc(p.nombre)}</option>`).join('')}</select></label>
    <label class="f">Cómo se paga<select data-hrf="modo">${Object.entries(MODOS).map(([k,t])=>`<option value="${k}" ${D.modo===k?'selected':''}>${t}</option>`).join('')}</select></label>
    <label class="f">${D.modo==='obra'?'Horas (si las sabes)':'Horas'}<input type="number" min="0" step="0.5" inputmode="decimal" data-hrf="horas" value="${esc(D.horas)}"></label>
    ${D.modo==='horas'?`<label class="f">Valor de la hora<input type="number" min="0" data-hrf="tarifa" value="${esc(D.tarifa)}"></label>`:D.modo==='obra'?`<label class="f">Valor acordado<input type="number" min="0" data-hrf="valor" value="${esc(D.valor)}"></label>`:''}
    ${selTrab(D)}
    <label class="f full">Nota (opcional)<input data-hrf="nota" value="${esc(D.nota)}"></label>
    <label class="chk full"><input type="checkbox" data-hrf="fin" ${D.fin?'checked':''}> Con esto quedó terminado el trabajo</label>
  </div>
  <div class="row" style="margin-top:12px;align-items:center"><button class="btn primary" data-hr="guardar">Guardar</button>${D.id?'<button class="btn ghost" data-hr="cancelar">Cancelar</button>':''}<b id="hr-total">${D.modo==='no'?'':'Se le debe: '+cop(total(D))}</b></div></div>`;
}
const pend=pid=>regs().filter(r=>r.pid===pid&&debe(r)),cien=v=>Math.round(v/100)*100;
const egLibres=()=>{const u=new Set((store.horas||[]).map(r=>r.egId).filter(Boolean));return store.egresos.filter(e=>['obrero','jornales','obreroExterno'].includes(e.cat)&&esReal(e)&&!u.has(e.id)).sort((a,b)=>String(b.f).localeCompare(String(a.f))).slice(0,15)};
const sumaP=()=>pend(P.pid).filter(r=>P.ids.has(r.id)).reduce((s,r)=>s+(+r.valor||0),0);
function terceroDe(pid){const n=normNom(nombrePersona(pid)),e=store.egresos.filter(e=>e.tercero&&normNom(e.tercero).split(' ')[0]===n.split(' ')[0]).sort((a,b)=>String(b.f).localeCompare(String(a.f)))[0];return e?.tercero||nombrePersona(pid)}
function pago(){
  const L=pend(P.pid),E=egLibres();
  return `<div class="panel" id="hr-pago"><h2>Pagar a ${esc(nombrePersona(P.pid))}</h2>
  <div class="tbl-wrap"><table class="sin-busca"><thead><tr><th></th><th>Fecha</th><th>Trabajo</th><th class="r">Horas</th><th class="r">Valor</th></tr></thead><tbody>${L.map(r=>`<tr><td><input type="checkbox" data-hrsel="${esc(r.id)}" ${P.ids.has(r.id)?'checked':''} aria-label="Incluir en el pago"></td><td class="num">${fecha(r.f+'T12:00')}</td><td>${esc(nomTrab(r))}</td><td class="r num">${r.horas?fmtQ(+r.horas):'—'}</td><td class="r num">${cop(r.valor)}</td></tr>`).join('')}</tbody></table></div>
  <div class="fields" style="margin:12px 0 0;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">
    ${E.length?`<label class="f full">¿El pago ya está en Egresos?<select data-hrp="eg"><option value="">No, registrarlo ahora</option>${E.map(e=>`<option value="${esc(e.id)}" ${P.eg===e.id?'selected':''}>Sí: ${esc(fecha(e.f+'T12:00'))} · ${esc(e.tercero||'')} · ${cop(e.valor)}</option>`).join('')}</select></label>`:''}
    ${P.eg?'':`<label class="f">Fecha del pago<input type="date" data-hrp="f" value="${esc(P.f)}" max="${hoyISO()}"></label>
    <label class="f">Salió de<select data-hrp="cuenta">${opcCuentas(P.cuenta)}</select></label>
    <label class="f">A nombre de<input data-hrp="tercero" value="${esc(P.tercero)}"></label>
    <label class="f">Valor pagado<input type="number" min="0" data-hrp="valor" id="hr-pv" value="${esc(P.valor)}"></label>
    <label class="f full">Número del comprobante (opcional)<input data-hrp="nota" value="${esc(P.nota)}"></label>`}
  </div>
  <div class="row" style="margin-top:12px"><button class="btn primary" data-hr="pagar-ok">${P.eg?'Marcar como pagado':'Registrar el pago'}</button><button class="btn ghost" data-hr="pagar-no">Cancelar</button></div></div>`;
}
const nomTrab=r=>{const q=r.cotId&&quotes.find(x=>x.id===r.cotId);return q?nomCot(q):r.trabajo||'—'};
function vHoras(){
  D ||= nuevo();if(!D.pid){const n=nuevo();D.pid=n.pid;D.modo=n.modo}
  if(P&&!pend(P.pid).length)P=null;
  const R=regs(),T=trabajos(),mes=hoyISO().slice(0,7),F=T.filter(t=>t.fin&&t.est&&t.real&&!t.falta),e=F.reduce((s,t)=>s+t.est,0),r=F.reduce((s,t)=>s+t.real,0);
  const deudas=[...new Set(R.filter(debe).map(x=>x.pid))].map(pid=>({pid,v:pend(pid).reduce((s,x)=>s+(+x.valor||0),0),h:pend(pid).reduce((s,x)=>s+(+x.horas||0),0)})),K=(a,b,c)=>`<div class="kpi"><div class="eyebrow">${a}</div><div class="v">${b}</div><div class="s">${c}</div></div>`;
  return `${banner()}<div class="head"><div><div class="eyebrow">Producción</div><h1>Horas y pagos</h1><p>Anota cada día quién trabajó, en qué y cuántas horas. Con eso se sabe cuánto se le debe y si los trabajos toman el tiempo que se cotizó.</p></div></div>
  <div class="kpis kpis-3">${K('Por pagar',cop(deudas.reduce((s,d)=>s+d.v,0)),deudas.length?deudas.map(d=>esc(nombrePersona(d.pid))).join(', '):'no se debe nada')}${K('Horas de este mes',fmtQ(r1(R.filter(x=>String(x.f).startsWith(mes)).reduce((s,x)=>s+(+x.horas||0),0)))+' h',esc(mesLargo(mes)))}${K('Real frente a cotizado',e?Math.round(r/e*100)+' %':'—',e?`${F.length} trabajo${F.length>1?'s':''} terminado${F.length>1?'s':''}: ${fmtQ(r1(r))} h de ${fmtQ(r1(e))} h`:'aparece al terminar el primer trabajo')}</div>
  ${puede()?formulario():''}
  ${P?pago():''}
  ${deudas.length?`<div class="panel"><h2>Por pagar</h2><div class="tbl-wrap"><table class="sin-busca"><tbody>${deudas.map(d=>`<tr><td><b>${esc(nombrePersona(d.pid))}</b><div class="who">${d.h?fmtQ(r1(d.h))+' h':'por obra'}</div></td><td class="r num"><b>${cop(d.v)}</b></td><td class="r">${puedePagar()?`<button class="btn small" data-hr="pagar" data-pid="${esc(d.pid)}">Pagar</button>`:''}</td></tr>`).join('')}</tbody></table></div></div>`:''}
  <div class="panel"><h2>Horas cotizadas y horas reales</h2>${T.length?`<div class="tbl-wrap"><table><thead><tr><th>Trabajo</th><th class="r">Cotizadas</th><th class="r">Reales</th><th class="r">Mano de obra</th><th>Cómo va</th></tr></thead><tbody>${T.map(t=>{const c=corregible(t);return `<tr><td>${esc(t.nom)}</td><td class="r num">${t.est?fmtQ(r1(t.est))+' h':'—'}</td><td class="r num">${t.real?fmtQ(r1(t.real))+' h':'—'}</td><td class="r num">${t.costo?cop(t.costo):'—'}</td><td>${lectura(t)}${c?`<div style="margin-top:6px"><button class="btn small" data-hr="corregir" data-cot="${esc(t.q.id)}">Corregir las horas de ${esc(c.nom.toLowerCase())}</button></div>`:''}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">Cuando anotes horas en un trabajo, aquí sale la comparación.</div>'}</div>
  <div class="panel"><h2>Registros</h2>${R.length?`<div class="tbl-wrap"><table><thead><tr><th>Fecha</th><th>Quién</th><th>Trabajo</th><th class="r">Horas</th><th class="r">Valor</th><th>Pago</th><th></th></tr></thead><tbody>${R.map(x=>{const g=egDe(x);return `<tr><td class="num" style="white-space:nowrap">${fecha(x.f+'T12:00')}</td><td>${esc(nombrePersona(x.pid))}</td><td>${esc(nomTrab(x))}${x.nota?`<div class="who">${esc(x.nota)}</div>`:''}</td><td class="r num">${x.horas?fmtQ(+x.horas):'—'}</td><td class="r num">${x.modo==='no'?'—':cop(x.valor)}<div class="who">${x.modo==='horas'?cop(x.tarifa)+' la hora':x.modo==='obra'?'por obra':''}</div></td><td>${x.modo==='no'?'<span class="muted">No aplica</span>':g?`<span class="pill st-aprobada">Pagado</span><div class="who">${fecha((g.fPago||g.f)+'T12:00')}</div>`:'<span class="pill st-enviada">Por pagar</span>'}</td><td class="r" style="white-space:nowrap">${puede()&&!g?`<button class="btn small" data-hr="editar" data-id="${esc(x.id)}">Editar</button> <button class="btn small ghost danger" data-hr="borrar" data-id="${esc(x.id)}">Borrar</button>`:''}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">Todavía no hay horas anotadas.</div>'}</div>`;
}

/* ---------- Guardar ---------- */
async function guardar(){
  const h=num(D.horas),v=total(D);
  if(!D.f||D.f>hoyISO())throw {msg:'Revisa la fecha'};if(!D.pid)throw {msg:'Elige quién trabajó'};
  if(!D.cotId&&!D.trabajo.trim())throw {msg:'Escribe qué trabajo fue'};
  if(D.modo!=='obra'&&!(h>0))throw {msg:'Escribe las horas'};if(D.modo!=='no'&&!(v>0))throw {msg:D.modo==='obra'?'Escribe el valor acordado':'Escribe el valor de la hora'};
  const a=D.id?store.horas.find(x=>x.id===D.id):null;if(D.id&&(!a||egDe(a)))throw {msg:'Ese registro ya se pagó o se borró'};
  const {id:_,...b}=a||{},q=quotes.find(x=>x.id===D.cotId),o=q&&otDe(q);
  await guardarDoc('horas',D.id,{...b,f:D.f,pid:D.pid,modo:D.modo,horas:h,tarifa:D.modo==='horas'?num(D.tarifa):0,valor:v,cotId:D.cotId||'',otId:o?.id||'',trabajo:D.cotId?'':D.trabajo.trim(),nota:D.nota.trim(),fin:!!D.fin,egId:'',creado:b.creado||new Date().toISOString(),por:b.por||myId||null});
  const n=nuevo();D={...n,f:D.f,pid:D.pid,modo:D.modo};toast('Guardado');render();
}
async function registrarPago(){
  const L=pend(P.pid).filter(r=>P.ids.has(r.id));if(!L.length)throw {msg:'Marca qué se está pagando'};
  const v=Math.round(num(P.valor));if(!P.eg){if(!(v>0))throw {msg:'Escribe el valor pagado'};if(!P.f||P.f>hoyISO())throw {msg:'Revisa la fecha del pago'};if(!P.cuenta)throw {msg:'Elige de qué cuenta salió el dinero'};if(!P.tercero.trim())throw {msg:'Escribe a nombre de quién'}}
  else if(!egLibres().some(e=>e.id===P.eg))throw {msg:'Ese egreso ya se usó en otro pago'};
  const h=L.reduce((s,r)=>s+(+r.horas||0),0),tr=[...new Set(L.map(nomTrab))].join(', ');
  await atomico(async()=>{
    const eg=P.eg||await guardarDoc('egresos',null,{tx:'',cc:'',f:P.f,cat:'jornales',tipo:'variable',concepto:`Pago ${h?fmtQ(h)+' horas':'por obra'} · ${tr}`.slice(0,300),valor:v,nota:P.nota.trim(),tercero:P.tercero.trim(),cotId:'',pagado:true,credito:false,ds:false,cuenta:P.cuenta,fPago:P.f,puc:catEg('obrero')[4],creado:new Date().toISOString(),por:myId||null});
    for(const {id,...r} of L)await guardarDoc('horas',id,{...r,egId:eg});
  });
  P=null;toast('Pago registrado');render();
}
async function corregir(cot){
  const t=trabajos().find(x=>x.q?.id===cot),c=t&&corregible(t);if(!c)return;
  if(!confirm(`${c.nom}, medida de ejemplo:\n\nTaller: de ${fmtQ(c.b.f)} h a ${fmtQ(c.n.f)} h\nInstalación: de ${fmtQ(c.b.i)} h a ${fmtQ(c.n.i)} h\n\nCambia el precio de las cotizaciones nuevas. Las guardadas no cambian. ¿Guardar?`))return;
  (precios.operacion.tiempos ||= {})[c.p]=c.n;
  if(modo==='compartido'){const ref=db.doc('config/precios'),s=await ref.get(),d=s.exists?clone(s.data()):{};((d.operacion ||= {}).tiempos ||= {})[c.p]=c.n;await ref.set(d)}
  toast('Horas corregidas');render();
}
// el avance que se anota en la orden de trabajo también queda aquí, para no escribirlo dos veces
async function deAvance(o,a){
  if(!puede()||!a.pid)return;const m=modoDe(a.pid),t=tarifaHoy();
  await guardarDoc('horas',null,{f:hoyISO(),pid:a.pid,modo:m,horas:+a.horas,tarifa:m==='horas'?t:0,valor:m==='horas'?Math.round(a.horas*t):0,cotId:o.cotId||'',otId:o.id,avF:a.f,trabajo:o.cotId?'':o.numero,nota:a.nota||'',fin:false,egId:'',creado:a.f,por:myId||null});
}

/* ---------- Eventos ---------- */
const pintaT=()=>{const t=document.getElementById('hr-total');if(t)t.textContent=D.modo==='no'?'':'Se le debe: '+cop(total(D))};
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};
  if(d.hrf&&D&&t.tagName!=='SELECT'){D[d.hrf]=t.type==='checkbox'?t.checked:t.value;pintaT()}
  if(d.hrp&&P&&t.tagName!=='SELECT')P[d.hrp]=t.value});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset||{};
  if(d.hrf&&D&&t.tagName==='SELECT'){D[d.hrf]=t.value;if(d.hrf==='pid')D.modo=modoDe(t.value);render()}
  if(d.hrp&&P&&t.tagName==='SELECT'){P[d.hrp]=t.value;render()}
  if(d.hrsel&&P){t.checked?P.ids.add(d.hrsel):P.ids.delete(d.hrsel);P.valor=String(cien(sumaP()));const v=document.getElementById('hr-pv');if(v)v.value=P.valor}});
document.addEventListener('click',async e=>{const b=e.target.closest('button[data-hr]');if(!b)return;const d=b.dataset;
  try{switch(d.hr){
    case 'guardar':b.disabled=true;await guardar();break;
    case 'cancelar':D=nuevo();render();break;
    case 'editar':{const r=store.horas.find(x=>x.id===d.id);if(!r)return;D={...nuevo(),...clone(r),horas:String(r.horas||''),tarifa:String(r.tarifa||tarifaHoy()),valor:String(r.valor||'')};render();document.getElementById('hr-form')?.scrollIntoView({block:'center'});break}
    case 'borrar':if(confirm('¿Borrar este registro?')){await borrarDoc('horas',d.id);if(D?.id===d.id)D=nuevo();toast('Registro borrado');render()}break;
    case 'pagar':P={pid:d.pid,ids:new Set(pend(d.pid).map(r=>r.id)),f:hoyISO(),cuenta:cuentasActivas()[0]?.id||'',tercero:terceroDe(d.pid),valor:'',nota:'',eg:''};P.valor=String(cien(sumaP()));render();document.getElementById('hr-pago')?.scrollIntoView({block:'center'});break;
    case 'pagar-no':P=null;render();break;
    case 'pagar-ok':b.disabled=true;await registrarPago();break;
    case 'corregir':await corregir(d.cot);break;
  }}catch(err){b.disabled=false;toast(errMsg(err))}
});
FINX.horas=vHoras;
window.HORAS={deOT,deAvance};
})();
