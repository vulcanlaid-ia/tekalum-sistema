/* Descargar el dibujo de la cotización personalizada en DXF, como despiece de taller.
   - Plano: vistas, corte en planta, detalles ampliados de las uniones, ficha de corte de cada pieza, corte de cada barra y listas.
   - Modelo 3D: el mismo trabajo en tres dimensiones.
   En los dos, cada pieza es un bloque con datos: al tocarla, el programa muestra en Propiedades su marca, medida, corte y con qué se une. */
(function(){
'use strict';
const f2=x=>(Math.abs(x)<5e-4?0:x).toFixed(3),mm=x=>String(Math.round(x*10)/10),capa=t=>String(t||'PIEZAS').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,24)||'PIEZAS';
// las letras de AutoCAD (txt.shx) no traen · × ° ni fracciones
const txt=t=>String(t??'').replace(/[\r\n]+/g,' ').replace(/×/g,'x').replace(/[·•]/g,'-').replace(/°/g,' grados').replace(/(\d)½/g,'$1 1/2').replace(/(\d)¼/g,'$1 1/4').replace(/(\d)¾/g,'$1 3/4').replace(/½/g,'1/2').replace(/¼/g,'1/4').replace(/¾/g,'3/4').replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/²/g,'2').replace(/[^\x20-\x7eÁÉÍÓÚÜÑáéíóúüñ¿¡]/g,'').replace(/%%/g,'%');

