/* Voltear el trabajo: gira todo el dibujo un cuarto de vuelta, con marco, divisores y hojas. Cada clic sigue girando.
   - Un producto: se guarda el giro (it.giro); lleva las mismas piezas y cuesta lo mismo.
   - Personalizada: se giran de verdad las piezas del dibujo, y después se pueden seguir moviendo.
   - Caseta: cambia el frente por el costado. */
(function(){
'use strict';
const sinMedidas=aj=>{for(const u of Object.values(aj||{})){delete u.largo;delete u.ancho;delete u.alto}};
const otra=d=>d==='v'?'h':d==='h'?'v':d;
// gira a la derecha: lo de arriba queda a la derecha y un paral vertical queda horizontal. Un punto (x,y) pasa a (y, W−x)
function voltearPx(it0){
  let it=clone(it0);
  if(it.cas){[it.ancho,it.fondo]=[it.fondo,it.ancho];[it.cas.frente,it.cas.lado]=[it.cas.lado,it.cas.frente];sinMedidas(it.ajustes);casAuto(it);return it}
  const C=it.celdas||[],n=C.length;
  // los cuerpos automáticos pasan a dibujo libre para poder girarlos
  if(!it.libre&&(n>1&&it.paral||C.some(c=>c.hoja)))it=pxALibre(it)||it;
  const W=+it.ancho||0,H=+it.alto||0,aj=it.ajustes ||= {},Z0=it.libre?pxPiezas(it).Z||[]:[];
  it.ancho=H;it.alto=W;
  const L=it.lados;if(L)it.lados={...L,der:L.sup,inf:L.der,izq:L.inf,sup:L.izq};
  const M={};for(const [a,b] of [['sup','der'],['der','inf'],['inf','izq'],['izq','sup']])if(aj[a]){M[b]=aj[a];delete M[b].largo;delete aj[a]}Object.assign(aj,M);
  const barras=z=>{if(z.relleno==='barras')z.dir=z.dir==='h'?'v':'h'};
  if(it.libre){
    it.lineas=(it.lineas||[]).map(l=>l.dir==='v'?{...l,dir:'h',pos:W-l.pos}:{...l,dir:'v',desde:W-l.hasta,hasta:W-l.desde,...(l.anc!=null?{anc:W-l.anc}:{})});
    it.zonas=(it.zonas||[]).map(z=>{const q={...z,x:+z.y,y:W-z.x};barras(q);return q});if(it.zonaDef)barras(it.zonaDef);
    // lo que se había corregido en cada espacio sigue en el mismo espacio
    const viejos={};for(const k of Object.keys(aj))if(/^z\d+_\d+/.test(k)){viejos[k]=aj[k];delete aj[k]}
    if(Object.keys(viejos).length){const Z1=pxPiezas(it).Z||[];
      for(const z of Z0){const x=(z.y0+z.y1)/2,y=W-(z.x0+z.x1)/2,m=Z1.find(q=>x>q.x0&&x<q.x1&&y>q.y0&&y<q.y1);if(!m)continue;
        for(const s of ['','-ph','-pv','-rel']){const u=viejos[z.key+s];if(!u)continue;if(!s&&(u.ancho||u.alto))[u.ancho,u.alto]=[u.alto,u.ancho];if(s==='-ph'||s==='-pv')delete u.largo;aj[m.key+(s==='-ph'?'-pv':s==='-pv'?'-ph':s)]=u}}}
  }else C.forEach((c,i)=>{barras(c);delete c.ancho;const v=aj[`c${i}-v`],h=aj[`c${i}-ph`],p=aj[`c${i}-pv`];if(v&&(v.ancho||v.alto))[v.ancho,v.alto]=[v.alto,v.ancho];delete aj[`c${i}-ph`];delete aj[`c${i}-pv`];if(p){delete p.largo;aj[`c${i}-ph`]=p}if(h){delete h.largo;aj[`c${i}-pv`]=h}});
  for(const e of it.extras||[]){
    const u=aj['x'+e.id]||{},[a0,b0]=pxSec(u.perfil??e.perfil),a=+u.a||a0,b=+u.b||b0,lg=+u.largo||+e.largo||0,k=Math.max(1,+e.cant||1),paso=+e.paso||150,x=+e.x||0,y=+e.y||0;
    if(e.z==null&&y>=H){e.y=y-H+W;continue} // piezas sueltas que se guardan encima del dibujo: no hacen parte de él
    const rep=e.rep||(e.dir==='v'?'x':'y'),an=(e.dir==='h'||!e.dir?lg:e.dir==='v'?a:b)+(rep==='x'?(k-1)*paso:0);
    e.x=y;e.y=W-x-an;e.dir=otra(e.dir||'h');if(e.rep)e.rep=({x:'y',y:'x'})[e.rep]||e.rep;
  }
  for(const l of it.laminas||[]){
    const u=aj['w'+l.id];if(u&&(u.ancho||u.alto))[u.ancho,u.alto]=[u.alto,u.ancho];
    const x=+l.x||0,an=l.plano==='lado'?6:+l.ancho||0;l.x=+l.y||0;l.y=W-x-an;[l.ancho,l.alto]=[l.alto,l.ancho];l.plano=({lado:'techo',techo:'lado'})[l.plano]||l.plano;
  }
  return it;
}
const aviso=it=>toast(`Girado: ${n0.format(it.ancho)} de ancho × ${n0.format(it.alto)} de alto. Púlsalo otra vez para seguir girando.`);
// en barandas, pasamanos, cerramientos, marquesinas y cubiertas el segundo dato no es un alto que se pueda voltear
const SIN=['pi','bv','ce','mm','ma','cu'];
const puede=it=>!!it&&!PRODUCTOS[it.producto]?.servicio&&!SIN.includes(it.producto);
const boton=(donde,it)=>puede(it)?`<button type="button" class="btn small" data-voltear="${donde}" title="${it.cas?'Cambia el frente por el costado':'Gira todo el dibujo: lo vertical queda horizontal. Cada clic sigue girando'}">${ico('girar')}${it.cas?'Girar':'Voltear'}</button>`:'';
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-voltear]');if(!b)return;
  if(b.dataset.voltear==='px'){
    if(!px)return;if(!(+px.ancho>0&&+px.alto>0)){toast('Escribe primero el ancho y el alto');return}
    const n=voltearPx(px);pxHistPush();px=n;pxSel='';pxDib=null;pxRepintar();
    if(px.cas)toast(`El frente quedó de ${n0.format(px.ancho)} mm y el costado de ${n0.format(px.fondo)} mm`);else aviso(px);return}
  [cur.ancho,cur.alto]=[+cur.alto||0,+cur.ancho||0];cur.giro=((+cur.giro||0)+1)%4;if(!cur.giro)delete cur.giro;
  const y=scrollY;render();scrollTo(0,y);aviso(cur);
});
window.VOLTEAR={boton,px:voltearPx};
})();
