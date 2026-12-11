/* Guía de materiales (área "Aprender" del sistema de gestión): se elige un tubo, perfil, vidrio o herraje y se ve
   qué es, para qué sirve, en qué se usa, dónde va y con qué piezas trabaja.
   Origen de cada explicación:
   - "taller": lo dijo Cristian o salió de una obra hecha (mesanine).
   - "general": explicación general del oficio o por la forma y medida de la pieza; falta que el taller la confirme.
   Lo que el taller escriba se guarda en la colección "guia" y se muestra de primero. Aquí no se inventan precios ni resistencias. */
(function(){
'use strict';
const TUBOS3=['ALN1101','ALN1102','P1103'];
// ---------- explicaciones escritas a mano ----------
// q = qué es · s = para qué sirve · u = en qué se usa · o = ojo con esto · d = [dibujo, partes resaltadas] · f = origen
const G={
ALN1101:{f:'taller',q:'Tubo cuadrado de 1½ × 1½ pulgadas con una aleta (adaptador) en UN lado.',s:'Es el tubo del borde. El lado con aleta recibe el vidrio y el pisavidrio; el lado liso queda hacia la pared o hacia afuera.',
  u:['Hoja de puertas batientes','Marco de divisiones de oficina','Borde de ventanas fijas hechas a medida'],
  o:['Va donde hay vidrio de un solo lado. Si hay vidrio a los dos lados, el que sirve es el T1103.','Antes de cortar, revisa hacia dónde queda la aleta: si se corta al revés, la pieza no sirve.'],d:['puerta',['hoja']],dib:1},
ALN1102:{f:'taller',q:'Tubo rectangular de 3 × 1½ pulgadas con una aleta (adaptador) en UN lado.',s:'Es el tubo ancho y más firme de esta familia. Da cuerpo donde la puerta recibe más fuerza o donde va la chapa.',
  u:['Travesaño de la puerta donde va la chapa','Hoja de puertas corredizas de división','Marco y bastidor de puertas y portones de aluminio'],
  o:['Tiene aleta de un solo lado. Para poner vidrio también del otro lado se le agrega el adaptador 175.','Es el más caro de los tres: úsalo donde de verdad se necesita la fuerza.'],d:['puerta',['trav']],dib:1},
P1103:{f:'taller',q:'Tubo cuadrado de 1½ × 1½ pulgadas con aleta (adaptador) en los DOS lados.',s:'Es el tubo del medio. Separa dos vidrios, porque puede recibir vidrio y pisavidrio a cada lado.',
  u:['Parales de divisiones de oficina','Divisores entre dos vidrios, parados o acostados','Hoja de puertas cuando lleva vidrio a ambos lados'],
  o:['No lo uses en el borde contra la pared: sobraría una aleta y quedaría a la vista.'],d:['division',['paral']],dib:1},
ALN635:{f:'taller',q:'Pisavidrio curvo de 29,4 × 18 mm.',s:'Es la tapita que aprieta el vidrio contra la aleta del tubo para que no se salga.',
  u:['Alrededor de todos los vidrios de puertas y divisiones hechas con T1101, T1102 y T1103','Ventanas fijas'],
  o:['Se cuenta todo el contorno de cada vidrio: dos lados a lo ancho y dos a lo alto.','Se pone de último, con el vidrio ya en su sitio.'],d:['puerta',['pisa']]},
ALN177:{f:'general',q:'Pisavidrio recto de la línea 3831 (29,4 × 18 mm).',s:'Sujeta el vidrio en la ventana. Hace lo mismo que el 635, pero con acabado recto.',u:['Ventanas fijas y proyectantes de la línea 3831'],o:['Confirma el grosor del vidrio: hay pisavidrios distintos para vidrio de 10 mm y para vidrio doble.'],d:['fija',['pisa']]},
U089:{f:'taller',q:'Canal con aleta de 50 × 25 mm.',s:'Es el marco que se asegura a la pared y sostiene la puerta.',u:['Marco de puertas batientes: dos lados y arriba'],o:['En las puertas batientes el marco no lleva pieza abajo.','Se fija al muro con chazo y tornillo: revisa que quede a plomo antes de apretar.'],d:['puerta',['marco']]},
AD175:{f:'taller',q:'Adaptador 175.',s:'Le agrega a un tubo la aleta que le falta, para poder poner vidrio también de ese lado.',u:['Al otro lado del T1102, donde va la chapa','Uniones en L de las divisiones: dos por cada esquina','Junto al tubo T101 en los remates'],o:['Es barato y fácil de olvidar: revísalo en cada esquina y en cada chapa.'],d:['division',['esquina']]},
ENCF06:{f:'general',q:'Enchape plano F06, de 84,5 mm de ancho.',s:'Son tablillas de aluminio que se ponen una al lado de la otra para forrar la parte cerrada de una puerta o un portón.',u:['Parte de abajo de puertas con enchape','Portones en aluminio'],o:['En la lista de Distribuidora de Vidrios sale como CIA-CH006L.','Cuenta cuántas tablillas caben en el espacio: cada una cubre unos 8 cm.'],d:['puerta',['hoja']]},
AD840:{f:'general',q:'Adaptador de la línea monumental 7038.',s:'Pieza de unión para la puerta corrediza grande de la línea 7038.',u:['Puertas corredizas monumentales 7038'],o:['No es lo mismo que el adaptador 175: no los cambies entre sí.','En la obra del mesanine no se usó.']},
S391:{f:'taller',q:'Riel de clóset de 42,7 × 36 mm.',s:'Es la guía por donde corre la hoja. Los rodachines ruedan dentro de este riel.',u:['Puertas corredizas de divisiones de oficina','Puertas de clóset'],o:['Debe quedar bien nivelado. Si queda caído, la puerta se rueda sola.'],d:['division',['riel']]},
T244:{f:'taller',q:'Tubo rectangular liviano de 3 × 1½ pulgadas (76,2 × 38,1 mm).',s:'Va sobre el riel de la puerta corrediza, lo refuerza y lo tapa.',u:['Encima del riel S391 en puertas de división'],o:['Es liviano y no tiene aleta: no reemplaza al T1102.'],d:['division',['tapa']]},
T101:{f:'taller',q:'Tubo rectangular liso de 4 × 1¾ pulgadas (101,6 × 44,4 mm).',s:'Es el tubo de remate: termina una división cuando no llega a una pared.',u:['Remate al final de divisiones de oficina'],o:['Como es liso, se une a la división con un adaptador 175.'],d:['division',['remate']]},
T215:{f:'general',q:'Tubo cuadrado liso de 1½ × 1½ pulgadas.',s:'Tubo sencillo para armar estructura liviana. No recibe vidrio porque no tiene aleta.',u:['Travesaños de portones de aluminio','Correas de marquesinas y cubiertas en aluminio','Refuerzos'],o:['Por fuera mide igual que el T1101 y el T1103. Se distingue porque no tiene aletas.']},
T117:{f:'general',q:'Tubo rectangular liso de 2 × 1 pulgadas.',s:'Da más fuerza que el cuadrado cuando se coloca parado, con el lado de 2 pulgadas hacia arriba.',u:['Vigas de marquesinas y cubiertas pequeñas en aluminio','Marcos livianos'],o:['Acostado aguanta menos que parado.']},
T109:{f:'general',q:'Tubo de 2 × 1 pulgadas con aleta.',s:'La aleta sirve de tope o de apoyo para un vidrio o una lámina.',u:['Vitrinas, muebles y marcos livianos'],o:['Revisa de qué lado queda la aleta antes de cortar.']},
TA077:{f:'general',q:'Tubo de 1 × 1 pulgada con aleta para vitrina.',s:'Arma esqueletos livianos donde la aleta recibe el vidrio.',u:['Vitrinas y exhibidores'],o:['Es delgado: no es para puertas ni para estructura.']},
ALN315:{f:'general',q:'Perfil de persiana de 50 mm.',s:'Se coloca repetido, uno sobre otro, para dejar pasar aire y tapar la vista.',u:['Ventilación de baños, cocinas y cuartos técnicos','Puertas con rejilla'],o:['Calcula cuántas tiras caben en el alto, contando el espacio entre ellas.']},
ubaranda:{f:'general',q:'Perfil en U pesado para el piso.',s:'Agarra el vidrio de la baranda desde abajo, sin necesidad de parales.',u:['Barandas de vidrio'],o:['Todo el esfuerzo llega a esta pieza: el anclaje al piso es lo más importante de la baranda.']},
pasamanos:{f:'general',q:'Tubo de acero inoxidable para apoyar la mano.',s:'Remata la baranda por arriba y reparte la fuerza entre los vidrios o parales.',u:['Barandas y pasamanos'],o:['En exteriores lávalo con agua y jabón; nunca con esponjilla de acero.']},
INOX15:{f:'general',q:'Tubo inoxidable de 1½ pulgadas.',s:'Es el paral que sostiene el pasamanos.',u:['Pasamanos de escaleras y balcones'],o:['Se suelda y se pule con material para inoxidable, para que no se manche de óxido.']},
INOX12:{f:'general',q:'Tubo inoxidable de ½ pulgada.',s:'Son las líneas horizontales que cierran el espacio entre parales.',u:['Pasamanos de escaleras y balcones'],o:['No es para apoyar la mano ni para cargar.']},
GC_C7:{f:'general',q:'Tubo estructural de acero de 7 × 7 cm.',s:'Es la columna: carga el peso de la reja o del portón.',u:['Columnas de rejas de ingreso y portones'],o:['Va fundido en concreto o con una base anclada.','Es acero: lleva anticorrosivo y pintura.']},
TC15A:{f:'general',q:'Tubo cuadrado de acero de 1½ × 1½, calibre 18.',s:'Arma marcos y travesaños que se sueldan.',u:['Marco de rejas','Travesaños de portones en lámina','Correas de cubiertas'],o:['Es acero: lleva anticorrosivo y pintura, y pesa más que el de aluminio.']},
TR21A:{f:'general',q:'Tubo rectangular de acero de 2 × 1, calibre 16.',s:'Más grueso que el de calibre 18. Sirve para bastidores y vigas.',u:['Bastidor de portones y rejas de dos hojas','Vigas de marquesinas y cubiertas','Postes de cerramientos'],o:['El número de calibre va al revés: calibre 16 es más grueso que calibre 18.']},
ANG15:{f:'general',q:'Ángulo de acero de 1½ × 1½ × 1/8.',s:'Se asegura a la pared y de ahí se apoya la estructura.',u:['Arranque a muro de marquesinas y cubiertas'],o:['La fuerza depende del anclaje a la pared.']},
PLT1:{f:'general',q:'Platina de acero de 1 × 1/8.',s:'Tira plana que amarra y separa los barrotes.',u:['Travesaños de rejas y cerramientos'],o:['Sola se dobla fácil: trabaja soldada a los barrotes.']},
VAR12:{f:'general',q:'Varilla lisa de acero de ½ pulgada.',s:'Son los barrotes que dan la seguridad.',u:['Rejas, puertas reja y cerramientos'],o:['La separación entre barrotes define la seguridad: mídela con el cliente antes de cortar.']}
};
// vidrios y rellenos, por clave o por familia
const V=[
[/^inc/,{q:'Vidrio transparente común (recocido).',s:'Cierra el espacio y deja pasar toda la luz.',u:['Ventanas, puertas interiores y divisiones'],o:['Si se rompe, deja puntas que cortan. En puertas de paso, baños o sitios con golpes conviene templado o laminado.','Entre más grande el vidrio, más grueso debe ser.']}],
[/^(gri|bro)/,{q:'Vidrio de color (gris o bronce).',s:'Baja la luz y el brillo del sol, y da algo de privacidad de día.',u:['Ventanas y fachadas con mucho sol'],o:['De noche, con la luz prendida adentro, sí se ve hacia adentro.','Revisa que todas las láminas sean del mismo tono.']}],
[/^lam/,{q:'Vidrio laminado: dos vidrios pegados con una película en el medio.',s:'Si se rompe, los pedazos quedan pegados a la película y no caen.',u:['Barandas, techos, fachadas y puertas','Frentes donde se quiere menos ruido'],o:['3+3 quiere decir dos vidrios de 3 mm. Sí se puede cortar en el taller.']}],
[/^tem/,{q:'Vidrio templado de seguridad.',s:'Aguanta mucho más que el común y, si se rompe, queda en pedacitos sin filo.',u:['Divisiones de baño, puertas de vidrio, barandas','Fachadas de primer piso'],o:['NO se puede cortar ni perforar después de templado: se pide con la medida final y los huecos hechos.','Cuida las esquinas: un golpe ahí lo revienta.']}],
[/^esp/,{q:'Espejo de 4 mm.',s:'Refleja y hace ver más grande el espacio.',u:['Baños, clósets y salas'],o:['Pégalo con silicona neutra: la ácida le daña el respaldo.']}],
[/^acr/,{q:'Lámina de acrílico transparente.',s:'Reemplaza al vidrio cuando se quiere menos peso.',u:['Avisos, exhibidores y protecciones'],o:['Se raya fácil: límpialo con paño suave, sin thinner ni alcohol.']}],
[/^pcc/,{q:'Policarbonato compacto (macizo).',s:'Parece vidrio, pero pesa menos y aguanta golpes muy fuertes.',u:['Marquesinas, protecciones y cubiertas'],o:['La cara con filtro de sol va hacia afuera.','Déjale espacio: se estira con el calor.']}],
[/^(pca|pcOnd)/,{q:'Policarbonato liviano para techo (con celdas o en teja ondulada).',s:'Deja pasar la luz y pesa muy poco.',u:['Marquesinas y cubiertas de patios'],o:['En el alveolar, los canales van en el sentido en que baja el agua y las puntas se tapan con cinta.','La cara con filtro de sol va hacia arriba.']}],
[/^teja/,{q:'Material para cubrir techos.',s:'Protege del agua y del sol.',u:['Cubiertas y marquesinas'],o:['Cada teja pide su pendiente y su distancia entre correas: revisa la ficha del fabricante.']}],
[/^pal/,{q:'Lámina lisa de aluminio.',s:'Tapa el espacio sin dejar ver, en lugar de vidrio.',u:['Puertas de aluminio','Parte baja de puertas y divisiones'],o:['Se abolla con golpes: en paños grandes necesita un refuerzo detrás.']}],
[/^lac/,{q:'Lama acanalada de aluminio.',s:'Se colocan una al lado de la otra para forrar.',u:['Portones entamborados y puertas'],o:['Todas deben quedar en el mismo sentido.']}],
[/^lcr/,{q:'Lámina de acero cold rolled, calibre 20.',s:'Forra el portón por fuera.',u:['Portones en lámina'],o:['Es acero: lleva anticorrosivo y pintura.','Al soldarla se tuerce con el calor: ve por puntos.']}],
[/^v6med/,{q:'Vidrio de 6 mm que llega cortado a la medida.',s:'Se instala sin cortarlo en el taller.',u:['Divisiones de oficina'],o:['Mide dos veces antes de pedirlo: si llega mal, no se arregla.']}]];
const H={
rodachin:['Rueda de las ventanas corredizas.','Hace que la hoja corra sobre el riel.','Van dos por hoja.'],rodapuerta:['Rueda reforzada para puertas corredizas.','Carga el peso de la puerta, que es mayor que el de una ventana.','Van dos por hoja. No pongas rodachín de ventana en una puerta.'],rodP814:['Rodachín de nylon Parín P814.','Rueda para hojas corredizas.','El nylon hace menos ruido que el metal.'],
cierre:['Cierre embutido.','Asegura la ventana corrediza por dentro.','Va metido en el perfil: perfora con la hoja fuera del marco.'],cerradura:['Cerradura con llave.','Asegura la puerta.','En las puertas, la chapa la pone el cliente. Las rejas y los portones sí la llevan incluida.'],
bisagra:['Bisagra omega de 4 pulgadas.','Une la puerta al marco y la deja girar.','Van 3 por puerta, o 4 si es muy grande o pesada.'],bisagraPorton:['Bisagra pesada.','Sostiene las hojas de un portón.','Va soldada: revisa el plomo antes de soldar del todo.'],brazo:['Par de brazos para ventana proyectante.','Dejan abrir la ventana hacia afuera y la sostienen abierta.','El largo del brazo depende del peso y del alto de la hoja.'],
manija:['Manija o jaladera.','Para abrir y cerrar con la mano.',''],pasador:['Pasador de piso y de arriba.','Deja quieta la hoja que casi no se abre.','Va en puertas de dos hojas.'],kitbano:['Juego de herrajes para vidrio templado.','Sostiene y mueve la puerta de vidrio del baño.','Los huecos del vidrio se piden según este herraje: define el kit antes de pedir el vidrio.'],
anclaje:['Anclaje expansivo metálico.','Se abre dentro del concreto y agarra fuerte.','Es para cargas: barandas, columnas y portones.'],chazo:['Chazo plástico de ¼.','Se mete en la pared para que el tornillo agarre.','Va con broca de ¼. No es para cargas pesadas.'],escuadra:['Escuadra de ensamble.','Une por dentro las esquinas del marco.','Mantiene la esquina a 90 grados.'],
tornInox:['Tornillo inoxidable de 8 × ½.','Arma los perfiles entre sí.','El inoxidable no mancha el aluminio.'],tornHerraje:['Tornillo inoxidable de 10 × ¾.','Asegura bisagras, manijas y brazos.',''],tornGalv:['Tornillo galvanizado de 8 × 3 pulgadas.','Fija el marco a la pared, con chazo.',''],varillaRoscada:['Varilla con rosca.','Amarra o cuelga piezas con tuerca a cada lado.','Se corta a la medida que se necesite.'],remache:['Remache pop.','Une piezas delgadas cuando no se puede poner tuerca por detrás.','Para quitarlo hay que perforarlo.'],autoperforante:['Tornillo autoperforante con arandela.','Perfora y asegura la teja a la estructura en un solo paso.','No lo aprietes de más: si se aplasta el caucho, gotea.'],
felpa:['Felpa.','Cierra la ranura entre la hoja y el marco: evita ruido, polvo y aire.','Va en ventanas y puertas corredizas.'],empaque:['Empaque de caucho.','Ajusta el vidrio y evita que entre agua o vibre.','Déjalo un poco más largo: con el tiempo encoge.'],silicona:['Silicona neutra.','Sella la unión del marco con la pared y del vidrio.','La neutra no daña el aluminio ni los espejos. Aplícala en seco y sin polvo.'],selladorPU:['Sellador de poliuretano.','Sella y pega más fuerte que la silicona en juntas que se mueven.','Se puede pintar, pero cuesta más quitarlo.'],
motorCorredizo:['Motor para portón que corre de lado.','Mueve el portón con una cremallera.','Se escoge por el peso del portón.'],motorBatiente:['Motor de dos brazos.','Abre y cierra un portón de dos hojas.','El portón debe girar suave a mano antes de poner el motor.'],motorBasculante:['Motor para portón levadizo.','Sube y baja el portón.','El portón debe quedar equilibrado primero.'],cremallera:['Riel con dientes.','El motor se agarra de aquí para mover el portón corredizo.','Se calcula a lo largo de todo el portón.'],polea:['Rueda de portón corredizo.','Carga el portón sobre el riel del piso.',''],rielPorton:['Riel de piso.','Guía las ruedas del portón corredizo.','Debe quedar nivelado y limpio.'],guiaPorton:['Guía superior con rodillos.','Mantiene el portón parado para que no se caiga.',''],kitBasculante:['Brazos, guías y resortes.','Hacen que el portón levadizo suba sin esfuerzo.','Los resortes guardan mucha fuerza: cuidado al soltarlos.'],
anticorrosivo:['Pintura base para acero.','Evita el óxido. Va antes de la pintura final.','El acero debe estar limpio y sin grasa.'],esmalte:['Pintura final para metal.','Da el color y protege.','El sistema calcula dos manos.'],thinner:['Disolvente.','Rebaja la pintura y limpia herramientas.','Úsalo con ventilación y lejos de la soldadura.'],masilla:['Masilla poliéster.','Tapa golpes y uniones antes de pintar.',''],desengrasante:['Desengrasante.','Quita la grasa antes de pintar o sellar.',''],
electrodo:['Electrodo E6013.','Suelda acero con equipo de arco.','Guárdalo seco. No sirve para aluminio.'],alambreMig:['Alambre MIG para acero.','Suelda acero en forma continua.','Trabaja con gas. No sirve para aluminio.'],gasMig:['Gas para soldadura MIG.','Protege la soldadura del aire.','El cilindro va parado y amarrado.'],discoCorte:['Disco delgado.','Corta metal con la pulidora.','No lo uses de lado para desbastar: se puede partir.'],discoDesbaste:['Disco grueso.','Rebaja la soldadura.',''],discoFlap:['Disco de lijas.','Empareja y deja listo para pintar.',''],fundicion:['Concreto de la base.','Deja firme la columna en el piso.','Dale tiempo de fraguado antes de colgar el portón.'],flanche:['Remate de lámina contra el muro.','Evita que el agua entre entre la cubierta y la pared.','Va sellado.'],perfilL:['Ángulo de acero en L.','Apoya y une en esquina. Se suelda o se atornilla.','Es acero: lleva anticorrosivo y pintura.'],perfilT:['Perfil de acero en T.','Da apoyo a dos láminas o vidrios en la misma pieza.','Es acero: lleva anticorrosivo y pintura.'],tuboCuad:['Tubo cuadrado de acero de 1½ × 1½, calibre 18.','Arma marcos y travesaños que se sueldan.','Es acero: lleva anticorrosivo y pintura.'],tuboRect:['Tubo rectangular de acero de 2 × 1, calibre 16.','Sirve para bastidores y vigas livianas.','Puesto de canto aguanta más que acostado.'],angulo:['Ángulo de acero de 1½ × 1½ × 1/8.','Se asegura a la pared para apoyar la estructura.','La fuerza depende del anclaje.'],platina:['Platina de acero de 1 × 1/8.','Amarra y separa barrotes, o refuerza uniones.','Sola se dobla fácil.'],coldRolled:['Lámina de acero calibre 20.','Forra portones y puertas metálicas.','Al soldarla se tuerce con el calor: ve por puntos.'],varilla:['Varilla lisa de acero de ½ pulgada.','Se usa como barrote en rejas.','Mide la separación con el cliente antes de cortar.'],
remacheCaja:['Caja de remaches pop.','Une piezas delgadas cuando no se puede poner tuerca por detrás.','Para quitarlo hay que perforarlo.'],discoPulido:['Disco para pulir.','Da el acabado final al metal después de desbastar.','Usa gafas y guarda puesta.'],lija:['Papel de lija.','Empareja y deja la superficie lista para pintar.','Mientras más alto el número, más fina es.'],brocas:['Brocas HSS para metal.','Perforan aluminio y acero.','No sirven para muro: ahí va broca de tungsteno.'],cintaEnm:['Cinta de enmascarar.','Protege los bordes al pintar o al aplicar silicona.','Quítala antes de que seque del todo.'],bandeja:['Bandeja para pintura.','Recibe la pintura y descarga el rodillo.',''],burbuja:['Plástico con burbujas.','Protege vidrios y perfiles en el transporte.',''],stretch:['Película plástica que se estira.','Amarra y protege los perfiles para que no se rayen.',''],cintaEmb:['Cinta de embalaje.','Cierra y asegura los empaques.','No la pegues directo al perfil pintado: puede dejar pegante.'],esquinero:['Cartón y esquineros.','Protegen las puntas del vidrio y de los marcos al moverlos.','Las esquinas del vidrio son lo que más se golpea.'],grasa:['Grasa o lubricante.','Hace que rieles y motores corran suave.','Limpia el riel antes de aplicarla.'],
rosetaInox:['Base redonda de inoxidable.','Asegura y tapa el pie del paral del pasamanos.','']};
// piezas de ventanería, por la palabra de su nombre (de lo más específico a lo general)
const R_=[
[/adaptador/i,'Pieza de unión.','Permite juntar hojas o cambiar la forma del perfil. Cuando dice 4 naves, va donde se encuentran las dos hojas del centro.',null],
[/refuerzo de enganche/i,'Refuerzo del enganche.','Va junto al enganche para que la hoja alta no se doble con el viento.',['corrediza',['enganche']]],
[/extensi[oó]n de sillar/i,'Complemento del sillar.','Alarga la pieza de abajo para cubrir mejor el muro.',['corrediza',['sillar']]],
[/cabezal.*sillar/i,'Pieza horizontal del marco.','Sirve arriba y abajo: es la misma para cabezal y sillar.',['fija',['marcoH']]],
[/alfaj[ií]a/i,'Pieza de abajo con salida de agua.','Además de ser el sillar, bota el agua lluvia hacia afuera.',['corrediza',['sillar']]],
[/sillar/i,'Pieza de abajo del marco.','En las corredizas trae el riel por donde ruedan las hojas y recibe el agua.',['corrediza',['sillar']]],
[/cabezal/i,'Pieza de arriba del marco.','Guía las hojas por arriba para que no se salgan.',['corrediza',['cabezal']]],
[/jamba/i,'Pieza de los lados del marco.','Se fija a la pared; contra ella cierra la hoja.',['corrediza',['jamba']]],
[/traslape/i,'Pieza parada de la hoja corrediza, en el encuentro.','Es donde una hoja se monta sobre la otra en el centro.',['corrediza',['traslape']]],
[/enganche/i,'Pieza parada de la hoja corrediza, en el lado.','Es el costado de la hoja que cierra contra la jamba.',['corrediza',['enganche']]],
[/horizontal|horiz/i,'Pieza acostada de la hoja.','Agarra el vidrio por arriba y por abajo. La de abajo lleva los rodachines.',['corrediza',['horiz']]],
[/pisavidrio|junquillo/i,'Pisavidrio.','Tapita que aprieta el vidrio para que no se salga.',['fija',['pisa']]],
[/divisor/i,'Divisor.','Parte la ventana en dos espacios y recibe vidrio a cada lado.',['fija',['divisor']]],
[/nave|hoja|marco ventana/i,'Nave: la hoja que se abre.','Forma el cuadro que se mueve y lleva el vidrio.',['fija',['hoja']]],
[/pisador/i,'Pisador.','Aprieta o remata la unión entre perfiles.',null],
[/tablero/i,'Perfil para puerta tablero.','Cierra la parte de la puerta que no lleva vidrio.',null],
[/tapa/i,'Tapa.','Cubre los tornillos y las uniones para que no se vean.',null],[/tope/i,'Tope.','Detiene la puerta o el vidrio en su sitio.',null],[/ancla/i,'Ancla.','Une la estructura de la fachada al edificio.',null],
[/carrilera/i,'Carrilera de baño.','Riel por donde corre la puerta de la división.',null],[/\bU de ba/i,'Canal en U de baño.','Recibe el borde del vidrio contra la pared o el piso.',null],
[/vertical/i,'Pieza parada de la estructura.','Carga el vidrio y lleva la fuerza al piso.',null],[/marco/i,'Marco.','Contorno fijo que va contra la pared.',['fija',['marcoH','marcoV']]]];
// líneas de ventanería, para decir en qué trabajo se usa
const LINEA=[[/5020/,'Ventana corrediza 5020: ventanas medianas de casas y apartamentos.'],[/744/,'Corrediza 744: la comercial, la más usada en ventanas corredizas.'],[/8025/,'Corrediza 8025: ventanas y puertas grandes o pesadas.'],[/7038/,'Línea 7038 monumental: puertas corredizas muy grandes.'],[/3831/,'Línea 3831: ventanas fijas y proyectantes (las que abren hacia afuera).'],[/7638/,'Vitrina comercial 7638: frentes de locales.'],[/Ba[ñn]o/i,'Divisiones de baño.'],[/Fachada/i,'Fachada flotante: vidrio por fuera de los edificios.']];

// ---------- armado de la ficha ----------
const sinCod=(n,c)=>String(n||'').replace(/ · [A-Z0-9/-]+$/,'').trim()||c;
const esTubo=p=>/tub(ular|o)|entamborado/i.test(p.nombre||'');
// miniatura: los tres tubos con su aleta y los canales en U; el resto usa el esquema del sistema, si se conoce su medida
function mini(id){
  const s=seccionDe(id),sv=d=>`<svg width="56" height="34" viewBox="0 0 56 34" aria-hidden="true"><path d="${d}" fill="none" stroke="var(--fg)" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  if(id==='ALN1101')return sv('M15 6h22v22H15ZM37 8h10');if(id==='ALN1102')return sv('M4 6h38v22H4ZM42 8h10');if(id==='P1103')return sv('M17 6h22v22H17ZM39 8h10M17 8H7');
  if(id==='U089')return sv('M12 28V8h32v20M44 28h8');
  if(!s)return '<svg width="56" height="34" aria-hidden="true"></svg>';
  if(s[0]==='canal'&&/canal|marco en u|perfil u/i.test(precios.perfiles[id]?.nombre||''))return sv('M12 28V8h32v20');
  return seccionSVG(id);
}
function generico(id,p){
  const sec=seccionDe(id),n=p.nombre||id,a=sec?Math.max(+sec[1],+sec[2]):0,b=sec?Math.min(+sec[1],+sec[2]):0,acero=!!p.acero,inox=/inox/i.test(n);
  if(esTubo(p)){
    const aleta=/aleta/i.test(n),doble=/doble aleta/i.test(n),puerta=/para puerta/i.test(n),cuad=/cuadrad/i.test(n)||(a&&a===b),red=/redondo/i.test(n),ent=/entambor/i.test(n);
    const tam=!a?'':a<=20?'Es un tubo pequeño: sirve para rejillas, adornos y remates. No es para cargar.':a<=32?'Es un tubo liviano: sirve para marcos pequeños, rejillas, muebles y exhibidores.':a<=52?'Es un tubo mediano: sirve para marcos, travesaños y refuerzos.':a<=80?'Es un tubo grande: sirve para bastidores, parales y piezas que reciben más fuerza.':'Es un tubo muy grande: sirve para columnas, remates y luces largas.';
    return {f:'general',q:`Tubo ${puerta?'para puerta':red?'redondo':cuad?'cuadrado':'rectangular'}${inox?' de acero inoxidable':acero?' de acero':' de aluminio'}${doble?' con aleta en dos lados':aleta?' con aleta':''}.`,
      s:(doble?'Las aletas de los dos lados reciben vidrio o lámina a cada lado. ':aleta?'La aleta sirve de apoyo o tope para un vidrio o una lámina. ':puerta?'Forma la hoja de la puerta. ':'')+tam,
      u:acero&&!inox?['Rejas, portones, cubiertas y estructura soldada']:aleta||ent?['Vitrinas, muebles, marcos y divisiones livianas']:puerta?['Puertas de aluminio']:['Marcos, travesaños, refuerzos y estructura liviana'],
      o:[!red&&!cuad&&a?'Puesto de canto, con el lado ancho parado, aguanta más que acostado.':'',/espesor/i.test(n)?'Entre dos tubos de la misma medida, el de mayor espesor de pared aguanta más y también cuesta más.':'',acero&&!inox?'Es acero: lleva anticorrosivo y pintura.':'',!acero&&!aleta?'No tiene aleta: para poner vidrio necesita un pisavidrio por cada cara o un adaptador.':''].filter(Boolean)};
  }
  if(/[áa]ngulo/i.test(n))return {f:'general',q:`Ángulo en L${acero?' de acero':' de aluminio'}.`,s:'Une dos caras en esquina, refuerza o sirve de apoyo.',u:[acero?'Estructura soldada, marcos y apoyos a muro':'Remates, uniones a 90 grados y apoyos livianos'],o:[acero?'Es acero: lleva anticorrosivo y pintura.':'']};
  if(/canal|marco en u|perfil u/i.test(n))return {f:'general',q:'Perfil en forma de U.',s:/aleta/i.test(n)?'Se asegura a la pared y la aleta sirve de tope a la puerta o al vidrio.':'Recibe el borde de un vidrio, de una lámina o de un panel.',u:['Marcos contra la pared','Borde de vidrios y paneles'],o:['La medida de adentro debe dejar entrar el material con su empaque.']};
  if(/platina/i.test(n))return {f:'general',q:`Platina: tira plana${acero?' de acero':' de aluminio'}.`,s:'Refuerza, une o remata.',u:['Uniones, refuerzos y adornos'],o:['Sola se dobla fácil.']};
  if(/varilla/i.test(n))return {f:'general',q:'Varilla maciza de acero.',s:'Se usa como barrote.',u:['Rejas y cerramientos'],o:['Es acero: lleva anticorrosivo y pintura.']};
  if(/perfil t\b/i.test(n))return {f:'general',q:'Perfil en forma de T.',s:'Tapa la junta entre dos láminas o vidrios.',u:['Uniones de paneles y remates'],o:[]};
  if(/perfil c\b/i.test(n))return {f:'general',q:'Perfil en C de acero.',s:'Es la correa donde se apoyan las tejas.',u:['Cubiertas'],o:['Se coloca parado, no acostado.']};
  const linea=LINEA.find(l=>l[0].test(p.sistema||'')||l[0].test(n));
  for(const [re,q,s,d] of R_)if(re.test(n))return {f:'general',q,s,u:linea?[linea[1]]:[],o:['Las piezas de una línea no siempre sirven en otra: usa las del mismo sistema.'],d};
  return {f:'general',q:sinCod(n,id)+'.',s:'Todavía no hay una explicación de esta pieza.',u:linea?[linea[1]]:[],o:[],vacia:true};
}
const FAM=[['puerta','Tubos T1101, T1102 y T1103'],['tubos','Tubos'],['angulos','Ángulos, canales y platinas'],['ventana','Perfiles de ventanería'],['vidrios','Vidrios y láminas'],['herrajes','Herrajes e insumos']];
let C=null,Cn='';
function catalogo(){
  const firma=[Object.keys(precios.perfiles).length,Object.keys(precios.vidrios).length,Object.keys(precios.accesorios).length].join();if(C&&Cn===firma)return C;
  const L=[];
  for(const [id,p] of Object.entries(precios.perfiles)){
    const n=p.nombre||id,hermano=TUBOS3.includes(id)||['ALN635','U089','AD175','S391','T244','T101'].includes(id);
    L.push({k:'p.'+id,id,g:'perfiles',cod:/^G[ACI]_|^(ubaranda|pasamanos)$/.test(id)?'':codigoDe(id),n:sinCod(n,id),fam:hermano?'puerta':esTubo(p)?'tubos':/[áa]ngulo|canal|platina|varilla|marco en u|perfil [utc]\b/i.test(n)?'angulos':'ventana',sis:p.sistema||''});
  }
  for(const [id,v] of Object.entries(precios.vidrios))if(id!=='ninguno')L.push({k:'v.'+id,id,g:'vidrios',cod:'',n:v.nombre||id,fam:'vidrios',sis:''});
  for(const [id,a] of Object.entries(precios.accesorios))L.push({k:'a.'+id,id,g:'accesorios',cod:'',n:a.nombre||id,fam:'herrajes',sis:''});
  const pri=['ALN1101','ALN1102','P1103','ALN635','U089','AD175','S391','T244','T101'],o=x=>{const i=pri.indexOf(x.id);return i<0?99:i};
  L.sort((a,b)=>FAM.findIndex(f=>f[0]===a.fam)-FAM.findIndex(f=>f[0]===b.fam)||o(a)-o(b)||(G[b.id]?1:0)-(G[a.id]?1:0));
  C=L;Cn=firma;return L;
}
function ficha(x){
  if(x.g==='perfiles')return G[x.id]||generico(x.id,precios.perfiles[x.id]||{});
  if(x.g==='vidrios'){const m=V.find(v=>v[0].test(x.id));return m?{f:'general',...m[1]}:{f:'general',q:x.n+'.',s:'Todavía no hay una explicación de este material.',u:[],o:[],vacia:true}}
  const h=H[x.id];return h?{f:'general',q:h[0],s:h[1],u:[],o:h[2]?[h[2]]:[]}:{f:'general',q:x.n+'.',s:'Todavía no hay una explicación de este material.',u:[],o:[],vacia:true};
}
// dónde lo usa el cotizador: sistema y pieza, tomado de los mismos datos con que se cotiza
function usos(id){
  const out=[],junto=new Map();
  for(const [sk,s] of Object.entries(SISTEMAS)){const R=s.refs||{},roles=Object.keys(R).filter(r=>R[r]===id);if(!roles.length)continue;
    const prods=Object.entries(PRODUCTOS).filter(([k,p])=>k!=='px'&&(p.sistemas||[]).includes(sk)).map(([,p])=>p.nombre);if(!prods.length)continue;
    out.push({prods,roles:roles.map(r=>ROL_PERFIL[r]||r),sis:s.nombre});
    for(const c of Object.values(R))if(c!==id&&precios.perfiles[c])junto.set(c,(junto.get(c)||0)+1)}
  return {out,junto:[...junto].sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,8)};
}
// ---------- dibujos ----------
// corte del tubo con su aleta, el vidrio y el pisavidrio (esquema para entender, no plano)
function corte3(id){
  const ancho=id==='ALN1102'?92:46,x=110-ancho/2,y=40,doble=id==='P1103',c='stroke="var(--fg)" stroke-width="2.4" fill="none" stroke-linejoin="round"';
  const lado=(X,s)=>`<path d="M${X} ${y+8}h${s*20}" ${c}/><rect x="${s>0?X+6:X-64}" y="${y+11}" width="58" height="7" fill="var(--glass)" stroke="var(--glass-line)"/><path d="M${X} ${y+36}h${s*12}l${s*6} -8v-8h${s*-6}" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linejoin="round"/>`;
  const t=(X,Y,tx,an='middle')=>`<text x="${X}" y="${Y}" text-anchor="${an}" font-size="10.5" fill="var(--muted)">${tx}</text>`;
  return `<svg viewBox="0 0 220 128" class="gm-svg" role="img" aria-label="Corte de ${codigoDe(id)}: tubo con aleta en ${doble?'los dos lados':'un lado'}"><rect x="${x}" y="${y}" width="${ancho}" height="46" rx="2" ${c}/><rect x="${x+4}" y="${y+4}" width="${ancho-8}" height="38" rx="1" stroke="var(--line-strong)" fill="none"/>${lado(x+ancho,1)}${doble?lado(x,-1):''}
   ${t(x+ancho+12,y-4,'aleta','start')}${t(Math.min(x+ancho+36,182),y+58,'pisavidrio')}${doble?t(x-10,y-4,'aleta','end')+t(x-32,y+58,'pisavidrio'):t(x-8,y+27,'lado liso','end')}${t(110,120,ancho===92?'3 × 1½ pulgadas':'1½ × 1½ pulgadas')}</svg>`;
}
const CORTES={puerta:'Puerta batiente',division:'División de oficina con puerta corrediza',corrediza:'Ventana corrediza',fija:'Ventana con una parte fija y otra que abre'};
function plano(tipo,on){
  const P=[],r=(k,x,y,w,h)=>P.push([k,x,y,w,h]),g=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--glass)" opacity=".55"/>`;let v='',W=200,A=150;
  const pisa=(x,y,w,h)=>{r('pisa',x,y,w,3);r('pisa',x,y+h-3,w,3);r('pisa',x,y,3,h);r('pisa',x+w-3,y,3,h)};
  if(tipo==='puerta'){W=120;A=176;v=g(31,21,58,62)+g(31,97,58,58);r('marco',15,6,6,162);r('marco',99,6,6,162);r('marco',15,6,90,6);r('hoja',23,14,8,154);r('hoja',89,14,8,154);r('hoja',31,14,58,7);r('hoja',31,160,58,8);r('trav',31,86,58,13);pisa(31,21,58,65);pisa(31,99,58,61)}
  else if(tipo==='division'){W=240;v=g(17,17,56,118)+g(81,17,56,118)+g(157,30,52,106);r('marco',10,10,132,7);r('marco',10,135,132,7);r('marco',10,10,7,132);r('paral',73,17,8,118);r('puerta',137,10,8,132);r('tapa',145,10,79,7);r('riel',145,17,79,5);r('puerta',149,24,8,118);r('puerta',209,24,7,118);r('puerta',149,24,67,7);r('puerta',149,134,67,8);r('remate',224,10,9,132);r('esquina',4,10,6,132)}
  else if(tipo==='corrediza'){v=g(21,25,70,98)+g(109,25,70,98);r('cabezal',8,8,184,8);r('sillar',8,132,184,9);r('jamba',8,16,7,116);r('jamba',185,16,7,116);r('enganche',15,18,6,112);r('enganche',179,18,6,112);r('traslape',91,18,8,112);r('traslape',101,18,8,112);r('horiz',21,18,70,7);r('horiz',109,18,70,7);r('horiz',21,123,70,7);r('horiz',109,123,70,7)}
  else {v=g(22,22,70,106)+g(118,28,62,94);r('marcoH',8,8,184,8);r('marcoH',8,134,184,8);r('marcoV',8,16,8,118);r('marcoV',184,16,8,118);r('divisor',96,16,8,118);pisa(16,16,80,118);r('hoja',106,18,76,7);r('hoja',106,125,76,7);r('hoja',106,25,7,100);r('hoja',175,25,7,100)}
  return `<figure class="gm-fig"><svg viewBox="0 0 ${W} ${A}" class="gm-svg${tipo==='puerta'?' alto':''}" role="img" aria-label="${CORTES[tipo]}: en azul, dónde va la pieza">${v}${[...P].sort((a,b)=>on.includes(a[0])-on.includes(b[0])).map(([k,x,y,w,h])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${on.includes(k)?'fill="var(--accent)"':'fill="var(--line)" stroke="var(--line-strong)" stroke-width=".6"'}/>`).join('')}</svg><figcaption>${CORTES[tipo]}. En azul, dónde va.</figcaption></figure>`;
}
// ---------- pantalla ----------
let sel='p.ALN1101',fam='puerta',bus='',abierta=false,editando=false,bor='';
const puedeNota=()=>modo!=='compartido'||!window.VYE_SESION?.acceso||window.VYE_SESION.acceso.guia==='rw';
const idNota=x=>'g-'+x.k,notaDe=x=>(store.guia||[]).find(n=>n.id===idNota(x));
const plain=s=>sinTildes(String(s||'')).toLowerCase();
function lista(){
  const q=plain(bus).trim().split(/\s+/).filter(Boolean),L=catalogo().filter(x=>q.length?q.every(t=>plain([x.cod,x.n,x.sis,x.id].join(' ')).includes(t)):x.fam===fam);
  if(!L.length)return `<div class="empty" style="padding:18px">No hay materiales con ese nombre o código.</div>`;
  return L.slice(0,120).map(x=>`<button type="button" class="gm-it" data-gm="${esc(x.k)}" aria-pressed="${x.k===sel}">${x.g==='perfiles'?`<span class="gm-mini">${mini(x.id)}</span>`:''}<span class="gm-tx">${x.cod?`<b>${esc(x.cod)}</b>`:''}<span>${esc(x.n)}</span></span></button>`).join('')+(L.length>120?`<p class="who" style="padding:8px">Se ven 120 de ${L.length}. Escribe en el buscador para encontrar el que necesitas.</p>`:'');
}
function detalle(){
  const x=catalogo().find(y=>y.k===sel);if(!x)return '';
  const f=ficha(x),n=notaDe(x),ok=n?.ok,p=(precios[x.g]||{})[x.id]||{},sec=x.g==='perfiles'?seccionDe(x.id):null,U=x.g==='perfiles'?usos(x.id):{out:[],junto:[]},barra=precios.operacion.barra/1000;
  const pr=+p.precio||0,precio=!pr?'Sin precio todavía':x.g==='perfiles'?`${cop(pr*barra)} la tira de ${fmtQ(barra)} m`:x.g==='vidrios'?`${cop(pr)} por m²`:`${cop(pr)} por ${esc(p.unidad||'und')}`;
  const igual=sec&&esTubo(p)?catalogo().filter(y=>y.g==='perfiles'&&y.id!==x.id&&esTubo(precios.perfiles[y.id])).filter(y=>{const s=seccionDe(y.id);return s&&Math.abs(s[1]-sec[1])<1&&Math.abs(s[2]-sec[2])<1}).slice(0,6):[];
  const bt=id=>{const y=catalogo().find(z=>z.k==='p.'+id);return y?`<button type="button" class="chip" data-gm="${esc(y.k)}">${esc([y.cod,y.n].filter(Boolean).join(' · '))}</button>`:''};
  const chip=f.f==='taller'||ok?`<span class="pill st-real">✓ ${ok?'Confirmado por el taller':'Así se trabaja en el taller'}</span>`:'<span class="pill gm-gen">Explicación general · falta que el taller la confirme</span>';
  return `<div class="panel gm-det"><button type="button" class="btn small gm-volver" data-gmb="volver">← Volver a la lista</button>
   <div class="eyebrow">${esc(FAM.find(q=>q[0]===x.fam)?.[1]||'')}</div><h2 class="gm-tit">${x.cod?esc(x.cod)+' · ':''}${esc(x.n)}</h2>${chip}
   ${n?.nota&&!editando?`<div class="gm-nota"><b>Lo que dice el taller</b><p>${esc(n.nota).replace(/\n/g,'<br>')}</p></div>`:''}
   <div class="gm-2"><div><h3>Qué es</h3><p>${esc(f.q)}</p><h3>Para qué sirve</h3><p>${esc(f.s)}</p>
   ${f.u?.length?`<h3>En qué se usa</h3><ul>${f.u.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}
   ${f.o?.filter(Boolean).length?`<h3>Ojo con esto</h3><ul>${f.o.filter(Boolean).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}</div>
   <div class="gm-dib">${f.dib?`<figure class="gm-fig">${corte3(x.id)}<figcaption>Visto de punta. Es un esquema para entenderlo, no un plano.</figcaption></figure>`:sec?`<figure class="gm-fig"><div class="gm-sec">${mini(x.id)}</div><figcaption>Forma aproximada, vista de punta · ${fmtQ(+sec[1])} × ${fmtQ(+sec[2])} mm</figcaption></figure>`:''}${f.d?plano(f.d[0],f.d[1]):''}</div></div>
   ${TUBOS3.includes(x.id)?`<h3>¿Cuál de los tres uso?</h3><div class="tbl-wrap"><table class="sin-busca gm-cmp"><thead><tr><th>Tubo</th><th>Medida</th><th>Aletas</th><th>Úsalo cuando</th></tr></thead><tbody>${[['ALN1101','1½ × 1½','Un lado','Es el borde: hay vidrio de un solo lado'],['ALN1102','3 × 1½','Un lado','Necesitas fuerza o ahí va la chapa'],['P1103','1½ × 1½','Dos lados','Está en el medio: hay vidrio a los dos lados']].map(([id,m,a,c])=>`<tr${id===x.id?' class="gm-yo"':''}><td><b>${esc(codigoDe(id))}</b></td><td>${m}</td><td>${a}</td><td>${c}</td></tr>`).join('')}</tbody></table></div>`:''}
   ${U.out.length?`<h3>Dónde lo pone el cotizador</h3><ul>${U.out.slice(0,8).map(u=>`<li><b>${esc(u.prods.slice(0,3).join(', '))}</b>: ${esc(u.roles.join(', ').toLowerCase())} <span class="who" style="display:inline">(${esc(u.sis)})</span></li>`).join('')}</ul>`:''}
   ${U.junto.length?`<h3>Trabaja junto con</h3><div class="row" style="gap:6px;flex-wrap:wrap">${U.junto.map(bt).join('')}</div>`:''}
   ${igual.length?`<h3>Mide lo mismo por fuera: no los confundas</h3><div class="row" style="gap:6px;flex-wrap:wrap">${igual.map(y=>bt(y.id)).join('')}</div>`:''}
   <p class="who" style="margin-top:14px">Precio para cotizar: <b>${precio}</b>${pr?` · sin IVA · ${p.real?'de factura':esc(p.fuente||'')}${p.flete?.v?' · con flete':''}`:''}</p>
   ${puedeNota()?(editando?`<div class="gm-edit"><label class="f">Lo que dice el taller sobre este material<textarea id="gm-txt" rows="4" placeholder="Ej. En puertas de baño usamos este porque…">${esc(bor)}</textarea></label><label class="chk"><input type="checkbox" id="gm-ok" ${ok?'checked':''}> La explicación de arriba está bien</label><div class="row" style="margin-top:8px"><button type="button" class="btn primary" data-gmb="guardar">Guardar</button><button type="button" class="btn ghost" data-gmb="cancelar">Cancelar</button></div></div>`:`<div class="row" style="margin-top:10px"><button type="button" class="btn small" data-gmb="editar">${n?'Cambiar la nota del taller':'Confirmar o agregar una nota del taller'}</button></div>`):''}</div>`;
}
function vista_(){
  return `<div class="head"><div><div class="eyebrow">Aprender</div><h1>Guía de materiales</h1><p>Elige un material y mira para qué sirve, en qué se usa y dónde va.</p></div></div>
  <div class="gm${abierta?' abierta':''}"><div class="panel gm-lista"><label class="f" style="margin:0 0 10px">Buscar por código o nombre<input id="gm-q" type="search" value="${esc(bus)}" placeholder="Ej. 1102, pisavidrio, templado"></label>
  <div class="gm-fam">${FAM.map(([k,t])=>`<button type="button" class="chip" data-gmf="${k}" aria-pressed="${!bus&&fam===k}">${t}</button>`).join('')}</div><div id="gm-l" class="gm-l">${lista()}</div></div><div id="gm-d">${detalle()}</div></div>`;
}
const ver=()=>{if(vista==='guia')render()};
document.addEventListener('input',e=>{if(e.target.id==='gm-q'){bus=e.target.value;const l=document.getElementById('gm-l');if(l)l.innerHTML=lista();document.querySelectorAll('[data-gmf]').forEach(b=>b.setAttribute('aria-pressed',String(!bus&&b.dataset.gmf===fam)))}else if(e.target.id==='gm-txt')bor=e.target.value});
document.addEventListener('click',async e=>{
  const f=e.target.closest('[data-gmf]');if(f){fam=f.dataset.gmf;bus='';ver();return}
  const m=e.target.closest('[data-gm]');if(m){
    const y=document.querySelector('.gm-l')?.scrollTop||0;sel=m.dataset.gm;abierta=true;editando=false;if(!bus&&!m.classList.contains('gm-it'))fam=catalogo().find(x=>x.k===sel)?.fam||fam;ver();
    const l=document.querySelector('.gm-l');if(l)l.scrollTop=y;scrollTo(0,0);return}
  const b=e.target.closest('[data-gmb]');if(!b)return;const x=catalogo().find(y=>y.k===sel);
  switch(b.dataset.gmb){
    case 'volver':abierta=false;ver();break;
    case 'editar':editando=true;bor=notaDe(x)?.nota||'';ver();document.getElementById('gm-txt')?.focus();break;
    case 'cancelar':editando=false;ver();break;
    case 'guardar':{const nota=bor.trim(),ok=document.getElementById('gm-ok').checked;if(!nota&&!ok&&!notaDe(x)){toast('Escribe una nota o marca que la explicación está bien');return}
      b.disabled=true;try{await guardarDoc('guia',idNota(x),{material:x.k,codigo:x.cod,nombre:x.n,nota,ok,f:new Date().toISOString(),por:myId||null});editando=false;toast('Guardado en la guía');ver()}catch(err){b.disabled=false;toast(errMsg(err))}break}
  }
});
if(!document.getElementById('gm-css')){const st=document.createElement('style');st.id='gm-css';st.textContent=`
.gm{display:grid;grid-template-columns:minmax(270px,340px) minmax(0,1fr);gap:16px;align-items:start}.gm .panel{margin:0}
.gm-fam{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.gm-l{max-height:calc(100vh - 380px);min-height:260px;overflow:auto;display:flex;flex-direction:column;gap:4px}
.gm-it{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:8px 10px;border:1px solid transparent;border-radius:8px;background:none;color:var(--fg);font:inherit;cursor:pointer;min-height:48px;flex:none}
.gm-it:hover{background:var(--surface-2)}.gm-it[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent)}.gm-mini{flex:none;display:flex}.gm-tx{display:flex;flex-direction:column;min-width:0;font-size:14px;line-height:1.3}.gm-tx b{font-size:15px}
#gm-d .gm-tit{font-size:22px;font-weight:700;margin:2px 0 8px}#gm-d h3{font-size:15.5px;font-weight:700;margin:18px 0 4px}.gm-det p,.gm-det li{line-height:1.5}.gm-det p{margin:0;max-width:65ch}.gm-det ul{margin:0;padding-left:20px;max-width:65ch}
.gm-gen{background:var(--warn-soft);color:var(--warn)}.gm-2{display:grid;grid-template-columns:minmax(0,1fr) minmax(200px,260px);gap:20px}.gm-dib{display:flex;flex-direction:column;gap:12px;margin-top:16px}
.gm-fig{margin:0;padding:12px;border:1px solid var(--line);border-radius:10px;text-align:center}.gm-fig figcaption{font-size:12.5px;color:var(--muted);margin-top:6px}.gm-svg{width:100%;height:auto;display:block;max-width:240px;margin:0 auto}.gm-svg.alto{max-width:130px}.gm-sec svg{width:150px;height:auto}
.gm-nota{margin-top:12px;padding:12px;border-radius:10px;background:var(--ok-soft)}.gm-yo td{background:var(--accent-soft)}.gm-edit{margin-top:14px;padding-top:14px;border-top:1px solid var(--line)}.gm-edit textarea{width:100%}.gm-det .chip{white-space:normal;text-align:left}
.gm .gm-volver{display:none;margin-bottom:12px}
@media (max-width:900px){.gm{grid-template-columns:minmax(0,1fr)}.gm-l{max-height:none}.gm #gm-d{display:none}.gm.abierta .gm-lista{display:none}.gm.abierta #gm-d{display:block}.gm .gm-volver{display:inline-flex;min-height:44px}.gm-2{grid-template-columns:minmax(0,1fr);gap:0}}`;document.head.appendChild(st)}
FINX.guia=vista_;
AREAS_SIS.push({id:'aprender',t:'Aprender',sep:1,i:'<path d="M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2z"/><path d="M12 6v14"/>',subs:[['guia','Guía de materiales']]});
window.GUIA={catalogo,ficha};
})();