/* ---------- Archivo DXF R12 (AC1009) en milímetros ---------- */
function armar(E,capas,[x0,y0,x1,y1]){
  const o=[],B=[],p=(...a)=>{for(let i=0;i<a.length;i+=2)o.push(String(a[i]).padStart(3),a[i+1])};
  const dib=e=>{
    if(e.t==='L')p(0,'LINE',8,e.c,10,f2(e.a[0]),20,f2(e.a[1]),30,'0.0',11,f2(e.b[0]),21,f2(e.b[1]),31,'0.0');
    else if(e.t==='C')p(0,'CIRCLE',8,e.c,10,f2(e.x),20,f2(e.y),30,'0.0',40,f2(e.r));
    else if(e.t==='F'){p(0,'3DFACE',8,e.c);e.v.forEach((v,i)=>p(10+i,f2(v[0]),20+i,f2(v[1]),30+i,f2(v[2])))}
    else p(0,'TEXT',8,e.c,10,f2(e.x),20,f2(e.y),30,'0.0',40,f2(e.h),1,txt(e.s),...(e.r?[50,f2(e.r)]:[]),...(e.m?[72,1,11,f2(e.x),21,f2(e.y),31,'0.0',73,e.v?2:0]:[]));
  };
  const base=e=>{const q=e.E[0];return q.t==='L'?[...q.a,0]:q.t==='F'?q.v[0]:[q.x,q.y,0]};
  p(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$DWGCODEPAGE',3,'ANSI_1252',9,'$ATTMODE',70,1,9,'$EXTMIN',10,f2(x0),20,f2(y0),30,'0.0',9,'$EXTMAX',10,f2(x1),20,f2(y1),30,'0.0',0,'ENDSEC');
  p(0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,1,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,'0.0',0,'ENDTAB',0,'TABLE',2,'LAYER',70,capas.size+1,0,'LAYER',2,'0',70,0,62,7,6,'CONTINUOUS');
  for(const [n,c] of capas)p(0,'LAYER',2,n,70,0,62,c,6,'CONTINUOUS');
  p(0,'ENDTAB',0,'TABLE',2,'STYLE',70,1,0,'STYLE',2,'STANDARD',70,0,40,'0.0',41,'1.0',50,'0.0',71,0,42,'50.0',3,'txt',4,'',0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'BLOCKS');
  const usados={};
  for(const e of E)if(e.t==='I'&&e.E.length){
    const k=capa(e.n);usados[k]=(usados[k]||0)+1;const nom=k+'_'+usados[k],b=base(e);B.push({e,nom,b});
    p(0,'BLOCK',8,'0',2,nom,70,2,10,f2(b[0]),20,f2(b[1]),30,f2(b[2]),3,nom);e.E.forEach(dib);
    for(const [tag,v] of e.A)p(0,'ATTDEF',8,'DATOS',10,f2(b[0]),20,f2(b[1]),30,f2(b[2]),40,'10.0',1,txt(v).slice(0,250),3,txt(tag),2,tag,70,1);
    p(0,'ENDBLK',8,'0');
  }
  p(0,'ENDSEC',0,'SECTION',2,'ENTITIES');
  for(const {e,nom,b} of B){
    p(0,'INSERT',8,e.c,66,1,2,nom,10,f2(b[0]),20,f2(b[1]),30,f2(b[2]));
    for(const [tag,v] of e.A)p(0,'ATTRIB',8,'DATOS',10,f2(b[0]),20,f2(b[1]),30,f2(b[2]),40,'10.0',1,txt(v).slice(0,250),2,tag,70,1);
    p(0,'SEQEND',8,e.c);
  }
  for(const e of E)if(e.t!=='I')dib(e);
  p(0,'ENDSEC',0,'EOF');return o.join('\r\n')+'\r\n';
}

/* ---------- Piezas, marcas y uniones ---------- */
const AX=['x','y','z'],esPer=b=>b.key.startsWith('cas-per'),esJam=b=>b.key.startsWith('cas-jam'),esHoja=b=>/^cas-(hoja|tapa$)/.test(b.key);
const incl=b=>!!b.v&&Math.abs(b.v[0][1]-b.v[4][1])>.5&&Math.abs(b.v[0][2]-b.v[4][2])>1;
// alto que ocupa la pieza entre dos fondos (las del techo van inclinadas)
function enY(b,z0,z1){
  if(!incl(b))return [b.y0,b.y1];
  const v=b.v,y=(i,j,z)=>v[i][1]+(v[j][1]-v[i][1])*(z-v[i][2])/(v[j][2]-v[i][2]);
  return [Math.min(y(0,4,z0),y(0,4,z1)),Math.max(y(3,7,z0),y(3,7,z1))];
}
function toque(a,b,tol){
  const z0=Math.max(a.z0,b.z0),z1=Math.min(a.z1,b.z1),ya=enY(a,z0,z1),yb=enY(b,z0,z1);
  const R=[[Math.max(a.x0,b.x0),Math.min(a.x1,b.x1)],[Math.max(ya[0],yb[0]),Math.min(ya[1],yb[1])],[z0,z1]],d=R.map(r=>r[1]-r[0]);
  if(Math.min(...d)<-tol||d.filter(x=>x>3).length<2)return null;
  return {eje:d.indexOf(Math.min(...d)),R};
}
const PUNTA=[['izquierda','derecha'],['de abajo','de arriba'],['de atrás','del frente']];
function despiece(it){
  const {P,V}=pxPiezas(it),info={},L=[],col=precios.colores[it.color]?.nombre||'',cas=it.cas;let a=0,b=0;
  for(const p of P)if(!p.quitado&&p.cant>0&&p.largo>0){const pf=precios.perfiles[p.perfil]||{},nom=String(pf.nombre||''),cod=codigoDe(p.perfil);
    L.push(info[p.key]={key:p.key,m:'P'+String(++a).padStart(2,'0'),cod,nom:p.nombre,mat:`${nom.split(' · ').filter(x=>x!==cod&&x!==p.perfil).join(' · ')}${pf.acero?'':' '+col.toLowerCase()}`.trim(),largo:p.largo,cant:p.cant,a:p.a,b:p.b,eje:p.dir==='v'?1:p.dir==='p'?2:0,perfil:p.perfil,tubo:p.perfil!=='PER01'&&(/tub/i.test(nom)||seccionDe(p.perfil)?.[0]==='tubo'),acero:!!pf.acero,c:capa(cod)})}
  for(const v of V)if(!v.quitado&&v.cant>0)L.push(info[v.key]={key:v.key,m:'L'+String(++b).padStart(2,'0'),cod:v.lamina?'LAMINA':'VIDRIO',nom:v.nombre,mat:precios.vidrios[v.vidrio]?.nombre||v.vidrio||'',ancho:v.ancho,alto:v.alto,cant:v.cant,eje:-1,lam:true,op:v.lamina,tri:v.key==='cas-tapL',c:v.lamina?'CUBIERTA_Y_LAMINAS':'VIDRIO'});
  const C=pxCajas(it).filter(x=>info[x.key]);for(const c of C){c.i=info[c.key];c.U=[]}
  const mat=id=>(it.mats||[]).find(m=>m.id===id&&!m.quitado&&+m.cant>0),nomM=id=>precios.accesorios[id]?.nombre||mat(id)?.nombre||'';
  const fijar=(x,y)=>{
    const l=x.i.lam?x:y.i.lam?y:null;
    if(esPer(x)||esPer(y))return mat('remache')?'1 remache POP en cada punta':'';
    if(esJam(x)||esJam(y))return 'fijación de la jamba: la define el taller';
    if(l)return l.i.op?[mat('autoperforante')?'tornillo autoperforante con arandela':'',mat('silicona')?'sellar con silicona':''].filter(Boolean).join(' y '):[mat('empaque')?'empaque':'',mat('silicona')?'silicona':''].filter(Boolean).join(' y ');
    if(x.key==='cas-tapa'||y.key==='cas-tapa')return 'fijar a una sola hoja, la otra cierra contra ella';
    const pi=[x,y].filter(c=>/pisavidrio/i.test(c.i.nom+' '+c.i.mat)).length;if(pi)return pi>1?'a tope':'pisavidrio encajado';
    if(x.i.acero&&y.i.acero)return 'soldadura';
    if(cas)return mat('tornInox')?'2 tornillos inox. 8 x 1/2 en cada unión':'';
    return [mat('escuadra')?'escuadra':'',mat('tornInox')?'tornillo inox. 8 x 1/2':''].filter(Boolean).join(' y ');
  };
  const pares=new Map();
  for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){
    const x=C[i],y=C[j];if(x.key===y.key||x.i.lam&&y.i.lam)continue;
    const per=esPer(x)?x:esPer(y)?y:null,jam=esJam(x)?x:esJam(y)?y:null;
    if(per&&!jam||(jam||per)&&(x.i.lam||y.i.lam))continue;
    let t=toque(x,y,x.i.lam||y.i.lam?4:2),f=null;
    if(!t){ // la hoja de la puerta queda a 4 mm del paral: ahí van las bisagras
      const h=x.key==='cas-hojaV'?x:y.key==='cas-hojaV'?y:null,o=h===x?y:x;
      if(!h||esHoja(o)||o.i.eje!==1||jam)continue;
      t=toque(x,y,5);if(!t||t.eje!==0)continue;
      const m=mat('bisagra');f=m?`${fmtQ(Math.round(+m.cant/Math.max(1,+cas?.puertas||1)))} bisagras (queda luz de 4 mm)`:'queda luz de 4 mm';
    }
    if(jam&&!per&&(t.eje===1||t.R[1][1]-t.R[1][0]<jam.i.largo*.5))continue;
    if(per&&t.eje!==per.i.eje)continue;
    f??=fijar(x,y);x.U.push({o:y,t,f});y.U.push({o:x,t,f});
    const [u,v]=x.i.m<y.i.m?[x,y]:[y,x],k=u.i.m+'|'+v.i.m,g=pares.get(k)||{a:u,b:v,n:0,f};g.n++;pares.set(k,g);
  }
  // anclajes al piso: la cantidad cotizada, repartida en las piezas que se apoyan en él
  const anc=[],A=mat('anclaje');
  if(cas&&A){
    const G={};for(const c of C)if(c.i.eje!==1&&!c.i.lam&&!esPer(c)&&c.y0<1)(G[c.key] ||= {c:[],n:1}).c.push(c);
    const T=Object.values(G);let q=Math.round(+A.cant)-T.reduce((s,g)=>s+g.c.length,0);
    const alcanza=q>=0;while(q>0){const g=T.filter(g=>g.c.length<=q).sort((u,v)=>v.c[0].i.largo/v.n-u.c[0].i.largo/u.n)[0];if(!g)break;g.n++;q-=g.c.length}
    if(alcanza)for(const g of T)for(const c of g.c){const e=AX[c.i.eje];c.anc=Array.from({length:g.n},(_,i)=>Math.round(c.i.largo/g.n*(i+.5)));for(const s of c.anc){const o={x:(c.x0+c.x1)/2,z:(c.z0+c.z1)/2,c,s};o[e]=c[e+'0']+s;anc.push(o)}}
    anc.forEach((o,i)=>o.m='A'+String(i+1).padStart(2,'0'));
  }
  const D={it,L,C,pares:[...pares.values()].sort((u,v)=>u.a.i.m.localeCompare(v.a.i.m)||u.b.i.m.localeCompare(v.b.i.m)),anc,nomM,nAnc:A?+A.cant:0};
  for(const c of C)c.txtU=uniones(c);
  return D;
}
const yy=a=>a.length>1?a.slice(0,-1).join(', ')+' y '+a[a.length-1]:String(a[0]);
const desde=(c,u)=>{const e=c.i.eje,k=AX[e],t=c[k+'1']-c[k+'0'];return [Math.max(0,u.t.R[e][0]-c[k+'0']),Math.min(t,u.t.R[e][1]-c[k+'0'])].map(x=>x*c.i.largo/(t||1))};
// con qué se une una pieza, en palabras. Las distancias se miden desde la punta izquierda, de abajo o de atrás
function uniones(c){
  const e=c.i.eje,G=new Map(),nom=o=>`${o.i.m} ${o.i.lam?'':o.i.cod+' '}${o.i.nom}`,fin=f=>f?'. '+f[0].toUpperCase()+f.slice(1):'';
  if(e<0){for(const u of c.U)if(!G.has(u.o.i.m))G.set(u.o.i.m,`Se fija a ${nom(u.o)}${fin(u.f)}`);return [...G.values()]}
  const pl=AX[e],punta=[],lado=[];
  for(const u of c.U){
    if(u.t.eje===e){const alto=(u.t.R[e][0]+u.t.R[e][1])/2>(c[pl+'0']+c[pl+'1'])/2?1:0,k=alto+u.o.i.m;if(G.has(k))continue;G.set(k,1);punta.push([alto,`Punta ${PUNTA[e][alto]}: contra ${nom(u.o)}${fin(u.f)}`])}
    else{const k='s'+u.o.i.m,g=G.get(k)||{u,p:[],w:0};if(!g.p.length)lado.push(g);const r=desde(c,u);g.p.push(r[0]);g.w=r[1]-r[0];G.set(k,g)}
  }
  const out=punta.sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  if(c.key.startsWith('cas-')&&e===1&&c.y0<1)out.unshift('Punta de abajo: apoyada en el piso');
  if(c.anc){const s=c.anc.length>1?'s':'';out.unshift(`Por debajo: al piso con ${c.anc.length} anclaje${s} expansivo${s} a ${yy(c.anc.map(mm))} mm de la punta ${PUNTA[e][0]}`)}
  for(const g of lado){const p=[...new Set(g.p.map(x=>Math.round(x)))].sort((a,b)=>a-b),n=nom(g.u.o),f=fin(g.u.f);
    out.push(g.w>c.i.largo*.6?`A todo lo largo: con ${n}${f}`:p.length>5?`Recibe ${p.length} de ${n}, una cada ${mm((p[p.length-1]-p[0])/(p.length-1))} mm${f}`:`A ${yy(p)} mm de la punta ${PUNTA[e][0]}: con ${n}${f}`)}
  return out;
}
const sesgo=(i,it)=>i.key==='cas-correa'?Math.atan2(+it.cas.caida||0,+it.fondo||1)*180/Math.PI:0;
const corteDe=(i,it)=>i.lam?i.tri?'Triangular, al sesgo':'Recto':'Recto a 90° en las dos puntas'+(sesgo(i,it)>.5?`, la pieza queda inclinada ${mm(sesgo(i,it)).replace('.',',')}°`:'');
const medida=(i,it)=>i.lam?i.tri?`${mm(it.fondo)} de base x ${mm(it.cas.caida)} de alto, triángulo`:`${mm(i.ancho)} x ${mm(i.alto)}`:mm(i.largo);
const datos=(c,it)=>{const i=c.i;return [['MARCA',i.m],['PIEZA',i.nom],['CODIGO',i.cod],['MATERIAL',i.mat],['MEDIDA_MM',medida(i,it)],...(i.lam?[]:[['SECCION_MM',`${mm(i.a)} x ${mm(i.b)}`]]),['CORTE',corteDe(i,it)],['CANTIDAD',fmtQ(i.cant)],...c.txtU.slice(0,9).map((t,k)=>['UNION_'+(k+1),t])]};

