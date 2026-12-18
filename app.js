/* LEGADO: lógica de la plataforma.
   Las imágenes viven en index.html (var IMG). Los datos se guardan en este navegador (localStorage)
   hasta que exista un backend con login y base de datos. Los videos van a Bunny Stream vía /api/bunny. */
(function(){
'use strict';

/* ================= utilidades ================= */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = p => (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const initials = n => String(n || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function ago(ts){
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return 'Ahora mismo';
  const m = Math.round(s / 60); if (m < 60) return 'Hace ' + m + ' min';
  const h = Math.round(m / 60); if (h < 24) return 'Hace ' + h + ' h';
  const d = Math.round(h / 24); if (d === 1) return 'Ayer';
  if (d < 30) return 'Hace ' + d + ' días';
  return new Date(ts).toLocaleDateString('es-MX', {day:'numeric', month:'short'});
}
const fmtDate = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('es-MX', {day:'numeric', month:'short', year:'numeric'}) : '';

const SV = {
  play:'<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>',
  info:'<svg class="i-play" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></svg>',
  bell:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4z"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>',
  check:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  lock:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  up:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
  down:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  trash:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  edit:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  upload:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>',
  file:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/></svg>',
  image:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
  chat:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  plus:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  pin:'<svg class="i-ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/></svg>',
};
/* reacciones: dibujadas en SVG, cada una con su color */
const REACTIONS = [
  {k:'like', n:'Me gusta', svg:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 21h4V9H2zm20-11a2 2 0 0 0-2-2h-6.3l1-4.6v-.3c0-.4-.2-.8-.4-1.1L13.2 1 6.6 7.6c-.4.4-.6.9-.6 1.4V19a2 2 0 0 0 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7.1c.1-.2.2-.5.2-.7z"/></svg>'},
  {k:'love', n:'Me encanta', svg:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2 0 3.6 1.1 4.3 2.6h2c.7-1.5 2.3-2.6 4.3-2.6 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>'},
  {k:'fire', n:'Fuego', svg:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 22c4.4 0 7-3 7-7 0-3.7-2.6-6.4-4.4-8.6-.4 2-1.4 3.4-2.6 4.1.3-3.2-1.2-6.7-4-8.5.3 3.1-1.3 5.4-2.8 7.3C3.9 11.1 5 13.6 5 15c0 4 2.6 7 7 7zm0-2c-1.7 0-3-1.2-3-2.9 0-1.5 1.1-2.4 2-3.4.2 1 .8 1.7 1.6 2 0-1 .4-1.9 1.1-2.6.8 1.1 1.3 2.2 1.3 3.6 0 1.9-1.3 3.3-3 3.3z"/></svg>'},
  {k:'insp', n:'Me inspira', svg:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7zM19 15l1 2.6 2.6 1-2.6 1L19 22.2l-1-2.6-2.6-1 2.6-1z"/></svg>'},
  {k:'fun', n:'Me divierte', svg:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM8.5 8a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm7 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM12 18c-2.6 0-4.8-1.6-5.6-4h11.2c-.8 2.4-3 4-5.6 4z"/></svg>'},
];
const RX = Object.fromEntries(REACTIONS.map(r => [r.k, r]));

/* ================= temario LEGADO (copia de academia/cursos.json) ================= */
const PILARES = {L:'Liderazgo', E:'Escenario', G:'Gente', A:'Autenticidad', D:'Difusión', O:'Oportunidades'};
const CURRICULUM = [
 {id:'inicio',letra:'',img:'marca',pos:'60% 35%',title:'Empieza aquí: bienvenido a LEGADO',desc:'Tu primera hora en la academia: quién es Rui, cómo funciona LEGADO, las mentorías en vivo y tu plan de 90 días.',material:{file:'00-plan-legado-90-dias.pdf',name:'Plan LEGADO de 90 días'},modules:[
  {t:'Bienvenida',lessons:[['Bienvenido a tu Legado','6 min','Video','Rui cuenta su historia en cinco minutos (Mozambique, los “es que”, México) y por qué creó LEGADO.'],['Cómo usar la plataforma','5 min','Video','Recorrido por el aula, los en vivos, la comunidad y dónde descargar los materiales.'],['Las mentorías en vivo','4 min','Video','Primer Paso los lunes 7:00 PM, la masterclass de Rui los miércoles 8:00 PM y el taller Haz que Suceda los viernes 7:00 PM (CDMX).'],['Taller: tu plan LEGADO de 90 días','15 min','Taller','Llena el plan de 90 días: tu meta, tus tres hábitos y tu ruta por los seis pilares.']]}]},
 {id:'liderazgo',letra:'L',img:'historia',pos:'50% 32%',title:'Liderazgo: vence tus “es que”',desc:'Liderarte a ti primero: nombra tus excusas, decide y construye la disciplina que sostiene tu marca.',material:{file:'L-cuaderno-liderazgo.pdf',name:'Cuaderno L: Liderazgo'},modules:[
  {t:'Tus “es que”',lessons:[['¿Cuántos “es que” has vencido?','10 min','Video','La pregunta eje de Rui y los obstáculos que él venció: visas, racismo, dos años sin trabajo.'],['Del obstáculo a la decisión','12 min','Video','Cómo un “es que” se convierte en la parte más poderosa de tu historia.'],['Taller: inventario de tus “es que”','15 min','Taller','Escribe tus excusas, de dónde vienen y cuál vas a vencer primero.']]},
  {t:'Disciplina',lessons:[['Ideas × disciplina × oportunidades','12 min','Video','La fórmula de Rui: sin disciplina, las ideas no llegan a oportunidades.'],['Tu hora de Rui-do: hábitos diarios','10 min','Video','Un bloque diario de 60 minutos para tu marca, aunque tengas otro trabajo.'],['Tu círculo: quién te sostiene','9 min','Video','Las personas que te impulsan y cómo pedir apoyo sin pena.']]},
  {t:'Decide',lessons:[['Tu porqué en una frase','9 min','Video','La razón que te va a sostener los días difíciles.'],['Taller: tu compromiso de 90 días','15 min','Taller','Firma tu carta compromiso y activa tu registro de hábitos.']]}]},
 {id:'escenario',letra:'E',img:'comunica',pos:'50% 30%',title:'Escenario: comunícate con confianza',desc:'Primero los bloqueos emocionales, después la técnica: voz, cuerpo y un discurso de tres actos.',material:{file:'E-cuaderno-escenario.pdf',name:'Cuaderno E: Escenario'},modules:[
  {t:'Rompe el bloqueo',lessons:[['El miedo no eres tú','11 min','Video','De dónde viene el miedo a hablar y por qué no te define.'],['Respiración y presencia','9 min','Video','Tres ejercicios de respiración antes de hablar.'],['Taller: tu primer minuto frente a cámara','15 min','Taller','Graba un minuto presentándote, sin editar, y compártelo en la comunidad.']]},
  {t:'Tu voz y tu cuerpo',lessons:[['Tu voz no es lo que suena, es lo que mueve','12 min','Video','Volumen, ritmo y emoción: la voz al servicio del mensaje.'],['Lenguaje corporal que conecta','12 min','Video','Postura, manos, mirada y el micrófono en la mano.'],['Pausas, silencios y micrófono','10 min','Video','Cómo usar el silencio y el micrófono a tu favor.']]},
  {t:'Tu discurso',lessons:[['Tu discurso en 3 actos','14 min','Video','Origen, obstáculo y giro: la estructura con la que Rui cuenta su historia.'],['Abre y cierra con fuerza','10 min','Video','Primeras y últimas frases que la gente recuerda.'],['Taller: graba tu discurso de 3 minutos','20 min','Taller','Escribe, ensaya y graba tu discurso; se revisa en el taller del viernes.']]}]},
 {id:'gente',letra:'G',img:'invictus',pos:'50% 40%',title:'Gente: conecta con tu audiencia',desc:'A quién le hablas, qué dolor nombras y cómo convertir seguidores en una comunidad que te sigue de verdad.',material:{file:'G-cuaderno-gente.pdf',name:'Cuaderno G: Gente'},modules:[
  {t:'A quién le hablas',lessons:[['Tu persona ideal no es todo el mundo','11 min','Video','Elige a una persona concreta a la que tu historia ayuda.'],['El dolor que nombras','10 min','Video','Nombrar el problema de tu gente con sus propias palabras.'],['Taller: el mapa de tu audiencia','15 min','Taller','Llena el mapa: quién es, qué le duele, qué desea y dónde está.']]},
  {t:'Conecta',lessons:[['Cercanía: responde tú mismo','9 min','Video','Por qué Rui responde comentarios y mensajes en persona.'],['Comunidad antes que audiencia','11 min','Video','Seguidores miran; una comunidad participa. Cómo pasar de uno a otro.'],['Networking que sí funciona','12 min','Video','Cómo acercarte a personas clave sin pedir favores en frío.']]},
  {t:'Cuida a tu gente',lessons:[['De seguidor a familia','10 min','Video','Gratitud, reconocimiento y celebrar los logros de tu gente.'],['Taller: tu ritual de respuesta diaria','12 min','Taller','Diseña tus 20 minutos diarios de respuesta y tu lista de 20 contactos clave.']]}]},
 {id:'autenticidad',letra:'A',img:'estudio',pos:'50% 38%',title:'Autenticidad: tu historia es tu marca',desc:'Estructura tu historia, encuentra lo que te hace diferente y conviértelo en tu frase, tu imagen y tu presentación.',material:{file:'A-cuaderno-autenticidad.pdf',name:'Cuaderno A: Autenticidad'},modules:[
  {t:'Tu historia',lessons:[['Tu historia no tiene que ser perfecta para ser poderosa','10 min','Video','Por qué la gente conecta con lo que venciste, no con un pedestal.'],['El mapa de tu historia en 4 momentos','14 min','Video','Origen, obstáculo, giro e invitación.'],['Taller: tu historia en 10 líneas','20 min','Taller','Escribe tu historia en diez líneas usando el mapa de cuatro momentos.']]},
  {t:'Posiciónate',lessons:[['Qué te hace diferente','11 min','Video','Tu origen, tus cicatrices y tu forma de ver el mundo como ventaja.'],['Tu frase bandera','9 min','Video','Una frase que te identifique, como “Haz Rui-do”.'],['Tu uniforme visual','12 min','Video','El sombrero de Rui: elige tu color, tu símbolo y tu estilo de foto.']]},
  {t:'Preséntate',lessons:[['Tu bio en 3 líneas','9 min','Video','Quién eres, a quién ayudas y qué te pueden pedir.'],['Preséntate en 30 segundos','10 min','Taller','Graba tu presentación de 30 segundos para eventos y redes.']]}]},
 {id:'difusion',letra:'D',img:'contenido',pos:'62% 35%',title:'Difusión: contenido que hace Rui-do',desc:'Ideas, ganchos y el reel selfie grabado con tu celular, con un calendario de 30 días para ser constante.',material:{file:'D-cuaderno-difusion.pdf',name:'Cuaderno D: Difusión'},modules:[
  {t:'Ideas',lessons:[['Tu historia en 30 ideas','12 min','Video','Cómo sacar 30 publicaciones de una sola historia.'],['Ganchos: los primeros 3 segundos','10 min','Video','Diez formas de abrir un video para que no lo pasen.']]},
  {t:'Graba con tu celular',lessons:[['El reel selfie paso a paso','15 min','Video','El formato con el que Rui creció: caminando, a cámara, con emoción.'],['Luz, encuadre y sonido sin equipo caro','12 min','Video','Lo mínimo que necesitas y cómo usarlo.'],['Taller: graba y publica tu primer reel','20 min','Taller','Guion, grabación y publicación; compártelo en la comunidad.']]},
  {t:'Constancia',lessons:[['Tu calendario de 30 días','14 min','Video','Qué publicar cada día sin quedarte en blanco.'],['Un solo llamado a la acción','8 min','Video','Pide una sola cosa por publicación, como “comenta marca personal”.'],['Lee tus números sin obsesionarte','10 min','Video','Qué métricas mirar una vez por semana y cuáles ignorar.']]}]},
 {id:'oportunidades',letra:'O',img:'impacto',pos:'50% 32%',title:'Oportunidades: convierte tu visibilidad',desc:'De la historia a la oferta: tu producto, tu embudo simple del comentario al Zoom y cómo ofrecer sin vender feo.',material:{file:'O-cuaderno-oportunidades.pdf',name:'Cuaderno O: Oportunidades'},modules:[
  {t:'Tu oferta',lessons:[['De la historia al producto','14 min','Video','Curso, mentoría, conferencia o servicio: qué puedes ofrecer hoy.'],['Taller: tu oferta en una página','12 min','Taller','Para quién es, qué resuelve, qué incluye y cómo se compra.']]},
  {t:'Tu embudo simple',lessons:[['Del comentario al mensaje directo','10 min','Video','La palabra clave en tus publicaciones que abre la conversación.'],['Del mensaje al Zoom','12 min','Video','Cómo invitar a una masterclass o llamada sin presionar.'],['Cómo armar tu masterclass gratuita','15 min','Video','Estructura de 45 minutos: historia, enseñanza e invitación.']]},
  {t:'Ofrece sin vender feo',lessons:[['Cómo ofrecer sin vender feo','14 min','Video','Ofrecer como un servicio, no como una presión.'],['Objeciones: tu competencia no es mejor que tú','10 min','Video','Las dudas más comunes y cómo responderlas con tu historia.'],['Taller: publica tu primera oferta','20 min','Taller','Publica tu oferta y cuéntalo en la comunidad.']]}]},
 {id:'haz',letra:'',extra:true,img:'haz',pos:'50% 35%',title:'Extra: Haz que suceda, la historia de Rui',desc:'La historia completa detrás de la marca: de Mozambique a México, contada por Rui.',material:null,modules:[
  {t:'La historia',lessons:[['Entrevista completa con Nayo Escobar','1 h 44 min','Video','La entrevista en el podcast Detrás del Ruido donde Rui contó su historia.']]}]},
];
/* mentorías en vivo: hora CDMX (UTC-6) */
const SESSIONS = [
  {dow:1, h:19, label:'Lunes', hora:'7:00 PM', short:'Primer Paso', img:'hero', pos:'60% 30%', title:'Primer Paso: bienvenida LEGADO', foco:'La bienvenida de la semana: conoces a la comunidad, recorres la plataforma, arrancas tu plan de 90 días y fijas tu meta de la semana.', llevar:'Tu plan de 90 días y la meta de tu semana.'},
  {dow:3, h:20, label:'Miércoles', hora:'8:00 PM', short:'Ángeles Terrenales', img:'angeles', pos:'center', title:'Ángeles Terrenales: masterclass con Rui', foco:'Rui enseña en vivo con micrófonos abiertos: las fuerzas invisibles que deciden por ti, cómo reconocer a tus ángeles terrenales y cómo transformar tu mundo desde el interior.', llevar:'Tu cuaderno y una pregunta para Rui.'},
  {dow:5, h:19, label:'Viernes', hora:'7:00 PM', short:'Haz que Suceda', img:'contenido', pos:'62% 35%', title:'Taller Haz que Suceda', foco:'Pones en práctica lo que Rui enseñó el miércoles: ejercicios en vivo, revisión de reels, discursos y ofertas, y silla caliente.', llevar:'Tu reel, tu discurso o tu oferta para trabajarlo en vivo.'},
];
const sessionOf = dow => SESSIONS.find(x => x.dow === +dow) || SESSIONS[0];
function seedReplays(){
  return [
    {id:'r3', dow:1, date:'2026-12-14', title:'Recorrido por LEGADO y tu plan de 90 días', video:''},
    {id:'r2', dow:5, date:'2026-12-11', title:'Escribe tu historia en 10 líneas', video:''},
    {id:'r1', dow:3, date:'2026-12-09', title:'Las fuerzas invisibles que deciden por ti', video:''},
  ];
}

/* ================= estado ================= */
const KEY = 'legado-v1';
function seedState(){
  const courses = CURRICULUM.map((c, ci) => ({
    id:c.id, letra:c.letra, extra:!!c.extra, img:c.img, pos:c.pos, title:c.title, desc:c.desc, material:c.material,
    addedAt: Date.now() - ci * 86400000,
    modules: c.modules.map((m, mi) => ({id:c.id + '-m' + mi, t:m.t, lessons:m.lessons.map((l, li) => ({id:c.id + '-' + mi + '-' + li, t:l[0], dur:l[1], type:l[2], desc:l[3], video:'', mat:''}))}))
  }));
  const day = 86400000, now = Date.now();
  const members = [
    {id:'tu', n:'Tú (cuenta de prueba)', email:'tu@ejemplo.com', wa:'+52 00 0000 0000', status:'activo', access:'all', since:'2026-12-01', pts:480, lvl:3, role:'miembro'},
    {id:'m1', n:'Lucía Mendoza', email:'lucia@ejemplo.com', wa:'+52 00 0000 0001', status:'activo', access:'all', since:'2026-11-12', pts:1240, lvl:6, role:'miembro'},
    {id:'m2', n:'Andrés Villalobos', email:'andres@ejemplo.com', wa:'+52 00 0000 0002', status:'activo', access:'all', since:'2026-11-12', pts:1115, lvl:5, role:'miembro'},
    {id:'m3', n:'Renata Solís', email:'renata@ejemplo.com', wa:'+52 00 0000 0003', status:'activo', access:['inicio','liderazgo','autenticidad'], since:'2026-11-20', pts:980, lvl:5, role:'miembro'},
    {id:'m4', n:'Daniela Cruz', email:'daniela@ejemplo.com', wa:'+52 00 0000 0004', status:'pausado', access:'all', since:'2026-10-30', pts:905, lvl:4, role:'miembro'},
    {id:'m5', n:'Mateo Ibarra', email:'mateo@ejemplo.com', wa:'+52 00 0000 0005', status:'activo', access:'all', since:'2026-12-03', pts:860, lvl:4, role:'miembro'},
    {id:'m6', n:'Valeria Núñez', email:'valeria@ejemplo.com', wa:'+52 00 0000 0006', status:'baja', access:'all', since:'2026-10-15', pts:455, lvl:3, role:'miembro'},
    {id:'m7', n:'Jorge Medina', email:'jorge@ejemplo.com', wa:'+52 00 0000 0007', status:'activo', access:'all', since:'2026-12-08', pts:390, lvl:2, role:'miembro'},
    {id:'rui', n:'Rui Machalele', email:'equipo@ejemplo.com', wa:'', status:'activo', access:'all', since:'2026-10-01', pts:0, lvl:9, role:'admin', staff:true},
  ];
  const posts = [
    {id:'p1', cat:'Anuncios', pinned:true, by:'rui', ts:now - 3 * day, img:'', imgKey:'hero', text:'Familia, bienvenidos a LEGADO, nuestra nueva casa. Aquí viven tus cursos, las mentorías en vivo de lunes, miércoles y viernes, y esta comunidad. Empieza por el curso “Empieza aquí” y descarga tu plan de 90 días. Tu competencia no es mejor que tú: solo se animó a mostrarse primero.',
      rx:{love:['m1','m2','m5'], fire:['m7'], insp:['m3']}, comments:[
        {id:'c1', by:'m1', ts:now - 2 * day, text:'¡Gracias, Rui! Ya descargué el plan y lo voy a llenar hoy.', likes:['rui','m2'], replies:[
          {id:'c1r1', by:'rui', ts:now - 2 * day + 3600000, text:'Así se hace, Lucía. Te leo el lunes en la mentoría.', likes:['m1']}]},
        {id:'c2', by:'m7', ts:now - day, text:'¿Las mentorías quedan grabadas?', likes:[], replies:[
          {id:'c2r1', by:'m2', ts:now - day + 1800000, text:'Sí, quedan en Mentorías, en grabaciones.', likes:['m7']}]}]},
    {id:'p2', cat:'Logros', by:'m1', ts:now - 5 * 3600000, img:'', text:'Hice el taller de “Tu historia en 10 líneas” y por fin la pude contar sin que sonara a currículum. Ya la grabé en un reel.',
      rx:{like:['m2','m3'], fire:['rui','m5']}, comments:[]},
    {id:'p3', cat:'Preguntas', by:'m7', ts:now - 9 * 3600000, img:'', text:'¿Alguien ya hizo el inventario de “es que”? Me cuesta elegir cuál vencer primero. ¿Algún consejo?',
      rx:{like:['m1']}, comments:[
        {id:'c3', by:'m3', ts:now - 7 * 3600000, text:'Yo elegí el que más me daba pena decir en voz alta. Fue el que más me liberó.', likes:['m7','m1'], replies:[]}]},
    {id:'p4', cat:'Preséntate', by:'m5', ts:now - 2 * day, img:'', text:'Hola, soy Mateo, de Monterrey. Entré a LEGADO para atreverme a hablar en público y contar mi historia. Voy en el pilar de Escenario.',
      rx:{love:['m1','rui']}, comments:[]},
  ];
  const done = {};
  ['inicio-0-0','inicio-0-1','inicio-0-2','inicio-0-3','liderazgo-0-0','liderazgo-0-1','liderazgo-0-2','liderazgo-1-0','escenario-0-0'].forEach(k => done[k] = true);
  return {v:1, courses, members, posts, done, me:'tu', role:'miembro', bunny:{libraryId:''}, reminded:{}, replays:seedReplays()};
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) } catch (e) { S = null }
if (!S || S.v !== 1) S = seedState();
if (!S.replays) S.replays = seedReplays();
(function(){ const p = S.posts.find(x => x.id === 'p1'); if (p && !p.img && p.imgKey === undefined) p.imgKey = 'hero';
  S.posts.forEach(x => x.comments.forEach(c => c.replies.forEach(r => { if (r.id === 'c2r1') r.text = r.text.replace('quedan en “En vivo”, en repeticiones', 'quedan en Mentorías, en grabaciones'); }))); })();
(function(){ const t = S.courses && S.courses.find(c => c.id === 'escenario'); const l = t && lessonsOfRaw(t).find(x => /se revisa en la mentoría del miércoles/.test(x.desc || '')); if (l) l.desc = l.desc.replace('mentoría del miércoles', 'taller del viernes'); })();
function lessonsOfRaw(c){ return c.modules.reduce((a, m) => a.concat(m.lessons), []); }
let saveWarned = false;
function save(){
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { if (!saveWarned) { saveWarned = true; toast('Este navegador se quedó sin espacio para guardar (prueba con imágenes más pequeñas).'); } }
}

/* ================= accesos ================= */
const member = id => S.members.find(m => m.id === id);
const me = () => member(S.me) || S.members[0];
/* sesión: la revisa /api/login. Provisional hasta conectar Supabase: protege la vista, no los datos */
const SKEY = 'legado-session', TITLE = document.title;
let session = null;
try { session = JSON.parse(localStorage.getItem(SKEY)); } catch (e) {}
if (!session || !session.role) session = null;
if (!session || session.role !== 'admin') S.role = 'miembro';
const isAdmin = () => !!session && session.role === 'admin' && S.role === 'admin';
function canSee(c){
  if (isAdmin()) return true;
  const m = me(); if (!m || m.status !== 'activo') return false;
  return m.access === 'all' || (Array.isArray(m.access) && m.access.indexOf(c.id) > -1);
}
const byId = id => S.courses.find(c => c.id === id);
const lessonsOf = c => c.modules.reduce((a, m) => a.concat(m.lessons), []);
const totalLessons = c => lessonsOf(c).length;
const doneCount = c => lessonsOf(c).filter(l => S.done[l.id]).length;
const pctOf = c => { const t = totalLessons(c); return t ? Math.round(doneCount(c) / t * 100) : 0; };
function firstPending(c){
  for (let m = 0; m < c.modules.length; m++) for (let l = 0; l < c.modules[m].lessons.length; l++) if (!S.done[c.modules[m].lessons[l].id]) return [m, l];
  const lm = c.modules.length - 1; return [Math.max(0, lm), Math.max(0, (c.modules[lm] || {lessons:[]}).lessons.length - 1)];
}
const pillarName = c => c.letra ? 'Pilar ' + c.letra + ': ' + PILARES[c.letra] : (c.extra ? 'Extra' : 'Empieza aquí');

/* ================= toast y modal ================= */
let toastT;
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
const modal = $('#modal');
let lastFocus = null;
function openModal(html, wide){
  lastFocus = document.activeElement;
  $('#modalBody').innerHTML = html; modal.querySelector('.modal-card').classList.toggle('wide', !!wide);
  modal.classList.add('open'); setTimeout(() => { const f = $('#modalBody input, #modalBody button, #modalBody textarea, #modalBody select'); (f || $('#closeModal')).focus(); }, 30);
}
function closeModal(){ modal.classList.remove('open'); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
$('#closeModal').addEventListener('click', closeModal);
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });

/* ================= navegación ================= */
let currentView = 'home';
function showView(name){
  if (name === 'admin' && !isAdmin()) name = 'home';
  currentView = name;
  $$('.view').forEach(v => v.classList.remove('on'));
  const el = $('#view-' + name); if (el) el.classList.add('on');
  document.body.classList.toggle('is-home', name === 'home' || name === 'comunidad');
  if (name === 'comunidad') enterComm(); else stopComm();
  $$('.mainnav [data-nav], .bottomnav [data-nav]').forEach(b => b.classList.toggle('on', b.getAttribute('data-nav') === name || (name === 'curso' && b.getAttribute('data-nav') === 'aula')));
  window.scrollTo({top:0, behavior:'instant'});
  if (name === 'admin') renderAdmin();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-nav]'); if (!b) return;
  e.preventDefault(); showView(b.getAttribute('data-nav'));
  if (b.id === 'nxCompose') setTimeout(() => $('#composerText').focus(), 60);
});
window.addEventListener('scroll', () => $('#topbar').classList.toggle('solid', window.scrollY > 40));
$$('[data-scroll]').forEach(b => b.addEventListener('click', () => b.parentElement.querySelector('.rowtrack').scrollBy({left:(+b.getAttribute('data-scroll')) * 600, behavior:RM ? 'auto' : 'smooth'})));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-open-course]'); if (!b) return;
  openCourse(b.getAttribute('data-open-course'));
});

/* ================= rol: ver como miembro o administrador ================= */
function renderRole(){
  const m = me(), adm = isAdmin();
  document.body.classList.toggle('is-admin', adm);
  $('#roleChip').innerHTML = '<span class="avatar sm">' + (adm ? 'AD' : esc(initials(m.n === 'Tú (cuenta de prueba)' ? 'Tú' : m.n))) + '</span><span class="lvl-txt">' + (adm ? 'Administrador' : 'Nivel ' + m.lvl + ', ' + m.pts.toLocaleString('es-MX') + ' pts') + '</span>';
  const ban = $('#statusBanner');
  if (!adm && m.status !== 'activo') {
    ban.hidden = false;
    ban.innerHTML = m.status === 'baja' ? '<b>Tu membresía está dada de baja.</b> Ya no tienes acceso a los cursos ni a las mentorías. Si fue un error, escríbele al equipo de Rui.' : '<b>Tu membresía está en pausa.</b> Los cursos se reactivan cuando el equipo la active de nuevo.';
  } else ban.hidden = true;
}
$('#roleChip').addEventListener('click', () => {
  if (!session) return;
  const boss = session.role === 'admin', adm = isAdmin();
  openModal('<div class="acct"><span class="avatar lg">' + (boss ? 'AD' : 'TÚ') + '</span><div><h3>' + (boss ? 'Administrador' : 'Tu cuenta') + '</h3><p class="muted">' + esc(session.email) + '</p></div></div><div class="acct-go">' +
    (adm ? '<button class="btn btn-play" data-nav="admin" data-close>Abrir el panel de administración</button>' : '') +
    (boss ? '<button class="btn btn-glass" data-role="' + (adm ? 'miembro' : 'admin') + '">' + (adm ? 'Ver la plataforma como miembro' : 'Volver a la vista de administrador') + '</button>' : '') +
    '<button class="btn btn-ghost2" id="logoutBtn">Cerrar sesión</button></div>');
  $('#logoutBtn').addEventListener('click', logout);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-role]'); if (!b || !session || session.role !== 'admin') return;
  S.role = b.getAttribute('data-role'); save(); closeModal(); renderAll();
  toast(isAdmin() ? 'Modo administrador' : 'Así ve la plataforma un miembro');
  if (!isAdmin() && currentView === 'admin') showView('home');
});

/* ================= entrada: login y portada viva ================= */
function logout(){
  try { localStorage.removeItem(SKEY); } catch (e) {}
  session = null; S.role = 'miembro'; editMode = false; save(); closeModal(); showView('home');
  document.documentElement.classList.add('out'); document.title = 'Entra a Legado'; Entry.start(); $('#lgMail').focus();
}
const Entry = (function(){
  const P = [['L','historia','50% 41%','Vence tus “es que”.'],['E','comunica','50% 30%','Comunícate con confianza.'],['G','invictus','50% 40%','Conecta con tu audiencia.'],['A','estudio','50% 42%','Tu historia es tu marca.'],['D','contenido','20% 35%','Contenido que hace Rui-do.'],['O','impacto','50% 38%','Convierte tu visibilidad en oportunidades.']];
  const root = $('#login'), art = $('#lgArt'), word = $('#lgWord'), pause = $('#lgPause');
  let k = 0, t = null, stop = RM;
  $('#lgFirma').src = IMG.firma;
  word.innerHTML = P.map((p, n) => '<button type="button" data-pl="' + n + '" aria-pressed="false" aria-label="' + p[0] + ', ' + PILARES[p[0]] + '">' + p[0] + '</button>').join('');
  function show(n, first){
    k = n; const p = P[n];
    $$('button', word).forEach((b, x) => b.setAttribute('aria-pressed', String(x === n)));
    const cap = $('#lgCap'); cap.innerHTML = '<b>' + PILARES[p[0]] + '</b>' + p[3];
    const img = document.createElement('img'); img.alt = ''; img.src = IMG[p[1]]; img.style.objectPosition = p[2];
    if (first || RM) { art.replaceChildren(img); return; }
    cap.classList.remove('swap'); void cap.offsetWidth; cap.classList.add('swap');
    img.className = 'enter'; art.appendChild(img);
    setTimeout(() => { while (art.firstElementChild !== img && art.contains(img)) art.firstElementChild.remove(); img.classList.remove('enter'); }, 950);
  }
  function run(){
    clearTimeout(t); const go = !stop && !session; root.classList.toggle('run', go);
    pause.textContent = stop ? 'Reanudar' : 'Pausar';
    if (go) t = setTimeout(() => { if (!document.hidden) show((k + 1) % P.length); run(); }, 5000);
  }
  word.addEventListener('click', e => { const b = e.target.closest('[data-pl]'); if (!b) return; stop = true; if (+b.dataset.pl !== k) show(+b.dataset.pl); run(); });
  pause.addEventListener('click', () => { stop = !stop; run(); });
  return {start(){ show(0, true); run(); }, end(){ clearTimeout(t); root.classList.remove('run'); }};
})();
$('#lgShow').addEventListener('click', function(){ const on = $('#lgPass').type === 'password'; $('#lgPass').type = on ? 'text' : 'password'; this.textContent = on ? 'Ocultar' : 'Mostrar'; this.setAttribute('aria-pressed', String(on)); });
$('#lgForgot').addEventListener('click', function(){ const n = $('#lgNote'); n.hidden = !n.hidden; this.setAttribute('aria-expanded', String(!n.hidden)); });
$('#lgForm').addEventListener('submit', async e => {
  e.preventDefault();
  const mail = $('#lgMail'), pass = $('#lgPass'), err = $('#lgErr'), go = $('#lgGo');
  const fail = (msg, f) => { err.textContent = msg; err.hidden = false; [mail, pass].forEach(x => x.setAttribute('aria-invalid', String(!f || x === f))); (f || pass).focus(); };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim())) return fail('Escribe tu correo completo, por ejemplo nombre@correo.com.', mail);
  if (!pass.value) return fail('Escribe tu contraseña.', pass);
  err.hidden = true; [mail, pass].forEach(x => x.removeAttribute('aria-invalid')); go.disabled = true; go.textContent = 'Entrando…';
  try {
    const r = await fetch('/api/login', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({email:mail.value.trim(), password:pass.value})});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { fail(j.error || 'No se pudo entrar. Vuelve a intentarlo en un momento.'); return; }
    session = {id:j.id, role:j.role, email:mail.value.trim().toLowerCase()};
    try { localStorage.setItem(SKEY, JSON.stringify(session)); } catch (x) {}
    S.role = j.role === 'admin' ? 'admin' : 'miembro'; save();
    e.target.reset(); pass.type = 'password'; $('#lgShow').textContent = 'Mostrar'; $('#lgShow').setAttribute('aria-pressed', 'false'); $('#lgNote').hidden = true;
    Entry.end(); document.documentElement.classList.remove('out'); document.title = TITLE; renderAll(); showView('home'); schedule(); $('#topbar .logo').focus({preventScroll:true});
  } catch (x) { fail('No hay conexión con LEGADO. Revisa tu internet y vuelve a intentarlo.', mail); [mail, pass].forEach(f => f.removeAttribute('aria-invalid')); }
  finally { go.disabled = false; go.textContent = 'Entrar'; }
});

