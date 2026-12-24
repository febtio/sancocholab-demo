// Traducción del sitio público ES ⇄ EN.
// Se traducen textos visibles, atributos (placeholder, aria-label, alt, title), el título de la página
// y también el contenido que se carga después (MutationObserver). Al volver a ES se restaura el original.

const CLAVE = 'scl_idioma';
export function idioma() {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'es') { try { localStorage.setItem(CLAVE, q); } catch {} return q; }
  try { return localStorage.getItem(CLAVE) || 'es'; } catch { return 'es'; }
}

const EN = {
  // Navegación y comunes
  'Nosotros': 'About us', 'Programas': 'Programs', 'Proyectos': 'Projects', 'Impacto': 'Impact', 'Contacto': 'Contact',
  'Miembros': 'Members', 'Apóyanos': 'Support us', 'Abrir menú': 'Open menu', 'Menú principal': 'Main menu',
  'Sitio de demostración — los datos marcados [DEMO] son ficticios.': 'Demo site — data marked [DEMO] is fictitious.',
  'Pregúntale a la olla': 'Ask the pot', 'Asistente Pregúntale a la olla': 'Ask the pot assistant', 'Cerrar asistente': 'Close assistant',
  'Abrir asistente Pregúntale a la olla': 'Open the Ask the pot assistant', 'Escribe tu pregunta…': 'Type your question…', 'Tu pregunta': 'Your question',
  '¡Hola! ¿Qué quieres saber? Puedo ayudarte a inscribirte, encontrar proyectos o apoyar a la fundación.': 'Hi! What would you like to know? I can help you sign up, find projects or support the foundation.',
  'Enviar': 'Send', 'Escríbenos': 'Write to us', 'Síguenos': 'Follow us', 'La fundación': 'The foundation', 'Área de miembros': 'Members area',
  '[correo de la fundación]': '[foundation email]', '[Instagram · YouTube · Facebook]': '[Instagram · YouTube · Facebook]',
  'Fundación SancochoLab': 'SancochoLab Foundation', 'Sitio de demostración': 'Demo site', 'Mi panel': 'My dashboard', 'Ir a mi panel': 'Go to my dashboard', 'Tu sesión se cerró por inactividad. Entra de nuevo.': 'Your session ended after inactivity. Please sign in again.', 'Instalar la app': 'Install the app', 'La app': 'The app', 'Lleva SancochoLab en tu celular.': 'Take SancochoLab on your phone.', 'Todos': 'All',
  // Inicio
  'Cocinamos': 'We cook up', 'comunidad.': 'community.', 'Hecho': 'Made', 'en': 'in', 'comunidad': 'community',
  '[Aquí va una foto documental real: manos sirviendo de la olla, vapor, gente alrededor]': '[A real documentary photo goes here: hands serving from the pot, steam, people around]',
  'SancochoLab es más que un proyecto: es una comunidad. Nos mueve el deseo de construir juntos, desde lo cotidiano y lo simbólico, formas más justas, afectivas y resilientes de habitar el mundo.':
    'SancochoLab is more than a project: it is a community. We are driven by the desire to build together, from the everyday and the symbolic, fairer, more caring and more resilient ways of living in the world.',
  'Participa': 'Get involved', 'Lo que hemos cocinado juntos': 'What we have cooked up together',
  'Cifras que salen directamente del registro de cada olla y de cada proyecto.': 'Figures taken straight from the records of every community kitchen and every project.',
  'Ver impacto y transparencia →': 'See impact and transparency →', 'platos servidos': 'meals served', 'manos voluntarias': 'volunteer hands',
  'proyectos de la comunidad': 'community projects', 'manos voluntarias que pusieron su tiempo': 'volunteer hands who gave their time',
  'proyectos creados por la comunidad': 'projects created by the community',
  'La receta': 'The recipe', 'Cuatro ingredientes, una misma olla. Elige por dónde quieres entrar.': 'Four ingredients, one pot. Choose where you want to start.',
  'Hecho por la comunidad': 'Made by the community', 'Lo que': "What's", 'se cocina': 'cooking', 'Lo que se cocina': "What's cooking",
  'Proyectos creados por jóvenes y miembros de SancochoLab: arte, cultura, huerta y comunidad.': 'Projects created by young people and members of SancochoLab: art, culture, gardening and community.',
  'Ver todos los proyectos': 'See all projects', '“Nos mueve el deseo de construir juntos, desde lo cotidiano y lo simbólico.”': '“We are driven by the desire to build together, from the everyday and the symbolic.”',
  '[Nombre del fundador] · Fundador de SancochoLab': '[Founder name] · Founder of SancochoLab', 'Súmate': 'Join', 'a la olla': 'the pot',
  'Dona': 'Donate', 'Tu aporte llena una olla →': 'Your gift fills a pot →', 'Sé aliado': 'Partner with us', 'Construyamos juntos →': "Let's build together →",
  'Voluntario': 'Volunteer', 'Pon las manos →': 'Lend a hand →',
  // Programas y temas
  'Ollas comunitarias': 'Community kitchens', 'Sancochando ideas': 'Sancochando ideas (idea lab)', 'Voluntariado apoyo comunitario': 'Community support volunteering',
  'Formación': 'Training', 'Voluntariado': 'Volunteering', 'Juventudes': 'Youth', 'Arte y cultura': 'Art and culture', 'Huerta': 'Gardening', 'Comunidad': 'Community',
  'Medio ambiente': 'Environment',
  'Cocinamos juntos para alimentar y tejer comunidad: vecinas, vecinos y jóvenes alrededor de una misma olla.': 'We cook together to feed people and weave community: neighbors and young people around the same pot.',
  'Laboratorio de ideas en comunidad. Un espacio para cocinar proyectos, aprender y crear juntos.': 'A community idea lab. A space to cook up projects, learn and create together.',
  'Acompaña las acciones de la fundación en territorio: ollas, talleres y actividades con la comunidad.': "Support the foundation's work on the ground: community kitchens, workshops and activities.",
  'Talleres y encuentros para aprender y crecer en comunidad.': 'Workshops and gatherings to learn and grow together.',
  'Abierto a la comunidad': 'Open to the community', '50 semanas': '50 weeks', 'cupos limitados': 'limited spots', 'Inscripción abierta': 'Registration open',
  'Próximas fechas por anunciar': 'Upcoming dates to be announced', 'Gratis': 'Free',
  'Participa · todo es gratis': 'Get involved · everything is free', 'Encuentra tu lugar': 'Find your place', 'en la olla': 'in the pot',
  'Cocinar, crear, aprender o dar una mano: cada programa es una puerta de entrada a la comunidad. Elige el tuyo.': 'Cook, create, learn or lend a hand: every program is a doorway into the community. Choose yours.',
  'Elige': 'Choose', 'el programa que te mueve': 'the program that moves you', 'Inscríbete': 'Sign up', 'en un formulario de un minuto': 'with a one-minute form',
  'Te contactamos': 'We get in touch', 'la coordinación te escribe': 'our coordination team writes to you',
  'Saltar al contenido': 'Skip to content', 'SancochoLab, inicio': 'SancochoLab, home', 'Cerrar menú': 'Close menu',
  '© 2026 Fundación SancochoLab': '© 2026 SancochoLab Foundation', '[NIT de la fundación]': '[Foundation tax ID]', 'Privacidad y datos personales': 'Privacy and personal data', 'Reportar un problema': 'Report a problem',
  'No pudimos cargar la información.': 'We could not load the information.', 'Revisa tu conexión e inténtalo de nuevo.': 'Check your connection and try again.', 'Reintentar': 'Try again',
  'No hay conexión. Revisa tu internet e inténtalo de nuevo.': 'You are offline. Check your internet connection and try again.',
  'El servicio no respondió. Inténtalo de nuevo en un momento.': 'The service did not respond. Please try again in a moment.',
  'Autorizo que la fundación use estos datos solo para responderme.': 'I authorize the foundation to use this information only to reply to me.', 'Cómo los cuidamos': 'How we protect it',
  'Aún no sé cuál': 'Not sure yet', 'Lista de proyectos': 'Project list', 'Privacidad': 'Privacy', 'Cuidamos': 'We protect', 'tus datos': 'your data',
  'Qué datos te pedimos, para qué los usamos y cómo puedes pedir que los borremos.': 'What we ask for, what we use it for and how you can ask us to delete it.',
  'Qué datos recoge SancochoLab, para qué los usa y cómo pedir que se corrijan o se borren.': 'What data SancochoLab collects, why, and how to ask for corrections or deletion.',
  'Página no encontrada': 'Page not found', 'Esta página no existe en SancochoLab.': 'This page does not exist on SancochoLab.', 'Error 404': 'Error 404', 'Esta olla': 'This pot', 'está vacía': 'is empty',
  'La página que buscas no existe o cambió de lugar. Prueba con una de estas:': 'The page you are looking for does not exist or has moved. Try one of these:', 'Ir al inicio': 'Go to the homepage', 'Ver los programas': 'See the programs',
  'Mostrar': 'Show', 'Ocultar': 'Hide', 'Correo o contraseña incorrectos.': 'Wrong email or password.', 'Demasiados intentos. Espera 15 minutos y vuelve a probar.': 'Too many attempts. Wait 15 minutes and try again.',
  'Demasiados intentos. Espera 10 minutos y vuelve a probar.': 'Too many attempts. Wait 10 minutes and try again.', 'Demasiados intentos. Espera 60 minutos y vuelve a probar.': 'Too many attempts. Wait 60 minutes and try again.',
  '¿No tienes cuenta? La coordinación crea las cuentas. ¿Olvidaste tu contraseña? Pide una nueva a administración.': "Don't have an account? Our coordination team creates them. Forgot your password? Ask administration for a new one.",
  'Todo': 'All', 'Listo': 'Done',
  'Cómo funciona': 'How it works', 'un programa': 'a program', 'en un minuto': 'in one minute', 'La coordinación': 'Our team', 'te escribe': 'writes to you',
  'Agenda': 'Agenda', 'en comunidad': 'in our community', 'Próximas ollas, talleres y encuentros, y todo lo que hemos vivido juntos.': 'Upcoming community kitchens, workshops and gatherings, and everything we have lived together.',
  'Lo que viene': 'Coming up', 'Lo que ha pasado': 'What has happened', 'Eventos': 'Events', 'Noticias': 'News', 'Ollas': 'Kitchens', 'Filtrar': 'Filter',
  'Agenda de SancochoLab: próximas ollas comunitarias, talleres y encuentros, y lo que hemos vivido en comunidad.': 'SancochoLab agenda: upcoming community kitchens, workshops and gatherings, and what we have lived together.',
  'Quiero inscribirme': 'I want to sign up', 'Tengo una pregunta': 'I have a question',
  // Proyectos
  'Proyectos de la comunidad': 'Community projects', 'Proyectos creados por jóvenes y miembros de SancochoLab. Busca por tema, nombre o territorio.': 'Projects created by young people and members of SancochoLab. Search by topic, name or area.',
  'Buscar por nombre o territorio': 'Search by name or area', 'Buscar proyectos': 'Search projects', 'No hay proyectos con ese filtro.': 'No projects match that filter.',
  'Proyecto juvenil de la comunidad SancochoLab.': 'Youth project from the SancochoLab community.', '← Todos los proyectos': '← All projects',
  'Proyecto no encontrado': 'Project not found', 'Ver más del proyecto →': 'See more of the project →', 'Fotos': 'Photos', 'Videos': 'Videos',
  'Territorio:': 'Area:', 'Beneficia a:': 'Benefits:',
  '[DEMO] Descripción pendiente: se migra desde el microsite actual de sancocholab.com con el texto y las fotos reales del proyecto.':
    "[DEMO] Description pending: it will be migrated from the current sancocholab.com microsite with the project's real text and photos.",
  'Proyecto de la comunidad SancochoLab.': 'A SancochoLab community project.', 'Proyectos creados por la comunidad de SancochoLab.': 'Projects created by the SancochoLab community.',
  // Nosotros
  'Más que un proyecto:': 'More than a project:', 'una comunidad': 'a community',
  'SancochoLab nace del deseo de construir juntos, desde lo cotidiano y lo simbólico, formas más justas, afectivas y resilientes de habitar el mundo.':
    'SancochoLab was born from the desire to build together, from the everyday and the symbolic, fairer, more caring and more resilient ways of living in the world.',
  'Por qué un sancocho': 'Why a sancocho',
  'Un sancocho se hace entre muchos: cada quien trae un ingrediente, y el resultado es más que la suma de las partes. Así entendemos la comunidad.':
    'A sancocho (a traditional Colombian stew) is made by many: everyone brings an ingredient, and the result is more than the sum of its parts. That is how we understand community.',
  '[Texto de historia de la fundación: pendiente de que el fundador lo revise y complete.]': "[Foundation history text: pending the founder's review.]",
  'Lo que hacemos': 'What we do', 'Ollas comunitarias, formación, voluntariado y proyectos creados por jóvenes de la comunidad.': 'Community kitchens, training, volunteering and projects created by young people in the community.',
  'Conoce los programas →': 'Explore the programs →', 'Equipo y aliados': 'Team and partners', '[Fotos y nombres del equipo y logos de aliados: pendientes.]': '[Team photos and names and partner logos: pending.]',
  // Impacto
  'Impacto y transparencia': 'Impact and transparency', 'Cada olla': 'Every pot', 'cuenta': 'counts',
  'Las cifras salen directamente del registro de cada olla. El gasto se publica solo cuando tesorería revisó y aprobó todas las facturas.':
    'Figures come straight from the records of each community kitchen. Spending is published only after the treasurer has reviewed and approved every invoice.',
  'Ollas realizadas': 'Community kitchens held', 'Platos servidos': 'Meals served', 'Manos voluntarias': 'Volunteer hands',
  'Invertido en ollas cerradas': 'Invested in closed kitchens', 'Costo promedio por plato': 'Average cost per meal', 'platos': 'meals', 'voluntarios': 'volunteers',
  'invertidos (revisado por tesorería)': 'invested (reviewed by the treasurer)', 'Gastos en revisión': 'Expenses under review', 'Aún no hay ollas registradas.': 'No community kitchens recorded yet.',
  'Así se vivió la olla': 'How the day went', 'Manos a la obra': 'Hands at work', 'Mesa compartida': 'A shared table',
  '[DEMO] Olla barrio La Esperanza': '[DEMO] La Esperanza neighborhood kitchen', '[DEMO] Olla de fin de año': '[DEMO] Year-end community kitchen',
  '[Parque de ejemplo]': '[Sample park]', '[Salón comunal de ejemplo]': '[Sample community hall]',
  // Apóyanos
  'Hay muchas formas de poner un ingrediente. Todas cuentan.': 'There are many ways to add an ingredient. They all count.',
  'Tu aporte se convierte en ollas comunitarias. Publicamos en qué se invierte cada peso.': 'Your gift becomes community kitchens. We publish how every peso is spent.',
  '[Datos de la cuenta o enlace de la pasarela de donación: pendientes de la fundación.]': '[Bank details or donation link: pending from the foundation.]',
  'Quiero donar': 'I want to donate', 'Empresas, colectivos y organizaciones que construyen con nosotros: mercados, espacios, formación.': 'Companies, collectives and organizations that build with us: groceries, spaces, training.',
  'Hablemos': "Let's talk", 'Pon tus manos y tu tiempo en las ollas, los talleres y la comunidad.': 'Give your hands and time to the kitchens, the workshops and the community.',
  'Inscribirme': 'Sign me up',
  // Contacto
  '¿Cómo quieres': 'How would you like', 'sumarte?': 'to join?', 'Elige una opción y cuéntanos un poco. La coordinación te responde.': 'Choose an option and tell us a little. Our coordination team will reply.',
  'Toca una opción y déjanos tus datos. La coordinación te responde.': 'Tap an option and leave your details. Our coordination team will reply.', 'Tus datos': 'Your details', 'Listo': 'Done', 'Cerrar': 'Close',
  '¿Prefieres escribirnos directo?': 'Prefer to write to us directly?',
  'Me interesa': "I'm interested in", 'Ser voluntario': 'Volunteer', 'Pon tus manos en las ollas y actividades': 'Lend a hand at kitchens and activities',
  'En un programa de la fundación': 'For a foundation program', 'Donar': 'Donate', 'Dinero, mercados o materiales': 'Money, groceries or supplies',
  'Ser aliado': 'Become a partner', 'Empresas y organizaciones': 'Companies and organizations', 'Otra cosa': 'Something else', 'Preguntas, ideas o propuestas': 'Questions, ideas or proposals',
  'tus datos': 'your details', 'Programa': 'Program', 'Tu nombre': 'Your name', 'Correo': 'Email', 'WhatsApp o teléfono (opcional)': 'WhatsApp or phone (optional)', 'Mensaje': 'Message',
  'No llenar': 'Leave empty', 'Usamos tus datos solo para responderte.': 'We only use your details to reply to you.',
  'Cuéntanos qué te gustaría hacer y qué días tienes disponibles.': 'Tell us what you would like to do and which days you are available.',
  'Cuéntanos por qué te interesa este programa.': 'Tell us why this program interests you.', 'Cuéntanos qué te gustaría aportar.': 'Tell us what you would like to contribute.',
  'Cuéntanos sobre tu organización y qué te gustaría construir con nosotros.': 'Tell us about your organization and what you would like to build with us.',
  'Escribe tu pregunta o idea.': 'Write your question or idea.', '[WhatsApp de la fundación]': '[Foundation WhatsApp]', '[Correo de la fundación]': '[Foundation email]',
  '[Instagram de la fundación]': '[Foundation Instagram]', 'Recibimos tu mensaje. La coordinación te contactará pronto.': 'We received your message. Our coordination team will contact you soon.',
  'Ver los programas': 'See the programs',
  // Entrar
  'Área de': 'Members', 'miembros': 'area', '← Volver al sitio': '← Back to the site', 'Volver al sitio web': 'Back to the website', 'Entrar': 'Sign in', 'Usa el correo con el que la fundación te registró.': 'Use the email the foundation registered you with.',
  'Contraseña': 'Password', '¿No tienes cuenta? La coordinación crea las cuentas.': "Don't have an account? Our coordination team creates them.",
  '¿Probando el demo?': 'Trying the demo?', 'Elige un rol y escribe la contraseña de la guía.': 'Pick a role and type the password from the guide.',
  'Organiza las ollas: presupuesto, facturas y aprobaciones.': 'Run the community kitchens: budget, invoices and approvals.', 'Sube y edita tus proyectos, fotos y videos.': 'Upload and edit your projects, photos and videos.',
  'Cada peso queda con su soporte, a la vista de quien corresponde.': 'Every peso has its receipt, visible to the right people.',
  'Administración': 'Administration', 'Coordinación': 'Coordination', 'Tesorería': 'Treasury', 'Responsable de olla': 'Kitchen lead', 'Miembro': 'Member',
  // Títulos y descripciones de página
  'SancochoLab — Cocinamos comunidad': 'SancochoLab — We cook up community',
  'SancochoLab es una comunidad en Colombia: ollas comunitarias, formación y voluntariado para construir formas más justas, afectivas y resilientes de habitar el mundo.':
    'SancochoLab is a community in Colombia: community kitchens, training and volunteering to build fairer, more caring and more resilient ways of living in the world.',
  'Quiénes somos: SancochoLab, una comunidad que construye desde lo cotidiano y lo simbólico.': 'Who we are: SancochoLab, a community that builds from the everyday and the symbolic.',
  'Programas gratuitos de SancochoLab: ollas comunitarias, Sancochando ideas, voluntariado y formación. Inscríbete.': 'Free SancochoLab programs: community kitchens, Sancochando ideas, volunteering and training. Sign up.',
  'Cifras de impacto de SancochoLab y en qué se invierte cada peso de las ollas comunitarias.': 'SancochoLab impact figures and how every peso of the community kitchens is spent.',
  'Cómo apoyar a SancochoLab: donar, ser aliado o voluntario.': 'How to support SancochoLab: donate, partner or volunteer.',
  'Súmate a SancochoLab: voluntariado, inscripción a programas, donaciones y alianzas.': 'Join SancochoLab: volunteering, program sign-up, donations and partnerships.',
  'Proyecto': 'Project',
};

