// Inteligencia artificial con Google Gemini (opcional).
// Sin GEMINI_API_KEY el sistema funciona igual, con respuestas de "modo demo" que no usan IA.
// La IA propone; una persona siempre revisa antes de publicar o aprobar.

const URL_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export function iaActiva(env) {
  return Boolean(env.GEMINI_API_KEY);
}

async function llamarGemini(env, partes, { json = false } = {}) {
  const modelo = env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
  const res = await fetch(`${URL_BASE}/${modelo}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: partes }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 800, ...(json ? { responseMimeType: 'application/json' } : {}) },
    }),
  });
  if (!res.ok) throw new Error(`Gemini respondió ${res.status}`);
  const d = await res.json();
  return d?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
}

// 1) Redactor de proyectos: notas sueltas -> resumen, descripción y etiquetas
export async function redactarProyecto(env, { titulo, notas, territorio, beneficiarios }) {
  if (!iaActiva(env)) {
    return {
      modo: 'demo',
      resumen: `${titulo || 'Este proyecto'}: ${String(notas || '').slice(0, 140)}`,
      descripcion: `[Modo demo sin IA] Aquí la IA convertiría tus notas en un texto claro. Notas recibidas: "${notas}". Territorio: ${territorio || 'sin indicar'}. Beneficia a: ${beneficiarios || 'sin indicar'}.`,
      etiquetas: ['Juventudes'],
    };
  }
  const prompt = `Eres el redactor de la Fundación SancochoLab (Colombia), una comunidad que hace ollas comunitarias, formación y voluntariado.
Con las notas de un miembro, escribe en español de Colombia, cálido y claro, SIN inventar datos que no estén en las notas.
Devuelve JSON: {"resumen": "máx. 2 líneas", "descripcion": "1 o 2 párrafos", "etiquetas": ["máx. 3 de: Ollas comunitarias, Formación, Juventudes, Arte y cultura, Medio ambiente, Huerta, Voluntariado"]}
Título: ${titulo || ''}
Territorio: ${territorio || ''}
Beneficiarios: ${beneficiarios || ''}
Notas: ${notas || ''}`;
  const txt = await llamarGemini(env, [{ text: prompt }], { json: true });
  const r = JSON.parse(txt);
  return { modo: 'ia', resumen: r.resumen, descripcion: r.descripcion, etiquetas: r.etiquetas || [] };
}

// 2) Lector de facturas: imagen -> proveedor, NIT, número, fecha, valor total
export async function leerFactura(env, bytes, mime) {
  if (!iaActiva(env)) {
    return { modo: 'demo', aviso: 'Modo demo sin IA: llena los campos a mano. Con una clave de Gemini, la IA los llenaría sola desde la foto.' };
  }
  let bin = '';
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i += 0x8000) bin += String.fromCharCode(...arr.subarray(i, i + 0x8000));
  const prompt = `Lee esta factura o recibo colombiano. Devuelve SOLO JSON:
{"proveedor": "", "nit": "", "numero": "", "fecha": "AAAA-MM-DD", "valor": número entero en pesos sin puntos, "concepto": "resumen corto de lo comprado"}
Si un dato no se ve con claridad, déjalo vacío. No inventes valores.`;
  const txt = await llamarGemini(env, [{ text: prompt }, { inline_data: { mime_type: mime, data: btoa(bin) } }], { json: true });
  return { modo: 'ia', ...JSON.parse(txt) };
}

// 3) Asistente del sitio: responde solo con la información publicada
export async function responderAsistente(env, pregunta, contexto) {
  if (!iaActiva(env)) return null; // el llamador usa la búsqueda por palabras clave
  const prompt = `Eres "Pregúntale a la olla", el asistente del sitio de la Fundación SancochoLab.
Responde en español, corto (máx. 4 frases) y amable, usando SOLO la información de abajo.
Si no está en la información, di que no lo sabes y sugiere escribir en la página de Contacto (/contacto.html).
Cuando sirva, incluye el enlace de la página relevante.

INFORMACIÓN DEL SITIO:
${contexto}

PREGUNTA: ${pregunta}`;
  return await llamarGemini(env, [{ text: prompt }]);
}
