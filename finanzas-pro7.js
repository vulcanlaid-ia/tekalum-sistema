/* Solicitudes: cualquier usuario pide una mejora o avisa de un error; el administrador responde y la marca como lista.
   Las reglas de quién puede cambiar qué las aplica el servidor (permisoSolicitud en functions/api).
   Los adjuntos se guardan por partes en "archivos_img", que solo se descarga al abrirlos. */
(function(){
'use strict';
const EST={pendiente:['Pendiente','st-borrador'],proceso:['En proceso','st-enviada'],resuelta:['Resuelta','st-aprobada'],descartada:['No se hará','st-perdida']};
const TIPO={error:'Error',mejora:'Mejora'};
const MAX=5*1024*1024,PARTE=700000,MAX_ADJ=6,DOC_OK=/\.(pdf|docx?|xlsx?|csv|txt|pptx?)$/i;
const vacio=()=>({tipo:'error',asunto:'',detalle:'',adj:[]});
let nueva=vacio(),filtroS='abiertas',abierta='',resp='',enviando=false,pantallaPrev='';
const yo=()=>window.VYE_SESION?.usuario||'',esMia=s=>!yo()||s._creadoPor===yo(),lista=()=>store.solicitudes||[],abiertaS=s=>s.estado==='pendiente'||s.estado==='proceso';
const leerVis=()=>{try{return JSON.parse(localStorage.getItem('vye-solic-'+(yo()||'local'))||'{}')}catch{return {}}};
const ver=s=>{const v=leerVis();v[s.id]=(s.seguimiento||[]).length;try{localStorage.setItem('vye-solic-'+(yo()||'local'),JSON.stringify(v))}catch{}};
// respuesta nueva para quien la pidió
const sinVer=s=>{const g=s.seguimiento||[];return g.length>(leerVis()[s.id]||0)&&g[g.length-1].por!==yo()};
const avisos=()=>esAdminSis()?lista().filter(s=>s.estado==='pendiente').length:lista().filter(s=>esMia(s)&&sinVer(s)).length;
const cuando=f=>{try{return new Date(f).toLocaleString('es-CO',{day:'2-digit',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})}catch{return ''}};
const kb=n=>n>=1048576?n2.format(n/1048576)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const pintar=()=>{if(vista==='solicitudes')render()};

const leerUrl=f=>new Promise((ok,mal)=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=()=>mal(new Error('No se pudo leer el archivo'));r.readAsDataURL(f)});
// un Word (.docx) es un zip: sus imágenes (capturas pegadas) se sacan para verlas sin abrir el documento
async function imagenesDocx(file){
  const b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer),out=[];let p=b.length-22;
  while(p>=0&&v.getUint32(p,true)!==0x06054b50)p--;if(p<0)return out;
  let n=v.getUint16(p+10,true),o=v.getUint32(p+16,true);
  for(let i=0;i<n;i++){const met=v.getUint16(o+10,true),cs=v.getUint32(o+20,true),fl=v.getUint16(o+28,true),el=v.getUint16(o+30,true),cl=v.getUint16(o+32,true),lo=v.getUint32(o+42,true),name=new TextDecoder().decode(b.subarray(o+46,o+46+fl));o+=46+fl+el+cl;
    const ext=(name.match(/^word\/media\/.+\.(png|jpe?g|gif|bmp|webp)$/i)||[])[1];if(!ext||(met!==0&&met!==8))continue;
    const ini=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true),raw=b.subarray(ini,ini+cs);
    let datos=raw;if(met===8){if(typeof DecompressionStream!=="function")continue;datos=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer())}
    const tipo="image/"+(ext.toLowerCase()==="jpg"?"jpeg":ext.toLowerCase());out.push(new File([datos],(file.name||"documento").replace(/\.docx$/i,"")+" · "+name.split("/").pop(),{type:tipo}))}
  return out}