/* ================= portadas ================= */
const shiftCls = c => c.letra && c.img === 'contenido' ? ' class="ltr-shift"' : '';
const nMod = c => c.modules.length + (c.modules.length === 1 ? ' módulo' : ' módulos');
function art(c, o){
  o = o || {};
  return '<span class="art"><img' + shiftCls(c) + ' src="' + IMG[c.img] + '" style="object-position:' + (c.pos || 'center') + '" alt="">' + (c.letra ? '<span class="pletter" aria-hidden="true">' + c.letra + '</span>' : '') +
    (o.badge ? '<span class="art-b">' + esc(o.badge) + '</span>' : '') + (o.locked ? '<span class="art-lock">' + SV.lock + ' Sin acceso</span>' : '') +
    (o.progress ? '<span class="art-p"><i style="width:' + pctOf(c) + '%"></i></span>' : '') + '<span class="art-t">' + esc(c.title) + '</span></span>';
}

/* ================= billboard ================= */
const PORTRAIT = {historia:1, estudio:1, impacto:1};
function billItems(){
  return S.courses.filter(c => !c.extra).slice(0, 7).map((c, i) => ({
    c:c.id, img:c.img, pos:PORTRAIT[c.img] ? '50% 22%' : (c.id === 'inicio' ? '62% 28%' : '58% 32%'), portrait:!!PORTRAIT[c.img],
    title: i === 0 ? 'Tu <i>Legado</i> empieza aquí' : '',
    coming: c.letra ? 'Pilar ' + c.letra + ' de LEGADO: ' + PILARES[c.letra] : 'Tu primera hora en la academia',
    badge: c.letra ? 'Pilar ' + c.letra : 'Empieza aquí',
  }));
}
let BILL = billItems(), bi = 0, bTimer = null, bHold = false, bPaused = !!RM;
function renderBill(first){
  BILL = billItems(); if (bi >= BILL.length) bi = 0;
  const b = BILL[bi], c = byId(b.c), img = $('#nxImg');
  if (first || RM) { img.src = IMG[b.img]; img.style.objectPosition = b.pos; img.classList.toggle('portrait', b.portrait); }
  else {
    const box = img.parentNode, n = document.createElement('img');
    n.alt = ''; n.src = IMG[b.img]; n.style.objectPosition = b.pos; n.className = 'enter' + (b.portrait ? ' portrait' : '');
    box.appendChild(n);
    let fin = false; const end = () => { if (fin) return; fin = true; while (box.firstElementChild && box.firstElementChild !== n) box.removeChild(box.firstElementChild); n.classList.remove('enter'); n.id = 'nxImg'; };
    n.addEventListener('animationend', end); setTimeout(end, 1200);
    const copy = $('.nx-copy'); copy.classList.remove('swap'); void copy.offsetWidth; copy.classList.add('swap'); clearTimeout(window.nxSwapT); window.nxSwapT = setTimeout(() => copy.classList.remove('swap'), 1000);
  }
  const t = $('#nxTitle'); t.innerHTML = b.title || esc(c.title); t.classList.toggle('long', t.textContent.length > 16);
  $('#nxMeta').innerHTML = ['<span class="yr">2026</span>', '<span class="chip2">' + (c.letra ? PILARES[c.letra] : 'Bienvenida') + '</span>', '<span>' + nMod(c) + ', ' + totalLessons(c) + ' lecciones</span>', '<span class="chip2">HD</span>'].join('') + (c.material ? '<span class="chip2">Cuaderno descargable</span>' : '');
  $('#nxComing').textContent = b.coming;
  $('#nxDesc').textContent = c.desc;
  renderWeek();
}
function renderWeek(){
  const el = $('#nxWeek');
  el.innerHTML = BILL.map((b, i) => {
    const c = byId(b.c), sel = i === bi, on = !!S.reminded[b.c];
    return '<div class="nx-item' + (sel ? ' sel' : '') + (sel && !bPaused ? ' run' : '') + '"><button class="thumb" data-bi="' + i + '" aria-pressed="' + sel + '">' + art(c, {badge:b.badge, locked:!canSee(c)}) + '<span class="tick"></span></button><button class="rem" data-rem="' + esc(b.c) + '">' + (on ? SV.check + ' En mi lista' : SV.bell + ' Agregar a mi lista') + '</button></div>';
  }).join('');
  const item = el.children[bi];
  if (item && (item.offsetLeft < el.scrollLeft || item.offsetLeft + item.offsetWidth > el.scrollLeft + el.clientWidth)) el.scrollTo({left:item.offsetLeft - 4, behavior:RM ? 'auto' : 'smooth'});
}
$('#nxWeek').addEventListener('click', e => {
  const t = e.target.closest('[data-bi]'), r = e.target.closest('[data-rem]');
  if (t) { const i = +t.getAttribute('data-bi'); if (i === bi) { openCourse(BILL[i].c); return; } bi = i; renderBill(); schedule(); }
  if (r) { const id = r.getAttribute('data-rem'); S.reminded[id] = !S.reminded[id]; save(); toast(S.reminded[id] ? 'Agregado a tu lista' : 'Quitado de tu lista'); renderWeek(); }
});
function schedule(){
  clearTimeout(bTimer); if (bPaused || bHold) return;
  bTimer = setTimeout(() => { if (currentView === 'home') { bi = (bi + 1) % BILL.length; renderBill(); } schedule(); }, 5000);
}
(function(){
  const bill = $('#nxBill'), pause = $('#nxPause');
  $('#nxFirma').src = IMG.firma;
  const hold = on => { bHold = on; bill.classList.toggle('hold', on); if (on) clearTimeout(bTimer); else { renderWeek(); schedule(); } };
  bill.addEventListener('mouseenter', () => hold(true));
  bill.addEventListener('mouseleave', () => hold(false));
  bill.addEventListener('focusin', () => { if (!bHold) hold(true); });
  bill.addEventListener('focusout', e => { if (!bill.contains(e.relatedTarget)) hold(false); });
  const sync = () => { pause.textContent = bPaused ? 'Reanudar' : 'Pausar'; pause.setAttribute('aria-pressed', String(bPaused)); };
  pause.addEventListener('click', () => { bPaused = !bPaused; sync(); renderWeek(); schedule(); }); sync();
  $('#nxPlay').addEventListener('click', () => openCourse(BILL[bi].c));
  $('#nxInfo').addEventListener('click', () => showInfo(BILL[bi].c));
})();
function showInfo(id){
  const c = byId(id);
  openModal('<h3>' + esc(c.title) + '</h3><p class="muted">' + esc(c.desc) + '</p><ol class="nx-mods">' + c.modules.map(m => '<li><b>' + esc(m.t) + '</b><span>' + m.lessons.length + ' lecciones</span></li>').join('') + '</ol>' +
    (c.material ? '<p class="muted">Incluye: ' + esc(c.material.name) + ' (PDF descargable).</p>' : '') +
    '<div class="cta-row" style="margin-top:16px"><button class="btn btn-play" id="infoPlay">' + SV.play + ' Ver ahora</button></div>');
  $('#infoPlay').addEventListener('click', () => { closeModal(); openCourse(id); });
}

