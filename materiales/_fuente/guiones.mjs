// Genera la guía visual de guiones para que Rui grabe los cursos del Aula.
// Uso: node materiales/_fuente/guiones.mjs <salida.html>
// Toma las lecciones de academia/guia-de-grabacion.md y las fotos de index.html.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] || path.join(ROOT, 'materiales/_fuente/guiones-de-grabacion.html');
const md = fs.readFileSync(path.join(ROOT, 'academia/guia-de-grabacion.md'), 'utf8').replace(/\r/g, '');
const cursosJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'academia/cursos.json'), 'utf8')).cursos;
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const i0 = html.indexOf('var IMG=');
const IMG = new Function(html.slice(i0, html.indexOf('</script>', i0)) + ';return IMG')();

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

/* frase para arrancar cada lección: propuesta, Rui la dice con sus palabras */
const ARRANCA = {
  '00-01-01': 'Yo tuve muchos “es que” para no estar aquí. Hoy te cuento cómo los vencí y por qué creé LEGADO para ti.',
  '00-01-02': 'Antes de empezar quiero que sepas dónde está cada cosa, para que aquí nunca te pierdas.',
  '00-01-03': 'Aquí no aprendes solo: tres veces por semana nos vemos en vivo. Te digo a cuál ir y cómo llegar preparado.',
  '00-01-04': 'Una meta sin plan es solo un deseo. Saca tu plan de 90 días y vamos a llenarlo juntos.',
  'L-01-01': 'Te hago la pregunta que cambió mi vida: ¿cuántos “es que” has vencido?',
  'L-01-02': 'El obstáculo que hoy te frena puede ser la parte más poderosa de tu historia. Te explico cómo.',
  'L-01-03': 'Ya sabes qué es un “es que”. Ahora vamos a ponerles nombre a los tuyos. Saca tu Cuaderno L.',
  'L-02-01': 'Ideas tenemos todos. Lo que separa a quien lo logra es lo que va en medio: la disciplina.',
  'L-02-02': 'No necesitas todo el día para construir tu marca. Necesitas una hora, todos los días.',
  'L-02-03': 'Nadie llega solo. Yo tampoco llegué solo. Hoy vamos a ver quién te sostiene a ti.',
  'L-03-01': 'Va a haber días en que no vas a querer. Ese día, lo que te levanta es tu porqué.',
  'L-03-02': 'Llegó el momento de comprometerte contigo. Hoy firmas tu carta de 90 días.',
  'E-01-01': 'Si te tiemblan las manos antes de hablar, no estás roto. Sentir miedo no es lo mismo que ser miedo.',
  'E-01-02': 'Antes de subir a un escenario hago algo que casi nadie ve: respiro. Te enseño cómo.',
  'E-01-03': 'Hoy no buscamos un video perfecto. Buscamos tu primer minuto. Prende la cámara.',
  'E-02-01': 'Tu voz no tiene que ser bonita. Tiene que mover a alguien.',
  'E-02-02': 'Antes de que digas la primera palabra, tu cuerpo ya habló. Vamos a hacer que diga lo correcto.',
  'E-02-03': '(Tres segundos de silencio, mirando a cámara.) ¿Lo sentiste? Ese es el poder de una pausa.',
  'E-03-01': 'Toda historia que se queda en la gente tiene tres actos. Te los enseño con la mía.',
  'E-03-02': 'La gente olvida casi todo lo que dices, menos cómo empezaste y cómo terminaste.',
  'E-03-03': 'Ya tienes la estructura, la voz y el cuerpo. Ahora vas a grabar tu discurso de tres minutos.',
  'G-01-01': 'Si le hablas a todo el mundo, no le hablas a nadie. Hoy eliges a una persona.',
  'G-01-02': 'La gente no te sigue por lo que sabes. Te sigue porque nombraste lo que le duele.',
  'G-01-03': 'Vamos a dibujar a tu gente: quién es, qué le duele, qué desea y dónde la encuentras.',
  'G-02-01': 'Muchos me preguntan por qué contesto yo mismo los mensajes. Hoy te digo por qué.',
  'G-02-02': 'Una audiencia mira. Una comunidad participa. Vamos por la segunda.',
  'G-02-03': 'Networking no es pedir favores en frío. Es llegar dando primero.',
  'G-03-01': 'Un seguidor te ve. Una familia te acompaña. La diferencia está en cómo la cuidas.',
  'G-03-02': 'Veinte minutos al día pueden cambiar tu relación con tu gente. Vamos a diseñar tu ritual.',
  'A-01-01': 'Tu historia no tiene que ser perfecta para ser poderosa. La mía tampoco lo es.',
  'A-01-02': 'Toda historia que inspira pasa por cuatro momentos. Vamos a encontrar los tuyos.',
  'A-01-03': 'Hoy escribes tu historia en diez líneas. Ni una más.',
  'A-02-01': 'Lo que alguna vez te hizo sentir diferente es justo lo que te va a hacer inolvidable.',
  'A-02-02': 'Cuando escuchas una frase y sabes quién la dijo, eso es una marca. Busquemos la tuya.',
  'A-02-03': 'Cuando me ves con mi sombrero y mis gafas, sabes que soy yo antes de que hable. Eso es un uniforme visual.',
  'A-03-01': 'Tienes tres líneas para que alguien decida si te sigue. Vamos a escribirlas.',
  'A-03-02': '¿Quién eres? Tienes treinta segundos. Hoy preparamos esa respuesta.',
  'D-01-01': 'Crees que no sabes qué publicar, pero tu historia ya tiene un mes de contenido.',
  'D-01-02': 'Tienes tres segundos antes de que te pasen. Hoy aprendes a ganártelos.',
  'D-02-01': 'Con un celular y tu cara se puede construir una marca. Te enseño el formato con el que yo crecí.',
  'D-02-02': 'No necesitas equipo caro. Necesitas saber dónde ponerte.',
  'D-02-03': 'Hoy la clase no termina hasta que publiques tu primer reel.',
  'D-03-01': 'Quedarte en blanco se acaba cuando sabes qué toca cada día.',
  'D-03-02': 'Si pides tres cosas, no te hacen ninguna. Pide una.',
  'D-03-03': 'Los números te informan, no te definen. Te digo cuáles mirar.',
  'O-01-01': 'Tu historia ya ayudó a alguien. Ahora vamos a convertirla en algo que puedas ofrecer.',
  'O-01-02': 'Si tu oferta no cabe en una página, todavía no está clara. Vamos a armarla.',
  'O-02-01': 'Un comentario puede ser el inicio de la conversación que cambie tu negocio.',
  'O-02-02': 'De un mensaje a una llamada hay un paso. Te enseño a darlo sin presionar.',
  'O-02-03': 'Una masterclass gratuita bien hecha enseña, inspira e invita. Te doy la estructura.',
  'O-03-01': 'Vender no es presionar. Es ofrecer ayuda a quien la necesita.',
  'O-03-02': 'Tu competencia no es mejor que tú: solo se animó a mostrarse primero.',
  'O-03-03': 'Hoy tu oferta sale al mundo. Vamos a publicarla.',
};
const LOOK = {
  '00': ['Jornada 1', 'Traje burdeos'],
  L: ['Jornada 1', 'Traje burdeos'],
  E: ['Jornada 2', 'Traje, micrófono en mano y set tipo escenario'],
  G: ['Jornada 3', 'Traje amarillo o salmón'],
  A: ['Jornada 4', 'Traje burdeos o blanco'],
  D: ['Jornada 5', 'Look de selfie: camiseta HAZ RUI-DO o jersey de México'],
  O: ['Jornada 6', 'Traje de color y set tipo oficina o sala'],
};