const MESES = { ene: 'Jan', feb: 'Feb', mar: 'Mar', abr: 'Apr', may: 'May', jun: 'Jun', jul: 'Jul', ago: 'Aug', sep: 'Sep', sept: 'Sep', oct: 'Oct', nov: 'Nov', dic: 'Dec' };
const PATRONES = [
  [/^([\d.]+) proyectos encontrados$/, (m) => `${m[1]} projects found`],
  [/^platos servidos en ([\d.]+) ollas comunitarias$/, (m) => `meals served across ${m[1]} community kitchens`],
  [/^Publicado por (.+)$/, (m) => `Published by ${m[1]}`],
  [/^¡Gracias, (.+)!$/, (m) => `Thank you, ${m[1]}!`],
  [/^Portada de (.+)$/, (m) => `Cover of ${m[1]}`],
  [/^(\d{1,2}) de (\w+)\.? de (\d{4})$/, (m) => (MESES[m[2]] ? `${MESES[m[2]]} ${m[1]}, ${m[3]}` : null)],
];

function traducir(t) {
  if (EN[t] !== undefined) return EN[t];
  for (const [re, f] of PATRONES) { const m = t.match(re); if (m) { const r = f(m); if (r) return r; } }
  for (const sep of [' · ', ' — ']) {
    if (t.includes(sep)) {
      const partes = t.split(sep);
      const tr = partes.map((p) => traducir(p) ?? p);
      if (tr.some((x, i) => x !== partes[i])) return tr.join(sep);
    }
  }
  return null;
}