/* ================= inicio ================= */
function renderHome(){
  const visible = S.courses.filter(canSee);
  let cont = visible.filter(c => { const p = pctOf(c); return p > 0 && p < 100; });
  if (!cont.length && visible.length) cont = [visible[0]];
  $('#rowContinue').innerHTML = cont.length ? cont.map(c => {
    const fp = firstPending(c), les = (c.modules[fp[0]] || {lessons:[]}).lessons[fp[1]], left = totalLessons(c) - doneCount(c);
    return '<button class="nxc" data-open-course="' + c.id + '">' + art(c, {progress:true}) + '<span class="cap"><b>' + esc(les ? les.t : c.title) + '</b>Módulo ' + (fp[0] + 1) + ', te quedan ' + left + ' lecciones</span></button>';
  }).join('') : '<p class="empty-row">Cuando empieces un curso, aparecerá aquí.</p>';
  const recent = S.courses.filter(c => !c.extra).slice().sort((a, b) => b.addedAt - a.addedAt);
  $('#rowRecent').innerHTML = recent.map(c => '<button class="nxc" data-open-course="' + c.id + '">' + art(c, {badge:c.letra ? 'Pilar ' + c.letra : 'Nuevo', locked:!canSee(c)}) + '<span class="cap"><b>' + esc(pillarName(c)) + '</b>' + totalLessons(c) + ' lecciones' + (c.material ? ', con cuaderno' : '') + '</span></button>').join('');
  const next = S.courses.filter(c => pctOf(c) === 0 && cont.indexOf(c) < 0);
  $('#rowForYou').innerHTML = (next.length ? next : S.courses).map(c => '<button class="nxc" data-open-course="' + c.id + '">' + art(c, {badge:c.extra ? 'Extra' : '', locked:!canSee(c)}) + '<span class="cap"><b>' + esc(pillarName(c)) + '</b>' + esc(nMod(c)) + '</span></button>').join('');
  const ns = nextSession();
  $('#rowLive').innerHTML = SESSIONS.map(s => '<button class="nxc" data-nav="envivo">' + art({title:s.short, img:s.img, pos:s.pos}, {badge:s === ns.s ? 'Próxima' : 'En vivo'}) + '<span class="cap"><b>' + esc(s.title) + '</b>' + s.label + ', ' + s.hora + ' CDMX, por Zoom</span></button>').join('');
  renderHomeComm();
}
function renderHomeComm(){
  $('#homePosts').innerHTML = sortedPosts().slice(0, 3).map(p => {
    const a = member(p.by) || {n:'Miembro'}, rc = rxCount(p);
    return '<button class="nx-post" data-nav="comunidad"><span class="avatar">' + esc(initials(a.n)) + '</span><span><span class="nx-post-h"><b>' + esc(a.n) + '</b><span>' + ago(p.ts) + '</span><span class="lvl">' + (p.pinned ? 'Fijado' : esc(p.cat)) + '</span></span><span class="nx-post-t">' + esc(p.text) + '</span><span class="nx-post-a">' + rc + ' reacciones, ' + commentCount(p) + ' comentarios</span></span></button>';
  }).join('');
  $('#homeLb').innerHTML = lbHTML(ranking().slice(0, 5));
}