/* ---------- Geometría ---------- */
function contorno(P){ // envolvente convexa, en sentido contrario al reloj
  const S=[...P].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=L=>{const r=[];for(const p of L){while(r.length>1&&x(r[r.length-2],r[r.length-1],p)<=1e-6)r.pop();r.push(p)}r.pop();return r};
  return [...h(S),...h([...S].reverse())];
}
// pedazo de la línea a-b que queda dentro del polígono convexo (lo tapado)
function tapa(a,b,G){
  let t0=0,t1=1;const d=[b[0]-a[0],b[1]-a[1]];
  for(let i=0;i<G.length;i++){const p=G[i],q=G[(i+1)%G.length],nx=-(q[1]-p[1]),ny=q[0]-p[0],l=Math.hypot(nx,ny)||1,s=((a[0]-p[0])*nx+(a[1]-p[1])*ny)/l-.05,v=(d[0]*nx+d[1]*ny)/l;
    if(Math.abs(v)<1e-9){if(s<0)return null;continue}const t=-s/v;if(v>0)t0=Math.max(t0,t);else t1=Math.min(t1,t);if(t0>=t1)return null}
  return [t0,t1];
}
const lado=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),sig=(G,i)=>G[(i+1)%G.length];
const dentro=(p,G)=>G.every((a,i)=>lado(a,sig(G,i),p)>=-1e-6),lineas=(G,c)=>G.map((a,i)=>({t:'L',c,a,b:sig(G,i)})),rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
// recorta un polígono convexo con otro
function recortar(S,G){
  for(let i=0;i<G.length&&S.length;i++){const a=G[i],b=sig(G,i),r=[];
    S.forEach((p,k)=>{const q=sig(S,k),u=lado(a,b,p),v=lado(a,b,q);if(u>=0)r.push(p);if((u>=0)!==(v>=0)){const t=u/(u-v);r.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}});S=r}
  return S;
}
function caja(E){let B=[1/0,1/0,-1/0,-1/0];const m=(a,b,c,d)=>{B=[Math.min(B[0],a),Math.min(B[1],b),Math.max(B[2],c),Math.max(B[3],d)]};
  for(const e of E)if(e.t==='I')m(...caja(e.E));else if(e.t==='L')m(Math.min(e.a[0],e.b[0]),Math.min(e.a[1],e.b[1]),Math.max(e.a[0],e.b[0]),Math.max(e.a[1],e.b[1]));else{const r=e.t==='C'?e.r:0;m(e.x-r,e.y-r,e.x+r,e.y+r)}
  return B[0]===1/0?[0,0,0,0]:B}