const original = new WeakMap(); // nodo de texto -> texto original en español
const puesto = new WeakMap(); // nodo de texto -> traducción que pusimos
const ATRS = ['placeholder', 'aria-label', 'alt', 'title'];
let actual = 'es';
let aplicando = false;

function tratarTexto(n) {
  const p = n.parentElement;
  if (!p || p.closest('script,style,[data-sin-traducir]')) return;
  if (actual === 'en') {
    if (original.has(n) && n.nodeValue !== puesto.get(n)) original.delete(n); // la página cambió el texto
    const base = original.has(n) ? original.get(n) : n.nodeValue;
    const core = base.replace(/\s+/g, ' ').trim();
    if (!core) return;
    const tr = traducir(core);
    if (tr == null) return;
    if (!original.has(n)) original.set(n, base);
    const nuevo = base.replace(base.trim(), tr);
    puesto.set(n, nuevo);
    if (n.nodeValue !== nuevo) n.nodeValue = nuevo;
  } else if (original.has(n)) {
    if (n.nodeValue !== original.get(n)) n.nodeValue = original.get(n);
    original.delete(n);
  }
}

function tratarElemento(el) {
  for (const a of ATRS) {
    if (!el.hasAttribute(a)) continue;
    const k = 'data-es-' + a;
    if (actual === 'en') {
      const base = el.getAttribute(k) ?? el.getAttribute(a);
      const tr = traducir(base.trim());
      if (tr != null) { el.setAttribute(k, base); if (el.getAttribute(a) !== tr) el.setAttribute(a, tr); }
    } else if (el.hasAttribute(k)) {
      el.setAttribute(a, el.getAttribute(k)); el.removeAttribute(k);
    }
  }
}