/* ================= aula ================= */
let aulaFilter = 'all';
function renderAulaChips(){
  const chips = [['all', 'Todos'], ['inicio', 'Empieza aquí']].concat(Object.keys(PILARES).map(k => [k, k + ': ' + PILARES[k]])).concat([['extra', 'Extras']]);
  $('#aulaChips').innerHTML = chips.map(c => '<button class="chip" data-filter="' + c[0] + '" aria-pressed="' + (aulaFilter === c[0]) + '">' + esc(c[1]) + '</button>').join('');
}
$('#aulaChips').addEventListener('click', e => { const b = e.target.closest('[data-filter]'); if (!b) return; aulaFilter = b.getAttribute('data-filter'); renderAulaChips(); renderAula(); });
function renderAula(){
  const q = ($('#topSearch').value || '').toLowerCase().trim();
  const list = S.courses.filter(c => {
    const okF = aulaFilter === 'all' || (aulaFilter === 'inicio' && c.id === 'inicio') || (aulaFilter === 'extra' && c.extra) || c.letra === aulaFilter;
    const okQ = !q || (c.title + ' ' + c.desc + ' ' + lessonsOf(c).map(l => l.t).join(' ')).toLowerCase().indexOf(q) > -1;
    return okF && okQ;
  });
  const adm = isAdmin();
  $('#aulaAdminBar').hidden = !adm;
  $('#aulaGrid').innerHTML = list.map(c => {
    const p = pctOf(c), locked = !canSee(c), idx = S.courses.indexOf(c), vids = lessonsOf(c).filter(l => l.video).length;
    return '<div class="gcard' + (locked ? ' locked' : '') + '"><button class="gopen" data-open-course="' + c.id + '"><span class="cover"><img' + shiftCls(c) + ' src="' + IMG[c.img] + '" style="object-position:' + (c.pos || 'center') + '" alt="">' + (c.letra ? '<span class="pletter" aria-hidden="true">' + c.letra + '</span>' : '') + (locked ? '<span class="art-lock">' + SV.lock + ' Sin acceso</span>' : '') + '</span><span class="ginfo"><span class="tagrow"><span class="tag">' + esc(pillarName(c)) + '</span>' + (c.material ? '<span class="tag free">Con cuaderno</span>' : '') + (p === 100 ? '<span class="tag new">Completado</span>' : '') + '</span><h3>' + esc(c.title) + '</h3><p>' + esc(c.desc) + '</p><span class="pbar"><i style="width:' + p + '%"></i></span><span class="pmeta"><span class="left">' + p + '%, ' + doneCount(c) + ' de ' + totalLessons(c) + ' lecciones</span><span>' + nMod(c) + '</span></span></span></button>' +
      (adm ? '<div class="gadmin"><span class="gvid">' + vids + ' de ' + totalLessons(c) + ' videos</span><button class="ibtn" data-cmove="' + c.id + ':-1" aria-label="Subir ' + esc(c.title) + '"' + (idx === 0 ? ' disabled' : '') + '>' + SV.up + '</button><button class="ibtn" data-cmove="' + c.id + ':1" aria-label="Bajar ' + esc(c.title) + '"' + (idx === S.courses.length - 1 ? ' disabled' : '') + '>' + SV.down + '</button><button class="btn btn-ghost2 sm" data-cedit="' + c.id + '">' + SV.edit + ' Editar</button></div>' : '') + '</div>';
  }).join('');
  $('#aulaEmpty').style.display = list.length ? 'none' : 'block';
}
$('#aulaGrid').addEventListener('click', e => {
  const mv = e.target.closest('[data-cmove]'), ed = e.target.closest('[data-cedit]');
  if (mv) { const [id, d] = mv.getAttribute('data-cmove').split(':'); move(S.courses, S.courses.findIndex(c => c.id === id), +d); save(); renderAll(); toast('Orden de cursos actualizado'); }
  if (ed) { editMode = true; openCourse(ed.getAttribute('data-cedit')); }
});
$('#topSearch').addEventListener('input', function(){ renderAula(); if (this.value) showView('aula'); });
$('#newCourseBtn').addEventListener('click', () => {
  const id = 'curso-' + Date.now().toString(36);
  S.courses.push({id, letra:'', img:'hero', pos:'center', title:'Curso nuevo', desc:'Describe en una línea qué logra la persona con este curso.', material:null, addedAt:Date.now(), modules:[{id:id + '-m0', t:'Módulo 1', lessons:[]}]});
  save(); editMode = true; openCourse(id); toast('Curso creado: ponle título y agrega sus lecciones');
});
function move(arr, i, d){ const j = i + d; if (i < 0 || j < 0 || j >= arr.length) return false; const t = arr[i]; arr[i] = arr[j]; arr[j] = t; return true; }

/* ================= curso: reproductor ================= */
let currentCourse = null, currentLesson = [0, 0], editMode = false;
function openCourse(id){
  const c = byId(id); if (!c) return;
  if (!canSee(c)) {
    openModal('<h3>' + SV.lock + ' Este curso no está en tu acceso</h3><p class="muted">' + (me().status === 'activo' ? 'Tu membresía no incluye “' + esc(c.title) + '”. Pídele al equipo de Rui que lo active.' : 'Tu membresía no está activa. Cuando el equipo la reactive, vuelves a ver todos tus cursos.') + '</p><button class="btn btn-play" data-close>Entendido</button>');
    return;
  }
  currentCourse = c; currentLesson = firstPending(c); if (!isAdmin()) editMode = false;
  renderCourse(); showView('curso');
}
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
function bunnyLib(){ return (S.bunny && S.bunny.libraryId) || serverLib || ''; }
function playerHTML(c, les){
  const lib = bunnyLib();
  if (les && les.video && lib) return '<div class="screen video"><iframe src="https://player.mediadelivery.net/embed/' + encodeURIComponent(lib) + '/' + encodeURIComponent(les.video) + '?autoplay=false&preload=false&responsive=true" title="' + esc(les.t) + '" loading="lazy" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>';
  return '<div class="screen" style="background-image:url(\'' + IMG[c.img] + '\');background-position:' + (c.pos || 'center') + '"><div class="pending"><b>' + (les ? esc(les.t) : 'Sin lecciones todavía') + '</b><span>' + (les && les.video && !lib ? 'El video ya está en Bunny, falta poner el ID de la biblioteca en Admin, Bunny Stream.' : 'El video de esta lección se publica pronto.') + '</span></div></div>';
}
function renderCourse(){
  const c = currentCourse; if (!c) return;
  const p = pctOf(c), adm = isAdmin();
  let [m, l] = currentLesson; if (!c.modules[m]) m = 0; const mod = c.modules[m] || {lessons:[]}; if (!mod.lessons[l]) l = 0;
  const les = mod.lessons[l];
  let h = '<div class="course-top"><div class="ct-text"><span class="tag">' + esc(pillarName(c)) + '</span><h2>' + esc(c.title) + '</h2><p class="muted">' + esc(c.desc) + '</p></div><div class="ct-num"><b>' + p + '%</b><span>' + doneCount(c) + ' de ' + totalLessons(c) + ' lecciones</span></div></div>';
  if (adm) h += '<div class="editbar"><button class="btn ' + (editMode ? 'btn-play' : 'btn-glass') + ' sm" id="toggleEdit">' + SV.edit + (editMode ? ' Terminar de editar' : ' Editar curso y videos') + '</button><span class="muted">Solo los administradores ven esta barra.</span></div>';
  if (adm && editMode) { h += editorHTML(c); $('#courseDetail').innerHTML = h; bindEditor(c); bindToggle(); return; }
  h += '<div class="pbar big"><i style="width:' + p + '%"></i></div>';
  h += '<div class="player">' + playerHTML(c, les) + '<div class="controls">' +
    (les ? '<div class="nowplaying"><span>Módulo ' + (m + 1) + ', lección ' + (l + 1) + ', ' + esc(les.dur) + ', ' + esc(les.type.toLowerCase()) + '</span><b>' + esc(les.t) + '</b>' + (les.desc ? '<p>' + esc(les.desc) + '</p>' : '') + '</div>' : '') +
    '<div class="ctl-row">' + (les ? '<button class="btn ' + (S.done[les.id] ? 'btn-gold' : 'btn-play') + ' sm" id="markBtn">' + (S.done[les.id] ? SV.check + ' Vista, tocar para desmarcar' : 'Marcar como vista') + '</button><button class="btn btn-glass sm" id="nextBtn">Siguiente lección</button>' : '') +
    (les && les.mat ? '<a class="btn btn-glass sm" href="' + esc(les.mat) + '" target="_blank" rel="noopener" download>' + SV.file + ' Material de la lección</a>' : '') +
    (c.material ? '<a class="btn btn-glass sm" href="materiales/' + esc(c.material.file) + '" target="_blank" rel="noopener" download>' + SV.file + ' Descargar ' + esc(c.material.name) + '</a>' : '') + '</div></div></div>';
  h += '<h3 class="sec-h">Módulos del curso</h3>';
  c.modules.forEach((mo, mi) => {
    const md = mo.lessons.filter(x => S.done[x.id]).length;
    h += '<div class="module' + (mi === m ? ' open' : '') + '"><button class="module-head" data-module="' + mi + '" aria-expanded="' + (mi === m) + '"><span class="mnum">' + (mi + 1) + '</span><span class="mt"><b>' + esc(mo.t) + '</b><span>' + mo.lessons.length + ' lecciones, ' + md + ' vistas</span></span><span class="chev" aria-hidden="true">' + SV.down + '</span></button><div class="module-body">';
    mo.lessons.forEach((x, li) => {
      const isDone = S.done[x.id], playing = mi === m && li === l;
      h += '<button class="lesson' + (isDone ? ' done' : '') + (playing ? ' playing' : '') + '" data-lesson="' + mi + ':' + li + '"><span class="numb">' + (isDone ? SV.check : SV.play) + '</span><span class="lt"><b>' + esc(x.t) + '</b><span>' + esc(x.type) + (x.video ? '' : ', video pendiente') + '</span></span><span class="dur">' + esc(x.dur) + '</span></button>';
    });
    if (!mo.lessons.length) h += '<p class="muted pad">Este módulo todavía no tiene lecciones.</p>';
    h += '</div></div>';
  });
  $('#courseDetail').innerHTML = h;
  bindToggle();
  if (les) {
    $('#markBtn').addEventListener('click', () => { S.done[les.id] = !S.done[les.id]; if (S.done[les.id]) { me().pts += 5; if (pctOf(c) === 100) { me().pts += 50; toast('¡Curso completado! +50 pts para tu ranking'); } } save(); renderCourse(); renderHome(); renderAula(); renderRole(); });
    $('#nextBtn').addEventListener('click', () => { let nl = l + 1, nm = m; while (nm < c.modules.length && nl >= c.modules[nm].lessons.length) { nm++; nl = 0; } if (nm >= c.modules.length) { toast('Ya estás en la última lección del curso'); return; } currentLesson = [nm, nl]; renderCourse(); window.scrollTo({top:0, behavior:RM ? 'auto' : 'smooth'}); });
  }
  $$('[data-module]').forEach(hd => hd.addEventListener('click', () => { const box = hd.parentElement; box.classList.toggle('open'); hd.setAttribute('aria-expanded', box.classList.contains('open')); }));
  $$('[data-lesson]').forEach(b => b.addEventListener('click', () => { const pr = b.getAttribute('data-lesson').split(':'); currentLesson = [+pr[0], +pr[1]]; renderCourse(); window.scrollTo({top:0, behavior:RM ? 'auto' : 'smooth'}); }));
}
function bindToggle(){ const t = $('#toggleEdit'); if (t) t.addEventListener('click', () => { editMode = !editMode; renderCourse(); }); }