const cajaG=G=>caja(lineas(G));
// vista desde afuera: cada pieza es un bloque con lo que se le ve
function vista(D,pr,sin=()=>false){
  const F=D.C.filter(c=>!sin(c)).map(b=>{const q=pxVert(b).map(pr);return {g:contorno(q.map(x=>[x[0],x[1]])),z:Math.max(...q.map(x=>x[2])),b,vid:b.vidrio}}).filter(f=>f.g.length>2),E=[],marcado={},puestas=[];
  for(const f of F){
    const R=[],X=F.filter(o=>o!==f&&!o.vid&&o.z>f.z+.5);
    f.g.forEach((a,i)=>{const b=sig(f.g,i);let S=[[0,1]];
      for(const o of X){const t=tapa(a,b,o.g);if(!t)continue;S=S.flatMap(([u,v])=>t[1]<=u||t[0]>=v?[[u,v]]:[[u,t[0]],[t[1],v]].filter(([x,y])=>y-x>1e-6));if(!S.length)break}
      const L=Math.hypot(b[0]-a[0],b[1]-a[1]),en=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      for(const [u,v] of S)if((v-u)*L>.5)R.push({t:'L',c:f.b.i.c,a:en(u),b:en(v)})});
    if(!R.length)continue;
    E.push({t:'I',n:f.b.i.m,c:f.b.i.c,E:R,A:datos(f.b,D.it)});
    // la marca va escrita sobre la pieza, donde no la tape otra
    const B=cajaG(f.g),w=B[2]-B[0],al=B[3]-B[1],alto=Math.min(34,Math.min(w,al)*.55);if(alto<6||esPer(f.b)&&marcado[f.b.key])continue;
    const q=[.5,.35,.65,.2,.8].map(t=>w>=al?[B[0]+w*t,(B[1]+B[3])/2]:[(B[0]+B[2])/2,B[1]+al*t]).find(p=>dentro(p,f.g)&&!X.some(o=>dentro(p,o.g))&&!puestas.some(o=>Math.abs(o[0]-p[0])<alto*(w>=al?2.8:1.1)&&Math.abs(o[1]-p[1])<alto*(w>=al?1.1:2.8)));
    if(q){marcado[f.b.key]=1;puestas.push(q);E.push({t:'T',c:'MARCAS',x:q[0],y:q[1],h:alto,s:f.b.i.m,m:1,v:1,r:w>=al?0:90})}
  }
  return E;
}
// corte con un plano: lo que se vería al partir el trabajo por ahí
const ARI=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
function corte(D,eje,val,pr){
  const out=[];
  for(const c of D.C){
    const v=pxVert(c),Q=[];for(const [i,j] of ARI){const a=v[i],b=v[j],u=a[eje]-val,w=b[eje]-val;if(u*w<0){const t=u/(u-w);Q.push(a.map((x,k)=>x+(b[k]-x)*t))}}
    if(Q.length<3)continue;const g=contorno(Q.map(pr).map(q=>[q[0],q[1]]));if(g.length<3)continue;
    const K=cajaG(g),w=K[2]-K[0],h=K[3]-K[1];out.push({c,g,hueco:c.i.tubo&&c.i.eje===eje&&Math.min(w,h)>8?rect(K[0]+1.5,K[1]+1.5,w-3,h-3):null});
  }
  return out;
}
const bloqueCorte=(D,f,g=f.g,h=f.hueco)=>({t:'I',n:f.c.i.m,c:f.c.i.c,E:[...lineas(g,f.c.i.c),...(h&&h.length>2?lineas(h,f.c.i.c):[])],A:datos(f.c,D.it)});

/* ---------- Corte de las barras ---------- */
// el mismo acomodo con que se cobra la caseta (barrasPara), pero guardando qué corte va en cada barra
function acomodar(C,L,k,medias){
  const pone=o=>{const B=[];for(const c of o){let i=0;while(i<B.length&&B[i].u+c.l>L)i++;(B[i] ||= {u:0,c:[]}).c.push(c);B[i].u+=c.l+k}
    let n=0;for(const b of B)n+=medias&&b.u<=L/2+k?.5:b.u>L+k?b.u/L:1;return {B,n:Math.ceil(n*2)/2}};
  const O=[...C].sort((a,b)=>b.l-a.l),min=Math.ceil(C.reduce((s,c)=>s+c.l,0)/L*2)/2;let m=pone(O),x=7;
  for(let t=0;t<150&&m.n>min;t++){const o=[...O];for(let i=o.length-1;i>0;i--){x=x*1103515245+12345&0x7fffffff;const j=x%(i+1);[o[i],o[j]]=[o[j],o[i]]}const r=pone(o);if(r.n<m.n)m=r}
  return m;
}