async function adjuntar(files){
  // primero las imágenes que vengan dentro de un Word, para que se vean de una
  {const L=[];for(const f of files){if(/\.docx$/i.test(f.name||"")){try{const im=await imagenesDocx(f);L.push(...im);if(im.length)toast(im.length===1?"Se sacó la imagen del Word para verla de una":"Se sacaron "+im.length+" imágenes del Word para verlas de una")}catch{}}L.push(f)}files=L}
  for(const f of files){
    if(nueva.adj.length>=MAX_ADJ){toast(`Máximo ${MAX_ADJ} archivos por solicitud`);break}
    try{
      if(/^image\/(png|jpe?g|webp|gif|bmp)$/i.test(f.type)){const p=await prepararFoto(f);nueva.adj.push({nombre:f.name||'captura.jpg',img:true,url:p.full.url,thumb:p.thumb.url,kb:Math.round(p.full.url.length*.75)})}
      else if(!DOC_OK.test(f.name||''))toast('Solo se pueden adjuntar imágenes, PDF, Word, Excel, PowerPoint o texto');
      else if(f.size>MAX)toast(`${f.name} pesa ${kb(f.size)}: el máximo es 5 MB`);
      else nueva.adj.push({nombre:f.name,img:false,url:await leerUrl(f),thumb:'',kb:f.size});
    }catch(e){toast(e.message||'No se pudo leer el archivo')}
  }
  pintar();
}
async function subir(a){
  const id='S'+Date.now().toString(36)+uid4().toLowerCase(),partes=Math.ceil(a.url.length/PARTE);
  for(let i=0;i<partes;i++)await guardarDoc('archivos_img',id+'-'+i,{data:a.url.slice(i*PARTE,(i+1)*PARTE)});
  return {id,partes,nombre:a.nombre,img:a.img,thumb:a.thumb,kb:a.kb};
}
async function bajar(a){
  let u='';
  for(let i=0;i<a.partes;i++){const k=a.id+'-'+i;let d=(store.archivos_img||[]).find(x=>x.id===k)?.data;
    if(!d&&modo==='compartido'){const s=await db.doc('archivos_img/'+k).get();d=s.exists?s.data()?.data:null}
    if(!d)throw new Error('No se pudo descargar el archivo. Revisa el internet e intenta otra vez.');u+=d}
  return u;
}
async function abrirAdj(a){
  if(a.img){const base={id:a.id,a:{ref:a.nombre}};visorFoto={...base,url:a.thumb,cargando:true};pintarVisor();
    try{const u=await bajar(a);if(visorFoto?.id===a.id)visorFoto={...base,url:u,cargando:false}}catch{if(visorFoto?.id===a.id)visorFoto={...base,url:a.thumb,cargando:false,falta:true}}pintarVisor();return}
  toast('Descargando '+a.nombre+'…');
  // siempre se descarga, nunca se abre dentro del sistema
  const b=dataUrlABlob(await bajar(a)),x=document.createElement('a');x.href=URL.createObjectURL(new Blob([b],{type:'application/octet-stream'}));x.download=a.nombre;document.body.append(x);x.click();x.remove();setTimeout(()=>URL.revokeObjectURL(x.href),20000);
}
const chipAdj=(s,a,i)=>a.img?`<button type="button" class="mini-foto" data-sol="adj" data-id="${esc(s.id)}" data-i="${i}" title="Ver ${esc(a.nombre)}" aria-label="Ver ${esc(a.nombre)}"><img src="${esc(a.thumb)}" alt=""></button>`:`<button type="button" class="btn small" data-sol="adj" data-id="${esc(s.id)}" data-i="${i}">Descargar ${esc(a.nombre)} (${kb(a.kb)})</button>`;