/* ================= curso: editor del administrador ================= */
const IMG_CHOICES = [['marca','Escenario con cámara'],['hero','Escenario, saco claro'],['comunica','Escenario, traje vino'],['contenido','Estudio con aro de luz'],['invictus','Sala de juntas'],['historia','Retrato, saco claro'],['estudio','Retrato con sombrero'],['impacto','Retrato, traje vino'],['haz','Mozambique a México'],['angeles','Atardecer con alas']];
function editorHTML(c){
  let h = '<div class="editor"><div class="ed-card"><h3>Datos del curso</h3><div class="fgrid">' +
    '<label>Título<input data-cf="title" value="' + esc(c.title) + '"></label>' +
    '<label>Pilar<select data-cf="letra"><option value="">Sin pilar</option>' + Object.keys(PILARES).map(k => '<option value="' + k + '"' + (c.letra === k ? ' selected' : '') + '>' + k + ': ' + PILARES[k] + '</option>').join('') + '</select></label>' +
    '<label class="full">Descripción<textarea data-cf="desc" rows="2">' + esc(c.desc) + '</textarea></label>' +
    '<label>Portada<select data-cf="img">' + IMG_CHOICES.map(o => '<option value="' + o[0] + '"' + (c.img === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>' +
    '<label>Cuaderno descargable (archivo en /materiales)<input data-cf="matfile" value="' + esc(c.material ? c.material.file : '') + '" placeholder="L-cuaderno-liderazgo.pdf"></label>' +
    '</div><div class="ed-actions"><button class="btn btn-ghost2 sm danger" id="delCourse">' + SV.trash + ' Eliminar curso</button></div></div>';
  c.modules.forEach((mo, mi) => {
    h += '<div class="ed-card"><div class="ed-mod"><span class="mnum">' + (mi + 1) + '</span><input class="grow" data-mt="' + mi + '" value="' + esc(mo.t) + '" aria-label="Título del módulo ' + (mi + 1) + '">' +
      '<button class="ibtn" data-mmove="' + mi + ':-1" aria-label="Subir módulo"' + (mi === 0 ? ' disabled' : '') + '>' + SV.up + '</button><button class="ibtn" data-mmove="' + mi + ':1" aria-label="Bajar módulo"' + (mi === c.modules.length - 1 ? ' disabled' : '') + '>' + SV.down + '</button><button class="ibtn danger" data-mdel="' + mi + '" aria-label="Eliminar módulo">' + SV.trash + '</button></div>';
    mo.lessons.forEach((x, li) => {
      h += '<div class="ed-les" data-les="' + mi + ':' + li + '"><div class="ed-les-main"><input class="grow" data-lf="t" value="' + esc(x.t) + '" aria-label="Título de la lección"><input class="dur" data-lf="dur" value="' + esc(x.dur) + '" aria-label="Duración"><select data-lf="type" aria-label="Tipo">' + ['Video', 'Taller', 'En vivo', 'Recurso'].map(t => '<option' + (x.type === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' +
        '<button class="ibtn" data-lmove="-1" aria-label="Subir lección"' + (mi === 0 && li === 0 ? ' disabled' : '') + '>' + SV.up + '</button><button class="ibtn" data-lmove="1" aria-label="Bajar lección"' + (mi === c.modules.length - 1 && li === mo.lessons.length - 1 ? ' disabled' : '') + '>' + SV.down + '</button><button class="ibtn danger" data-ldel aria-label="Eliminar lección">' + SV.trash + '</button></div>' +
        '<div class="ed-les-video"><span class="vstate ' + (x.video ? 'ok' : '') + '">' + (x.video ? SV.check + ' Video: ' + esc(x.video.slice(0, 8)) + '…' : 'Sin video') + '</span>' +
        '<label class="btn btn-glass sm filebtn">' + SV.upload + ' Subir video<input type="file" accept="video/*" data-vup hidden></label>' +
        '<button class="btn btn-ghost2 sm" data-vid>Pegar ID de Bunny</button><button class="btn btn-ghost2 sm" data-vpick>Elegir de la biblioteca</button>' +
        '<input class="matin" data-lf="mat" value="' + esc(x.mat || '') + '" placeholder="Material extra: URL o materiales/archivo.pdf" aria-label="Material de la lección"></div>' +
        '<div class="upbar" hidden><i></i><span></span></div></div>';
    });
    h += '<button class="btn btn-ghost2 sm" data-ladd="' + mi + '">' + SV.plus + ' Agregar lección</button></div>';
  });
  h += '<button class="btn btn-glass" id="addModule">' + SV.plus + ' Agregar módulo</button><p class="muted">Los cambios se guardan solos. El orden aquí es el orden que ven los miembros.</p></div>';
  return h;
}
function bindEditor(c){
  const root = $('#courseDetail');
  const persist = (msg) => { save(); renderAula(); renderHome(); if (msg) toast(msg); };
  root.addEventListener('change', onChange); root.addEventListener('click', onClick);
  function lesAt(el){ const w = el.closest('[data-les]'); if (!w) return null; const [mi, li] = w.getAttribute('data-les').split(':').map(Number); return {mi, li, x:c.modules[mi].lessons[li], w}; }
  function onChange(e){
    const t = e.target;
    if (t.matches('[data-cf]')) {
      const f = t.getAttribute('data-cf');
      if (f === 'matfile') c.material = t.value.trim() ? {file:t.value.trim(), name:(c.material && c.material.name) || ('Cuaderno: ' + c.title)} : null;
      else c[f] = t.value;
      if (f === 'img') c.pos = PORTRAIT[t.value] ? '50% 32%' : 'center';
      persist('Guardado');
    } else if (t.matches('[data-mt]')) { c.modules[+t.getAttribute('data-mt')].t = t.value; persist('Guardado'); }
    else if (t.matches('[data-lf]')) { const L = lesAt(t); L.x[t.getAttribute('data-lf')] = t.value.trim(); persist('Guardado'); }
    else if (t.matches('[data-vup]')) { const L = lesAt(t); if (t.files[0]) uploadVideo(t.files[0], (c.letra ? c.letra + ' - ' : '') + L.x.t, L.w).then(id => { if (id) { L.x.video = id; save(); renderCourse(); } }); }
  }
  function onClick(e){
    const b = e.target.closest('button'); if (!b) return;
    const L = lesAt(b);
    if (b.id === 'delCourse') {
      if (!confirm('¿Eliminar el curso “' + c.title + '” y todas sus lecciones? Los videos siguen en Bunny.')) return;
      S.courses.splice(S.courses.indexOf(c), 1); root.removeEventListener('change', onChange); root.removeEventListener('click', onClick); persist('Curso eliminado'); showView('aula'); return;
    }
    if (b.id === 'addModule') { c.modules.push({id:uid('m'), t:'Módulo ' + (c.modules.length + 1), lessons:[]}); }
    else if (b.hasAttribute('data-mmove')) { const [mi, d] = b.getAttribute('data-mmove').split(':').map(Number); move(c.modules, mi, d); }
    else if (b.hasAttribute('data-mdel')) { const mi = +b.getAttribute('data-mdel'); if (c.modules[mi].lessons.length && !confirm('¿Eliminar el módulo “' + c.modules[mi].t + '” y sus lecciones?')) return; c.modules.splice(mi, 1); }
    else if (b.hasAttribute('data-ladd')) { const mi = +b.getAttribute('data-ladd'); c.modules[mi].lessons.push({id:uid(c.id + '-'), t:'Lección nueva', dur:'10 min', type:'Video', desc:'', video:'', mat:''}); }
    else if (b.hasAttribute('data-lmove') && L) {
      const d = +b.getAttribute('data-lmove'), mod = c.modules[L.mi];
      if (!move(mod.lessons, L.li, d)) { // cruza al módulo vecino
        const nm = c.modules[L.mi + d]; if (!nm) return; mod.lessons.splice(L.li, 1); if (d < 0) nm.lessons.push(L.x); else nm.lessons.unshift(L.x);
      }
    }
    else if (b.hasAttribute('data-ldel') && L) { if (!confirm('¿Eliminar la lección “' + L.x.t + '”?')) return; c.modules[L.mi].lessons.splice(L.li, 1); }
    else if (b.hasAttribute('data-vid') && L) { const v = prompt('Pega el ID del video de Bunny Stream (Video ID / GUID):', L.x.video || ''); if (v === null) return; L.x.video = v.trim(); }
    else if (b.hasAttribute('data-vpick') && L) { pickFromLibrary(L.x); return; }
    else return;
    root.removeEventListener('change', onChange); root.removeEventListener('click', onClick);
    persist('Guardado'); renderCourse();
  }
}

/* ================= Bunny Stream ================= */
let serverLib = '', apiOk = null;
const adminKey = () => sessionStorage.getItem('legado-admin-key') || '';
async function api(action, opts){
  opts = opts || {};
  const r = await fetch('/api/bunny?action=' + action, {method:opts.body ? 'POST' : 'GET', headers:Object.assign({'content-type':'application/json'}, adminKey() ? {'x-admin-key':adminKey()} : {}), body:opts.body ? JSON.stringify(opts.body) : undefined});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('Error ' + r.status));
  return j;
}
async function checkApi(){
  if (location.protocol === 'file:') { apiOk = false; return; }
  try { const j = await api('config'); apiOk = !!j.configured; serverLib = j.libraryId || ''; } catch (e) { apiOk = false; }
  if (currentView === 'admin') renderAdmin();
}
function loadTus(){
  if (window.tus) return Promise.resolve(window.tus);
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tus-js-client@4/dist/tus.min.js'; s.onload = () => res(window.tus); s.onerror = () => rej(new Error('No se pudo cargar el cargador de videos')); document.head.appendChild(s); });
}
async function uploadVideo(file, title, wrap){
  if (!apiOk) { toast('Para subir videos desde aquí, configura Bunny en Vercel (ver Admin, Bunny Stream). Mientras, sube el video en Bunny y pega su ID.'); return; }
  if (!adminKey()) { closeModal(); toast('Escribe la clave de administrador en Admin, Bunny Stream'); adminTab = 'bunny'; showView('admin'); return; }
  const bar = wrap.querySelector('.upbar'), fill = bar.querySelector('i'), lbl = bar.querySelector('span');
  bar.hidden = false; lbl.textContent = 'Preparando…';
  try {
    const sig = await api('create', {body:{title}});
    const tus = await loadTus();
    await new Promise((res, rej) => {
      const up = new tus.Upload(file, {
        endpoint:'https://video.bunnycdn.com/tusupload', retryDelays:[0, 3000, 5000, 10000, 20000],
        headers:{AuthorizationSignature:sig.signature, AuthorizationExpire:String(sig.expire), VideoId:sig.videoId, LibraryId:String(sig.libraryId)},
        metadata:{filetype:file.type, title},
        onError:rej, onSuccess:res,
        onProgress:(a, t) => { const p = Math.round(a / t * 100); fill.style.transform = 'scaleX(' + (p / 100) + ')'; lbl.textContent = 'Subiendo ' + p + '%'; },
      });
      up.findPreviousUploads().then(prev => { if (prev.length) up.resumeFromPreviousUpload(prev[0]); up.start(); });
    });
    if (!S.bunny.libraryId) S.bunny.libraryId = String(sig.libraryId); save();
    lbl.textContent = 'Listo'; toast('Video subido. Bunny lo está procesando; en unos minutos se puede ver.');
    return sig.videoId;
  } catch (e) { lbl.textContent = 'Error: ' + e.message; toast('No se pudo subir: ' + e.message); return null; }
}
async function pickFromLibrary(les){
  if (!apiOk) { toast('La biblioteca se consulta cuando Bunny está configurado en Vercel. Mientras, usa “Pegar ID de Bunny”.'); return; }
  openModal('<h3>Videos en Bunny Stream</h3><p class="muted">Cargando…</p>', true);
  try {
    const j = await api('list');
    const used = {}; S.courses.forEach(c => lessonsOf(c).forEach(l => { if (l.video) used[l.video] = l.t; }));
    $('#modalBody').innerHTML = '<h3>Videos en Bunny Stream</h3>' + (j.items.length ? '<div class="vlist">' + j.items.map(v => '<button class="vrow" data-pickv="' + esc(v.guid) + '"><b>' + esc(v.title) + '</b><span>' + Math.round((v.length || 0) / 60) + ' min, ' + (v.status === 4 ? 'listo' : 'procesando') + (used[v.guid] ? ', usado en “' + esc(used[v.guid]) + '”' : '') + '</span></button>').join('') + '</div>' : '<p class="muted">La biblioteca está vacía.</p>');
    $$('[data-pickv]').forEach(b => b.addEventListener('click', () => { les.video = b.getAttribute('data-pickv'); save(); closeModal(); renderCourse(); toast('Video asignado a la lección'); }));
  } catch (e) { $('#modalBody').innerHTML = '<h3>Videos en Bunny Stream</h3><p class="muted">No se pudo leer la biblioteca: ' + esc(e.message) + '</p>'; }
}

/* ================= admin ================= */
let adminTab = 'miembros', mQuery = '', mStatus = 'all';
const STATUS = {activo:'Activo', pausado:'En pausa', baja:'Baja'};
function renderAdmin(){
  if (!isAdmin()) return;
  $$('[data-atab]').forEach(b => b.setAttribute('aria-selected', String(b.getAttribute('data-atab') === adminTab)));
  const box = $('#adminBody');
  if (adminTab === 'miembros') box.innerHTML = adminMembers();
  else if (adminTab === 'bunny') box.innerHTML = adminBunny();
  else box.innerHTML = adminData();
}
$('#adminTabs').addEventListener('click', e => { const b = e.target.closest('[data-atab]'); if (!b) return; adminTab = b.getAttribute('data-atab'); renderAdmin(); });
function adminMembers(){
  const list = S.members.filter(m => !m.staff).filter(m => (mStatus === 'all' || m.status === mStatus) && (!mQuery || (m.n + ' ' + m.email + ' ' + m.wa).toLowerCase().indexOf(mQuery) > -1));
  const cnt = s => S.members.filter(m => !m.staff && m.status === s).length;
  const accessTxt = m => m.access === 'all' ? 'Toda la academia' : (m.access.length + ' de ' + S.courses.length + ' cursos');
  return '<div class="astats"><div><b>' + cnt('activo') + '</b><span>Activos</span></div><div><b>' + cnt('pausado') + '</b><span>En pausa</span></div><div><b>' + cnt('baja') + '</b><span>Bajas</span></div></div>' +
    '<div class="atools"><input type="search" id="mSearch" placeholder="Buscar por nombre, correo o WhatsApp" value="' + esc(mQuery) + '" aria-label="Buscar miembros"><select id="mStatus" aria-label="Filtrar por estado"><option value="all">Todos los estados</option>' + Object.keys(STATUS).map(k => '<option value="' + k + '"' + (mStatus === k ? ' selected' : '') + '>' + STATUS[k] + '</option>').join('') + '</select><button class="btn btn-play sm" id="mAdd">' + SV.plus + ' Agregar miembro</button><button class="btn btn-glass sm" id="mCsv">Exportar CSV</button></div>' +
    (list.length ? '<div class="tablewrap"><table class="atable"><thead><tr><th scope="col">Miembro</th><th scope="col">WhatsApp</th><th scope="col">Estado</th><th scope="col">Acceso</th><th scope="col">Alta</th><th scope="col"><span class="sr">Acciones</span></th></tr></thead><tbody>' + list.map(m =>
      '<tr><td><div class="mcell"><span class="avatar sm">' + esc(initials(m.n)) + '</span><span><b>' + esc(m.n) + '</b><span>' + esc(m.email) + '</span></span></div></td><td>' + esc(m.wa) + '</td><td><span class="st st-' + m.status + '">' + STATUS[m.status] + '</span></td><td>' + accessTxt(m) + (m.role === 'admin' ? '<br><span class="muted">Administrador</span>' : '') + '</td><td>' + fmtDate(m.since) + '</td><td class="acts"><button class="btn btn-ghost2 sm" data-medit="' + m.id + '">Editar</button>' +
      (m.status === 'baja' ? '<button class="btn btn-ghost2 sm" data-mstat="' + m.id + ':activo">Reactivar</button>' : '<button class="btn btn-ghost2 sm danger" data-mstat="' + m.id + ':baja">Dar de baja</button>') + '</td></tr>').join('') + '</tbody></table></div>'
      : '<p class="empty-row">Ningún miembro coincide con la búsqueda.</p>') +
    '<p class="muted">La cuenta “Tú” es la del usuario de prueba: si cambias aquí su estado o sus accesos, lo ves al elegir “Ver la plataforma como miembro” en tu cuenta.</p>';
}
function memberForm(m){
  const isNew = !m; m = m || {n:'', email:'', wa:'', status:'activo', access:'all', role:'miembro'};
  const some = m.access !== 'all';
  return '<h3>' + (isNew ? 'Agregar miembro' : 'Editar miembro') + '</h3><form id="mForm" novalidate><div class="fgrid">' +
    '<label>Nombre completo<input name="n" required value="' + esc(m.n) + '" autocomplete="off"></label>' +
    '<label>Correo<input name="email" type="email" required value="' + esc(m.email) + '" autocomplete="off"></label>' +
    '<label>WhatsApp<input name="wa" type="tel" value="' + esc(m.wa) + '" placeholder="+52 33 1234 5678"></label>' +
    '<label>Estado<select name="status">' + Object.keys(STATUS).map(k => '<option value="' + k + '"' + (m.status === k ? ' selected' : '') + '>' + STATUS[k] + '</option>').join('') + '</select></label>' +
    '<label>Rol<select name="role"><option value="miembro"' + (m.role !== 'admin' ? ' selected' : '') + '>Miembro</option><option value="admin"' + (m.role === 'admin' ? ' selected' : '') + '>Administrador</option></select></label>' +
    '</div><fieldset class="access"><legend>Acceso a cursos</legend><label class="radio"><input type="radio" name="acc" value="all"' + (!some ? ' checked' : '') + '> Toda la academia</label><label class="radio"><input type="radio" name="acc" value="some"' + (some ? ' checked' : '') + '> Solo cursos elegidos</label>' +
    '<div class="acc-list"' + (some ? '' : ' hidden') + '>' + S.courses.map(c => '<label class="radio"><input type="checkbox" name="c" value="' + c.id + '"' + (some && m.access.indexOf(c.id) > -1 ? ' checked' : '') + '> ' + esc(c.title) + '</label>').join('') + '</div></fieldset>' +
    '<p class="ferr" id="mErr" role="alert"></p><div class="cta-row"><button class="btn btn-play" type="submit">' + (isNew ? 'Agregar' : 'Guardar cambios') + '</button>' + (!isNew && m.id !== 'tu' ? '<button class="btn btn-ghost2 danger" type="button" id="mDel">' + SV.trash + ' Eliminar</button>' : '') + '</div></form>';
}
function openMemberForm(id){
  const m = id ? member(id) : null;
  openModal(memberForm(m), true);
  const f = $('#mForm');
  f.addEventListener('change', e => { if (e.target.name === 'acc') f.querySelector('.acc-list').hidden = e.target.value !== 'some'; });
  f.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(f), n = (d.get('n') || '').trim(), email = (d.get('email') || '').trim();
    if (!n) { $('#mErr').textContent = 'Escribe el nombre.'; f.n.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $('#mErr').textContent = 'Revisa el correo: falta algo, como la @ o el dominio.'; f.email.focus(); return; }
    if (S.members.some(x => x.email.toLowerCase() === email.toLowerCase() && x !== m)) { $('#mErr').textContent = 'Ya hay un miembro con ese correo.'; f.email.focus(); return; }
    const access = d.get('acc') === 'all' ? 'all' : d.getAll('c');
    if (access !== 'all' && !access.length) { $('#mErr').textContent = 'Elige al menos un curso, o da acceso a toda la academia.'; return; }
    const vals = {n, email, wa:(d.get('wa') || '').trim(), status:d.get('status'), role:d.get('role'), access};
    if (m) Object.assign(m, vals); else S.members.push(Object.assign({id:uid('m'), since:new Date().toISOString().slice(0, 10), pts:0, lvl:1}, vals));
    save(); closeModal(); renderAll(); toast(m ? 'Cambios guardados' : 'Miembro agregado');
  });
  const del = $('#mDel'); if (del) del.addEventListener('click', () => { if (!confirm('¿Eliminar a ' + m.n + '? Esto borra su registro; para quitarle el acceso sin borrarlo usa “Dar de baja”.')) return; S.members.splice(S.members.indexOf(m), 1); save(); closeModal(); renderAll(); toast('Miembro eliminado'); });
}
function adminBunny(){
  const lib = bunnyLib();
  return '<div class="ed-card"><h3>Estado de la conexión</h3>' +
    (apiOk ? '<p class="okline">' + SV.check + ' El servidor está conectado a Bunny Stream (biblioteca ' + esc(serverLib) + '). Puedes subir videos desde el Aula.</p>' :
      '<p>Todavía no está conectada la subida directa. Para activarla, en Vercel, Settings, Environment Variables, agrega:</p><ul class="steps"><li><code>BUNNY_LIBRARY_ID</code>: el ID de tu biblioteca de video (en Bunny, Stream, tu biblioteca, API).</li><li><code>BUNNY_API_KEY</code>: la API Key de esa biblioteca (misma pantalla). Es secreta: solo va en Vercel.</li><li><code>ADMIN_KEY</code>: una clave que inventes; los administradores la escriben abajo para poder subir.</li></ul><p class="muted">Después vuelve a desplegar. Mientras tanto puedes subir videos en el panel de Bunny y pegar su ID en cada lección.</p>') +
    '</div><div class="ed-card"><h3>Ajustes</h3><div class="fgrid"><label>ID de la biblioteca (para reproducir)<input id="bLib" value="' + esc(S.bunny.libraryId || '') + '" placeholder="' + esc(serverLib || 'Ej. 123456') + '"></label><label>Clave de administrador (solo para subir; se borra al cerrar el navegador)<input id="bKey" type="password" value="' + esc(adminKey()) + '" autocomplete="off"></label></div><div class="cta-row"><button class="btn btn-play sm" id="bSave">Guardar</button></div><p class="muted">Reproductor en uso: ' + (lib ? 'biblioteca ' + esc(lib) : 'sin biblioteca') + '. Videos asignados: ' + S.courses.reduce((a, c) => a + lessonsOf(c).filter(l => l.video).length, 0) + ' de ' + S.courses.reduce((a, c) => a + totalLessons(c), 0) + ' lecciones.</p></div>';
}
function adminData(){
  return '<div class="ed-card"><h3>Datos de esta plataforma de prueba</h3><p>Por ahora, cursos, miembros y publicaciones se guardan en este navegador. Para que todos los miembros vean lo mismo y entren con su correo hace falta conectar una base de datos y un inicio de sesión.</p><div class="cta-row"><button class="btn btn-glass sm" id="dExport">Descargar respaldo (JSON)</button><label class="btn btn-glass sm filebtn">Cargar respaldo<input type="file" accept="application/json" id="dImport" hidden></label><button class="btn btn-ghost2 sm danger" id="dReset">Restablecer datos de prueba</button></div></div>';
}
$('#adminBody').addEventListener('input', e => { if (e.target.id === 'mSearch') { mQuery = e.target.value.toLowerCase().trim(); const pos = e.target.selectionStart; renderAdmin(); const s = $('#mSearch'); s.focus(); s.setSelectionRange(pos, pos); } });
$('#adminBody').addEventListener('change', e => {
  if (e.target.id === 'mStatus') { mStatus = e.target.value; renderAdmin(); }
  if (e.target.id === 'dImport' && e.target.files[0]) { const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (d.v !== 1 || !d.courses) throw 0; S = d; S.role = 'admin'; save(); renderAll(); toast('Respaldo cargado'); } catch (x) { toast('Ese archivo no es un respaldo de LEGADO'); } }; r.readAsText(e.target.files[0]); }
});
$('#adminBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'mAdd') openMemberForm();
  else if (b.hasAttribute('data-medit')) openMemberForm(b.getAttribute('data-medit'));
  else if (b.hasAttribute('data-mstat')) { const [id, st] = b.getAttribute('data-mstat').split(':'), m = member(id); if (st === 'baja' && !confirm('¿Dar de baja a ' + m.n + '? Pierde el acceso a cursos y mentorías, pero su registro se queda.')) return; m.status = st; save(); renderAll(); toast(st === 'baja' ? m.n + ' quedó dado de baja' : m.n + ' está activo otra vez'); }
  else if (b.id === 'mCsv') {
    const rows = [['Nombre', 'Correo', 'WhatsApp', 'Estado', 'Acceso', 'Rol', 'Alta']].concat(S.members.filter(m => !m.staff).map(m => [m.n, m.email, m.wa, STATUS[m.status], m.access === 'all' ? 'Toda la academia' : m.access.join(' '), m.role, m.since]));
    download('miembros-legado.csv', '﻿' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n'), 'text/csv');
  }
  else if (b.id === 'bSave') { S.bunny.libraryId = $('#bLib').value.trim(); const k = $('#bKey').value.trim(); if (k) sessionStorage.setItem('legado-admin-key', k); else sessionStorage.removeItem('legado-admin-key'); save(); renderAdmin(); toast('Ajustes de Bunny guardados'); }
  else if (b.id === 'dExport') download('respaldo-legado.json', JSON.stringify(S), 'application/json');
  else if (b.id === 'dReset') { if (!confirm('¿Restablecer todo a los datos de prueba? Se pierden los cambios hechos en este navegador.')) return; S = seedState(); S.role = 'admin'; save(); renderAll(); toast('Datos de prueba restablecidos'); }
});
function download(name, text, type){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

/* ================= comunidad ================= */
let pFilter = 'all', draftImg = '';
const openComments = {};
const sortedPosts = () => S.posts.slice().sort((a, b) => (!!b.pinned - !!a.pinned) || (b.ts - a.ts));
const rxCount = p => Object.values(p.rx || {}).reduce((a, v) => a + v.length, 0);
const commentCount = p => p.comments.reduce((a, c) => a + 1 + c.replies.length, 0);
const myRx = p => Object.keys(p.rx || {}).find(k => p.rx[k].indexOf(S.me) > -1);
function rxSummary(p){
  const ks = Object.keys(p.rx || {}).filter(k => p.rx[k].length).sort((a, b) => p.rx[b].length - p.rx[a].length).slice(0, 3);
  if (!ks.length) return '';
  return '<span class="rx-sum">' + ks.map(k => '<span class="rx-ic rx-' + k + '" title="' + RX[k].n + '">' + RX[k].svg + '</span>').join('') + '<span>' + rxCount(p) + '</span></span>';
}
const avh = id => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return ' h' + (h % 4); };
const postImg = p => p.img || (p.imgKey && IMG[p.imgKey]) || '';
function commentHTML(p, c, isReply, parent){
  const a = member(c.by) || {n:'Miembro'}, liked = c.likes.indexOf(S.me) > -1, mine = c.by === S.me;
  return '<div class="cmt' + (isReply ? ' reply' : '') + '"><span class="avatar sm' + avh(c.by) + '">' + esc(initials(a.n)) + '</span><div class="cmt-b"><div class="cmt-bubble"><b>' + esc(a.n) + (a.staff ? ' <span class="lvl">Mentor</span>' : '') + '</b><p>' + esc(c.text) + '</p></div><div class="cmt-a"><span>' + ago(c.ts) + '</span><button class="lnk' + (liked ? ' on' : '') + '" data-clike="' + p.id + ':' + c.id + '" aria-pressed="' + liked + '">Me gusta' + (c.likes.length ? ' (' + c.likes.length + ')' : '') + '</button><button class="lnk" data-creply="' + p.id + ':' + (parent ? parent.id : c.id) + ':' + esc(a.n) + '">Responder</button>' + (mine || isAdmin() ? '<button class="lnk" data-cdel="' + p.id + ':' + c.id + '">Borrar</button>' : '') + '</div></div></div>';
}
function postHTML(p){
  const a = member(p.by) || {n:'Miembro'}, mine = myRx(p), open = openComments[p.id], cc = commentCount(p);
  let h = '<article class="post' + (p.pinned ? ' pinned' : '') + '" id="post-' + p.id + '"><div class="post-head"><span class="avatar' + avh(p.by) + '">' + esc(initials(a.n)) + '</span><div><b>' + esc(a.n) + (a.staff ? ' <span class="lvl">Mentor</span>' : '') + '</b><span>' + ago(p.ts) + (a.lvl && !a.staff ? ', nivel ' + a.lvl : '') + '</span></div><span class="lvl" style="margin-left:auto">' + (p.pinned ? 'Fijado' : esc(p.cat)) + '</span></div><p class="post-text">' + esc(p.text) + '</p>' +
    (postImg(p) ? '<button class="post-img" data-zoom="' + p.id + '" aria-label="Ver imagen completa"><img src="' + postImg(p) + '" alt="Imagen de la publicación de ' + esc(a.n) + '"></button>' : '') +
    '<div class="post-meta">' + rxSummary(p) + (cc ? '<button class="lnk" data-ctoggle="' + p.id + '">' + cc + ' comentarios</button>' : '') + '</div>' +
    '<div class="post-actions"><div class="rx-wrap"><button class="actbtn' + (mine ? ' on rx-' + mine : '') + '" data-rxquick="' + p.id + '" aria-label="' + (mine ? RX[mine].n + ', quitar reacción' : 'Me gusta') + '">' + (mine ? '<span class="rx-ic rx-' + mine + '">' + RX[mine].svg + '</span>' + RX[mine].n : '<span class="rx-ic">' + RX.like.svg + '</span>Me gusta') + '</button><button class="actbtn more" data-rxopen="' + p.id + '" aria-label="Elegir reacción" aria-expanded="false">+</button><div class="rx-pick" role="group" aria-label="Reacciones" hidden>' + REACTIONS.map(r => '<button class="rx-ic rx-' + r.k + '" data-rx="' + p.id + ':' + r.k + '" aria-label="' + r.n + '" title="' + r.n + '">' + r.svg + '</button>').join('') + '</div></div>' +
    '<button class="actbtn" data-ctoggle="' + p.id + '" aria-expanded="' + !!open + '">' + SV.chat + 'Comentar</button>' +
    (isAdmin() ? '<button class="actbtn" data-pin="' + p.id + '">' + SV.pin + (p.pinned ? 'Desfijar' : 'Fijar') + '</button>' : '') + (p.by === S.me || isAdmin() ? '<button class="actbtn" data-pdel="' + p.id + '">' + SV.trash + 'Borrar</button>' : '') + '</div>';
  if (open) {
    h += '<div class="cmts">' + p.comments.map(c => commentHTML(p, c, false) + c.replies.map(r => commentHTML(p, r, true, c)).join('')).join('') +
      '<form class="cform" data-cform="' + p.id + '"><span class="avatar sm">' + esc(initials(me().n === 'Tú (cuenta de prueba)' ? 'Tú' : me().n)) + '</span><input name="t" placeholder="Escribe un comentario…" aria-label="Escribe un comentario" autocomplete="off"><input type="hidden" name="parent"><button class="btn btn-play sm" type="submit">Enviar</button></form><p class="replying" hidden></p></div>';
  }
  return h + '</article>';
}
const seenPosts = new Set();
let newPost = '', popRx = null;
const revealIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; e.target.classList.add('in'); seenPosts.add(e.target.id); revealIO.unobserve(e.target); }), {rootMargin:'0px 0px -40px 0px'}) : null;
function renderFeed(){
  const list = sortedPosts().filter(p => pFilter === 'all' || p.cat === pFilter || p.pinned);
  $('#feed').innerHTML = list.length ? list.map(postHTML).join('') : '<p class="empty-row">Todavía no hay publicaciones en esta categoría. ¡Sé la primera persona en publicar!</p>';
  $$('#feed .post').forEach(el => {
    if (el.id === 'post-' + newPost) { seenPosts.add(el.id); if (!RM) el.classList.add('new'); return; }
    if (RM || !revealIO || seenPosts.has(el.id)) return;
    el.classList.add('rv'); revealIO.observe(el);
  });
  newPost = '';
  if (popRx) { const b = $('#post-' + popRx.id + ' [data-rxquick]'); if (b && !RM) { b.classList.add('pop'); if (popRx.k) flyRx(b.parentElement, popRx.k); } popRx = null; }
  renderCommHero();
}
function flyRx(wrap, k){
  [-26, 2, 28].forEach((dx, i) => { const f = document.createElement('span'); f.className = 'rx-ic rx-fly rx-' + k; f.setAttribute('aria-hidden', 'true'); f.style.setProperty('--dx', dx + 'px'); f.style.animationDelay = (i * 0.09) + 's'; f.innerHTML = RX[k].svg; wrap.appendChild(f); setTimeout(() => f.remove(), 1300); });
}
/* cartelera de la comunidad */
const CAT_IMG = {Anuncios:'hero', Logros:'contenido', Preguntas:'comunica', 'Preséntate':'invictus', General:'marca'};
const CM_ART = [['invictus', '50% 35%'], ['hero', '60% 30%'], ['comunica', '50% 28%'], ['contenido', '62% 35%']];
let cmIdx = 0, cmTimer = null, cmHold = false;
function cmShow(n){ const im = $('#cmImg'), a = CM_ART[n]; im.src = IMG[a[0]]; im.style.objectPosition = a[1]; im.classList.remove('enter'); if (!RM) { void im.offsetWidth; im.classList.add('enter'); } }
function stopComm(){ clearInterval(cmTimer); cmTimer = null; }
function enterComm(){
  stopComm(); cmShow(cmIdx);
  const cp = $('#cmCopy'); cp.classList.remove('swap'); if (!RM) { void cp.offsetWidth; cp.classList.add('swap'); }
  countUp();
  if (!RM && !cmHold) cmTimer = setInterval(() => { if (document.hidden) return; cmIdx = (cmIdx + 1) % CM_ART.length; cmShow(cmIdx); }, 7000);
}
function countUp(){
  $$('#cmStats dd').forEach(dd => { const to = +dd.getAttribute('data-n'); if (RM || !to) { dd.textContent = to.toLocaleString('es-MX'); return; }
    const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 1100), v = Math.round(to * (1 - Math.pow(1 - k, 3))); dd.textContent = v.toLocaleString('es-MX'); if (k < 1) requestAnimationFrame(step); }; dd.textContent = '0'; requestAnimationFrame(step); });
}
function renderCommHero(){
  const act = ranking(), all = S.posts, cmts = all.reduce((a, p) => a + commentCount(p), 0);
  const faces = [member('rui')].concat(act.slice(0, 5)).filter(Boolean);
  $('#cmFaces').innerHTML = faces.map((m, i) => '<span class="avatar' + avh(m.id) + '" style="animation-delay:' + (0.08 * i).toFixed(2) + 's">' + esc(initials(m.id === 'tu' ? 'Tú' : m.n)) + '</span>').join('') + (act.length > 5 ? '<span class="more">y ' + (act.length - 5) + ' más</span>' : '');
  const st = [['Miembros activos', act.length], ['Publicaciones', all.length], ['Comentarios', cmts]];
  const dl = $('#cmStats'), cur = $$('#cmStats dd');
  if (cur.length === 3 && cur.every((d, i) => +d.getAttribute('data-n') === st[i][1])) {} else dl.innerHTML = st.map(x => '<div><dt>' + x[0] + '</dt><dd data-n="' + x[1] + '">' + x[1].toLocaleString('es-MX') + '</dd></div>').join('');
  const top = all.slice().sort((a, b) => (commentCount(b) * 2 + rxCount(b)) - (commentCount(a) * 2 + rxCount(a)) || b.ts - a.ts).slice(0, 6), tr = $('#cmTop'), sl = tr.scrollLeft;
  tr.innerHTML = top.map(p => { const a = member(p.by) || {n:'Miembro'}, im = postImg(p) || IMG[CAT_IMG[p.cat] || 'marca'], cc = commentCount(p), rc = rxCount(p);
    return '<button class="nxc cm-tc" data-goto="' + p.id + '"><span class="art"><img src="' + im + '" alt=""><span class="art-b">' + (p.pinned ? 'Fijado' : esc(p.cat)) + '</span><span class="cm-q">' + esc(p.text || 'Compartió una imagen') + '</span></span><span class="cap"><b>' + esc(a.id === 'tu' ? 'Tú' : a.n) + '</b>' + cc + (cc === 1 ? ' comentario, ' : ' comentarios, ') + rc + (rc === 1 ? ' reacción' : ' reacciones') + '</span></button>'; }).join('');
  tr.scrollLeft = sl;
}
$('#cmTop').addEventListener('click', e => {
  const b = e.target.closest('[data-goto]'); if (!b) return; const id = b.getAttribute('data-goto');
  pFilter = 'all'; $$('#pchips [data-pfilter]').forEach(x => x.setAttribute('aria-pressed', String(x.getAttribute('data-pfilter') === 'all')));
  openComments[id] = true; seenPosts.add('post-' + id); renderFeed();
  const el = $('#post-' + id); if (!el) return; el.scrollIntoView({behavior:RM ? 'auto' : 'smooth', block:'start'});
  const i = el.querySelector('.cform input[name=t]'); if (i) setTimeout(() => i.focus({preventScroll:true}), RM ? 0 : 500);
});
$('#cmWrite').addEventListener('click', () => { const t = $('#composerText'); t.scrollIntoView({behavior:RM ? 'auto' : 'smooth', block:'center'}); setTimeout(() => t.focus({preventScroll:true}), RM ? 0 : 450); });
$('#cmPause').addEventListener('click', e => { cmHold = !cmHold; const b = e.currentTarget; b.setAttribute('aria-pressed', String(cmHold)); b.textContent = cmHold ? 'Reanudar' : 'Pausar'; $('#view-comunidad .cm-bill').classList.toggle('hold', cmHold); if (cmHold) stopComm(); else if (currentView === 'comunidad') enterComm(); });
$$('[data-ci]').forEach(im => { im.src = IMG[im.getAttribute('data-ci')]; });
function findPost(id){ return S.posts.find(p => p.id === id); }
function findComment(p, cid){ for (const c of p.comments) { if (c.id === cid) return {c, list:p.comments}; const r = c.replies.find(x => x.id === cid); if (r) return {c:r, list:c.replies}; } return null; }
function react(p, k){
  p.rx = p.rx || {}; const cur = myRx(p);
  if (cur) p.rx[cur] = p.rx[cur].filter(x => x !== S.me);
  if (cur !== k) (p.rx[k] = p.rx[k] || []).push(S.me);
  popRx = {id:p.id, k:cur !== k ? k : ''};
  save(); renderFeed(); renderHomeComm();
}
$('#feed').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const g = n => b.getAttribute(n);
  if (g('data-rxquick')) { const p = findPost(g('data-rxquick')); react(p, myRx(p) || 'like'); }
  else if (g('data-rxopen')) { const pk = b.parentElement.querySelector('.rx-pick'); const show = pk.hidden; $$('.rx-pick').forEach(x => x.hidden = true); $$('[data-rxopen]').forEach(x => x.setAttribute('aria-expanded', 'false')); pk.hidden = !show; b.setAttribute('aria-expanded', String(show)); if (show) pk.querySelector('button').focus(); }
  else if (g('data-rx')) { const [pid, k] = g('data-rx').split(':'); react(findPost(pid), k); }
  else if (g('data-ctoggle')) { const id = g('data-ctoggle'); openComments[id] = !openComments[id]; renderFeed(); if (openComments[id]) { const i = $('#post-' + id + ' .cform input[name=t]'); if (i) i.focus(); } }
  else if (g('data-clike')) { const [pid, cid] = g('data-clike').split(':'), p = findPost(pid), f = findComment(p, cid); const i = f.c.likes.indexOf(S.me); if (i > -1) f.c.likes.splice(i, 1); else f.c.likes.push(S.me); save(); renderFeed(); }
  else if (g('data-creply')) { const [pid, cid, name] = g('data-creply').split(':'); const form = $('[data-cform="' + pid + '"]'); form.parent.value = cid; const r = form.nextElementSibling; r.hidden = false; r.innerHTML = 'Respondiendo a ' + esc(name) + ' <button class="lnk" type="button" data-cancelreply="' + pid + '">Cancelar</button>'; form.t.focus(); }
  else if (g('data-cancelreply')) { const form = $('[data-cform="' + g('data-cancelreply') + '"]'); form.parent.value = ''; form.nextElementSibling.hidden = true; }
  else if (g('data-cdel')) { const [pid, cid] = g('data-cdel').split(':'), p = findPost(pid), f = findComment(p, cid); if (!confirm('¿Borrar este comentario?')) return; f.list.splice(f.list.indexOf(f.c), 1); save(); renderFeed(); renderHomeComm(); }
  else if (g('data-pin')) { const p = findPost(g('data-pin')); p.pinned = !p.pinned; save(); renderFeed(); renderHomeComm(); }
  else if (g('data-pdel')) { if (!confirm('¿Borrar esta publicación y sus comentarios?')) return; S.posts = S.posts.filter(p => p.id !== g('data-pdel')); save(); renderFeed(); renderHomeComm(); toast('Publicación borrada'); }
  else if (g('data-zoom')) { const p = findPost(g('data-zoom')); openModal('<img class="zoomimg" src="' + postImg(p) + '" alt="Imagen de la publicación">', true); }
});
$('#feed').addEventListener('keydown', e => { if (e.key === 'Escape') { $$('.rx-pick').forEach(x => x.hidden = true); } });
document.addEventListener('click', e => { if (!e.target.closest('.rx-wrap')) $$('.rx-pick').forEach(x => x.hidden = true); });
$('#feed').addEventListener('submit', e => {
  const f = e.target.closest('[data-cform]'); if (!f) return; e.preventDefault();
  const t = f.t.value.trim(); if (!t) { f.t.focus(); return; }
  const p = findPost(f.getAttribute('data-cform')), c = {id:uid('c'), by:S.me, ts:Date.now(), text:t, likes:[], replies:[]};
  if (f.parent.value) { const par = p.comments.find(x => x.id === f.parent.value); delete c.replies; par.replies.push(c); } else p.comments.push(c);
  me().pts += 2; save(); renderFeed(); renderHomeComm(); renderRole(); const i = $('[data-cform="' + p.id + '"] input[name=t]'); if (i) i.focus();
});
$('#pchips').addEventListener('click', e => { const ch = e.target.closest('[data-pfilter]'); if (!ch) return; $$('#pchips [data-pfilter]').forEach(x => x.setAttribute('aria-pressed', 'false')); ch.setAttribute('aria-pressed', 'true'); pFilter = ch.getAttribute('data-pfilter'); renderFeed(); });
/* imagen en la publicación: se reduce a 1280 px para que quepa en el navegador */
function shrink(file){
  return new Promise((res, rej) => {
    if (!/^image\//.test(file.type)) return rej(new Error('Ese archivo no es una imagen'));
    const r = new FileReader(); r.onerror = rej;
    r.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('No se pudo leer la imagen')); im.onload = () => {
      const max = 1280, k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas');
      cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      res(cv.toDataURL('image/jpeg', 0.8)); }; im.src = r.result; };
    r.readAsDataURL(file);
  });
}
$('#composerImg').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { draftImg = await shrink(f); $('#composerPreview').hidden = false; $('#composerPreview img').src = draftImg; }
  catch (x) { toast(x.message); }
  e.target.value = '';
});
$('#composerImgDel').addEventListener('click', () => { draftImg = ''; $('#composerPreview').hidden = true; });
$('#publishBtn').addEventListener('click', () => {
  const t = $('#composerText').value.trim();
  if (me().status !== 'activo' && !isAdmin()) { toast('Tu membresía no está activa: no puedes publicar por ahora'); return; }
  if (!t && !draftImg) { toast('Escribe algo o agrega una imagen para publicar'); $('#composerText').focus(); return; }
  newPost = uid('p'); S.posts.push({id:newPost, cat:$('#composerCat').value, by:isAdmin() ? 'rui' : S.me, ts:Date.now(), text:t, img:draftImg, rx:{}, comments:[]});
  $('#composerText').value = ''; draftImg = ''; $('#composerPreview').hidden = true; pFilter = 'all';
  $$('#pchips [data-pfilter]').forEach(x => x.setAttribute('aria-pressed', String(x.getAttribute('data-pfilter') === 'all')));
  if (!isAdmin()) me().pts += 10; save(); renderFeed(); renderHomeComm(); renderRole(); toast('¡Publicado!' + (isAdmin() ? '' : ' +10 pts para tu ranking'));
});