/* ---------- Plano ---------- */
function plano(it){
  const D=despiece(it),W=+it.ancho||0,H=+it.alto||0,F=pxEs3d(it)?+it.fondo||0:0,caida=+it.cas?.caida||0,E=[],C=new Map(),COL=[7,1,3,5,6,2,4,30,140,200],h=Math.max(22,Math.min(50,Math.round(Math.max(W,H,F)/45))),k=h*.4;let nc=0;
  for(const i of D.L)if(!C.has(i.c))C.set(i.c,COL[nc++%COL.length]);
  for(const [n,c] of [['COTAS',8],['TEXTO',7],['MARCAS',4],['DETALLES',1],['ANCLAJES',1],['DATOS',8]])C.set(n,c);
  const T=(x,y,s,o={})=>E.push({t:'T',c:'TEXTO',x,y,h,s,...o}),lin=(a,b,c='COTAS')=>E.push({t:'L',c,a,b});
  const mover=(L,x,y)=>L.map(e=>e.t==='I'?{...e,E:mover(e.E,x,y)}:e.t==='L'?{...e,a:[e.a[0]+x,e.a[1]+y],b:[e.b[0]+x,e.b[1]+y]}:{...e,x:e.x+x,y:e.y+y});
  const cotaH=(a,b,y,ref,s)=>{lin([a,y],[b,y]);for(const x of [a,b]){lin([x,ref],[x,y-k]);lin([x-k,y-k],[x+k,y+k])}E.push({t:'T',c:'COTAS',x:(a+b)/2,y:y+k,h:Math.min(h,(b-a)/4.5),s:s||mm(b-a),m:1})};
  const cotaV=(a,b,x,ref)=>{lin([x,a],[x,b]);for(const y of [a,b]){lin([ref,y],[x+(x<ref?-k:k),y]);lin([x-k,y-k],[x+k,y+k])}E.push({t:'T',c:'COTAS',x:x-k,y:(a+b)/2,h:Math.min(h,(b-a)/4.5),s:mm(b-a),m:1,r:90})};
  const titulo=(x,y,s)=>{T(x,y,s,{h:h*1.7});lin([x,y-h*.8],[x+s.length*h*1.75,y-h*.8],'TEXTO')};

  // 1. vistas
  const sep=h*9,FR=q=>[q[0],q[1],q[2]],LA=q=>[-q[2],q[1],q[0]],PL=q=>[q[0],-q[2],q[1]],sitio={};let fin=0,piso=0,tope=0;
  const va=(id,nom,L,w,al,x,y,techo,baja=0)=>{
    const M=mover(L,x,y),B=caja(M),yc=Math.min(y,B[1])-h*(3+baja),xi=Math.min(x,B[0]);E.push(...M);
    cotaH(x,x+w,yc,yc+h*2.3);cotaV(y,y+al,xi-h*3,xi-h*.5);const alto=techo&&B[3]-y-al>5;if(alto)cotaV(y,B[3],B[2]+h*3.5,B[2]+h*.5);
    T(x+w/2,yc-h*2.8,nom,{m:1,h:h*1.3});sitio[id]={x,y};const x1=B[2]+(alto?h*5:h);
    fin=Math.max(fin,x1);piso=Math.min(piso,yc-h*4);tope=Math.max(tope,B[3]);return x1+sep};
  let x=va('fr','VISTA DE FRENTE',vista(D,FR),W,H,0,0,1);
  const vy=Math.round(H*.5)+7,planta=F?corte(D,1,vy,PL):[],ladoC=F?corte(D,0,19,LA):[];
  if(F){
    x=va('la','VISTA DE LADO',vista(D,LA),F,H,x,0,1);va('at','VISTA DE ATRÁS',vista(D,q=>[W-q[0],q[1],-q[2]]),W,H,x,0,1);
    // corte en planta, con los anclajes y la cadena de medidas
    const y2=piso-F-h*8,PC=planta.map(f=>bloqueCorte(D,f));
    for(const a of D.anc){const q=PL([a.x,0,a.z]),e=a.c.i.eje;
      PC.push({t:'I',n:'ANCLAJE',c:'ANCLAJES',E:[{t:'C',c:'ANCLAJES',x:q[0],y:q[1],r:13},{t:'L',c:'ANCLAJES',a:[q[0]-20,q[1]],b:[q[0]+20,q[1]]},{t:'L',c:'ANCLAJES',a:[q[0],q[1]-20],b:[q[0],q[1]+20]}],A:[['MARCA',a.m],['PIEZA',D.nomM('anclaje')],['UNION_1',`Fija al piso la pieza ${a.c.i.m} ${a.c.i.cod} ${a.c.i.nom}`],['UBICACION',`A ${mm(a.s)} mm de la punta ${PUNTA[e][0]}`],['NOTA','Ubicación propuesta: confirmar en obra']]},
        {t:'T',c:'ANCLAJES',x:q[0]+(e===2?(a.x<W/2?70:-70):0),y:q[1]+(e===0?(a.z<-F/2?-70:45):-10),h:24,s:a.m,m:1})}
    x=va('pl',`CORTE EN PLANTA A ${mm(vy)} mm DEL PISO`,PC,W,F,0,y2,0,1.6);
    const G=planta.filter(f=>!esPer(f.c)&&!esJam(f.c)&&!f.c.i.lam).map(f=>cajaG(f.g));
    const cadena=S=>{const R=[];for(const g of S.sort((a,b)=>a[0]-b[0])){const u=R[R.length-1];if(u&&g[0]-u[1]<15)u[1]=Math.max(u[1],g[1]);else R.push([...g])}return R.slice(1).map((g,i)=>[R[i][1],g[0]])};
    for(const [a,b] of cadena(G.filter(b=>b[1]<60).map(b=>[b[0],b[2]])))cotaH(a,b,y2-h*2.2,y2-h*.3);
    for(const [a,b] of cadena(G.filter(b=>b[3]>F-60).map(b=>[b[0],b[2]])))cotaH(a,b,y2+F+h*2.2,y2+F+h*.3);
    for(const [a,b] of cadena(G.filter(b=>b[2]>W-60).map(b=>[b[1],b[3]])))cotaV(y2+a,y2+b,W+h*2.6,W+h*.4);
    x=va('es','ESTRUCTURA SIN CUBIERTA',vista(D,PL,c=>c.key==='cas-cub'),W,F,x+h*3,y2);
    va('cu','PLANTA DE CUBIERTA',vista(D,PL),W,F,x,y2);
  }
  T(0,tope+h*8.5,it.ubicacion||'Trabajo',{h:h*2.2});T(0,tope+h*6,`Ancho ${mm(W)} x alto ${mm(H)}${F?' x fondo '+mm(F):''} mm. Medidas en milímetros. TEKALUM`);
  T(0,tope+h*4,'Toca cualquier pieza y abre Propiedades (Ctrl+1): salen su marca, medida, corte y con qué pieza se une.',{c:'DETALLES'});

  // 2. detalles ampliados de las uniones
  const yTit=piso-h*5,yD=yTit-h*3,det=[],planos={pl:{f:planta,n:'visto desde arriba'},la:{f:ladoC,n:'visto de lado'}};titulo(0,yTit,'DETALLES DE LAS UNIONES');
  if(it.cas){
    const una=k=>D.C.find(c=>c.key==='cas-'+k),dd=(p,q,r,nom)=>det.push({p,q,r,nom}),mx=c=>(c.x0+c.x1)/2,pf=una('parF'),tp=una('tapa'),pl=una('parL'),an=D.anc.find(a=>a.c.key==='cas-rielA')||D.anc.find(a=>a.c.i.eje===0);
    dd('pl',[22,50],115,'ESQUINA DEL FRENTE');if(pf)dd('pl',[mx(pf)+12,18],85,una('hojaV')?'PARAL Y HOJA DE LA PUERTA':'PARAL DEL FRENTE');if(tp)dd('pl',[mx(tp),16],85,'CIERRE DE LAS PUERTAS');
    if(pl)dd('pl',[19,-(pl.z0+pl.z1)/2],75,'PARAL DEL LADO Y PERSIANAS');dd('pl',[22,F-50],115,'ESQUINA DE ATRÁS');
    dd('la',[50,H-5],125,'TECHO AL FRENTE');dd('la',[F-50,H+caida-5],125,'TECHO ATRÁS');if(an){planos.an={f:corte(D,0,an.x,LA),n:'visto de lado, por el anclaje '+an.m,s:'la'};dd('an',[-an.z,0],85,'ANCLAJE AL PISO')}
  }else{
    if(!F){planos.pl.f=corte(D,1,vy,PL);planos.la.f=corte(D,0,Math.round(W*.5)+7,LA)}
    const visto=new Set();
    for(const p of ['pl','la'])for(const f of planos[p].f){if(f.c.i.lam||visto.has(f.c.key)||det.length>=10)continue;const B=cajaG(f.g),w=Math.max(B[2]-B[0],B[3]-B[1]);if(w>300)continue;visto.add(f.c.key);
      const q=[(B[0]+B[2])/2,(B[1]+B[3])/2];if(!det.some(d=>d.p===p&&Math.hypot(d.q[0]-q[0],d.q[1]-q[1])<30))det.push({p,q,r:Math.max(55,w*.9),nom:f.c.i.nom.toUpperCase()})}
  }
  const RD=h*9,anD=h*45,porF=Math.max(2,Math.min(4,Math.floor((fin+h*6)/anD))),altoD=RD*2+h*9;
  det.forEach((d,i)=>{
    const id='D'+(i+1),pl=planos[d.p],s=RD/d.r,cx=RD+h+(i%porF)*anD,cy=yD-RD-h*5-Math.floor(i/porF)*altoD,tr=p=>[cx+(p[0]-d.q[0])*s,cy+(p[1]-d.q[1])*s],cir=Array.from({length:64},(_,j)=>[cx+RD*Math.cos(j*Math.PI/32),cy+RD*Math.sin(j*Math.PI/32)]),et=[];
    E.push({t:'C',c:'DETALLES',x:cx,y:cy,r:RD});T(cx-RD,cy+RD+h*2.6,`${id}  ${d.nom}`,{h:h*1.2});T(cx-RD,cy+RD+h,`Corte ${pl.n}. Ampliado ${mm(s).replace('.',',')} veces`,{h:h*.75});
    for(const f of pl.f){
      const g=recortar(f.g.map(tr),cir);if(g.length<3)continue;const b=cajaG(g);if((b[2]-b[0])*(b[3]-b[1])<h*h*.1)continue;
      E.push(bloqueCorte(D,f,g,f.hueco?recortar(f.hueco.map(tr),cir):null));if(!et.some(e=>e.i===f.c.i))et.push({i:f.c.i,q:g.reduce((a,p)=>[a[0]+p[0]/g.length,a[1]+p[1]/g.length],[0,0])});
    }
    if(d.nom==='ANCLAJE AL PISO'){
      const z=tr(d.q),l=RD*.999,w=4*s,t=tr([0,6])[1],b=tr([0,-60])[1];lin([cx-l,z[1]],[cx+l,z[1]],'TEXTO');for(let j=-6;j<6;j++)lin([cx+j*RD/7,z[1]],[cx+j*RD/7-h*.8,z[1]-h*.8],'TEXTO');
      E.push({t:'I',n:'ANCLAJE',c:'ANCLAJES',E:[...lineas(rect(z[0]-w,b,2*w,t-b),'ANCLAJES'),...lineas(rect(z[0]-2*w,t,4*w,5*s),'ANCLAJES')],A:[['PIEZA',D.nomM('anclaje')],['CANTIDAD',fmtQ(D.nAnc)],['NOTA','Dibujo esquemático']]});
      et.push({s:D.nomM('anclaje'),n:fmtQ(D.nAnc)+' en total',q:[z[0],b+h]},{s:'Piso',q:[cx-RD*.6,z[1]]});
    }
    // etiquetas con línea al lado derecho
    et.sort((a,b)=>b.q[1]-a.q[1]);const paso=Math.min(h*3,RD*2.1/Math.max(1,et.length)),q=Math.min(1,paso/(h*2));
    et.forEach((e,j)=>{const ty=cy+((et.length-1)/2-j)*paso,tx=cx+RD+h*2.5;lin(e.q,[tx-h*.5,ty+h*.4],'MARCAS');E.push({t:'C',c:'MARCAS',x:e.q[0],y:e.q[1],r:h*.15});T(tx,ty,e.s||`${e.i.m}  ${e.i.lam?e.i.mat:e.i.cod}`,{h:h*.85*q});const n=e.n||e.i?.nom;if(n)T(tx,ty-h*q,n,{h:h*.6*q})});
    const si=sitio[pl.s||d.p];if(si){const c=[si.x+d.q[0],si.y+d.q[1]],iz=d.q[0]<(d.p==='pl'?W:F)/2;E.push({t:'C',c:'DETALLES',x:c[0],y:c[1],r:d.r});T(c[0]+(iz?d.r*.8:-d.r*.8-h*2.2),c[1]+d.r*.8,id,{c:'DETALLES',h:h*1.1})}
  });

  // 3. listas, a la derecha
  const anF=Math.max(2600,...D.L.filter(i=>!i.lam).map(i=>i.largo))+h*13,nf=Math.max(D.L.length>4?2:1,Math.min(3,Math.round(Math.max(fin,porF*anD)/anF))),c0=Math.max(fin,Math.min(det.length,porF)*anD,nf*anF)+h*8;let yl=tope+h*6;
  const tabla=(tit,cab,filas)=>{if(!filas.length)return 0;titulo(c0,yl,tit);yl-=h*3.2;const w=cab.map((c,i)=>(Math.max(c.length,...filas.map(f=>txt(f[i]).length))+2)*h),X=w.map((_,i)=>c0+w.slice(0,i).reduce((a,b)=>a+b,0));
    for(const f of [...(cab.join('')?[cab]:[]),...filas]){f.forEach((s,i)=>s&&T(X[i],yl,s));yl-=h*(f===cab?2.2:1.9)}yl-=h*3;return w.reduce((a,b)=>a+b,0)};
  const anchos=[
    tabla('LISTA DE PIEZAS',['MARCA','CÓDIGO','PIEZA','LARGO mm','SECCIÓN mm','CORTE','CANT.'],D.L.filter(i=>!i.lam).map(i=>[i.m,i.cod,i.nom,mm(i.largo),`${mm(i.a)} x ${mm(i.b)}`,'90 / 90',fmtQ(i.cant)])),
    tabla('VIDRIOS Y LÁMINAS',['MARCA','PIEZA','MATERIAL','MEDIDA mm','CANT.'],D.L.filter(i=>i.lam).map(i=>[i.m,i.nom,i.mat,medida(i,it),fmtQ(i.cant)])),
    tabla('UNIONES',['PIEZA','SE UNE CON','UNIONES','CÓMO SE FIJA'],D.pares.map(g=>[`${g.a.i.m} ${g.a.i.nom}`,`${g.b.i.m} ${g.b.i.nom}`,String(g.n),g.f?g.f[0].toUpperCase()+g.f.slice(1):'Por definir en el taller'])),
    tabla('HERRAJES Y TORNILLERÍA',['MATERIAL','CANT.','UNIDAD'],(it.mats||[]).filter(m=>!m.quitado&&+m.cant>0).map(m=>[m.nombre||precios.accesorios[m.id]?.nombre||m.id,fmtQ(+m.cant),m.unidad||precios.accesorios[m.id]?.unidad||'und'])),
    tabla('NOTAS',['',''],['Revisar las medidas en obra antes de cortar.','La cantidad de tornillos, remaches y anclajes es la de la cotización. El taller confirma.','Paredes de los tubos, forma de las jambas y persianas, y anclajes: dibujo esquemático.',...(D.anc.length?['La ubicación de los anclajes es una propuesta.']:[])].map((t,i)=>[i+1+'.',t]))];

  // 4. corte de las barras, debajo de las listas
  const LB=+precios.operacion.barra||6000,kd=+precios.operacion.disco||0,G={};for(const i of D.L)if(!i.lam)(G[i.perfil] ||= {i,C:[]}).C.push(...Array.from({length:Math.round(i.cant)},()=>({l:i.largo,i})));
  titulo(c0,yl,`CORTE DE LAS BARRAS DE ${mm(LB)} mm`);yl-=h*3;T(c0,yl,`Cada corte cuenta ${mm(kd)} mm de disco.`,{h:h*.8});yl-=h*3;
  for(const g of Object.values(G)){
    const R=acomodar(g.C,LB,kd,!!it.cas),S=new Map(),n=it.cas?R.n:R.B.length;for(const b of R.B){const s=b.c.map(c=>c.i.m).sort().join(),q=S.get(s);if(q)q.n++;else S.set(s,{b,n:1})}
    T(c0,yl,`${g.i.cod}  ${g.i.mat}:  ${fmtQ(n)} barra${n===1?'':'s'}`,{h:h*1.1});yl-=h*1.4;
    for(const {b,n} of S.values()){
      const hb=h*1.8,media=it.cas&&b.u<=LB/2+kd,tot=media?LB/2:LB;let px=c0;yl-=hb;
      for(const c of [...b.c].sort((u,v)=>v.l-u.l)){E.push({t:'I',n:c.i.m,c:c.i.c,E:lineas(rect(px,yl,c.l,hb),c.i.c),A:datos(D.C.find(z=>z.i===c.i)||{i:c.i,txtU:[]},it)});const s=`${c.i.m} ${mm(c.l)}`;T(px+c.l/2,yl+hb/2,s,{h:Math.min(h*.8,c.l/s.length*.9),m:1,v:1});px+=c.l+kd}
      const so=c0+tot-px;if(so>1){E.push(...lineas(rect(px,yl,so,hb),'COTAS'));if(so>150)T(px+so/2,yl+hb/2,'sobra '+mm(so),{c:'COTAS',h:Math.min(h*.7,so/12),m:1,v:1})}
      T(c0+LB+h,yl+h*.4,`${media?'media barra':'barra'} x ${n}`,{h:h*.8});yl-=h*.6;
    }
    yl-=h*2.4;
  }

  // 5. ficha de corte de cada pieza, debajo de los detalles
  let yf=yD-Math.ceil(det.length/porF)*altoD-h*4;
  titulo(0,yf,'FICHA DE CORTE DE CADA PIEZA');yf-=h*2.4;T(0,yf,'Tamaño real. Las líneas cruzadas muestran dónde se une otra pieza. El lado izquierdo del dibujo es la punta izquierda, de abajo o de atrás.',{h:h*.8});yf-=h*4;
  const parrafo=(x,y,t,al,guion)=>{for(let s=txt(t),p=0;s;p=1){let n=s.length>maxC?s.lastIndexOf(' ',maxC):s.length;if(n<1)n=maxC;T(x+(p&&guion?h*1.5:0),y,(p||!guion?'':'- ')+s.slice(0,n),{h:h*.7});s=s.slice(n).trim();y-=al}return y};
  const Y=Array(nf).fill(yf),maxC=Math.floor((anF-h*4)/(h*.72));
  for(const i of D.L){
    const S=D.C.filter(c=>c.i===i),c=[...S].sort((a,b)=>b.txtU.length-a.txtU.length)[0];if(!c)continue;
    const j=Y.indexOf(Math.max(...Y)),x0=j*anF+h;let yy=Y[j];
    T(x0,yy,`${i.m}  ${i.lam?'':i.cod+'  '}${i.nom}  x ${fmtQ(i.cant)}`,{h:h*1.2});yy-=h*1.7;yy=parrafo(x0,yy,`${i.mat}. Corte: ${corteDe(i,it).toLowerCase()}`,h*1.1)-h*.3;
    if(i.lam){
      const a=i.tri?+it.fondo:i.ancho,al=i.tri?caida:i.alto,s=Math.min(1,(anF-h*20)/a,h*14/al),xa=x0+h*2;yy-=al*s+h*.5;
      E.push({t:'I',n:i.m,c:i.c,E:lineas((i.tri?[[0,0],[a,0],[a,al]]:rect(0,0,a,al)).map(p=>[xa+p[0]*s,yy+p[1]*s]),i.c),A:datos(c,it)});
      cotaH(xa,xa+a*s,yy-h*2,yy-h*.4,mm(a));E.push({t:'T',c:'COTAS',x:xa+a*s+h,y:yy+al*s/2,h,s:mm(al)});if(s<.999)T(xa+a*s+h,yy+al*s/2-h*1.4,`reducido ${mm(1/s).replace('.',',')} veces`,{h:h*.6,c:'COTAS'});
    }else{
      const al=Math.max(i.a,i.b),an=Math.min(i.a,i.b),M=new Map();
      for(const u of c.U)if(u.t.eje!==i.eje){const r=desde(c,u);if(r[1]-r[0]<i.largo*.6){const q=r.map(v=>Math.round(v)).join();if(!M.has(q))M.set(q,{r,m:new Set()});M.get(q).m.add(u.o.i.m)}}
      const K=[...M.values()].sort((a,b)=>a.r[0]-b.r[0]),muchas=K.length>6;yy-=al+(K.length?muchas?h*1.4:h*3.4:h*.6);const R=lineas(rect(x0,yy,i.largo,al),i.c);
      for(const q of K)for(const r of q.r)if(r>1&&r<i.largo-1)R.push({t:'L',c:'MARCAS',a:[x0+r,yy],b:[x0+r,yy+al]});
      for(const a of c.anc||[])R.push({t:'C',c:'ANCLAJES',x:x0+a,y:yy+al/2,r:8});
      E.push({t:'I',n:i.m,c:i.c,E:R,A:datos(c,it)});
      for(const q of muchas?[K[0],K[K.length-1]]:K)T(x0+(q.r[0]+q.r[1])/2+(muchas?0:h*.25),yy+al+h*.3,[...q.m].join('/'),{c:'MARCAS',h:h*.55,...(muchas?{m:1}:{r:90})});
      cotaH(x0,x0+i.largo,yy-h*2,yy-h*.4,mm(i.largo));
      const sx=x0+i.largo+h*2.5;E.push(...lineas(rect(sx,yy,an,al),i.c));if(i.tubo&&an>8)E.push(...lineas(rect(sx+1.5,yy+1.5,an-3,al-3),i.c));T(sx+an+h*.6,yy+al/2-h*.3,`${mm(i.a)} x ${mm(i.b)}`,{c:'COTAS',h:h*.6});
    }
    yy-=h*4;T(x0,yy,'SE UNE CON:',{h:h*.7,c:'MARCAS'});yy-=h*1.2;
    for(const t of c.txtU.length?c.txtU:['Sin contacto con otras piezas en el dibujo'])yy=parrafo(x0,yy,t,h*1.1,1);
    if(S.some(z=>z.txtU.some(t=>!c.txtU.includes(t)))){T(x0,yy,`Es una de las ${fmtQ(i.cant)}: las demás cambian de lado. Toca cada una en las vistas.`,{h:h*.6,c:'COTAS'});yy-=h*1.1}
    Y[j]=yy-h*3.5;
  }
  return armar(E,C,[-h*8,Math.min(yl,...Y),c0+Math.max(...anchos,LB+h*14),tope+h*12]);
}
function modelo(it){
  const D=despiece(it),C=new Map(),COL=[7,1,3,5,6,2,4,30,140,200],E=[],m=q=>[q[0],-q[2],q[1]];let n=0,B=[1/0,1/0,-1/0,-1/0];for(const i of D.L)if(!C.has(i.c))C.set(i.c,COL[n++%COL.length]);C.set('DATOS',8);
  for(const b of D.C){const v=pxVert(b).map(m);for(const q of v)B=[Math.min(B[0],q[0]),Math.min(B[1],q[1]),Math.max(B[2],q[0]),Math.max(B[3],q[1])];
    E.push({t:'I',n:b.i.m,c:b.i.c,A:datos(b,it),E:[[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]].map(f=>({t:'F',c:b.i.c,v:f.map(i=>v[i])}))})}
  return armar(E,C,E.length?B:[0,0,0,0]);
}
function bajar(it,tipo){
  const s=tipo==='3d'?modelo(it):plano(it),a=document.createElement('a'),u=URL.createObjectURL(new Blob([Uint8Array.from(s,c=>c.charCodeAt(0)&255)],{type:'application/dxf'}));
  a.href=u;a.download=`${slug(it.ubicacion||'trabajo')||'trabajo'}-${tipo==='3d'?'modelo-3d':'despiece'}.dxf`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('Dibujo descargado: '+a.download);
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-dxf]');if(!b||!px)return;if(!pxCajas(px).length){toast('Este trabajo todavía no tiene piezas para dibujar');return}try{bajar(px,b.dataset.dxf)}catch(err){console.error(err);toast('No se pudo armar el dibujo')}});
// lo mismo al tocar una pieza en la vista 3D del sistema
function panel(it,key){
  try{const D=despiece(it),c=D.C.filter(c=>c.key===key).sort((a,b)=>b.txtU.length-a.txtU.length)[0];if(!c)return '';
    return `<div id="pe-union" style="margin-top:10px;font-size:13px"><b>${c.i.m}</b> · Corte: ${esc(corteDe(c.i,it).toLowerCase())}${c.txtU.length?`<br><b>Se une con</b><ul style="margin:4px 0 0;padding-left:18px">${c.txtU.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}</div>`}
  catch(e){console.error(e);return ''}
}
window.DXF={plano,modelo,despiece,acomodar,panel,botones:()=>`<span style="flex:1"></span><button type="button" class="btn small" data-dxf="plano" title="Vistas, detalles de las uniones, ficha de corte de cada pieza y corte de las barras. Abre en AutoCAD, LibreCAD y otros.">${ico('bajar')}Despiece DXF</button><button type="button" class="btn small" data-dxf="3d" title="El modelo en tres dimensiones; cada pieza trae sus datos. Abre en AutoCAD, FreeCAD y otros.">${ico('bajar')}Modelo 3D DXF</button>`};
})();