function recorrer(raiz) {
  if (raiz.nodeType === 3) return tratarTexto(raiz);
  if (raiz.nodeType !== 1) return;
  tratarElemento(raiz);
  raiz.querySelectorAll('*').forEach(tratarElemento);
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) tratarTexto(n);
}

let tituloEs = null, descEs = null;
function aplicar() {
  aplicando = true;
  document.documentElement.lang = actual;
  tituloEs ??= document.title;
  const md = document.querySelector('meta[name=description]');
  if (md) descEs ??= md.content;
  document.title = actual === 'en' ? traducir(tituloEs) ?? tituloEs : tituloEs;
  if (md) md.content = actual === 'en' ? traducir(descEs) ?? descEs : descEs;
  recorrer(document.body);
  document.querySelectorAll('[data-idioma]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.idioma === actual));
  aplicando = false;
}

export function cambiarIdioma(l) {
  actual = l;
  try { localStorage.setItem(CLAVE, l); } catch {}
  aplicar();
}

export function iniciarIdioma() {
  actual = idioma();
  new MutationObserver((ms) => {
    if (aplicando || actual === 'es') return;
    aplicando = true;
    for (const m of ms) {
      if (m.type === 'characterData') tratarTexto(m.target);
      else if (m.type === 'attributes') { const k = 'data-es-' + m.attributeName; if (m.target.getAttribute(m.attributeName) !== EN[m.target.getAttribute(k)]) m.target.removeAttribute(k); tratarElemento(m.target); }
      else m.addedNodes.forEach(recorrer);
    }
    aplicando = false;
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRS });
  aplicar();
}

// Selector ES | EN (discreto)
export function selectorIdioma(clase = '') {
  return `<div class="idioma ${clase}" role="group" aria-label="Idioma / Language" data-sin-traducir>
    <button type="button" data-idioma="es" aria-pressed="false" lang="es" title="Español">ES</button>
    <button type="button" data-idioma="en" aria-pressed="false" lang="en" title="English">EN</button>
  </div>`;
}
export function conectarSelector(raiz = document) {
  raiz.querySelectorAll('[data-idioma]').forEach((b) => b.addEventListener('click', () => cambiarIdioma(b.dataset.idioma)));
}