/* ================= ranking y miembros ================= */
const ranking = () => S.members.filter(m => m.status === 'activo' && !m.staff).sort((a, b) => b.pts - a.pts);
function lbHTML(list){
  return list.map((mb, i) => '<div class="lbrow"><span class="pos">' + (i + 1) + '</span><span class="avatar sm">' + esc(initials(mb.n === 'Tú (cuenta de prueba)' ? 'Tú' : mb.n)) + '</span><span><b>' + esc(mb.id === 'tu' ? 'Tú' : mb.n) + '</b><br><span class="muted sm">Nivel ' + mb.lvl + '</span></span><span class="pts">' + mb.pts.toLocaleString('es-MX') + ' pts</span></div>').join('');
}
function renderLB(){
  const r = ranking();
  $('#lbMini').innerHTML = lbHTML(r.slice(0, 5));
  $('#lbFull').innerHTML = lbHTML(r);
  $('#memberGrid').innerHTML = r.map(mb => '<div class="mcard"><span class="avatar lg">' + esc(initials(mb.id === 'tu' ? 'Tú' : mb.n)) + '</span><b>' + esc(mb.id === 'tu' ? 'Tú' : mb.n) + '</b><span>Miembro desde ' + fmtDate(mb.since) + '</span><div style="margin-top:8px"><span class="lvl">Nivel ' + mb.lvl + ', ' + mb.pts.toLocaleString('es-MX') + ' pts</span></div></div>').join('');
  $('#commStats').innerHTML = '<div class="lbrow"><span>Miembros activos</span><span class="pts">' + r.length + '</span></div><div class="lbrow"><span>Mentorías por semana</span><span class="pts">3</span></div><div class="lbrow"><span>Cursos</span><span class="pts">' + S.courses.length + '</span></div>';
}