/* lee el markdown: cursos y lecciones */
const courses = [];
let cur = null, les = null, inPts = false;
const lines = md.slice(md.indexOf('## 3. Lecciones por curso'), md.indexOf('## 4. Mentorías')).split('\n');
for (const ln of lines) {
  let m;
  if ((m = ln.match(/^### (\S+) · (.+)$/))) { cur = {code:m[1], title:m[2].replace(/"([^"]+)"/g, '“$1”'), material:'', apoyo:'', lessons:[]}; courses.push(cur); les = null; continue; }
  if (!cur) continue;
  if ((m = ln.match(/^Material: ([^(]+)\(`([^`]+)`\)\.(?: Mentoría de apoyo: (.+?)\.?)?$/))) { cur.material = m[1].trim(); cur.apoyo = m[3] || ''; continue; }
  if ((m = ln.match(/^\*\*(\S+) · (.+)\*\*$/))) { les = {code:m[1], title:m[2].replace(/"([^"]+)"/g, '“$1”'), pts:[]}; cur.lessons.push(les); inPts = false; continue; }
  if (!les) continue;
  if ((m = ln.match(/^- Duración: (.+?) · Tipo: (.+?) · Archivo: `([^`]+)`/))) { les.dur = m[1]; les.tipo = m[2]; les.file = m[3]; continue; }
  if ((m = ln.match(/^- Objetivo: (.+)$/))) { les.obj = m[1]; continue; }
  if (/^- Puntos clave:/.test(ln)) { inPts = true; continue; }
  if (inPts && (m = ln.match(/^\s+- (.+)$/))) { les.pts.push(m[1].replace(/"([^"]+)"/g, '“$1”')); continue; }
  if ((m = ln.match(/^- Cierre: (.+)$/))) { les.cierre = m[1].replace(/"([^"]+)"/g, '“$1”'); inPts = false; continue; }
}
const meta = {};
cursosJson.forEach(c => { meta[c.letra || '00'] = c; });
let total = 0, nLes = 0, nTaller = 0;
courses.forEach(c => c.lessons.forEach(l => { total += parseInt(l.dur, 10); nLes++; if (/Taller/.test(l.tipo)) nTaller++; if (!ARRANCA[l.code]) throw new Error('Falta frase: ' + l.code); if (!l.obj || !l.cierre || !l.pts.length) throw new Error('Lección incompleta: ' + l.code); }));
const hm = n => Math.floor(n / 60) + ' h ' + (n % 60) + ' min';
const mins = c => c.lessons.reduce((a, l) => a + parseInt(l.dur, 10), 0);
const cap = t => t.replace(/^([“"]?)(.)/, (m, q, c) => q + c.toUpperCase());

const lessonCard = (c, l, n) => {
  const taller = /Taller/.test(l.tipo);
  return `<article class="les${taller ? ' taller' : ''}">
  <header><span class="num">${n}</span><div class="lt"><h3>${inline(cap(l.title.replace(/^Taller: /, '')))}</h3>
  <p class="tags"><span class="tag${taller ? ' t' : ''}">${taller ? 'Taller' : 'Video'}</span><span class="tag d">${esc(l.dur)}</span>${/pantalla/.test(l.tipo) ? '<span class="tag d">Grabación de pantalla</span>' : ''}<span class="code">${esc(l.code)}</span></p></div>
  <span class="done" aria-hidden="true"></span></header>
  <p class="obj"><b>Para qué:</b> ${inline(l.obj.replace(/^./, x => x.toUpperCase()))}</p>
  <ol class="flow">
    <li class="s1"><span class="k">Arranca</span><p class="hook">“${esc(ARRANCA[l.code])}”</p></li>
    <li class="s2"><span class="k">Lo que no puede faltar</span><ul>${l.pts.map(p => '<li>' + inline(p) + '</li>').join('')}</ul></li>
    <li class="s3"><span class="k">Cierra</span><p>${inline(cap(l.cierre))}</p></li>
  </ol>
  <p class="file">Archivo: ${esc(l.file)}</p>
</article>`;
};

const courseBlock = c => {
  const m = meta[c.code], look = LOOK[c.code], letter = c.code === '00' ? '' : c.code;
  return `<section class="divider">
  <img class="bg" src="${IMG[m.img]}" style="object-position:${m.pos}" alt="">
  <div class="dv">
    <p class="kick">${c.code === '00' ? 'Curso de bienvenida' : 'Pilar ' + letter}</p>
    ${letter ? `<div class="big">${letter}</div>` : '<div class="big sm">Empieza<br>aquí</div>'}
    <h2>${inline(c.code === '00' ? 'Bienvenido a LEGADO' : c.title)}</h2>
    <p class="desc">${esc(m.desc)}</p>
    <div class="facts">
      <div><b>${c.lessons.length}</b><span>lecciones</span></div>
      <div><b>${mins(c)} min</b><span>de video final</span></div>
      <div><b>${look[0]}</b><span>de grabación</span></div>
    </div>
    <div class="prep">
      <p><b>Vestuario:</b> ${esc(look[1])}</p>
      <p><b>Ten a la mano:</b> ${esc(c.material)}, impreso, para mostrarlo en los talleres.</p>
    </div>
  </div>
</section>
<section class="lessons">
${c.lessons.map((l, i) => lessonCard(c, l, i + 1)).join('\n')}
</section>`;
};

const cover = `<section class="cover">
  <img class="bg" src="${IMG.estudio}" alt="">
  <div class="cv">
    <p class="brand">LEGADO</p>
    <div>
      <h1>Guiones<br>de grabación</h1>
      <p class="sub">Lo que Rui dice en cada lección del Aula: cómo arrancar, qué no puede faltar y cómo cerrar.</p>
      <div class="facts">
        <div><b>${courses.length}</b><span>cursos</span></div>
        <div><b>${nLes}</b><span>lecciones</span></div>
        <div><b>${hm(total)}</b><span>de video final</span></div>
      </div>
    </div>
    <p class="foot">Para Rui Machalele y su equipo de producción. No es material para alumnos.</p>
  </div>
</section>`;

const howto = `<section class="page">
  <h2 class="ph">Cómo usar esta guía</h2>
  <p class="lead">No es un guion para leer. Es un apoyo para hablar a cámara con tus palabras. Cada lección tiene la misma forma de tres pasos:</p>
  <div class="steps">
    <div class="st s1"><span class="n">1</span><h3>Arranca</h3><p>Una frase para abrir y atrapar en los primeros segundos. Dila como tú la dirías.</p></div>
    <div class="st s2"><span class="n">2</span><h3>Lo que no puede faltar</h3><p>Los puntos que el alumno se tiene que llevar. Cuéntalos con tus historias y ejemplos.</p></div>
    <div class="st s3"><span class="n">3</span><h3>Cierra</h3><p>La acción que el alumno hace al terminar el video. Siempre una sola.</p></div>
  </div>
  <h3 class="sh">Así se lee una lección</h3>
  <div class="legend">
    <div><span class="tag">Video</span> Lección de enseñanza: tú a cámara.</div>
    <div><span class="tag t">Taller</span> Explicas un ejercicio del cuaderno y el alumno lo llena.</div>
    <div><span class="done" aria-hidden="true"></span> Palomea la lección cuando quede grabada y revisada.</div>
    <div><span class="code">L-01-03</span> Curso, módulo y lección. Es el inicio del nombre del archivo.</div>
  </div>
  <h3 class="sh">Tres reglas</h3>
  <ul class="rules">
    <li><b>Sin cifras inventadas.</b> Ni alumnos, ni ingresos, ni promesas de resultados. Si cuentas un dato de tu historia, que sea uno que ya cuentas en público.</li>
    <li><b>Dura lo que dice la tarjeta.</b> Si te pasas mucho, esa lección probablemente son dos.</li>
    <li><b>Mira a la lente.</b> Le hablas a una sola persona que está sola frente a su pantalla.</li>
  </ul>
</section>`;

const tallerSteps = ['Presenta el ejercicio en una o dos frases: para qué sirve y qué se lleva el alumno.', 'Muestra la hoja del cuaderno a cámara (impresa). En edición se puede insertar la página del PDF.', 'Explica cada espacio de la hoja y da un ejemplo tuyo, breve.', 'Da el tiempo: “pausa el video y llénalo ahora”.', 'Cierra con el siguiente paso: compartirlo en la comunidad o llevarlo a la mentoría.'];
const plan = `<section class="page">
  <h2 class="ph">Plan de grabación</h2>
  <p class="lead">Se graba en el mismo orden en que el alumno recorre el Aula, para liberar cada curso en cuanto esté listo. Cada jornada es de 2 a 3 horas de grabación efectiva.</p>
  <div class="days">
    ${[['1', 'Empieza aquí y Liderazgo', '00 y L', mins(courses[0]) - 5 + mins(courses[1]), 'Traje burdeos', 'Deja para el final “Cómo usar la plataforma”.'],
       ['2', 'Escenario', 'E', mins(courses[2]), 'Micrófono en mano, set tipo escenario', ''],
       ['3', 'Gente', 'G', mins(courses[3]), 'Traje amarillo o salmón', ''],
       ['4', 'Autenticidad', 'A', mins(courses[4]), 'Traje burdeos o blanco', ''],
       ['5', 'Difusión', 'D', mins(courses[5]), 'Look de selfie', ''],
       ['6', 'Oportunidades', 'O', mins(courses[6]), 'Traje de color, set de oficina', ''],
       ['7', 'Pantalla y retomas', '', 5, 'El de la jornada que se retome', '“Cómo usar la plataforma” con la plataforma final, retomas y clips para redes.']]
      .map(d => `<div class="day"><span class="dn">${d[0]}</span><div><h3>${d[1]}</h3><p>${d[3]} min de video final. ${esc(d[4])}.${d[5] ? ' ' + esc(d[5]) : ''}</p></div>${d[2] ? `<span class="dl">${d[2]}</span>` : ''}</div>`).join('')}
  </div>
  <div class="two">
    <div class="box"><h3>Antes de grabar</h3><ul>
      <li>Horizontal 16:9, 1080p, 30 cuadros por segundo.</li>
      <li>Micrófono de solapa (en Escenario y Difusión se puede ver el de mano).</li>
      <li>Luz de frente y pareja; fondo con algo de marca, sin saturar.</li>
      <li>El mismo vestuario durante todo un curso.</li>
      <li>Al terminar cada módulo, revisa audio y encuadre.</li>
    </ul></div>
    <div class="box"><h3>Cómo grabar un taller</h3><ol>${tallerSteps.map(s => '<li>' + esc(s) + '</li>').join('')}</ol></div>
  </div>
</section>`;

const finale = `<section class="page">
  <h2 class="ph">Al terminar cada lección</h2>
  <div class="two">
    <div class="box"><h3>Nombre del archivo</h3>
      <p>Código de la tarjeta, guion y título corto, en minúsculas, sin acentos ni signos.</p>
      <p class="ex">L-02-02-tu-hora-de-rui-do-habitos-diarios.mp4</p>
      <p>Exporta en MP4 (H.264, audio AAC) y guarda siempre el original editado fuera de Bunny.</p></div>
    <div class="box"><h3>Subir a la plataforma</h3>
      <p>Entra a LEGADO como administrador, abre el editor del curso, entra a la lección y sube el video. Queda guardado en Bunny Stream con el título de la lección.</p>
      <p>Una colección por curso en Bunny: 00, L, E, G, A, D y O.</p></div>
  </div>
  <p class="end">“Tu competencia no es mejor que tú: solo se animó a mostrarse primero.”</p>
</section>`;

const doc = `<!DOCTYPE html>
<html lang="es-MX"><head><meta charset="utf-8"><title>Guiones de grabación: Academia LEGADO</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Manrope:wght@400;600;700;800&display=swap">
<style>${fs.readFileSync(path.join(ROOT, 'materiales/_fuente/guiones.css'), 'utf8')}</style></head>
<body>
${cover}
${howto}
${plan}
${courses.map(courseBlock).join('\n')}
${finale}
<script>
/* Funde el degradado oscuro dentro de cada foto y la guarda en JPEG: sin transparencias
   en el PDF (algunos visores las pintan rosas) y con un archivo mucho más ligero. */
document.querySelectorAll('.bg').forEach(function(img){
  var box = img.parentElement.getBoundingClientRect(), k = 1.7;
  var W = Math.round(box.width * k), H = Math.round(box.height * k);
  var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var x = cv.getContext('2d'), iw = img.naturalWidth, ih = img.naturalHeight;
  var s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
  var pos = (img.style.objectPosition || '50% 50%').split(' ').map(function(v){ return v === 'center' ? 0.5 : parseFloat(v) / 100; });
  x.drawImage(img, (W - dw) * pos[0], (H - dh) * (pos[1] === undefined ? 0.5 : pos[1]), dw, dh);
  var g = x.createLinearGradient(0, H, 0, 0);
  g.addColorStop(0, 'rgb(18,9,11)'); g.addColorStop(0.08, 'rgb(18,9,11)'); g.addColorStop(0.34, 'rgba(18,9,11,.94)');
  g.addColorStop(0.56, 'rgba(18,9,11,.6)'); g.addColorStop(0.78, 'rgba(18,9,11,0)'); g.addColorStop(1, 'rgba(18,9,11,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  img.src = cv.toDataURL('image/jpeg', 0.82); img.style.objectPosition = 'center';
  img.parentElement.classList.add('baked');
});
</script>
</body></html>`;
fs.writeFileSync(out, doc);
console.log('ok', courses.length, 'cursos', nLes, 'lecciones', nTaller, 'talleres', hm(total), '->', out);
