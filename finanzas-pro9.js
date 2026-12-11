/* Análisis de precio (estilo APU): la cotización libre ordenada por grupos, con código, unidad, desperdicio y subtotales.
   Es solo una forma de ver: no cambia el orden guardado ni la fórmula (costosDe). Uso interno: nunca sale en el documento del cliente.
   El grupo se reconoce solo. Si alguien lo corrige queda en la línea (l.grupo) y las demás cotizaciones lo toman de ahí. */
(function(){
'use strict';
const GR=[['per','Perfiles'],['vid','Vidrio'],['her','Herrajes y accesorios'],['otr','Otros materiales'],['mo','Mano de obra']],NOM={...Object.fromEntries(GR),tra:'Trabajos fusionados'};
const pla=s=>normNom(s),r4=x=>Math.round(x*1e4)/1e4;
let idx=null,idxDe=null;
function codigos(){
  if(idx&&idxDe===precios)return idx;
  const m=new Map(),pon=(k,id)=>{k=String(k).toUpperCase();if(/\d/.test(k)&&/^[A-Z0-9]+$/.test(k)&&!m.has(k))m.set(k,id)},P=Object.keys(precios.perfiles||{});
  for(const id of P)pon(id,id);
  for(const id of P)pon(codigoDe(id),id);
  for(const id of P){const u=/^U0+(\d+)$/.exec(id);if(u)pon('U'+u[1],id)}
  idx=m;idxDe=precios;return m;
}
// escritos sin código: los que usa el taller según la cotización 61968 de Galeras y Cristian. Solo si el nombre va solo: "adaptador monumental" es otro
const SIN_COD=[[/^pisa ?vidrios?( curvos?)?$/,'ALN635'],[/^adap\w*dor(es)?$/,'AD175'],[/^enchapes?$/,'ENCF06']];
// códigos propios de TEKALUM para lo que el proveedor no codifica
const PROPIOS=[[/^[bv]is(agras?)?\b/,'HER-01'],[/^pasador(es)?\b/,'HER-02'],[/^fallebas?\b/,'HER-03'],[/^(rod )?patin(es)?\b/,'HER-04'],[/^(rodachin(es)?|rodachinas?)\b/,'HER-05'],[/^(manijas?)\b/,'HER-06'],[/^(chapas?|cerraduras?)\b/,'HER-07'],[/^tornillos?\b/,'HER-08'],[/^chazos?\b/,'HER-09'],[/^empaques?\b/,'HER-10'],[/^felpas?\b/,'HER-11'],[/^siliconas?\b/,'HER-12'],[/^persianas?\b/,'PER-01'],[/mano de obra/,'MO-01']];
function codPropio(desc){const n=pla(desc);if(/^vidrios?\b/.test(n)){const mm=/\b(\d{1,2}) ?mm\b/.exec(n);return mm?'VID-'+mm[1]+'MM':'VID-01'}return (PROPIOS.find(([r])=>r.test(n))||[])[1]||''}
// perfil del catálogo que se nombra en la descripción: "T1101", "F06 ENCHAPE", "JAMBAS U89"
function perfilDe(desc){
  const t=pla(desc).toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean),m=codigos();
  for(const x of t)if(/[A-Z]/.test(x)&&m.has(x))return m.get(x);
  const sc=SIN_COD.find(([r])=>r.test(pla(desc)));if(sc&&precios.perfiles[sc[1]])return sc[1];
  return t.length<3&&/^\d{2,4}$/.test(t[0]||'')&&m.get(t[0])||'';
}
// la línea que vino de un proveedor ya trae su referencia
const perL=l=>{const [g,id]=String(l.ref||'').split('.');return g==='perfiles'&&precios.perfiles[id]?id:perfilDe(l.desc)};
const RE={vid:/^(vidrios?|espejos?|cristal|templado|laminado)\b/,
  her:/\b([bv]isagras?|pasador(es)?|fallebas?|patin(es)?|rodachinas?|rodamientos?|manijas?|chapas?|cerraduras?|cerrojos?|tornillos?|chazos?|remaches?|pernos?|tuercas?|arandelas?|ganchos?|brazos?|empaques?|felpas?|siliconas?|sellantes?|sikaflex|espumas?|cintas?|escuadras?|soportes?|topes?|kits?|pivotes?|bombas?|cierrapuertas?|iman(es)?|ruedas?|herrajes?|tapas?)\b/,
  per:/\b(perfil(es)?|tubos?|tubular(es)?|enchapes?|pisa ?vidrios?|junquillos?|adap\w*dor(es)?|jambas?|rieles|riel|marcos?|paral(es)?|canal(es)?|angulos?|platinas?|persianas?|sillar(es)?|cabezal(es)?|enganches?|traslapes?|zocalos?|omegas?)\b/,
  vid2:/\b(vidrios?|espejos?)\b/};
// lo que alguien ya eligió para ese mismo material, en esta cotización o en la más reciente que lo tenga
function recordado(n,q){
  for(const l of q?.lineas||[])if(l.grupo&&pla(l.desc)===n)return l.grupo;
  let g='',f='';for(const x of quotes)for(const l of x.lineas||[])if(l.grupo&&pla(l.desc)===n&&String(x.actualizada||x.creada||'')>=f){g=l.grupo;f=String(x.actualizada||x.creada||'')}
  return g;
}
function grupoDe(l,q){
  if(l.grupo&&NOM[l.grupo])return l.grupo;
  const n=pla(l.desc);if(!n)return 'otr';
  if(esManoObra(l))return 'mo';
  const r=recordado(n,q);if(r&&NOM[r])return r;
  const rg={perfiles:'per',accesorios:'her',vidrios:'vid'}[String(l.ref||'').split('.')[0]];if(rg)return rg;
  return RE.vid.test(n)?'vid':perL(l)?'per':RE.her.test(n)?'her':RE.per.test(n)||/\b[a-z]{1,2}\d{3,4}\b/.test(n)?'per':RE.vid2.test(n)?'vid':'otr';
}
// el código de la factura; si el proveedor no maneja código, el propio de TEKALUM
function codigoLinea(l){
  const id=perL(l);if(id)return codigoDe(id);
  const it=l.itemId&&(store.items||[]).find(x=>x.id===l.itemId);if(it?.cod)return it.cod;
  return (String(l.desc||'').toUpperCase().match(/\b[A-Z]{1,3}\d{2,4}\b/)||[''])[0]||codPropio(l.desc);
}
const unidadDe=(l,g)=>{const u=l.unidad||'und';return g==='per'&&['und','global'].includes(u)?'barra':g==='her'&&u==='global'?'und':u};
const unidadSugerida=l=>({per:'barra',vid:'m²',mo:'hora'})[grupoDe(l,draft)]||'';
const tit=l=>{const id=perL(l),p=id&&String(precios.perfiles[id]?.nombre||'').split(' · ').filter(x=>x!==codigoDe(id)&&x!==id).join(' · ');return p&&pla(p)!==pla(l.desc)?p:''};

/* ---------- Al hacer la cotización ---------- */
const selGrupo=(l,j)=>{const g=grupoDe(l,draft);return `<label class="apu-g${g==='otr'?' falta':''}">Grupo <select data-apug="${j}" aria-label="Grupo de ${esc(l.desc)}">${GR.map(([k,t])=>`<option value="${k}" ${k===g?'selected':''}>${t}</option>`).join('')}</select></label>`};
function esFusion(q){const L=lineasDe(q);return !!q.fusionDe?.length&&q.fusionDe.length===L.length}
function tablaDraft(){
  const fus=esFusion(draft),L=(draft.lineas||[]).flatMap((x,j)=>lineasDe({lineas:[x]}).map(l=>({...l,j,final:tipoLinea(l)==='final'})));if(!L.length)return '';
  const B=[];for(const [k,t] of [['tra',NOM.tra],...GR]){const F=L.filter(l=>!l.final&&(fus?'tra':grupoDe(l,draft))===k);if(F.length)B.push([t,k,F])}
  const fin=L.filter(l=>l.final);if(fin.length)B.push(['Ya son precio final','fin',fin]);
  const fila=(l,k)=>`<tr><td class="mono">${esc(codigoLinea(l)||'—')}</td><td><b>${esc(l.desc)}</b>${tit(l)?`<div class="who">${esc(tit(l))}</div>`:''}<div><select class="cl-tipo" data-cltipo="${l.j}" aria-label="Qué es ${esc(l.desc)}"><option value="mat" ${l.final?'':'selected'}>Costo nuestro (se le suma mano de obra y ganancia)</option><option value="final" ${l.final?'selected':''}>Precio para el cliente (no se le suma nada)</option></select></div></td><td>${esc(unidadDe(l,k))}</td><td class="r num">${fmtQ(l.escrita)}</td><td class="r num">${l.desp?fmtQ(l.desp)+' %':'—'}</td><td class="r num">${cop(l.pu)}</td><td class="r num">${cop(l.total)}</td><td class="r" style="white-space:nowrap"><span class="acc-fila"><button class="btn-ico" data-libb="editar" data-j="${l.j}" aria-label="Editar concepto" title="Editar concepto">${ICO_LAPIZ}</button><button class="btn-ico peligro" data-libb="quitar" data-j="${l.j}" aria-label="Quitar concepto" title="Quitar concepto">${ICO_BASURA}</button></span></td></tr>`;
  return `<div class="tbl-wrap"><table class="apu" id="apu-draft"><thead><tr><th>Código</th><th>Descripción</th><th>Und.</th><th class="r">Cant.</th><th class="r">Desp.</th><th class="r">Vr. unitario</th><th class="r">Total</th><th></th></tr></thead><tbody>
  ${B.map(([t,k,F],i)=>`<tr class="apu-t"><td class="num">${String(i+1).padStart(2,'0')}</td><td colspan="5"><b>${t}</b></td><td class="r num"><b>${cop(F.reduce((s,l)=>s+l.total,0))}</b></td><td></td></tr>${F.map(l=>fila(l,k)).join('')}`).join('')}
  </tbody></table></div>`;
}
document.addEventListener('change',e=>{const j=e.target.dataset?.apug;if(j==null||!draft?.lineas?.[+j])return;const n=pla(draft.lineas[+j].desc);
  for(const l of draft.lineas)if(pla(l.desc)===n)l.grupo=e.target.value;
  guardarDraftLocal();render();toast('Listo. La próxima vez ese material queda solo en '+NOM[e.target.value])});

/* ---------- En la cotización guardada ---------- */
// de qué cotización salió cada renglón: de la fusión o, si se armó a mano, de la orden de trabajo (mismos materiales y cantidades)
function origenes(q){
  const L=lineasDe(q);if(esFusion(q))return q.fusionDe.map(n=>quotes.find(x=>x.numero===n&&x.id!==q.id));
  const T=store.ordenes?.find(o=>o.cotId===q.id)?.trabajos||[];if(L.length<2||T.length!==L.length)return null;
  const fir=M=>M.map(m=>pla(m.desc)+'|'+(+m.cant)).sort().join(),O=T.map(t=>t.mats?.length?quotes.find(x=>x.id!==q.id&&fir(lineasDe(x).filter(l=>!esManoObra(l)))===fir(t.mats)):null);
  return O.some(Boolean)?O:null;
}
// en una fusionada se abren los materiales de cada cotización de origen; si el renglón vale más, la diferencia se muestra aparte
function materialesDe(q){
  const L=lineasDe(q).filter(l=>tipoLinea(l)==='mat'),O=origenes(q);if(!O)return {L:L.map(l=>({...l,g:grupoDe(l,q)})),abierta:false};
  const T=lineasDe(q),out=[];
  T.forEach((l,i)=>{if(tipoLinea(l)!=='mat')return;const o=O[i],M=o&&l.cant===1?lineasDe(o).filter(x=>tipoLinea(x)==='mat'):[],s=M.reduce((a,x)=>a+x.total,0);
    if(!M.length||s>l.total){out.push({...l,g:'tra'});return}
    for(const x of M)out.push({...x,g:grupoDe(x,o)});
    if(l.total>s)out.push({desc:String(l.desc).trim(),nota:'Valor sin detalle de materiales',cant:1,escrita:1,unidad:'global',pu:l.total-s,total:l.total-s,g:'otr'})});
  const J=[];for(const l of out){const k=x=>[x.g,codigoLinea(x)||pla(x.desc),x.pu,x.desp||0,x.nota||''].join('|'),a=J.find(x=>k(x)===k(l));if(a){a.cant=r4(a.cant+l.cant);a.escrita=r4(a.escrita+l.escrita);a.total+=l.total}else J.push({...l})}
  return {L:J,abierta:true};
}
// bloques del análisis; la suma da siempre el total de la cotización
function analisis(q){
  const K=costosDe(q),on=!!K?.on,{L,abierta}=materialesDe(q),B=[],R=Math.round,suma=F=>F.reduce((s,f)=>s+f.total,0),pon=(t,F)=>{F=F.filter(f=>f.total);if(F.length)B.push({t,F,s:suma(F)})};
  const mat=l=>({cod:codigoLinea(l),desc:String(l.desc).trim(),nota:l.nota||tit(l),und:unidadDe(l,l.g),cant:l.escrita,desp:l.desp,pu:l.pu,total:l.total});
  const pct=(cod,desc,p,base,total,nota)=>({cod,desc,nota,und:'%',cant:p,base,total:R(total)}),man=c=>numMano(q.costos?.[c])!=null;
  for(const [k,t] of [['tra',NOM.tra],...GR.slice(0,4)])pon(t,L.filter(l=>l.g===k).map(mat));
  const mo=L.filter(l=>l.g==='mo').map(mat);
  if(on){
    const v=K.v,T=K.T;
    if(v.mo)mo.push({cod:'MO-01',desc:'Fabricación en el taller',nota:v.hF?`Rendimiento: ${fmtQ(v.hF)} horas para todo el trabajo`:'',und:v.hF?'hora':'global',cant:v.hF||1,pu:v.hF?v.mo/v.hF:v.mo,total:R(v.mo)});
    mo.push(pct('MO-02','Jefe de producción',v.jefe,K.M+v.mo,K.jefe,'Sobre los materiales y la mano de obra'));
    pon('Mano de obra',mo);
    const h=v.hF+v.hI;
    pon('Consumibles y administración',[K.mat&&!man('cons')?pct('CON-01','Consumibles de taller',v.cons/K.mat*100,K.mat,v.cons,'Discos, brocas, lijas, limpieza y empaque'):{cod:'CON-01',desc:'Consumibles de taller',nota:'Discos, brocas, lijas, limpieza y empaque',und:'global',cant:1,pu:v.cons,total:R(v.cons)},
      ...(K.flete?[pct('TRA-01','Flete de los materiales',T.flete,K.mat,K.flete)]:[]),
      {cod:'ADM-01',desc:'Administración',nota:'Arriendo, servicios y oficina'+(v.hI?` · ${fmtQ(v.hF)} h de taller + ${fmtQ(v.hI)} h de instalación`:''),und:h&&!man('adm')?'hora':'global',cant:h&&!man('adm')?h:1,pu:h&&!man('adm')?v.adm/h:v.adm,total:R(v.adm)}]);
    B.push({costo:suma(B.map(b=>({total:b.s})))});
    pon('Margen de ganancia',[pct('MAR-01','Margen',v.margen,K.directo,K.gan,'Sobre el costo')]);
    pon('Instalación',[{cod:'INS-01',desc:'Instalación',nota:v.hI?`Rendimiento: ${fmtQ(v.hI)} horas · es el precio al cliente`:'Precio al cliente',und:'global',cant:1,pu:v.inst,total:R(v.inst)}]);
  }else pon('Mano de obra',mo);
  pon('Conceptos con precio final',lineasDe(q).filter(l=>tipoLinea(l)==='final').map(l=>mat({...l,g:''})));
  const c=calcQuote(q,precios);if((q.items||[]).length)pon('Productos del cotizador',c.items.map(({it,c})=>({desc:PRODUCTOS[it.producto].nombre,nota:`${n0.format(it.ancho)} × ${n0.format(it.alto)} mm`,und:'und',cant:c.cant,pu:c.unit,total:R(c.total)})));
  const f=fleteDe(q);if(f.valor)pon('Transporte',[{cod:'TRA-02',desc:f.desc,und:'viaje',cant:1,pu:f.valor,total:f.valor}]);
  const total=R(totalDe(q)),suma0=()=>B.reduce((s,b)=>s+(b.s||0),0),calc=on?K.directo+K.gan+K.v.inst:0;
  if(on&&man('final')&&Math.abs(K.venta-calc)>=1)pon('Ajuste',[{desc:'Precio final escrito a mano',nota:'El cálculo daba '+cop(calc),und:'global',cant:1,pu:K.venta-calc,total:R(K.venta)-R(calc)}]);
  if(+q.descuento)pon('Descuento',[{desc:'Descuento al cliente',und:'%',cant:+q.descuento,base:suma0(),total:-R(suma0()*q.descuento/100)}]);
  const dif=total-suma0();if(dif)Math.abs(dif)<=10?B.push({red:1,s:dif}):pon('Ajuste',[{desc:'Diferencia con el precio guardado',und:'global',cant:1,pu:dif,total:dif}]);
  return {B,total,abierta,on};
}
function tabla(q){
  const A=analisis(q);let i=0;
  const fila=f=>`<tr><td class="mono">${esc(f.cod||'')}</td><td>${esc(f.desc)}${f.nota?`<div class="who">${esc(f.nota)}</div>`:''}</td><td>${esc(f.und)}</td><td class="r num">${fmtQ(f.cant)}</td><td class="r num">${f.desp?fmtQ(f.desp)+' %':''}</td><td class="r num">${f.base!=null?`<span class="who">sobre</span> ${cop(f.base)}`:cop(f.pu)}</td><td class="r num">${cop(f.total)}</td></tr>`;
  return `<table class="apu"><thead><tr><th>Código</th><th>Descripción</th><th>Und.</th><th class="r">Cant.</th><th class="r">Desp.</th><th class="r">Vr. unitario</th><th class="r">Total</th></tr></thead><tbody>
  ${A.B.map(b=>b.red?`<tr><td></td><td colspan="5"><span class="who">Redondeo</span></td><td class="r num"><span class="who">${cop(b.s)}</span></td></tr>`:b.costo!=null?`<tr class="apu-c"><td></td><td colspan="5"><b>Costo total</b></td><td class="r num"><b>${cop(b.costo)}</b></td></tr>`:`<tr class="apu-t"><td class="num">${String(++i).padStart(2,'0')}</td><td colspan="5"><b>${b.t}</b></td><td class="r num"><b>${cop(b.s)}</b></td></tr>${b.F.map(fila).join('')}`).join('')}
  <tr class="apu-c fin"><td></td><td colspan="5"><b>Precio para el cliente</b></td><td class="r num"><b id="apu-total">${cop(A.total)}</b></td></tr></tbody></table>`;
}
const hay=q=>lineasDe(q).length>0;
function panel(q){
  if(!hay(q))return '';const A=analisis(q),sin=!A.abierta&&A.B.some(b=>b.t===NOM.otr);
  return `<div class="panel" id="apu-panel"><div class="row" style="justify-content:space-between;gap:8px"><h2 style="margin:0">Análisis de precio</h2><button class="btn" data-apu="imprimir">Imprimir</button></div>
  <p class="muted" style="margin:4px 0 12px;font-size:13px">Uso interno: el cliente no ve esta tabla.${A.abierta?' Suma los materiales de las cotizaciones de donde salió cada trabajo.':''}${sin?' Lo que quedó en "Otros materiales" se cambia de grupo al editar la cotización.':''}</p>
  <div class="tbl-wrap">${tabla(q)}</div></div>`;
}
function hoja(q){
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Análisis de precio ${esc(q.numero)}</title><style>@page{size:letter;margin:12mm}body{font:11px/1.35 Arial,sans-serif;color:#111;margin:0}h1{font-size:16px;margin:0 0 2px}p{margin:0 0 10px;color:#444}table{width:100%;border-collapse:collapse}th,td{padding:4px 6px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}th{font-size:10px;border-bottom:1px solid #111}.r{text-align:right;white-space:nowrap}.who{font-size:9.5px;color:#666}.apu-t td{background:#eef2f7}.apu-c td{border-top:1px solid #111}.fin td{font-size:13px}tr{break-inside:avoid}.apu-t{break-after:avoid}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${logoDoc(50)}<h1>Análisis de precio · ${esc(q.numero)}</h1><p>${esc([q.producto,q.cliente?.nombre,fecha(q.creada)].filter(Boolean).join(' · '))} · Uso interno</p>${tabla(q)}</body></html>`;
}
document.addEventListener('click',e=>{if(!e.target.closest('[data-apu="imprimir"]'))return;const q=quotes.find(x=>x.id===detalleId);if(!q)return;
  const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';f.setAttribute('aria-hidden','true');document.body.appendChild(f);
  const w=f.contentWindow;w.document.open();w.document.write(hoja(q));w.document.close();setTimeout(()=>{try{w.focus();w.print()}catch{toast('No se pudo abrir la impresión')}setTimeout(()=>f.remove(),60000)},500)});
if(!document.getElementById('apu-css')){const st=document.createElement('style');st.id='apu-css';st.textContent=`.apu .apu-t td{background:var(--surface-2);border-top:1px solid var(--line-strong)}.apu .apu-c td{border-top:2px solid var(--line-strong)}.apu .fin td{font-size:16px}.apu .r{white-space:nowrap}.apu .mono{white-space:nowrap}
.apu-g{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--muted)}.apu-g select{padding:4px 8px;border:1px solid var(--line-strong);border-radius:8px;background:var(--surface);color:var(--fg);font:inherit}.apu-g.falta select{border-color:var(--warn,#a15c00)}
@media (max-width:760px){.lib-tabla .apu-g select{width:auto!important;min-height:36px}}`;document.head.appendChild(st)}
if(vista==="nueva"||vista==="detalle")setTimeout(()=>{try{render()}catch(e){console.error(e)}},0); // la primera pantalla se pinta antes de cargar este archivo
window.APU={grupoDe,codigoLinea,unidadSugerida,selGrupo,esFusion,tablaDraft,analisis,hay,panel,hoja};
})();