/* ================= mentorías en vivo ================= */
function cdmxNow(){ const n = new Date(); return new Date(n.getTime() + (n.getTimezoneOffset() - 360) * 60000); }
function nextSession(){
  const now = cdmxNow(); let best = null;
  SESSIONS.forEach(s => {
    const t = new Date(now); t.setHours(s.h, 0, 0, 0);
    let add = (s.dow - now.getDay() + 7) % 7; if (add === 0 && now >= new Date(t.getTime() + 75 * 60000)) add = 7; t.setDate(t.getDate() + add);
    if (!best || t < best.t) best = {s, t};
  });
  best.live = now >= best.t; best.diff = best.t - now; return best;
}
let repFilter = 'all';
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function lastDateOf(dow){ const now = cdmxNow(); for (let i = 0; i < 8; i++) { const d = new Date(now); d.setDate(d.getDate() - i); if (d.getDay() === +dow) { const s = sessionOf(dow), t = new Date(d); t.setHours(s.h, 0, 0, 0); if (t <= now) return ymd(d); } } return ymd(now); }
function lastSession(){ let best = null; SESSIONS.forEach(s => { const d = lastDateOf(s.dow); if (!best || d > best.date) best = {dow:s.dow, date:d}; }); return best; }
const dayDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('es-MX', {weekday:'long', day:'numeric', month:'short', year:'numeric'});
function renderLive(){
  const ns = nextSession(), adm = isAdmin();
  $('#liveTitle').textContent = ns.s.title;
  $('#liveWhen').textContent = ns.s.label + ', ' + ns.s.hora + ' (hora CDMX), por Zoom. ' + ns.s.foco;
  $('#sched').innerHTML = SESSIONS.map(s => '<div class="scard' + (s === ns.s ? ' next' : '') + '"><span class="simg"><img src="' + IMG[s.img] + '" style="object-position:' + s.pos + '" alt=""><span class="art-b">' + (s === ns.s ? 'Próxima' : esc(s.label)) + '</span></span><div class="when">' + s.label + ', ' + s.hora + '</div><h3>' + esc(s.title) + '</h3><p>' + esc(s.foco) + '</p><p class="llevar"><b>Qué llevar:</b> ' + esc(s.llevar) + '</p><button class="btn ' + (s === ns.s ? 'btn-zoom' : 'btn-ghost2') + ' sm" data-remind>' + (s === ns.s ? 'Anotarme' : 'Recordarme') + '</button></div>').join('');
  $('#homeLiveTitle').textContent = ns.s.label + ', ' + ns.s.hora + ' CDMX';
  $('#homeLiveDesc').textContent = ns.s.title + ', por Zoom.';
  $('#commLive').innerHTML = '<span class="sc-img"><img src="' + IMG[ns.s.img] + '" style="object-position:' + ns.s.pos + '" alt=""><span class="art-b">' + esc(ns.s.short) + '</span></span><p style="margin:0 0 4px"><strong>' + ns.s.label + ', ' + ns.s.hora + ' CDMX</strong></p><p class="muted sm" style="margin:0 0 13px">' + esc(ns.s.title) + ', por Zoom.</p>';
  $('#repAdminBar').hidden = !adm;
  $('#repChips').innerHTML = [['all', 'Todas']].concat(SESSIONS.map(s => [String(s.dow), s.short])).map(c => '<button class="chip" data-repf="' + c[0] + '" aria-pressed="' + (repFilter === c[0]) + '">' + esc(c[1]) + '</button>').join('');
  const list = S.replays.filter(r => repFilter === 'all' || String(r.dow) === repFilter).sort((a, b) => b.date < a.date ? -1 : b.date > a.date ? 1 : 0);
  $('#rowReplays').innerHTML = list.length ? list.map(r => { const s = sessionOf(r.dow);
    return '<div class="rcard"><button class="nxc" data-replay="' + r.id + '">' + art({title:r.title || s.title, img:s.img, pos:s.pos}, {badge:s.short}) + '<span class="cap"><b>' + esc(dayDate(r.date).replace(/^./, c => c.toUpperCase())) + '</b>' + (r.video ? 'Ver la grabación' : 'Grabación pendiente de subir') + '</span></button>' +
      (adm ? '<div class="radm"><button class="btn btn-ghost2 sm" data-redit="' + r.id + '">' + SV.edit + ' Editar</button><button class="ibtn danger" data-rdel="' + r.id + '" aria-label="Eliminar grabación">' + SV.trash + '</button></div>' : '') + '</div>'; }).join('')
    : '<p class="empty-row">Todavía no hay grabaciones de esta mentoría.</p>';
}
$('#repChips').addEventListener('click', e => { const b = e.target.closest('[data-repf]'); if (!b) return; repFilter = b.getAttribute('data-repf'); renderLive(); });
function replayForm(r){
  const isNew = !r; r = r || Object.assign({title:'', video:''}, lastSession());
  openModal('<h3>' + (isNew ? 'Agregar grabación' : 'Editar grabación') + '</h3><form id="rForm" novalidate><div class="fgrid">' +
    '<label>Mentoría<select name="dow">' + SESSIONS.map(s => '<option value="' + s.dow + '"' + (+r.dow === s.dow ? ' selected' : '') + '>' + esc(s.label + ': ' + s.short) + '</option>').join('') + '</select></label>' +
    '<label>Fecha<input type="date" name="date" value="' + esc(r.date) + '" required></label>' +
    '<label class="full">Tema de la sesión<input name="title" value="' + esc(r.title) + '" placeholder="Ej. Cómo reconocer a tus ángeles terrenales" autocomplete="off"></label>' +
    '<label class="full">ID del video en Bunny Stream<input name="video" value="' + esc(r.video) + '" placeholder="Se llena solo si subes el archivo aquí" autocomplete="off"></label></div>' +
    '<div class="cta-row"><label class="btn btn-glass sm filebtn">' + SV.upload + ' Subir grabación<input type="file" accept="video/*" id="rFile" hidden></label></div><div class="upbar" hidden><i></i><span></span></div>' +
    '<p class="muted sm">La grabación de Zoom se descarga como MP4 y se sube aquí; Bunny la procesa en unos minutos.</p>' +
    '<p class="ferr" id="rErr" role="alert"></p><div class="cta-row"><button class="btn btn-play" type="submit">' + (isNew ? 'Agregar' : 'Guardar') + '</button></div></form>', true);
  const f = $('#rForm');
  if (isNew) f.dow.addEventListener('change', () => { f.date.value = lastDateOf(f.dow.value); });
  $('#rFile').addEventListener('change', e => { const file = e.target.files[0]; if (!file) return; const s = sessionOf(f.dow.value); uploadVideo(file, 'MENT ' + f.date.value + ' ' + s.short, f).then(id => { if (id) f.video.value = id; }); });
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (!f.date.value) { $('#rErr').textContent = 'Elige la fecha de la mentoría.'; f.date.focus(); return; }
    const vals = {dow:+f.dow.value, date:f.date.value, title:f.title.value.trim(), video:f.video.value.trim()};
    if (isNew) S.replays.push(Object.assign({id:uid('r')}, vals)); else Object.assign(S.replays.find(x => x.id === r.id), vals);
    save(); closeModal(); renderLive(); toast(isNew ? 'Grabación agregada' : 'Cambios guardados');
  });
}
$('#addReplayBtn').addEventListener('click', () => replayForm());
$('#rowReplays').addEventListener('click', e => {
  const ed = e.target.closest('[data-redit]'), dl = e.target.closest('[data-rdel]'), op = e.target.closest('[data-replay]');
  if (ed) replayForm(S.replays.find(x => x.id === ed.getAttribute('data-redit')));
  else if (dl) { const r = S.replays.find(x => x.id === dl.getAttribute('data-rdel')); if (!confirm('¿Eliminar esta grabación de la lista? El video sigue en Bunny.')) return; S.replays.splice(S.replays.indexOf(r), 1); save(); renderLive(); toast('Grabación eliminada'); }
  else if (op) {
    const r = S.replays.find(x => x.id === op.getAttribute('data-replay')), s = sessionOf(r.dow), lib = bunnyLib();
    if (!isAdmin() && me().status !== 'activo') { openModal('<h3>' + SV.lock + ' Grabación solo para miembros activos</h3><p class="muted">Cuando tu membresía esté activa otra vez, vuelves a ver todas las mentorías.</p><button class="btn btn-play" data-close>Entendido</button>'); return; }
    const head = '<h3>' + esc(r.title || s.title) + '</h3><p class="muted">' + esc(s.title) + ', ' + esc(dayDate(r.date)) + '.</p>';
    if (r.video && lib) openModal(head + '<div class="mvideo"><iframe src="https://player.mediadelivery.net/embed/' + encodeURIComponent(lib) + '/' + encodeURIComponent(r.video) + '?autoplay=true&responsive=true" title="' + esc(r.title || s.title) + '" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>', true);
    else openModal(head + '<p class="muted">' + (r.video ? 'El video ya está en Bunny; falta poner el ID de la biblioteca en Admin, Bunny Stream.' : 'El equipo sube la grabación de Zoom aquí al terminar la sesión.') + '</p><button class="btn btn-play" data-close>Entendido</button>', true);
  }
});
document.addEventListener('click', e => {
  if (e.target.closest('[data-remind]')) toast('Listo: te avisamos antes de la mentoría');
});
$('#zoomBtn').addEventListener('click', () => {
  const ns = nextSession();
  openModal('<h3>' + esc(ns.s.title) + '</h3><p class="muted">' + ns.s.label + ' ' + ns.s.hora + ' (CDMX) con Rui Machalele. En la plataforma real, este botón abre la sala de Zoom con un toque, sin buscar enlaces en mensajes.</p><p class="muted">El enlace se activa 15 minutos antes y la grabación queda en Mentorías.</p><button class="btn btn-zoom" data-close style="width:100%">Entendido</button>');
});
$('#remindBtn').addEventListener('click', () => toast('Listo: te avisamos antes de la mentoría'));
function tick(){
  const ns = nextSession(), diff = Math.max(0, ns.diff);
  const d = Math.floor(diff / 864e5), h = Math.floor(diff / 36e5) % 24, m = Math.floor(diff / 6e4) % 60, s = Math.floor(diff / 1e3) % 60;
  const txt = ns.live ? 'En vivo ahora' : d + 'd : ' + String(h).padStart(2, '0') + 'h : ' + String(m).padStart(2, '0') + 'm : ' + String(s).padStart(2, '0') + 's';
  $('#countdown').textContent = txt;
  $('#cdMini').textContent = ns.live ? 'en vivo ahora' : d + 'd ' + h + 'h ' + m + 'm';
}

/* ================= arranque ================= */
function renderAll(){
  renderRole(); renderHome(); renderBill(true); renderAulaChips(); renderAula(); renderFeed(); renderLB(); renderLive();
  if (currentView === 'curso') { if (currentCourse && byId(currentCourse.id) && canSee(currentCourse)) renderCourse(); else showView('aula'); }
  if (currentView === 'admin') renderAdmin();
}
function fitMembers(){ const l = $('#membersLayout'); if (!l) return; const w = window.innerWidth; l.style.gridTemplateColumns = w < 860 ? '1fr' : '1fr 1.2fr'; $('#memberGrid').style.gridTemplateColumns = w < 640 ? 'repeat(2,1fr)' : 'repeat(3,1fr)'; }
window.addEventListener('resize', fitMembers); fitMembers();
if (!session) { document.title = 'Entra a Legado'; Entry.start(); }
renderAll(); schedule(); tick(); setInterval(tick, 1000); checkApi();
})();
