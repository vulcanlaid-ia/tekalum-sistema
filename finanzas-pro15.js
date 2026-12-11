/* ---------- Códigos QR: etiquetas de máquinas (M), oficina (O) y estantes de bodega (B), escáner y QR de la OT ----------
   El QR guarda un enlace corto: https://vidriosyestructuras.pages.dev/q/M001. Con la cámara normal del celular abre el sistema
   en esa etiqueta; dentro de la app se usa el botón "Escanear". Colección "etiquetas": id = código (M001), ref = id del activo
   o clave del material de bodega; sin ref = etiqueta de reserva, libre hasta que se asocia al escanearla. */
(function(){
const URL_QR="https://vidriosyestructuras.pages.dev/q/";
const LET={M:{t:"Taller",c:"#111111",f:"#fff",i:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>'},
  O:{t:"Oficina",c:"#c4c4c4",f:"#111",i:'<path d="M4 5h16v11H4zM2 19h20"/>'},
  B:{t:"Bodega",c:"#5c5c5c",f:"#fff",i:'<path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>'}};
const icoL=(l,s=16,col="#fff")=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LET[l].i}</svg>`;
const norm=c=>String(c||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
const ver=c=>String(c).replace(/^([MOB])(\d+)$/,"$1-$2");
function parse(txt){let s=String(txt||"").trim();const m=s.match(/\/q\/([A-Za-z0-9-]+)/);if(m)s=m[1];s=norm(s);
  if(/^[MOB]\d{1,5}$/.test(s))return {t:"et",code:s[0]+s.slice(1).padStart(3,"0")};if(/^OT[A-Z0-9]+$/.test(s))return {t:"ot",code:s};return null}
const cargo=col=>modo!=="compartido"||!!(window.COL_OK&&window.COL_OK[col]);
const cargar=(src,g)=>window[g]?Promise.resolve(window[g]):new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=()=>window[g]?ok(window[g]):no();s.onerror=()=>no(new Error("sin conexión"));document.head.appendChild(s)});
const libQR=()=>cargar("https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js","qrcode");
const libLector=()=>cargar("https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js","jsQR");
const svgQR=(txt,nivel="H")=>{const q=qrcode(0,nivel);q.addData(txt);q.make();return q.createSvgTag({cellSize:4,margin:0,scalable:true})};
const etq=()=>store.etiquetas||[];
const etDe=code=>etq().find(e=>e.id===code);
// baterías y cargadores no llevan etiqueta (decisión del 5 dic)
const activos=()=>store.maquinaria.filter(m=>!m.baja&&m.estado!=="porcomprar"&&!/bater|cargador/i.test(m.nombre||""));
const unidadesDe=m=>Math.max(1,Math.round(+m.cantidad||1));
const letraDef=m=>{const c=String(m.clase||m.grupo||"")+" "+String(m.nombre||"");return /comput|mueble|oficina|enser|bater|cargador|celular|c[aá]mara|impresora|escritorio|silla/i.test(c)?"O":"M"};
// los equipos con el mismo nombre se numeran seguidos: Taladro 1 de 5 … 5 de 5 (aunque estén en dos renglones)
const nomActivo=(m,u)=>{if(!m)return "";const n=String(m.nombre||"Equipo").trim(),key=n.toLowerCase(),gr=store.maquinaria.filter(x=>!x.baja&&String(x.nombre||"").trim().toLowerCase()===key);
  const tot=gr.reduce((s,x)=>s+unidadesDe(x),0);if(tot<2)return n;let k=0;for(const x of gr){if(x.id===m.id){k+=(u||1);break}k+=unidadesDe(x)}return `${n}${/\d$/.test(n)?" ·":""} ${k} de ${tot}`};
const nomMat=k=>{const i=matInfo(k);return /^vidrios./.test(k)&&!/vidrio/i.test(i.nombre)?"Vidrio "+i.nombre:i.nombre};
const nomGuardado=e=>{const t=(e?.hist||[]).find(h=>/^Etiqueta creada para /.test(h.t||""))?.t;return e?.nom||(t?t.replace(/^Etiqueta creada para /,""):"")};
const activoBorrado=e=>!!e?.ref&&e.letra!=="B"&&String(e.id||"")[0]!=="B"&&!store.maquinaria.some(m=>m.id===e.ref);
const nomEt=e=>!e?.ref?"":e.letra==="B"?matInfo(e.ref).nombre:(()=>{const m=store.maquinaria.find(m=>m.id===e.ref);return m?nomActivo(m,e.u):nomGuardado(e)||"Equipo"})();
const DONDE={taller:"En el taller",obra:"En obra",mant:"En mantenimiento",prestada:"Prestada",oficina1:"En la Oficina 1",oficina2:"En la Oficina 2",baja:"Dado de baja"};
// lugares que se ofrecen según la etiqueta: taller (M) u oficina (O)
const LUGARES={M:["taller","obra","mant","prestada"],O:["oficina1","oficina2","taller","prestada","mant"]};
const lugarDef=code=>String(code||"")[0]==="O"?"oficina1":"taller";

// lector de fotos para celulares sin lector propio (iPhone): ZXing; si no carga, jsQR
const libZX=()=>cargar("https://cdn.jsdelivr.net/npm/zxing-wasm@2.2.4/dist/iife/reader/index.js","ZXingWASM");
async function lectorFoto(){const [z,j]=await Promise.all([libZX().then(()=>1,()=>0),libLector().then(()=>1,()=>0)]);return z||j?{zx:!!z,jq:!!j,n:0}:null}
async function leerFrame(v,cv,cx,lec){
  const w=v.videoWidth,h=v.videoHeight;if(!w||!h)return "";lec.n++;
  // se alterna el cuadro: 85 % del centro (etiqueta cerca) y 55 % (etiqueta lejos, como si se acercara)
  const z=lec.n%3===2?.55:.85,lado=Math.min(w,h)*z,x=(w-lado)/2,y=(h-lado)/2,t=Math.round(Math.min(lec.zx?720:480,lado));
  cv.width=t;cv.height=t;cx.drawImage(v,x,y,lado,lado,0,0,t,t);const d=cx.getImageData(0,0,t,t);
  if(lec.zx&&!(lec.jq&&lec.n%3===0)){try{const r=await ZXingWASM.readBarcodes(d,{formats:["QRCode"],tryHarder:true,maxNumberOfSymbols:1});return (r||[]).find(q=>q.isValid&&q.text)?.text||""}
    catch{lec.zx=false;if(!lec.jq)return ""}}
  const r=jsQR(d.data,t,t,{inversionAttempts:lec.n%4===3?"attemptBoth":"dontInvert"});return r?.data||"";
}
// jsQR (iPhone): solo el cuadro del centro, que es donde se apunta; más rápido y lee mejor de cerca
function leerCentro(v,cv,cx){const w=v.videoWidth,h=v.videoHeight;if(!w||!h)return "";const lado=Math.min(w,h)*.8,x=(w-lado)/2,y=(h-lado)/2,t=Math.min(480,lado);
  cv.width=t;cv.height=t;cx.drawImage(v,x,y,lado,lado,0,0,t,t);const r=jsQR(cx.getImageData(0,0,t,t).data,t,t,{inversionAttempts:"dontInvert"});return r?.data||""}
/* ---- abrir un código (escaneado, escrito o del enlace) ---- */
let qrCode="",qrD={};
function abrirCodigo(txt){
  const p=parse(txt);if(!p){toast("Ese código no es de TEKALUM");return false}
  if(p.t==="ot"){const o=store.ordenes.find(x=>norm(x.numero)===p.code);if(!o){toast("No encuentro la orden "+p.code);return false}abrirOT(o.id);return true}
  qrCode=p.code;qrD={};vista="qr";render();scrollTo(0,0);return true;
}
function alAbrir(c){
  const p=parse(c);if(!p)return;
  if(p.t==="et"){qrCode=p.code;qrD={};vista="qr";render();scrollTo(0,0);return}
  let n=0;const iv=setInterval(()=>{if((cargo("ordenes")&&store.ordenes.length)||++n>75){clearInterval(iv);abrirCodigo(c)}},200);
}

/* ---- escáner con la cámara ---- */
let esc_=null;
async function escanear(){
  if(esc_)return;
  const cap=document.createElement("div");cap.className="qr-escaner";
  cap.innerHTML=`<div class="qr-esc-top"><b>Apunte al código QR</b><span class="row" style="gap:6px"><button class="btn small" data-qr-lote="1">Por lotes</button><button class="btn small" data-qrc="cerrar">Cerrar</button></span></div><div class="qr-esc-v"><video playsinline muted></video><div class="qr-mira"></div></div>
    <div class="qr-esc-pie"><div class="qr-esc-msg">Abriendo la cámara…</div><div class="row" style="gap:6px;justify-content:center"><input class="touch" data-qrc-txt placeholder="O escriba el código: M-012" style="max-width:220px"><button class="btn primary" data-qrc="ir">Abrir</button></div></div>`;
  document.body.appendChild(cap);
  const msg=t=>{const x=cap.querySelector(".qr-esc-msg");if(x)x.textContent=t};
  const S={cap,stream:null,vivo:true};esc_=S;
  const v=cap.querySelector("video");
  try{S.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment",width:{ideal:1280},height:{ideal:720}},audio:false});v.srcObject=S.stream;await v.play();msg("Acerque el celular a unos 20 o 30 cm")}
  catch(e){msg("No se pudo abrir la cámara. Dé permiso a la cámara o escriba el código abajo.");return}
  let det=null;
  if("BarcodeDetector" in window){try{if((await BarcodeDetector.getSupportedFormats()).includes("qr_code"))det=new BarcodeDetector({formats:["qr_code"]})}catch{}}
  let lec=null;if(!det){lec=await lectorFoto();if(!lec){msg("Sin internet no se pudo cargar el lector. Escriba el código abajo.");return}}
  const cv=document.createElement("canvas"),cx=cv.getContext("2d",{willReadFrequently:true});
  const paso=async()=>{
    if(!S.vivo)return;
    let txt="";
    try{if(v.readyState>=2){
      if(det){const r=await det.detect(v);txt=r[0]?.rawValue||""}
      else txt=await leerFrame(v,cv,cx,lec)
    }}catch{}
    if(txt&&parse(txt)){try{navigator.vibrate?.(80)}catch{}cerrarEsc();abrirCodigo(txt);return}
    if(txt)msg("Ese QR no es de TEKALUM");
    setTimeout(paso,det?120:90);
  };
  paso();
}
function cerrarEsc(){if(!esc_)return;esc_.vivo=false;esc_.stream?.getTracks().forEach(t=>t.stop());esc_.cap.remove();esc_=null}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-qrc]");if(!b)return;
  if(b.dataset.qrc==="cerrar")cerrarEsc();
  if(b.dataset.qrc==="ir"){const t=document.querySelector("[data-qrc-txt]")?.value;if(parse(t)){cerrarEsc();abrirCodigo(t)}else toast("Escriba un código como M-012, O-003, B-045 u OT-0005")}
});
document.addEventListener("keydown",e=>{if(e.key==="Escape")cerrarEsc();if(e.key==="Enter"&&e.target.matches?.("[data-qrc-txt]"))document.querySelector('[data-qrc="ir"]')?.click()});

/* ---- pantalla de la etiqueta escaneada ---- */
function cab(e,code){const l=code[0];return `<div class="qr-cab" style="--c:${LET[l].c};color:${LET[l].f}">${icoL(l,22,LET[l].f)}<div><b>${ver(code)}</b><span>${LET[l].t}${e&&!e.ref?" · reserva libre":""}</span></div></div>`}
function vQR(){
  const code=qrCode,l=code[0],e=etDe(code);
  const top=`<div class="head"><div><div class="eyebrow">Código QR</div><h1>${e?.ref?esc(nomEt(e)):ver(code)}</h1></div><div class="row"><button class="btn" data-qr-lote="1">Escanear por lotes</button><button class="btn primary" data-qr="escanear">${ico("qr")}Escanear otro</button></div></div>`;
  if(!cargo("etiquetas")||(l!=="B"&&!cargo("maquinaria")))return top+`<div class="empty">Cargando…</div>`;
  if(!e||!e.ref)return top+cab(e,code)+pAsociar(code,l,!e);
  return top+cab(e,code)+(l==="B"?pBodega(e):pActivo(e));
}
function pAsociar(code,l,noReg){
  const D=qrD;
  const opA=activos().flatMap(m=>Array.from({length:unidadesDe(m)},(_,i)=>{const u=i+1,ya=etq().find(x=>x.ref===m.id&&(+x.u||1)===u);return ya?"":`<option value="${esc(m.id)}|${u}" ${D.sel===m.id+"|"+u?"selected":""}>${esc(nomActivo(m,u))}</option>`})).join("");
  const claves=[...new Set([...todasLasClaves(),...store.bodega.map(b=>b.id)])],porG={};for(const k of claves)(porG[matInfo(k).grupo] ||= []).push(k);
  const opB=Object.entries(porG).map(([g,ks])=>`<optgroup label="${esc(g)}">${ks.sort((a,b)=>matInfo(a).nombre.localeCompare(matInfo(b).nombre)).map(k=>`<option value="${esc(k)}" ${D.sel===k?"selected":""}>${esc(matInfo(k).nombre)}${etq().some(x=>x.ref===k)?" (ya tiene etiqueta)":""}</option>`).join("")}</optgroup>`).join("");
  return `<div class="panel"><h2>${noReg?"Esta etiqueta no está registrada":"Esta etiqueta está libre"}</h2><p class="muted" style="margin:-4px 0 12px">¿${l==="B"?"Qué material va en este estante":"Qué es"}? Quedará unida a esta etiqueta.</p>
    ${l==="B"?`<label class="f">Material<select class="touch" data-qrd="sel"><option value="">Elija el material…</option>${opB}</select></label>`
    :`<div class="row" style="gap:6px;margin-bottom:10px"><button class="chip" data-qrd-modo="lista" aria-pressed="${D.modo!=="nuevo"}">Ya está registrado</button><button class="chip" data-qrd-modo="nuevo" aria-pressed="${D.modo==="nuevo"}">Es nuevo</button></div>
      ${D.modo==="nuevo"?`<div class="fields" style="margin:0;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))"><label class="f">Nombre<input class="touch" data-qrd="nombre" value="${esc(D.nombre||"")}" placeholder="${l==="O"?"Ej. Silla oficina 2":"Ej. Pulidora DeWalt 4½"}"></label>
        <label class="f">Grupo de activo<select class="touch" data-qrd="clase">${gruposAct().map(g=>`<option value="${esc(g.id)}" ${(D.clase||"")===g.id?"selected":""}>${esc(g.nombre)}</option>`).join("")}</select></label></div><p class="who">Queda en Activos fijos para completar después el valor y la fecha.</p>`
      :`<label class="f">${l==="O"?"Mueble o equipo":"Máquina o herramienta"}<select class="touch" data-qrd="sel"><option value="">Elija…</option>${opA}</select></label>`}`}
    <div class="row" style="margin-top:12px"><button class="btn primary lg" data-qr="asociar">Unir a la etiqueta ${ver(code)}</button></div></div>`;
}
function pActivo(e){
  const m=store.maquinaria.find(x=>x.id===e.ref),D=qrD,gente=store.personal.filter(p=>p.activo!==false);
  if(!m)return `<div class="panel"><p>El equipo de esta etiqueta ya no existe.</p>${esAdminSis()?`<button class="btn" data-qr="soltar">Soltar la etiqueta</button>`:""}</div>`;
  const est=MAQ_ESTADOS[m.estado]||["",""],h=(e.hist||[]).slice(-6).reverse(),donde=D.donde??e.donde??lugarDef(e.id);
  return `<div class="panel"><div class="row" style="gap:12px;align-items:center">${avatarMaq(m)}<div><b style="font-size:17px">${esc(nomActivo(m,e.u))}</b><div class="who">${esc([m.marca,m.tipo].filter(Boolean).join(" · "))}</div>
    <div class="row" style="gap:6px;margin-top:4px"><span class="pill ${est[0]}">${est[1]}</span><span class="pill st-borrador">${DONDE[e.donde||lugarDef(e.id)]}${e.quien?" · "+esc(nombrePersona(e.quien)):""}</span></div></div></div></div>
  <div class="panel"><h2>¿Dónde está?</h2><div class="row" style="gap:6px;flex-wrap:wrap">${(LUGARES[e.id[0]]||LUGARES.M).map(k=>`<button class="chip" data-qrd-donde="${k}" aria-pressed="${donde===k}">${DONDE[k]}</button>`).join("")}</div>
    <div class="fields" style="margin:10px 0 0;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))"><label class="f">¿Quién la tiene?<select class="touch" data-qrd="quien"><option value="">Nadie en particular</option>${gente.map(p=>`<option value="${esc(p.id)}" ${(D.quien??e.quien??"")===p.id?"selected":""}>${esc(p.nombre)}</option>`).join("")}</select></label>
    ${donde==="obra"?`<label class="f">¿En cuál obra?<select class="touch" data-qrd="ot"><option value="">Elija la OT…</option>${store.ordenes.filter(o=>OT_ACTIVAS.includes(o.estado)).map(o=>`<option value="${esc(o.id)}" ${(D.ot??e.ot??"")===o.id?"selected":""}>${esc(o.numero)} · ${esc(o.cliente||"")}</option>`).join("")}</select></label>`:""}</div>
    <div class="row" style="margin-top:12px"><button class="btn primary lg" data-qr="ubicar">Guardar</button></div></div>
  <div class="panel"><h2>Reportar una novedad</h2><textarea class="touch" data-qrd="nov" style="width:100%;min-height:90px" placeholder="Ej. Se recalienta, le falta la guarda, cambiar escobillas">${esc(D.nov||"")}</textarea>
    <div class="row" style="margin-top:10px"><button class="btn lg" data-qr="novedad">Guardar novedad</button></div></div>
  ${h.length?`<div class="panel"><h2>Historial</h2><div class="tbl-wrap"><table><tbody>${h.map(x=>`<tr><td class="muted" style="white-space:nowrap">${fechaHora(x.f)}</td><td>${esc(x.t)}</td><td class="who">${esc(nombreUsuario(x.por))}</td></tr>`).join("")}</tbody></table></div></div>`:""}
  <div class="row" style="justify-content:space-between"><button class="btn ghost" data-go="maquinaria">Ver en Activos fijos</button>${esAdminSis()?`<button class="btn ghost small danger" data-qr="soltar">Soltar la etiqueta</button>`:""}</div>`;
}
function pBodega(e){
  const k=e.ref,i=matInfo(k),b=store.bodega.find(x=>x.id===k),s=stockDe(k),D=qrD;
  const movs=(b?.mov||[]).slice(0,5),ots=store.ordenes.filter(o=>OT_ACTIVAS.includes(o.estado));
  return `<div class="panel"><div class="kpis" style="margin:0"><div class="kpi"><div class="eyebrow">Hay en el sistema</div><div class="v">${fmtCant(s,i.unidad)} ${esc(i.unidad)}</div><div class="s">${b?.minimo?"mínimo "+fmtCant(+b.minimo,i.unidad):"sin mínimo"}${b?.ubicacion?" · "+esc(b.ubicacion):""}</div></div></div></div>
  <div class="panel"><h2>Contar</h2><p class="muted" style="margin:-4px 0 10px">Cuente lo que hay en el estante y escríbalo.</p><div class="row" style="gap:8px;align-items:flex-end"><label class="f">Hay en el estante (${esc(i.unidad)})<input class="touch" type="number" min="0" step="any" inputmode="decimal" data-qrd="conteo" value="${esc(D.conteo??"")}" style="font-size:22px;max-width:160px"></label><button class="btn primary lg" data-qr="contar">Guardar conteo</button></div>
    ${e.conteo?`<p class="who" style="margin-top:8px">Último conteo: ${fmtCant(+e.conteo.cant,i.unidad)} ${esc(i.unidad)} el ${fechaHora(e.conteo.f)} · ${esc(nombreUsuario(e.conteo.por))}</p>`:""}</div>
  <div class="panel"><h2>Sacar para una orden de trabajo</h2>${ots.length?`<div class="row" style="gap:6px;flex-wrap:wrap">${ots.map(o=>`<button class="btn" data-qr-ot-mat="${esc(o.id)}">${esc(o.numero)} · ${esc(o.cliente||"")}</button>`).join("")}</div><p class="who" style="margin-top:8px">Abre la OT con este material ya elegido.</p>`:`<div class="empty" style="padding:14px">No hay órdenes de trabajo activas.</div>`}</div>
  <div class="row"><button class="btn" data-qr="entrada">Registrar entrada</button><button class="btn ghost" data-go="bodega">Ver en Bodega</button>${esAdminSis()?`<button class="btn ghost small danger" data-qr="soltar" style="margin-left:auto">Soltar la etiqueta</button>`:""}</div>
  ${movs.length?`<div class="panel" style="margin-top:12px"><h2>Últimos movimientos</h2><div class="tbl-wrap"><table><tbody>${movs.map(m=>`<tr><td class="muted">${fecha(m.f)}</td><td>${{entrada:"Entrada",salida:"Salida",ajuste:"Ajuste"}[m.t]||esc(m.t)}</td><td class="r num">${m.t==="salida"?"−":m.t==="entrada"?"+":"="}${fmtCant(m.c,i.unidad)}</td><td class="who">${esc(m.nota||"")}</td></tr>`).join("")}</tbody></table></div></div>`:""}`;
}
const conHist=(e,t,x={})=>({...e,...x,hist:[...(e.hist||[]),{f:new Date().toISOString(),t,por:myId||null}].slice(-200)});
document.addEventListener("input",e=>{const k=e.target.dataset?.qrd;if(k)qrD[k]=e.target.value});
document.addEventListener("change",e=>{const k=e.target.dataset?.qrd;if(k){qrD[k]=e.target.value;if(k==="sel"||k==="ot")render()}});
document.addEventListener("click",async ev=>{
  const b=ev.target.closest("[data-qr],[data-qrd-modo],[data-qrd-donde],[data-qr-ot-mat],[data-qr-ot],[data-qr-etq]");if(!b)return;
  if(b.dataset.qrdModo){qrD.modo=b.dataset.qrdModo;qrD.sel="";render();return}
  if(b.dataset.qrdDonde){qrD.donde=b.dataset.qrdDonde;render();return}
  if(b.dataset.qrEtq!=null){vista="etiquetas";render();scrollTo(0,0);return}
  if(b.dataset.qrOt){const o=store.ordenes.find(x=>x.id===b.dataset.qrOt);if(o)imprimirOT(o);return}
  const code=qrCode,e=etDe(code);
  if(b.dataset.qrOtMat){const k=e?.ref,id=b.dataset.qrOtMat;abrirOT(id);const o=store.ordenes.find(x=>x.id===id);
    if(o&&otDraft&&k){if(o.estado==="pendiente")otDraft.extraK=k;else if(o.estado==="en_proceso"){otDraft.adicAbierto=true;otDraft.adicK=k}
      else toast("Esta OT ya tiene el material despachado; espera la firma de recibido");render()}return}
  const a=b.dataset.qr;
  try{
    if(a==="escanear"){escanear();return}
    if(a==="asociar"){
      const l=code[0],base=e||{letra:l,creada:new Date().toISOString()};
      if(l==="B"){if(!qrD.sel){toast("Elija el material");return}await guardarDoc("etiquetas",code,conHist(base,"Etiqueta unida a "+matInfo(qrD.sel).nombre,{letra:"B",ref:qrD.sel}))}
      else if(qrD.modo==="nuevo"){const n=String(qrD.nombre||"").trim();if(n.length<3){toast("Escriba el nombre");return}
        const id=await guardarDoc("maquinaria",null,{nombre:n,tipo:"Herramienta",cantidad:1,estado:"operativa",clase:qrD.clase||gruposAct()[0]?.id||"",contab:"",notas:"Registrado al unir la etiqueta "+ver(code)+". Falta completar valor y fecha."});
        await guardarDoc("etiquetas",code,conHist(base,"Etiqueta unida a "+n+" (nuevo)",{letra:l,ref:id,u:1}))}
      else{if(!qrD.sel){toast("Elija de la lista");return}const [id,u]=qrD.sel.split("|"),m=store.maquinaria.find(x=>x.id===id);
        await guardarDoc("etiquetas",code,conHist(base,"Etiqueta unida a "+nomActivo(m,+u),{letra:l,ref:id,u:+u}))}
      qrD={};toast("Listo: la etiqueta "+ver(code)+" quedó unida");render();return}
    if(!e)return;
    if(a==="soltar"){if(!confirm("¿Soltar la etiqueta "+ver(code)+"? Quedará libre para unirla a otra cosa."))return;await guardarDoc("etiquetas",code,conHist(e,"Etiqueta soltada (estaba en "+nomEt(e)+")",{ref:"",u:null,donde:"",quien:"",ot:""}));qrD={};render();return}
    if(a==="ubicar"){const donde=qrD.donde??e.donde??lugarDef(code),quien=qrD.quien??e.quien??"",ot=donde==="obra"?(qrD.ot??e.ot??""):"";
      if(donde==="obra"&&!ot){toast("Elija la obra");return}
      const o=store.ordenes.find(x=>x.id===ot);
      await guardarDoc("etiquetas",code,conHist(e,DONDE[donde]+(o?" · "+o.numero:"")+(quien?" · la tiene "+nombrePersona(quien):""),{donde,quien,ot}));qrD={};toast("Guardado");render();return}
    if(a==="novedad"){const t=String(qrD.nov||"").trim();if(t.length<3){toast("Escriba la novedad");return}await guardarDoc("etiquetas",code,conHist(e,"Novedad: "+t));qrD.nov="";toast("Novedad guardada");render();return}
    if(a==="entrada"){vista="bodega";bodTab="stock";movDraft={...movDraft,mat:e.ref};render();const c=$("#mv-cant");if(c){c.scrollIntoView({block:"center"});c.focus()}return}
    if(a==="contar"){const n=+qrD.conteo;if(qrD.conteo===""||qrD.conteo==null||!(n>=0)){toast("Escriba cuánto hay");return}
      const s=stockDe(e.ref),u=matInfo(e.ref).unidad;await guardarDoc("etiquetas",code,conHist(e,`Conteo: ${fmtCant(n,u)} ${u} (el sistema decía ${fmtCant(s,u)})`,{conteo:{f:new Date().toISOString(),cant:n,sis:s,por:myId||null}}));
      if(Math.abs(n-s)<1e-9){qrD.conteo="";toast("Coincide con el sistema");render();return}
      sxDraft={...sxDraft,k:e.ref,motivo:"ajuste",cant:String(n),just:`Conteo con QR ${ver(code)}: había ${fmtCant(n,u)} ${u} y el sistema decía ${fmtCant(s,u)}`};
      vista="bodega";bodTab="auditoria";render();scrollTo(0,0);toast("No coincide: elija quién autoriza el ajuste y regístrelo");return}
  }catch(x){toast(x?.msg||x?.message||"No se pudo guardar")}
});

/* ---- etiquetas para imprimir ---- */
let sel=null;
function iniSel(){sel={a:{},b:{},res:{M:"",O:"",B:""},resYa:true};
  for(const m of activos())for(let u=1;u<=unidadesDe(m);u++){const k=m.id+"|"+u,ya=etq().find(x=>x.ref===m.id&&(+x.u||1)===u);sel.a[k]={on:!ya&&!/bater|cargador/i.test(m.nombre||""),l:ya?.letra||letraDef(m)}}
  for(const b0 of store.bodega)sel.b[b0.id]=!etq().some(x=>x.ref===b0.id)&&+b0.cantidad>0}
function lista(){
  const L=[];
  for(const m of activos())for(let u=1;u<=unidadesDe(m);u++){const k=m.id+"|"+u,s=sel.a[k];if(!s?.on)continue;const ya=etq().find(x=>x.ref===m.id&&(+x.u||1)===u);L.push({l:ya?.letra||s.l,code:ya?.id,ref:m.id,u,nom:nomActivo(m,u)})}
  for(const [k,on] of Object.entries(sel.b))if(on){const ya=etq().find(x=>x.ref===k);L.push({l:"B",code:ya?.id,ref:k,nom:nomMat(k)})}
  if(sel.resYa)for(const e of etq().filter(x=>!x.ref))L.push({l:e.id[0],code:e.id,res:true});
  for(const l of "MOB")for(let i=0;i<Math.min(300,+sel.res[l]||0);i++)L.push({l,res:true});
  return L;
}
function vEtiquetas(){
  if(!cargo("etiquetas"))return `<div class="empty">Cargando…</div>`;
  if(!sel)iniSel();
  const L=lista(),cuenta=l=>L.filter(x=>x.l===l).length,hojas=Math.ceil(L.length/25)||0;
  const filaA=m=>Array.from({length:unidadesDe(m)},(_,i)=>{const u=i+1,k=m.id+"|"+u,s=sel.a[k]||(sel.a[k]={on:false,l:letraDef(m)}),ya=etq().find(x=>x.ref===m.id&&(+x.u||1)===u);
    return `<tr><td><label class="row" style="gap:8px"><input type="checkbox" data-et-a="${esc(k)}" ${s.on?"checked":""}> ${esc(nomActivo(m,u))}</label></td><td>${ya?`<b>${ver(ya.id)}</b>`:`<select data-et-l="${esc(k)}"><option value="M" ${s.l==="M"?"selected":""}>M · Taller</option><option value="O" ${s.l==="O"?"selected":""}>O · Oficina</option></select>`}</td><td class="who">${ya?"ya tiene etiqueta: se reimprime":"nueva"}</td></tr>`}).join("");
  const bod=store.bodega.map(b0=>({b0,i:matInfo(b0.id)})).sort((x,y)=>x.i.nombre.localeCompare(y.i.nombre));
  return `${banner()}<div class="head"><div><div class="eyebrow">Códigos QR</div><h1>Etiquetas QR</h1><p>Elija qué etiquetas imprimir. Salen en hoja carta, 25 por hoja, de 3,5 × 4,5 cm.</p></div>
    <div class="row"><button class="btn" data-qr-lote="1">Escanear por lotes</button><button class="btn" data-qr="escanear">${ico("qr")}Escanear</button><button class="btn primary" data-et="imprimir" ${L.length?"":"disabled"}>Imprimir o guardar PDF (${L.length})</button></div></div>
  <div class="kpis"><div class="kpi"><div class="eyebrow">Taller (M)</div><div class="v">${cuenta("M")}</div></div><div class="kpi"><div class="eyebrow">Oficina (O)</div><div class="v">${cuenta("O")}</div></div><div class="kpi"><div class="eyebrow">Bodega (B)</div><div class="v">${cuenta("B")}</div></div><div class="kpi"><div class="eyebrow">Hojas carta</div><div class="v">${hojas}</div><div class="s">${L.length} etiquetas</div></div></div>
  <div class="panel"><h2>Reservas (sin nombre, se unen al escanearlas)</h2>${etq().some(x=>!x.ref)?`<label class="row" style="gap:8px;margin-bottom:10px"><input type="checkbox" data-et-ry="1" ${sel.resYa?"checked":""}> Reimprimir las ${etq().filter(x=>!x.ref).length} reservas que ya existen y no se han usado</label>`:""}<p class="who" style="margin:0 0 6px">Reservas nuevas:</p><div class="fields" style="margin:0;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${"MOB".split("").map(l=>`<label class="f">${l} · ${LET[l].t}<input type="number" min="0" max="300" data-et-r="${l}" value="${esc(sel.res[l])}" placeholder="0"></label>`).join("")}</div></div>
  <div class="panel"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Activos: máquinas, herramientas y oficina</h2><span class="row" style="gap:6px"><button class="btn small ghost" data-et="a-todo">Todas</button><button class="btn small ghost" data-et="a-nada">Ninguna</button></span></div>
    <div class="tbl-wrap" style="margin-top:8px"><table><tbody>${activos().map(filaA).join("")||`<tr><td class="muted">No hay activos registrados.</td></tr>`}</tbody></table></div></div>
  <div class="panel"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Bodega: un estante por material</h2><span class="row" style="gap:6px"><button class="btn small ghost" data-et="b-exist">Con existencias</button><button class="btn small ghost" data-et="b-todo">Todos</button><button class="btn small ghost" data-et="b-nada">Ninguno</button></span></div>
    <div class="tbl-wrap" style="margin-top:8px"><table><tbody>${bod.map(({b0,i})=>{const ya=etq().find(x=>x.ref===b0.id);return `<tr><td><label class="row" style="gap:8px"><input type="checkbox" data-et-b="${esc(b0.id)}" ${sel.b[b0.id]?"checked":""}> ${esc(i.nombre)}</label></td><td class="r num">${fmtCant(+b0.cantidad||0,i.unidad)} ${esc(i.unidad)}</td><td>${ya?`<b>${ver(ya.id)}</b>`:""}</td></tr>`}).join("")||`<tr><td class="muted">La bodega no tiene materiales.</td></tr>`}</tbody></table></div></div>`;
}
document.addEventListener("change",e=>{const d=e.target.dataset||{};
  if(d.etA){sel.a[d.etA].on=e.target.checked;render()}else if(d.etB){sel.b[d.etB]=e.target.checked;render()}else if(d.etL){sel.a[d.etL].l=e.target.value;render()}else if(d.etR){sel.res[d.etR]=e.target.value;render()}else if(d.etRy){sel.resYa=e.target.checked;render()}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-et]");if(!b)return;const a=b.dataset.et;
  if(a==="a-todo"||a==="a-nada"){for(const k in sel.a)sel.a[k].on=a==="a-todo";render();return}
  if(a==="b-todo"||a==="b-nada"||a==="b-exist"){for(const b0 of store.bodega)sel.b[b0.id]=a==="b-todo"||(a==="b-exist"&&+b0.cantidad>0);render();return}
  if(a==="imprimir"){b.disabled=true;try{await imprimirEtiquetas()}catch(x){toast(x?.msg||x?.message||"No se pudo preparar")}finally{b.disabled=false}}
});
async function imprimirEtiquetas(){
  try{await libQR()}catch{throw {msg:"Se necesita internet para dibujar los QR"}}
  const L=lista();if(!L.length)return;
  // números nuevos: siguen al mayor que ya exista de cada letra
  const sig={};for(const l of "MOB")sig[l]=Math.max(0,...etq().filter(x=>x.id[0]===l).map(x=>+x.id.slice(1)||0))+1;
  const ahora=new Date().toISOString();
  const nuevos=L.filter(x=>!x.code);for(const x of nuevos)x.code=x.l+String(sig[x.l]++).padStart(3,"0");
  for(let i=0;i<nuevos.length;i+=40)await atomico(async()=>{for(const x of nuevos.slice(i,i+40))await guardarDoc("etiquetas",x.code,{letra:x.l,ref:x.res?"":x.ref,...(x.u?{u:x.u}:{}),creada:ahora,hist:[{f:ahora,t:x.res?"Etiqueta de reserva creada":"Etiqueta creada para "+x.nom,por:myId||null}]})});
  L.sort((a,b)=>"MOB".indexOf(a.code[0])-"MOB".indexOf(b.code[0])||a.code.localeCompare(b.code));
  const et=x=>{const L0=LET[x.l];return `<div class="e${x.res?" r":""}" style="--c:${L0.c};--f:${L0.f}"><div class="t"><span>${icoL(x.l,15,L0.f)}${ver(x.code)}</span></div><div class="q">${svgQR(URL_QR+x.code)}</div>${x.res?`<div class="ln"></div><div class="ln"></div>`:`<div class="n${x.nom.length>44?" lg":""}">${esc(x.nom)}</div>`}</div>`};
  const pags=[];for(let i=0;i<L.length;i+=25)pags.push(`<div class="hoja">${L.slice(i,i+25).map(et).join("")}</div>`);
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Etiquetas QR TEKALUM</title><style>
  @page{size:letter;margin:0}*{box-sizing:border-box}body{margin:0;font-family:"Segoe UI",Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .hoja{width:215.9mm;height:279.4mm;padding:27.2mm 20.45mm;display:grid;grid-template-columns:repeat(5,35mm);grid-auto-rows:45mm;page-break-after:always;break-after:page}
  .e{width:35mm;height:45mm;border:.1mm solid #c8ced4;display:flex;flex-direction:column;align-items:center;overflow:hidden;background:#fff}
  .t{width:100%;height:6.5mm;background:var(--c);color:var(--f);display:flex;align-items:center;justify-content:center;gap:1.5mm;font-weight:800;font-size:10pt}

  .q{width:28mm;height:28mm;margin:2mm 0 1.3mm}.q svg{width:100%;height:100%;display:block}
  .t span{display:flex;align-items:center;gap:1.5mm}.n{font-size:6.5pt;font-weight:600;text-align:center;line-height:1.15;padding:0 1.5mm;max-height:8.5mm;overflow:hidden}.n.lg{font-size:5.4pt}
  .rt{font-size:5pt;color:#555;align-self:flex-start;margin-left:3mm;letter-spacing:.3pt}.ln{width:29mm;border-bottom:.25mm solid #555;height:3.3mm;flex:none}
  </style></head><body>${pags.join("")}</body></html>`;
  imprimirHTML(html);
}
function imprimirHTML(html){
  const f=document.createElement("iframe");f.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";f.setAttribute("aria-hidden","true");
  document.body.appendChild(f);const w=f.contentWindow;w.document.open();w.document.write(html);w.document.close();
  setTimeout(()=>{try{w.focus();w.print()}catch{toast("No se pudo abrir la impresión")}setTimeout(()=>f.remove(),60000)},700);
}

/* ---- hoja de la OT con su QR ---- */
async function imprimirOT(o){
  try{await libQR()}catch{toast("Se necesita internet para dibujar el QR");return}
  const code=norm(o.numero),kit=Object.entries(o.teorico||{}).filter(([,c])=>+c>0);
  const trab=(o.trabajos||[]).length?o.trabajos.map(t=>`<tr><td>${esc(t.desc)}</td><td class="r">${n2.format(+t.cant||0)} ${esc(t.unidad||"")}</td></tr>`).join("")
    :(o.items||[]).map((it,i)=>`<tr><td>${i+1}. ${esc(PRODUCTOS[it.producto]?.nombre||"Trabajo")}${it.ubicacion?" · "+esc(it.ubicacion):""}${+it.ancho&&+it.alto?` · ${n0.format(+it.ancho)} × ${n0.format(+it.alto)} mm`:""}</td><td class="r">${n0.format(+it.cantidad||1)}</td></tr>`).join("");
  imprimirHTML(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(o.numero)}</title><style>
  @page{size:letter;margin:14mm}*{box-sizing:border-box}body{margin:0;font:11pt/1.45 "Segoe UI",Arial,sans-serif;color:#1c2430}
  header{display:flex;justify-content:space-between;gap:16px;border-bottom:2px solid #1d3557;padding-bottom:8px;margin-bottom:12px}
  header img{height:42px}h1{margin:0;font-size:22pt}.q{width:42mm;height:42mm}.q svg{width:100%;height:100%}
  h2{font-size:12pt;color:#1d3557;margin:14px 0 6px}table{width:100%;border-collapse:collapse}td{padding:5px 6px;border-bottom:1px solid #e3e8ef}.r{text-align:right;white-space:nowrap}
  .d{color:#5d6778;font-size:10pt}.ch{display:inline-block;width:12px;height:12px;border:1.2px solid #333;margin-right:6px;vertical-align:-1px}</style></head><body>
  <header><div><img src="${logoNegocio()}" alt=""><h1>${esc(o.numero)}</h1><div><b>${esc(o.cliente||"")}</b></div><div class="d">${[o.direccion,"Cotización "+o.cotNumero,o.compromiso?"Entrega: "+fecha(o.compromiso+"T12:00"):""].filter(Boolean).map(esc).join(" · ")}</div>
    ${(o.asignados||[]).length?`<div class="d">Responsables: ${o.asignados.map(nombrePersona).map(esc).join(", ")}</div>`:""}</div><div style="text-align:center"><div class="q">${svgQR(URL_QR+code,"Q")}</div><div class="d">Escanee para despachar material</div></div></header>
  <h2>Trabajos</h2><table><tbody>${trab||`<tr><td class="d">Sin trabajos detallados</td></tr>`}</tbody></table>
  ${kit.length?`<h2>Material del kit</h2><table><tbody>${kit.map(([k,c])=>{const i=matInfo(k);return `<tr><td><span class="ch"></span>${esc(i.nombre)}</td><td class="r">${fmtCant(+c,i.unidad)} ${esc(i.unidad)}</td></tr>`}).join("")}</tbody></table>`:""}
  </body></html>`);
}

/* ---- escanear por lotes: como la caja del supermercado. Cada lectura suma una línea (o 1 más a la que ya está);
   nada se guarda hasta confirmar. Modos: salida (a una OT o por motivo), entrada (factura), conteo y herramientas.
   La lista se guarda en este celular mientras se arma, para no perderla si se sale de la pantalla. ---- */
const LOTE_K="tk-lote-qr";
const MODOS_L={salida:"Salida",entrada:"Entrada",conteo:"Conteo",herr:"Taller",ofi:"Oficina",inv:"Inventario general"};
// candado: cada modo solo acepta su letra; el inventario general acepta todo
const LETRA_MODO={salida:"B",entrada:"B",conteo:"B",herr:"M",ofi:"O"},LET_T={B:"bodega (B)",M:"taller (M)",O:"oficina (O)"};
const DEST_O={sitio:"Está en su sitio",oficina1:"A la Oficina 1",oficina2:"A la Oficina 2",taller:"Al taller",prestada:"Prestado a una persona",mant:"Dañado o en mantenimiento",baja:"Dar de baja"};
const esActMd=md=>md==="herr"||md==="ofi";
const MOT_L={merma:"Merma / daño",devolucion:"Devolución a proveedor",taller:"Consumo del taller",otro:"Otro motivo"};
const DEST_H={obra:"Sale a una obra",prestada:"Prestada a una persona",mant:"A mantenimiento",taller:"Llega o vuelve al taller"};
const loteNuevo=()=>({modo:"salida",odest:"sitio",L:{salida:[],entrada:[],conteo:[],herr:[],ofi:[],inv:[]},para:"ot",ot:"",motivo:"merma",just:"",adic:"",compra:false,fact:"",prov:"",dest:"obra",quien:"",hot:"",nov:""});
let lote=(()=>{try{const x=JSON.parse(localStorage.getItem(LOTE_K)||"null");if(x&&x.L){const n=loteNuevo(),y={...n,...x,L:{...n.L,...x.L}};if(!MODOS_L[y.modo])y.modo="salida";return y}}catch{}return loteNuevo()})();
const guardaLote=()=>{try{localStorage.setItem(LOTE_K,JSON.stringify(lote))}catch{}};
const largoBarra=()=>(+precios.operacion?.barra||6000)/1000;
const esPerfil=k=>String(k).startsWith("perfiles.");
const r2=x=>Math.round((+x||0)*100)/100;
// cantidad en la unidad de bodega (los perfiles en tiras: si se escribió en metros se pasa a tiras)
const cantBase=l=>esPerfil(l.k)&&l.u==="m"?r2((+l.c||0)/largoBarra()):(+l.c||0);
const sumaK=L=>{const m={};for(const l of L)m[l.k]=r2((m[l.k]||0)+cantBase(l));return m};
const fmtL=l=>esPerfil(l.k)?`${fmtQ(+l.c||0)} ${l.u==="m"?"m":(+l.c===1?"tira":"tiras")}`:`${fmtQ(+l.c||0)} ${matInfo(l.k).unidad}`;
// confirman salidas, entradas y conteos: administradores y la auxiliar
const puedeLote=()=>modo!=="compartido"||["admin","auxiliar"].includes(rolActual());
const otsAct=()=>store.ordenes.filter(o=>OT_ACTIVAS.includes(o.estado));
const EST_OT={pendiente:"sin despachar",despachada:"espera firma",en_proceso:"en proceso"};
const cuentaLote=()=>{const n=lote.L[lote.modo].length;return n?n+(n===1?" línea":" líneas")+" en la lista":"La lista está vacía"};

function loteLeer(txt){
  const p=parse(txt),md=lote.modo;if(!p)return {msg:"Ese QR no es de TEKALUM"};
  if(p.t==="ot"){const o=store.ordenes.find(x=>norm(x.numero)===p.code);if(!o)return {msg:"No encuentro la orden "+p.code};
    if(!OT_ACTIVAS.includes(o.estado))return {msg:o.numero+" ya no está activa"};
    if(md==="salida"){lote.para="ot";lote.ot=o.id}else if(md==="herr"){lote.dest="obra";lote.hot=o.id}else return {msg:"En "+MODOS_L[md].toLowerCase()+" no se usa la OT"};
    guardaLote();return {ok:true,msg:"Orden "+o.numero+(o.cliente?" · "+o.cliente:"")}}
  const l0=p.code[0],quiere=LETRA_MODO[md];
  if(quiere&&l0!==quiere)return {msg:"Modo "+MODOS_L[md]+": solo lee QR de "+LET_T[quiere]+". Este es de "+LET_T[l0]+"."};
  const e=etDe(p.code),L=lote.L[md];
  if(!e||!e.ref){
    if(!esActMd(md))return {msg:ver(p.code)+" es una etiqueta libre."+(l0==="B"?" Únala a un material con el botón Escanear.":" Regístrela en el modo "+(l0==="O"?"Oficina":"Taller")+".")};
    if(L.some(x=>x.code===p.code))return {ok:true,rep:true,msg:ver(p.code)+" ya está en la lista"};
    L.push({code:p.code,nuevo:true,nombre:"",marca:"",tipo:"Herramienta",clase:"",valor:""});guardaLote();
    return {ok:true,msg:ver(p.code)+": "+(l0==="O"?"objeto":"equipo")+" nuevo. Escriba el nombre en la lista"};
  }
  if(l0!=="B"){if(L.some(x=>x.code===p.code))return {ok:true,rep:true,msg:nomEt(e)+" ya está en la lista"};
    L.push({code:p.code});guardaLote();return {ok:true,msg:nomEt(e)}}
  let l=L.find(x=>x.k===e.ref);
  if(l)l.c=r2((+l.c||0)+1);else{l={code:p.code,k:e.ref,c:1,u:"t"};L.push(l)}
  guardaLote();return {ok:true,msg:nomMat(e.ref)+" · "+fmtL(l)};
}

/* cámara siempre abierta: lee un código tras otro. El mismo código pegado a la cámara no se cuenta dos veces:
   hay que retirarlo un momento y volver a pasarlo para sumar 1. */
let escL=null;
async function camaraLote(){
  if(escL||esc_)return;
  let ac=null;try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch{}
  const pit=ok=>{try{if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=ok?1250:330;g.gain.value=.15;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+(ok?.09:.25))}catch{}};
  const cap=document.createElement("div");cap.className="qr-escaner lote-esc";
  cap.innerHTML=`<div class="qr-esc-top"><b class="lote-tit">${MODOS_L[lote.modo]} por lotes</b><button class="btn small primary" data-qrl="fin">Terminar</button></div><div class="qr-esc-v"><video playsinline muted></video><div class="qr-mira"></div></div>
    <div class="qr-esc-pie"><div class="lote-ult" aria-live="polite">Abriendo la cámara…</div><div class="lote-n">${cuentaLote()}</div><ol class="lote-ultimas"></ol><div class="row" style="gap:6px;justify-content:center"><input class="touch" data-qrl-txt placeholder="O escriba: B-045" style="max-width:190px"><button class="btn" data-qrl="ir">Agregar</button></div></div>`;
  document.body.appendChild(cap);
  const S={cap,stream:null,vivo:true,ult:"",vis:0};escL=S;
  const msg=(t,ok)=>{const x=cap.querySelector(".lote-ult");if(x){x.textContent=t;x.className="lote-ult"+(ok===true?" ok":ok===false?" mal":"")}const n=cap.querySelector(".lote-n");if(n)n.textContent=cuentaLote();
    const tt=cap.querySelector(".lote-tit");if(tt)tt.textContent=MODOS_L[lote.modo]+" por lotes";
    const ol=cap.querySelector(".lote-ultimas");if(ol){const L=lote.L[lote.modo];ol.innerHTML=L.slice(-4).reverse().map(l=>"<li>"+esc(l.k?nomMat(l.k)+" · "+fmtL(l):(l.nuevo?"Nuevo · ":"")+(nomEt(etDe(l.code))||ver(l.code)))+"</li>").join("")}};
  S.leer=txt=>{const r=loteLeer(txt);msg(r.msg,!!r.ok);pit(!!r.ok&&!r.rep);if(!r.ok)setTimeout(()=>pit(false),300);if(r.ok){try{navigator.vibrate?.(60)}catch{}}};
  const v=cap.querySelector("video");
  try{S.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment",width:{ideal:1280},height:{ideal:720}},audio:false});v.srcObject=S.stream;await v.play();msg("Pase los códigos uno por uno")}
  catch(e){msg("No se pudo abrir la cámara. Dé permiso a la cámara o escriba el código abajo.");return}
  let det=null;
  if("BarcodeDetector" in window){try{if((await BarcodeDetector.getSupportedFormats()).includes("qr_code"))det=new BarcodeDetector({formats:["qr_code"]})}catch{}}
  let lec=null;if(!det){lec=await lectorFoto();if(!lec){msg("Sin internet no se pudo cargar el lector. Escriba el código abajo.");return}}
  const cv=document.createElement("canvas"),cx=cv.getContext("2d",{willReadFrequently:true});
  const paso=async()=>{
    if(!S.vivo)return;
    let txt="";
    try{if(v.readyState>=2){
      if(det){const r=await det.detect(v);txt=r[0]?.rawValue||""}
      else txt=await leerFrame(v,cv,cx,lec)
    }}catch{}
    if(txt){const t=Date.now();if(txt===S.ult&&t-S.vis<1200)S.vis=t;else{S.ult=txt;S.vis=t;S.leer(txt)}}
    setTimeout(paso,det?100:90);
  };
  paso();
}
function cerrarLote(){if(!escL)return;escL.vivo=false;escL.stream?.getTracks().forEach(t=>t.stop());escL.cap.remove();escL=null;if(vista==="lote")render()}

/* ---- pantalla ---- */
function vLote(){
  if(!cargo("etiquetas"))return `<div class="empty">Cargando…</div>`;
  const md=lote.modo;
  return `${banner()}<div class="head"><div><div class="eyebrow">Códigos QR</div><h1>Escanear por lotes</h1><p>Pase los códigos uno por uno, como en la caja del supermercado. Nada se guarda hasta confirmar.</p></div>
    <div class="row"><button class="btn primary lg" data-lt="camara">${ico("camara")}Abrir cámara</button></div></div>
  <div class="row lote-modos">${Object.entries(MODOS_L).map(([k,t])=>`<button class="chip" data-lt="modo" data-m="${k}" aria-pressed="${md===k}">${k==="inv"?ico("qr"):""}${t}${lote.L[k].length?` <b>${lote.L[k].length}</b>`:""}</button>`).join("")}</div>
  <p class="who lote-candado">${md==="inv"?"Desbloqueado: lee cualquier QR y reparte cada uno en su lista.":"Bloqueado: solo lee QR de "+LET_T[LETRA_MODO[md]]+". Para pasar todo junto, use Inventario general."}</p>
  ${esActMd(md)?pAct(md):md==="inv"?pInv():pMat(md)}`;
}
const campoCod=(ej="B-045")=>`<div class="row" style="gap:6px;margin:10px 0;align-items:flex-end"><label class="f" style="max-width:260px;margin:0">Código a mano o con lector<input class="touch" data-lt-cod placeholder="${ej} y Enter" autocomplete="off"></label><button class="btn" data-lt="cod">Agregar</button></div>`;
const optOT=sel=>otsAct().map(o=>`<option value="${esc(o.id)}" ${sel===o.id?"selected":""}>${esc(o.numero)} · ${esc(o.cliente||"")} · ${EST_OT[o.estado]||""}</option>`).join("");
function avisoOT(o){
  if(o.estado==="pendiente")return `<p class="who" style="margin-top:8px">Esta OT aún no tiene el kit despachado. Al confirmar, pasa a la OT con estas cantidades para elegir responsables y despachar.</p>`;
  if(o.estado==="despachada")return `<div class="notice ojo" style="margin-top:8px">El kit ya salió y falta la firma de recibido. Después de firmar se puede sacar más material.</div>`;
  return `<label class="f" style="margin-top:10px">Motivo del despacho adicional (obligatorio)<input class="touch" data-ltv="adic" value="${esc(lote.adic)}" placeholder="Ej. Faltó vidrio para la puerta"></label>`;
}
// despacho del carro: el kit de la OT contra lo escaneado
function pKit(o,L){
  const teo=o.teorico||{},ks=Object.keys(teo).filter(k=>+teo[k]>0);if(!ks.length)return "";
  const S=sumaK(L),listos=ks.filter(k=>(S[k]||0)+1e-9>=+teo[k]).length,fuera=Object.keys(S).filter(k=>!ks.includes(k)).length;
  const fil=ks.map(k=>{const t=+teo[k],s=S[k]||0,i=matInfo(k);
    const st=s+1e-9>=t?`<span class="pill st-aprobada">${s>t+1e-9?"Listo, sobran "+fmtQ(r2(s-t)):"Listo"}</span>`:s>0?`<span class="pill st-enviada">Faltan ${fmtQ(r2(t-s))}</span>`:`<span class="pill st-borrador">Falta</span>`;
    return `<tr><td>${esc(i.nombre)}</td><td class="r num">${fmtQ(t)} ${esc(i.unidad)}</td><td class="r num">${fmtQ(s)}</td><td>${st}</td></tr>`}).join("");
  return `<div class="panel"><h2>Kit de ${esc(o.numero)}: ${listos} de ${ks.length} listos</h2><p class="muted" style="margin:-4px 0 10px">Para cargar el carro: cada material que se escanea queda marcado.${fuera?` Hay ${fuera} material${fuera>1?"es":""} escaneado${fuera>1?"s":""} que no está${fuera>1?"n":""} en el kit.`:""}</p>
    <div class="tbl-wrap"><table><thead><tr><th>Material</th><th class="r">Kit</th><th class="r">Escaneado</th><th></th></tr></thead><tbody>${fil}</tbody></table></div></div>`;
}
function pMat(md){
  const L=lote.L[md],o=md==="salida"&&lote.para==="ot"?store.ordenes.find(x=>x.id===lote.ot):null;
  let arriba;
  if(md==="salida")arriba=`<div class="panel"><h2>¿Para qué sale?</h2><div class="row" style="gap:6px;margin-bottom:10px;flex-wrap:wrap"><button class="chip" data-lt="para" data-m="ot" aria-pressed="${lote.para==="ot"}">Para una orden de trabajo</button><button class="chip" data-lt="para" data-m="motivo" aria-pressed="${lote.para==="motivo"}">Por otro motivo</button></div>
    ${lote.para==="ot"?`<label class="f">Orden de trabajo (o escanee el QR de la OT impresa)<select class="touch" data-ltv="ot"><option value="">Elija la OT…</option>${optOT(lote.ot)}</select></label>${o?avisoOT(o):""}`
    :`<div class="fields" style="margin:0;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))"><label class="f">Motivo<select class="touch" data-ltv="motivo">${Object.entries(MOT_L).map(([k,t])=>`<option value="${k}" ${lote.motivo===k?"selected":""}>${t}</option>`).join("")}</select></label><label class="f">Explique (obligatorio)<input class="touch" data-ltv="just" value="${esc(lote.just)}" placeholder="Ej. Barras dobladas al descargar"></label></div><p class="who" style="margin-top:8px">Queda en auditoría como salida extraordinaria, autorizada por quien confirma.</p>`}</div>`;
  else if(md==="entrada")arriba=`<div class="panel"><h2>¿De qué factura?</h2><div class="fields" style="margin:0;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))"><label class="f">Número de factura o remisión<input class="touch" data-ltv="fact" value="${esc(lote.fact)}" placeholder="Ej. 4581"></label>
    <label class="f">Proveedor<input class="touch" list="lt-provs" data-ltv="prov" value="${esc(lote.prov)}" placeholder="Ej. Aluminios del Llano"><datalist id="lt-provs">${[...new Set(store.proveedores.map(p=>p.nombre).filter(Boolean))].map(n=>`<option value="${esc(n)}">`).join("")}</datalist></label></div><p class="who" style="margin-top:8px">Queda en Bodega › Facturas ingresadas.</p></div>`;
  else arriba=`<div class="panel"><p class="muted" style="margin:0">Escanee cada estante y escriba cuánto hay. Si el estante tiene 5, puede escribir 5 o pasar el código 5 veces. Al guardar, lo que no coincida queda como ajuste de inventario en auditoría.</p></div>`;
  const filas=L.map((l,i)=>filaMat(l,i,md)).join("");
  const falta=md==="salida"&&L.some(l=>cantBase(l)>stockDe(l.k)+1e-9);
  const tit={salida:"Confirmar salida",entrada:"Registrar entrada",conteo:"Guardar conteo"}[md];
  return arriba+(o?pKit(o,L):"")+`<div class="panel"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Lista (${L.length})</h2>${L.length?`<button class="btn small ghost" data-lt="vaciar">Vaciar lista</button>`:""}</div>${campoCod()}
    ${L.length?`<div class="tbl-wrap"><table class="lote-tbl"><thead><tr><th>#</th><th>Material</th><th class="r">Cantidad</th>${md==="conteo"?`<th class="r">Sistema</th><th class="r">Diferencia</th>`:`<th class="r">En bodega</th>`}<th></th></tr></thead><tbody>${filas}</tbody></table></div>`
      :`<div class="empty" style="padding:18px">Toque <b>Abrir cámara</b> y pase los códigos de los estantes.</div>`}
    ${falta?(lote.para==="ot"?`<label class="chk-lg"><input type="checkbox" data-ltk="compra" ${lote.compra?"checked":""}> Lo que falta en bodega se compró directo para esta obra</label>`:`<div class="notice mal" style="margin-top:8px">Hay líneas con más de lo que hay en bodega.</div>`):""}
    <div class="row" style="margin-top:12px">${puedeLote()?`<button class="btn primary lg" data-lt="confirmar" ${L.length?"":"disabled"}>${tit} (${L.length})</button>`:`<div class="notice ojo">Esta lista la confirma un administrador o la auxiliar.</div>`}</div></div>`;
}
function filaMat(l,i,md){
  const inf=matInfo(l.k),s=stockDe(l.k),b=cantBase(l),cont=md==="conteo"||md==="inv";
  const uni=esPerfil(l.k)?`<select data-ltu="${i}" aria-label="Unidad"><option value="t" ${l.u!=="m"?"selected":""}>tiras</option><option value="m" ${l.u==="m"?"selected":""}>metros</option></select>`:`<span>${esc(inf.unidad)}</span>`;
  const eq=esPerfil(l.k)?`<div class="who">${l.u==="m"?"= "+fmtQ(b)+" tiras":"= "+fmtQ(r2(b*largoBarra()))+" m"} · 1 tira = ${fmtQ(largoBarra())} m</div>`:"";
  const ext=cont?`<td class="r num">${fmtCant(s,inf.unidad)}</td><td class="r num" style="color:${Math.abs(b-s)<1e-9?"var(--ok)":"var(--bad)"};font-weight:600">${Math.abs(b-s)<1e-9?"Coincide":(b>s?"+":"−")+fmtQ(r2(Math.abs(b-s)))}</td>`
    :`<td class="r num" style="${md==="salida"&&b>s+1e-9?"color:var(--bad);font-weight:600":""}">${fmtCant(s,inf.unidad)} ${esc(inf.unidad)}</td>`;
  return `<tr><td class="muted">${i+1}</td><td><b>${esc(nomMat(l.k))}</b><div class="who">${ver(l.code)}</div></td><td class="r"><div class="lote-cant"><button class="btn small" data-lt="menos" data-i="${i}" aria-label="Uno menos">−</button><input class="inline-num" type="number" min="0" step="any" inputmode="decimal" data-ltc="${i}" value="${esc(l.c)}" aria-label="Cantidad"><button class="btn small" data-lt="mas" data-i="${i}" aria-label="Uno más">+</button>${uni}</div>${eq}</td>${ext}<td class="r"><button class="btn small ghost danger" data-lt="quitar" data-i="${i}" aria-label="Quitar">✕</button></td></tr>`;
}
function filaNueva(h,i,grupos){
  return `<tr><td class="muted">${i+1}</td><td colspan="2"><div class="row" style="gap:6px;align-items:center;margin-bottom:6px"><span class="pill st-enviada">Nuevo</span><b>${ver(h.code)}</b><span class="who">queda en Activos fijos</span></div>
    <div class="fields" style="margin:0;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><label class="f">Nombre<input class="touch" data-lth="${i}|nombre" value="${esc(h.nombre)}" placeholder="${h.code[0]==="O"?"Ej. Archivador metálico":"Ej. Pulidora DeWalt 4½"}"></label>
    <label class="f">Marca<input class="touch" data-lth="${i}|marca" value="${esc(h.marca)}" placeholder="Ej. DeWalt"></label>
    ${h.code[0]==="O"?"":`<label class="f">Tipo<select class="touch" data-lth="${i}|tipo">${["Herramienta","Máquina"].map(x=>`<option ${h.tipo===x?"selected":""}>${x}</option>`).join("")}</select></label>`}
    <label class="f">Grupo de activo<select class="touch" data-lth="${i}|clase">${grupos.map(g=>`<option value="${esc(g.id)}" ${(h.clase||claseDef(h.code,grupos))===g.id?"selected":""}>${esc(g.nombre)}</option>`).join("")}</select></label>
    <label class="f">Valor de compra (opcional)<input class="touch" type="number" min="0" inputmode="numeric" data-lth="${i}|valor" value="${esc(h.valor)}" placeholder="Ej. 450000"></label></div></td>
    <td class="r"><button class="btn small ghost danger" data-lt="quitar" data-i="${i}" aria-label="Quitar">✕</button></td></tr>`;
}
const claseDef=(code,grupos)=>(String(code)[0]==="O"?grupos.find(g=>g.id==="muebles")?.id:grupos.find(g=>g.id==="maquinaria")?.id)||grupos[0]?.id||"";
const destDe=md=>md==="ofi"?lote.odest:lote.dest;
function pAct(md){
  const H=lote.L[md],d=destDe(md),O=md==="ofi",D=O?DEST_O:DEST_H,gente=store.personal.filter(p=>p.activo!==false),letra=O?"O":"M";
  const fuera=etq().filter(e=>e.ref&&e.id[0]===letra&&(O?["prestada","mant"].includes(e.donde):e.donde&&e.donde!=="taller"&&e.donde!=="baja")).sort((a,b)=>a.id.localeCompare(b.id));
  const grupos=gruposAct(),filas=H.map((h,i)=>{if(h.nuevo)return filaNueva(h,i,grupos);const e=etDe(h.code),o=e?.ot&&store.ordenes.find(x=>x.id===e.ot);return `<tr><td class="muted">${i+1}</td><td><b>${esc(nomEt(e)||ver(h.code))}</b><div class="who">${ver(h.code)}${activoBorrado(e)?" · ya no está en Activos fijos":""}</div></td><td class="who">${DONDE[e?.donde||lugarDef(h.code)]||""}${o?" · "+esc(o.numero):""}${e?.quien?" · "+esc(nombrePersona(e.quien)):""}</td><td class="r"><button class="btn small ghost danger" data-lt="quitar" data-i="${i}" aria-label="Quitar">✕</button></td></tr>`}).join("");
  const pide=d==="prestada"||d==="mant"||d==="obra";
  return `<div class="panel"><h2>${O?"¿Qué pasa con estas cosas?":"¿A dónde van?"}</h2><div class="row" style="gap:6px;flex-wrap:wrap">${Object.entries(D).map(([k,t])=>`<button class="chip" data-lt="dest" data-m="${k}" aria-pressed="${d===k}">${t}</button>`).join("")}</div>
    <div class="fields" style="margin:10px 0 0;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
    ${d==="obra"?`<label class="f">Orden de trabajo (o escanee su QR)<select class="touch" data-ltv="hot"><option value="">Elija la OT…</option>${optOT(lote.hot)}</select></label>`:""}
    ${pide?`<label class="f">¿Quién ${d==="mant"?"lo lleva":"lo tiene"}?<select class="touch" data-ltv="quien"><option value="">${d==="prestada"?"Elija…":"Nadie en particular"}</option>${gente.map(p=>`<option value="${esc(p.id)}" ${lote.quien===p.id?"selected":""}>${esc(p.nombre)}</option>`).join("")}</select></label>`:""}
    <label class="f">${d==="mant"?"¿Qué tiene? (obligatorio)":d==="baja"?"¿Por qué se da de baja? (obligatorio)":"Novedad (opcional)"}<input class="touch" data-ltv="nov" value="${esc(lote.nov)}" placeholder="${d==="baja"?"Ej. Se rompió la base, se botó":d==="mant"?"Ej. No imprime":"Ej. Le falta una rueda"}"></label></div>
    ${d==="sitio"?`<p class="who" style="margin-top:8px">Sirve para el inventario: cada cosa queda marcada como vista hoy, sin cambiarla de lugar.</p>`:d==="baja"?`<p class="who" style="margin-top:8px">Solo lo confirma un administrador o la auxiliar. Después el contador la da de baja en Activos fijos.</p>`:""}</div>
  <div class="panel"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Lista (${H.length})</h2>${H.length?`<button class="btn small ghost" data-lt="vaciar">Vaciar lista</button>`:""}</div>${campoCod(O?"O-007":"M-012")}
    ${H.length?`<div class="tbl-wrap"><table><thead><tr><th>#</th><th>${O?"Objeto":"Máquina o herramienta"}</th><th>Dónde está ahora</th><th></th></tr></thead><tbody>${filas}</tbody></table></div>`:`<div class="empty" style="padding:18px">Toque <b>Abrir cámara</b> y pase los códigos ${O?"de oficina (O)":"del taller (M)"}.</div>`}
    <p class="who" style="margin-top:8px">¿Algo recién comprado? Pegue una etiqueta de reserva ${letra}, escanéela y escriba el nombre en la lista.</p>
    <div class="row" style="margin-top:12px"><button class="btn primary lg" data-lt="confirmar" ${H.length?"":"disabled"}>Guardar (${H.length})</button></div></div>
  <div class="panel"><h2>${O?"Prestado o en arreglo":"Fuera del taller ahora"} (${fuera.length})</h2>${fuera.length?`<div class="tbl-wrap"><table><tbody>${fuera.map(e=>{const o=e.ot&&store.ordenes.find(x=>x.id===e.ot),f=(e.hist||[]).at(-1)?.f;return `<tr><td class="mono">${ver(e.id)}</td><td>${esc(nomEt(e))}</td><td>${DONDE[e.donde]||esc(e.donde)}${o?" · "+esc(o.numero):""}</td><td>${e.quien?esc(nombrePersona(e.quien)):""}</td><td class="who">${f?"desde "+fecha(f):""}</td></tr>`}).join("")}</tbody></table></div>`:`<p class="muted" style="margin:0">${O?"Todo está en su lugar.":"Todo está en el taller."}</p>`}</div>`;
}
// inventario general: lee todo; los estantes se cuentan y las máquinas y objetos quedan como vistos
function pInv(){
  const L=lote.L.inv,vistos=new Set(L.map(x=>x.code)),hoy=new Date().toISOString().slice(0,10),deHoy=e=>String(e.visto?.f||"").slice(0,10)===hoy||String(e.conteo?.f||"").slice(0,10)===hoy;
  const filasB=L.map((l,i)=>l.k?filaMat(l,i,"inv"):"").join(""),act=L.map((l,i)=>[l,i]).filter(([l])=>!l.k);
  const faltan=etq().filter(e=>e.ref&&e.donde!=="baja"&&!vistos.has(e.id)&&!deHoy(e)&&(e.id[0]!=="B"||stockDe(e.ref)>0)).sort((a,b)=>"MOB".indexOf(a.id[0])-"MOB".indexOf(b.id[0])||a.id.localeCompare(b.id));
  const nB=L.filter(l=>l.k).length;
  return `<div class="panel"><p class="muted" style="margin:0">Recorra el taller, la oficina y la bodega pasando todos los códigos. Los estantes (B) se cuentan; las máquinas y objetos (M y O) quedan marcados como vistos. Al final revise lo que no apareció.</p></div>
  <div class="panel"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Bodega: estantes contados (${nB})</h2>${L.length?`<button class="btn small ghost" data-lt="vaciar">Vaciar todo</button>`:""}</div>${campoCod("B-045")}
    ${nB?`<div class="tbl-wrap"><table class="lote-tbl"><thead><tr><th>#</th><th>Material</th><th class="r">Hay</th><th class="r">Sistema</th><th class="r">Diferencia</th><th></th></tr></thead><tbody>${filasB}</tbody></table></div>`:`<p class="muted" style="margin:0">Aún no ha pasado estantes.</p>`}</div>
  <div class="panel"><h2>Máquinas y objetos vistos (${act.length})</h2>${act.length?`<div class="tbl-wrap"><table><tbody>${act.map(([l,i])=>{const e=etDe(l.code);return `<tr><td class="mono">${ver(l.code)}</td><td>${esc(nomEt(e))}</td><td class="who">${DONDE[e?.donde||lugarDef(l.code)]||""}</td><td class="r"><button class="btn small ghost danger" data-lt="quitar" data-i="${i}" aria-label="Quitar">✕</button></td></tr>`}).join("")}</tbody></table></div>`:`<p class="muted" style="margin:0">Aún no ha pasado máquinas ni objetos.</p>`}</div>
  <div class="panel"><details${faltan.length&&L.length?" open":""}><summary><b>No han aparecido (${faltan.length})</b> <span class="who">${["M","O","B"].map(x=>x+": "+faltan.filter(e=>e.id[0]===x).length).join(" · ")} · lo guardado hoy y los estantes vacíos no cuentan</span></summary>
    <div class="tbl-wrap" style="margin-top:8px"><table><tbody>${faltan.map(e=>`<tr><td class="mono">${ver(e.id)}</td><td>${esc(nomEt(e))}</td><td class="who">${e.id[0]==="B"?"hay "+fmtCant(stockDe(e.ref),matInfo(e.ref).unidad)+" "+esc(matInfo(e.ref).unidad):DONDE[e.donde||lugarDef(e.id)]||""}</td></tr>`).join("")}</tbody></table></div></details></div>
  <div class="row" style="margin:0 0 14px">${puedeLote()?`<button class="btn primary lg" data-lt="confirmar" ${L.length?"":"disabled"}>Guardar inventario (${L.length})</button>`:`<div class="notice ojo">El inventario lo guarda un administrador o la auxiliar.</div>`}</div>`;
}

/* ---- confirmar ---- */
async function confirmarLote(){
  const md=lote.modo,yo=nombreUsuario(myId);
  if(esActMd(md))return confirmarAct(md);
  if(md==="inv")return confirmarInv();
  if(!puedeLote()){toast("Lo confirma un administrador o la auxiliar");return}
  const L=lote.L[md];if(!L.length){toast("La lista está vacía");return}
  const S=sumaK(L),ks=Object.keys(S).filter(k=>md==="conteo"||S[k]>0);
  if(!ks.length){toast("Escriba las cantidades");return}
  if(md==="entrada"){
    const f=String(lote.fact||"").trim(),pv=String(lote.prov||"").trim();if(f.length<2){toast("Escriba el número de factura o remisión");return}
    const nota=`Ingreso factura ${f}${pv?" · "+pv:""}`;
    for(const k of ks)await registrarMovimiento(k,"entrada",S[k],nota);
    toast(`Entrada registrada: ${ks.length} material${ks.length>1?"es":""}`);lote.fact="";lote.prov="";
  }else if(md==="conteo"){
    const aj=await guardarConteo(L,ks,S,yo);
    toast(aj?`Conteo guardado: ${aj} ajuste${aj>1?"s":""} en auditoría`:"Conteo guardado: todo coincide");
  }else if(lote.para==="motivo"){
    const j=String(lote.just||"").trim();if(j.length<10){toast("Explique el motivo (mínimo 10 letras)");return}
    const f=ks.find(k=>S[k]>stockDe(k)+1e-9);if(f){toast(`Solo hay ${fmtQ(stockDe(f))} ${matInfo(f).unidad} de ${matInfo(f).nombre}`);return}
    const mot=MOT_L[lote.motivo]||"Salida";
    for(const k of ks){const antes=stockDe(k),u=matInfo(k).unidad;
      await registrarMovimiento(k,"salida",S[k],`${mot}: ${j} (autoriza ${yo})`);
      await auditar({tipo:"Salida extraordinaria",motivo:mot,k,material:matInfo(k).nombre,unidad:u,cantidad:S[k],antes,despues:r2(Math.max(0,antes-S[k])),justificacion:j,autoriza:myId||null,autorizaNombre:yo})}
    toast(`Salida registrada: ${ks.length} material${ks.length>1?"es":""}`);lote.just="";
  }else{
    const o=store.ordenes.find(x=>x.id===lote.ot);if(!o){toast("Elija la orden de trabajo o escanee su QR");return}
    if(o.estado==="despachada"){toast("Esta OT espera la firma de recibido del kit");return}
    if(o.estado==="pendiente"){
      lote.L.salida=[];lote.ot="";lote.compra=false;guardaLote();abrirOT(o.id);
      const D=otDraft;if(D){for(const k of Object.keys(D.kit))D.kit[k]=S[k]||0;D.extras=ks.filter(k=>!(k in D.kit)).map(k=>({k,cant:S[k]}));render()}
      toast("Revise los responsables y toque Despachar kit desde bodega");return}
    const mot=String(lote.adic||"").trim();if(mot.length<5){toast("Escriba el motivo del despacho adicional");return}
    const falt=ks.filter(k=>S[k]>stockDe(k)+1e-9);
    if(falt.length&&!lote.compra){toast(`Falta en bodega: ${matInfo(falt[0]).nombre}. Marque la compra directa si se compró para esta obra.`);return}
    const lineas=ks.map(k=>({k,cant:S[k]}));
    for(const l of lineas){const s=stockDe(l.k);if(s+1e-9<l.cant)await registrarMovimiento(l.k,"entrada",r2(l.cant-s),"Compra directa para "+o.numero);await registrarMovimiento(l.k,"salida",l.cant,"Despacho adicional "+o.numero+" (con QR)")}
    const desp={f:new Date().toISOString(),por:myId||null,lineas,retazos:[],adicional:true,motivo:mot,qr:true};if(falt.length)desp.compraDirecta=true;
    await actualizarOT(o,{despachos:[...(o.despachos||[]),desp]},`Despacho adicional con QR (${lineas.length} materiales): ${mot}`);
    await auditar({tipo:"Despacho adicional",ot:o.numero,justificacion:mot,lineas:lineas.map(l=>({k:l.k,nombre:matInfo(l.k).nombre,cant:l.cant,unidad:matInfo(l.k).unidad}))});
    toast("Despacho adicional registrado en "+o.numero);lote.adic="";lote.compra=false;
  }
  lote.L[md]=[];guardaLote();render();
}
async function guardarConteo(L,ks,S,yo){
  let aj=0;
  for(const k of ks){const s=stockDe(k),n=S[k],u=matInfo(k).unidad,code=L.find(l=>l.k===k)?.code,e=etDe(code);
    if(e)await guardarDoc("etiquetas",code,conHist(e,`Conteo por lotes: ${fmtCant(n,u)} ${u} (el sistema decía ${fmtCant(s,u)})`,{conteo:{f:new Date().toISOString(),cant:n,sis:s,por:myId||null}}));
    if(Math.abs(n-s)>1e-9){aj++;const just=`Conteo por lotes con QR: había ${fmtCant(n,u)} ${u} y el sistema decía ${fmtCant(s,u)}`;
      await registrarMovimiento(k,"ajuste",n,`${MOTIVOS_SALIDA.ajuste}: ${just} (autoriza ${yo})`);
      await auditar({tipo:"Salida extraordinaria",motivo:MOTIVOS_SALIDA.ajuste,k,material:matInfo(k).nombre,unidad:u,cantidad:r3(s-n),antes:s,despues:n,justificacion:just,autoriza:myId||null,autorizaNombre:yo})}}
  return aj;
}
async function confirmarInv(){
  if(!puedeLote()){toast("El inventario lo guarda un administrador o la auxiliar");return}
  const L=lote.L.inv;if(!L.length){toast("La lista está vacía");return}
  const B=L.filter(l=>l.k),A=L.filter(l=>!l.k),S=sumaK(B),ahora=new Date().toISOString(),yo=nombreUsuario(myId);
  const aj=B.length?await guardarConteo(B,Object.keys(S),S,yo):0;
  for(const a of A){const e=etDe(a.code);if(e)await guardarDoc("etiquetas",a.code,conHist(e,"Inventario general: visto ("+(DONDE[e.donde||lugarDef(a.code)]||"")+")",{visto:{f:ahora,por:myId||null}}))}
  const nE=Object.keys(S).length;toast(`Inventario guardado: ${nE} estante${nE===1?"":"s"}${aj?" ("+aj+" con ajuste)":""} y ${A.length} ${A.length===1?"máquina u objeto visto":"máquinas u objetos vistos"}`);
  lote.L.inv=[];guardaLote();render();
}
async function confirmarAct(md){
  const H=lote.L[md];if(!H.length){toast("La lista está vacía");return}
  const d=destDe(md),ot=d==="obra"?lote.hot:"",quien=["prestada","mant","obra"].includes(d)?lote.quien:"",nov=String(lote.nov||"").trim(),ahora=new Date().toISOString();
  if(d==="obra"&&!ot){toast("Elija la obra");return}
  if(d==="prestada"&&!quien){toast("Elija a quién se presta");return}
  if((d==="mant"||d==="baja")&&nov.length<3){toast(d==="baja"?"Escriba por qué se da de baja":"Escriba qué tiene");return}
  if(d==="baja"&&!puedeLote()){toast("Dar de baja lo confirma un administrador o la auxiliar");return}
  const nuevos=H.filter(h=>h.nuevo);
  for(const h of nuevos)if(String(h.nombre||"").trim().length<3){toast("Escriba el nombre de lo nuevo "+ver(h.code));return}
  if(nuevos.length&&(d==="sitio"||d==="baja")){toast("Para lo nuevo elija a dónde va");return}
  const o=store.ordenes.find(x=>x.id===ot);
  const txt=d==="sitio"?null:DONDE[d]+(o?" · "+o.numero:"")+(quien?" · lo tiene "+nombrePersona(quien):"")+(nov?" · "+(d==="baja"?"Motivo: ":"Novedad: ")+nov:"")+" (por lotes)";
  for(const h of H){
    let e=etDe(h.code);
    if(h.nuevo){const n=String(h.nombre).trim(),val=+h.valor||null,O=h.code[0]==="O";
      const id=await guardarDoc("maquinaria",null,{nombre:n,clase:h.clase||claseDef(h.code,gruposAct()),contab:"",tipo:O?"Herramienta":(h.tipo||"Herramienta"),marca:String(h.marca||"").trim(),cantidad:1,valor:val,anio:new Date().getFullYear(),vidaAnios:5,estado:"operativa",
        notas:"Ingresó con la etiqueta "+ver(h.code)+" el "+fecha(ahora)+"."+(val?"":" Falta completar el valor."),real:true});
      e=conHist(e||{letra:h.code[0],creada:ahora},"Etiqueta unida a "+n+" (nuevo)",{letra:h.code[0],ref:id,u:1})}
    if(!e)continue;
    if(d==="sitio"){await guardarDoc("etiquetas",h.code,conHist(e,"Inventario: está en su sitio ("+(DONDE[e.donde||lugarDef(h.code)]||"")+")"+(nov?" · Novedad: "+nov:""),{visto:{f:ahora,por:myId||null}}));continue}
    if(d==="baja"){const m=store.maquinaria.find(x=>x.id===e.ref);if(m)await guardarDoc("maquinaria",m.id,{...m,notas:String(m.notas||"")+" | "+fecha(ahora)+": "+nomEt(e)+" ("+ver(h.code)+") dado de baja por QR. Motivo: "+nov+". Falta darlo de baja en Activos fijos."})}
    await guardarDoc("etiquetas",h.code,conHist(e,txt,{donde:d,quien,ot}))}
  toast(`Guardado: ${H.length} · ${d==="sitio"?"en su sitio":DONDE[d].toLowerCase()}`);lote.L[md]=[];lote.nov="";guardaLote();render();
}

/* ---- eventos ---- */
const leerCod=()=>{const i=document.querySelector("[data-lt-cod]"),v=i?.value||"";if(!v.trim())return;const r=loteLeer(v);toast(r.msg);render();const j=document.querySelector("[data-lt-cod]");if(j)j.focus()};
document.addEventListener("click",async ev=>{
  const q=ev.target.closest("[data-qrl]");
  if(q){if(q.dataset.qrl==="fin")cerrarLote();else{const i=document.querySelector("[data-qrl-txt]");if(i&&i.value.trim()&&escL){escL.leer(i.value);i.value=""}}return}
  const g=ev.target.closest("[data-qr-lote],[data-qr-lote-ot]");
  if(g){if(g.dataset.qrLoteOt){lote.modo="salida";lote.para="ot";lote.ot=g.dataset.qrLoteOt;guardaLote()}cerrarEsc();vista="lote";render();scrollTo(0,0);return}
  const b=ev.target.closest("[data-lt]");if(!b)return;
  const a=b.dataset.lt,i=+b.dataset.i,L=lote.L[lote.modo];
  if(a==="camara"){camaraLote();return}
  if(a==="cod"){leerCod();return}
  if(a==="confirmar"){b.disabled=true;try{await confirmarLote()}catch(x){toast(x?.msg||x?.message||"No se pudo guardar")}finally{b.disabled=false}return}
  if(a==="modo")lote.modo=b.dataset.m;
  else if(a==="para")lote.para=b.dataset.m;
  else if(a==="dest"){if(lote.modo==="ofi")lote.odest=b.dataset.m;else lote.dest=b.dataset.m}
  else if(a==="mas"&&L[i])L[i].c=r2((+L[i].c||0)+1);
  else if(a==="menos"&&L[i])L[i].c=Math.max(0,r2((+L[i].c||0)-1));
  else if(a==="quitar")L.splice(i,1);
  else if(a==="vaciar"){if(!confirm("¿Vaciar la lista?"))return;lote.L[lote.modo]=[]}
  guardaLote();render();
});
document.addEventListener("input",e=>{const d=e.target.dataset||{};
  if(d.ltv!=null){lote[d.ltv]=e.target.value;guardaLote()}
  else if(d.lth!=null){const [i,k]=d.lth.split("|"),h=lote.L[lote.modo][+i];if(h){h[k]=e.target.value;guardaLote()}}
  else if(d.ltc!=null){const l=lote.L[lote.modo][+d.ltc];if(l){l.c=e.target.value===""?"":Math.max(0,+e.target.value||0);guardaLote()}}});
document.addEventListener("change",e=>{const d=e.target.dataset||{};
  if(d.ltv!=null){lote[d.ltv]=e.target.value;guardaLote();if(e.target.tagName==="SELECT")render()}
  else if(d.ltc!=null){guardaLote();render()}
  else if(d.ltu!=null){const l=lote.L[lote.modo][+d.ltu];if(l){const b=cantBase(l);l.u=e.target.value;l.c=l.u==="m"?r2(b*largoBarra()):r2(b);guardaLote();render()}}
  else if(d.ltk!=null){lote[d.ltk]=e.target.checked;guardaLote()}
  else if(d.lth!=null){const [i,k]=d.lth.split("|"),h=lote.L[lote.modo][+i];if(h){h[k]=e.target.value;guardaLote()}}});
document.addEventListener("keydown",e=>{
  if(e.key==="Enter"&&e.target.matches?.("[data-lt-cod]")){e.preventDefault();leerCod()}
  if(e.key==="Enter"&&e.target.matches?.("[data-qrl-txt]")){e.preventDefault();document.querySelector('[data-qrl="ir"]')?.click()}
  if(e.key==="Escape")cerrarLote()});
{const st=document.createElement("style");st.textContent=`.lote-modos{gap:6px;flex-wrap:wrap;margin-bottom:12px}.lote-modos .chip b{margin-left:4px}
.lote-cant{display:inline-flex;align-items:center;gap:4px;justify-content:flex-end}.lote-cant .inline-num{width:72px;text-align:center}.lote-cant select{padding:4px}
.lote-ult{font-size:17px;font-weight:600;min-height:24px}.lote-ult.ok{color:#7ee2a0}.lote-ult.mal{color:#ffb4a8}.lote-n{font-size:13px;opacity:.85}.lote-candado{margin:-4px 0 12px}.lote-ultimas{margin:0;padding:0 0 0 20px;text-align:left;font-size:14px;max-height:92px;overflow:hidden}.lote-ultimas li:first-child{font-weight:700}
.lote-esc .qr-esc-v{flex:0 0 44vh}
.qr-escaner .qr-esc-top .btn:not(.primary),.qr-escaner .qr-esc-pie .btn:not(.primary){background:rgba(255,255,255,.14)!important;color:#fff!important;border:1px solid rgba(255,255,255,.45)!important;-webkit-text-fill-color:#fff}
.qr-escaner .qr-esc-top .btn{min-height:38px;padding:8px 14px;font-size:15px}`;document.head.appendChild(st)}

FINX.qr=()=>vQR();FINX.etiquetas=()=>vEtiquetas();FINX.lote=()=>vLote();
window.QR={escanear,abrirCodigo,alAbrir,imprimirOT,parse};
})();