function formulario(){
  return `<div class="panel" id="sol-form"><h2>Nueva solicitud</h2>
  <div class="row" style="gap:6px;margin-bottom:12px" role="group" aria-label="Qué necesitas"><button type="button" class="chip" data-sol="tipo" data-k="error" aria-pressed="${nueva.tipo==='error'}">Algo está fallando</button><button type="button" class="chip" data-sol="tipo" data-k="mejora" aria-pressed="${nueva.tipo==='mejora'}">Quiero una mejora</button></div>
  <label class="f">Asunto<input id="sol-asunto" maxlength="140" value="${esc(nueva.asunto)}" placeholder="${nueva.tipo==='error'?'Ej. No me deja guardar una compra':'Ej. Que la lista de bodega se pueda imprimir'}"></label>
  <label class="f" style="margin-top:12px">Detalle<textarea id="sol-detalle" rows="4" maxlength="4000" placeholder="${nueva.tipo==='error'?'Cuenta qué estabas haciendo, qué esperabas y qué pasó.':'Explica qué necesitas y para qué te serviría.'}">${esc(nueva.detalle)}</textarea></label>
  <div style="margin-top:12px"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><label class="btn" tabindex="0">Adjuntar imagen o documento<input type="file" id="sol-file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt" hidden></label>
   ${nueva.adj.map((a,i)=>`<span class="sol-adj">${a.img?`<img src="${esc(a.thumb)}" alt="">`:''}<span>${esc(a.nombre)} <small>${kb(a.kb)}</small></span><button type="button" class="btn-ico peligro" data-sol="quitar" data-i="${i}" aria-label="Quitar ${esc(a.nombre)}" title="Quitar">${ICO_BASURA}</button></span>`).join('')}</div>
   <p class="who" style="margin:6px 0 0">Opcional. Hasta ${MAX_ADJ} archivos de 5 MB cada uno. También puedes pegar una captura de pantalla con Ctrl + V.</p></div>
  <div class="row" style="margin-top:14px"><button type="button" class="btn primary" data-sol="enviar" ${enviando?'disabled':''}>${enviando?'Enviando…':'Enviar solicitud'}</button></div></div>`;
}
function tarjeta(s){
  const E=EST[s.estado]||EST.pendiente,ab=abierta===s.id,adm=esAdminSis(),mia=esMia(s),g=s.seguimiento||[];
  return `<div class="sol-it${ab?' ab':''}"><button type="button" class="sol-cab" data-sol="ver" data-id="${esc(s.id)}" aria-expanded="${ab}"><span class="sol-t"><b>${esc(s.asunto)}</b><small>${esc([TIPO[s.tipo]||'Solicitud',s._creadoNombre||'',cuando(s.creada)].filter(Boolean).join(' · '))}</small></span>${mia&&!adm&&sinVer(s)?'<span class="pill st-enviada">Respuesta nueva</span>':''}<span class="pill ${E[1]}">${E[0]}</span></button>
  ${ab?`<div class="sol-cu"><p class="sol-txt">${esc(s.detalle)}</p>${(s.adj||[]).length?`<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">${s.adj.map((a,i)=>chipAdj(s,a,i)).join('')}</div>`:''}
   ${s.pantalla?`<p class="who" style="margin:10px 0 0">Venía de la pantalla: ${esc(s.pantalla)}</p>`:''}
   ${g.length?`<div class="sol-seg">${g.map(x=>`<div><small>${esc([x.nombre||x.por||'',cuando(x.f),x.estado?(EST[x.estado]||[''])[0]:''].filter(Boolean).join(' · '))}</small>${x.txt?`<p class="sol-txt">${esc(x.txt)}</p>`:''}</div>`).join('')}</div>`:''}
   ${adm||mia?`<label class="f" style="margin-top:12px">${adm?'Respuesta (opcional)':'Agregar un comentario'}<textarea id="sol-resp" rows="2" maxlength="2000">${esc(resp)}</textarea></label>
   <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">${adm?`${s.estado!=='resuelta'?'<button type="button" class="btn primary" data-sol="est" data-k="resuelta">Marcar como resuelta</button>':''}${s.estado!=='proceso'?'<button type="button" class="btn" data-sol="est" data-k="proceso">En proceso</button>':''}${s.estado!=='pendiente'?'<button type="button" class="btn" data-sol="est" data-k="pendiente">Volver a pendiente</button>':''}${s.estado!=='descartada'?'<button type="button" class="btn" data-sol="est" data-k="descartada">No se hará</button>':''}<button type="button" class="btn ghost" data-sol="est" data-k="">Solo responder</button>`
     :`<button type="button" class="btn" data-sol="est" data-k="">Enviar comentario</button>${abiertaS(s)?'':'<button type="button" class="btn" data-sol="est" data-k="pendiente">Sigue pasando, volver a abrir</button>'}`}
     ${adm||s.estado==='pendiente'&&!g.length?'<button type="button" class="btn ghost" data-sol="borrar" style="color:var(--bad)">Borrar</button>':''}</div>`:''}</div>`:''}</div>`;
}
function vista_(){
  const L=lista().slice().sort((a,b)=>String(b.creada).localeCompare(String(a.creada))),F={abiertas:['Abiertas',abiertaS],mias:['Mías',esMia],resueltas:['Cerradas',s=>!abiertaS(s)],todas:['Todas',()=>true]},V=L.filter(F[filtroS][1]);
  return `<div class="head"><div><div class="eyebrow">Ayuda</div><h1>Solicitudes</h1><p>Pide aquí un cambio o avisa de algo que no funciona en el sistema. ${esAdminSis()?'Como administrador, respondes y las marcas como resueltas.':'El administrador la revisa y aquí mismo ves la respuesta.'}</p></div></div>
  ${formulario()}
  <div class="tabs" role="tablist">${Object.entries(F).map(([k,[t,f]])=>`<button role="tab" data-sol="filtro" data-k="${k}" aria-selected="${filtroS===k}">${t} (${L.filter(f).length})</button>`).join('')}</div>
  <div class="panel sol-l">${V.length?V.map(tarjeta).join(''):`<div class="empty">${L.length?'No hay solicitudes en esta vista.':'Todavía no hay solicitudes.'}</div>`}</div>`;
}
async function enviar(){
  if(enviando)return;
  const asunto=nueva.asunto.trim(),detalle=nueva.detalle.trim();
  if(!asunto){toast('Escribe el asunto');document.getElementById('sol-asunto')?.focus();return}
  if(!detalle){toast('Cuenta en el detalle qué necesitas o qué pasó');document.getElementById('sol-detalle')?.focus();return}
  enviando=true;pintar();
  try{
    const adj=[];for(const a of nueva.adj)adj.push(a.subido||=await subir(a)); // si falla a mitad, al reintentar no se suben dos veces
    const id=await guardarDoc('solicitudes',null,{tipo:nueva.tipo,asunto,detalle,adj,estado:'pendiente',seguimiento:[],creada:new Date().toISOString(),pantalla:pantallaPrev,version:window.VYE_VERSION||''});
    nueva=vacio();filtroS='abiertas';abierta=id;resp='';toast('Solicitud enviada');
  }catch(e){toast(errMsg(e)+' Lo que escribiste sigue aquí.')}
  enviando=false;pintar();
}
async function seguir(s,estado,b){
  const txt=resp.trim(),vuelve=estado==='pendiente'&&!esAdminSis();
  if(!estado&&!txt||vuelve&&!txt){toast(vuelve?'Cuenta qué sigue pasando':'Escribe el mensaje');document.getElementById('sol-resp')?.focus();return}
  b.disabled=true;
  try{const x={f:new Date().toISOString(),por:yo(),nombre:window.VYE_SESION?.nombre||'',txt,...(estado?{estado}:{})},{id,...d}=s;
    await guardarDoc('solicitudes',id,{...d,...(estado?{estado}:{}),seguimiento:[...(s.seguimiento||[]),x]});resp='';toast(estado?'Solicitud: '+EST[estado][0].toLowerCase():'Mensaje enviado');pintar()}
  catch(e){b.disabled=false;toast(errMsg(e))}
}
document.addEventListener('input',e=>{const t=e.target;if(t.id==='sol-asunto')nueva.asunto=t.value;else if(t.id==='sol-detalle')nueva.detalle=t.value;else if(t.id==='sol-resp')resp=t.value});
document.addEventListener('change',e=>{if(e.target.id==='sol-file')adjuntar([...e.target.files])});
document.addEventListener('paste',e=>{if(vista!=='solicitudes')return;const f=[...(e.clipboardData?.files||[])].filter(x=>/^image\//.test(x.type));if(f.length){e.preventDefault();adjuntar(f)}});
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-sol]');if(!b)return;const d=b.dataset,s=lista().find(x=>x.id===(d.id||abierta));
  switch(d.sol){
    case 'tipo':nueva.tipo=d.k;pintar();break;
    case 'quitar':nueva.adj.splice(+d.i,1);pintar();break;
    case 'enviar':enviar();break;
    case 'filtro':filtroS=d.k;abierta='';resp='';pintar();break;
    case 'ver':abierta=abierta===d.id?'':d.id;resp='';if(s&&abierta)ver(s);pintar();break;
    case 'adj':if(s?.adj?.[+d.i])abrirAdj(s.adj[+d.i]).catch(x=>toast(x.message||errMsg(x)));break;
    case 'est':if(s)seguir(s,d.k,b);break;
    case 'borrar':if(s&&confirm('¿Borrar la solicitud «'+s.asunto+'»?')){b.disabled=true;try{await borrarDoc('solicitudes',s.id);for(const a of s.adj||[])for(let i=0;i<a.partes;i++)await borrarDoc('archivos_img',a.id+'-'+i).catch(()=>{});abierta='';toast('Solicitud borrada');pintar()}catch(x){b.disabled=false;toast(errMsg(x))}}break;
  }
});
// de qué pantalla venía: ayuda a encontrar el error
FINX.solicitudes=vista_;
const IC_S='<path d="M4 5h16v11H9l-5 4z"/><path d="M12 8v5M9.5 10.5h5"/>';
(ES_FIN?AREAS_FIN:AREAS_SIS).push({id:'solicitudes',t:'Solicitudes',i:IC_S,cnt:()=>{try{return avisos()}catch{return 0}},subs:[['solicitudes','Solicitudes']]});
window.SOLIC={pantalla(v){if(v&&v!=='solicitudes')pantallaPrev=(ES_FIN?'Finanzas · ':'')+(nombreVista(vistaActiva())||v)}};
if(!document.getElementById('sol-css')){const st=document.createElement('style');st.id='sol-css';st.textContent=`
#sol-form textarea,.sol-cu textarea{width:100%;resize:vertical}.sol-adj{display:inline-flex;align-items:center;gap:8px;padding:4px 6px 4px 10px;border:1px solid var(--line);border-radius:9px;font-size:13px;max-width:100%}.sol-adj span{overflow-wrap:anywhere}.sol-adj img{width:34px;height:34px;object-fit:cover;border-radius:6px}
.sol-l{padding:0;overflow:hidden}.sol-l>.empty{margin:16px}.sol-it+.sol-it{border-top:1px solid var(--line)}.sol-cab{display:flex;align-items:center;gap:10px;width:100%;padding:14px 18px;border:0;background:none;color:var(--fg);font:inherit;text-align:left;cursor:pointer}.sol-cab:hover{background:var(--surface-2)}
.sol-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.sol-t b{overflow-wrap:anywhere}.sol-t small,.sol-seg small{color:var(--muted);font-size:12.5px}.sol-cu{padding:0 18px 18px}.sol-txt{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;max-width:75ch;line-height:1.5}
.sol-seg{margin-top:14px;display:flex;flex-direction:column;gap:8px}.sol-seg>div{padding:10px 12px;border-radius:10px;background:var(--surface-2)}.sol-seg .sol-txt{margin-top:3px}
@media (max-width:600px){.sol-cab{flex-wrap:wrap}.sol-t{flex-basis:100%}}`;document.head.appendChild(st)}
})();
