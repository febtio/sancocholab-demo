// Script de la página /app/proyecto.html (generado por scripts/extraer_scripts.py)
import { api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ } from '/js/comun.js';
import { iniciarPanel, estado, dialogo, ESTADOS_OLLA, ESTADOS_PROYECTO } from '/js/panel.js';
import { pintarMedios } from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
const id = qs.get('id');
async function cargar() {
  let d;
  try { d = await api('/proyectos/' + encodeURIComponent(id)); }
  catch (e) { C.innerHTML = `<h1>Proyecto</h1><div class="msj error">${esc(e.message)}</div><a href="/app/proyectos.html">← Volver</a>`; return; }
  const p = d.proyecto, A = new Set(d.acciones), ed = A.has('editar');
  const dis = ed ? '' : 'disabled';
  C.innerHTML = `
    <a href="/app/proyectos.html">← Proyectos</a>
    <div class="fila-acc" style="justify-content:space-between"><h1>${esc(p.titulo)}</h1>${estado(p.estado, ESTADOS_PROYECTO)}</div>
    ${p.estado === 'publicado' ? `<p style="margin:0"><a href="/proyecto.html?id=${p.id}" target="_blank">Ver cómo se ve publicado →</a></p>` : ''}
    ${p.comentario_revision ? `<div class="msj info"><b>Comentario de coordinación:</b> ${esc(p.comentario_revision)}</div>` : ''}
    <div class="fila-acc" id="acciones"></div><div id="msj"></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:24px;align-items:start">
      <form class="tarjeta form" id="fp">
        <label class="campo">Nombre del proyecto<input name="titulo" required maxlength="150" value="${esc(p.titulo)}" ${dis}></label>
        <div class="dos"><label class="campo">Tema<select name="tema" ${dis}>${d.temas.map((t) => `<option ${t === p.tema ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="campo">Año<input name="anio" maxlength="20" value="${esc(p.anio || '')}" ${dis}></label></div>
        <div class="dos"><label class="campo">Territorio<input name="territorio" maxlength="150" value="${esc(p.territorio || '')}" ${dis}></label>
        <label class="campo">¿A quién beneficia?<input name="beneficiarios" maxlength="200" value="${esc(p.beneficiarios || '')}" ${dis}></label></div>
        <label class="campo">Resumen (2 líneas)<textarea name="resumen" maxlength="300" style="min-height:70px" ${dis}>${esc(p.resumen || '')}</textarea></label>
        <label class="campo">Descripción<textarea name="descripcion" maxlength="5000" style="min-height:180px" ${dis}>${esc(p.descripcion || '')}</textarea></label>
        <label class="campo">Enlace externo (opcional: Instagram, web…)<input name="enlace_externo" type="url" placeholder="https://" value="${esc(p.enlace_externo || '')}" ${dis}></label>
        ${ed ? `<div id="mf"></div><button class="btn">Guardar cambios</button>${p.estado === 'publicado' && !ctx.tiene('proyectos.revisar') ? '<p class="nota" style="margin:0">Al guardar, el proyecto vuelve a revisión antes de publicarse de nuevo.</p>' : ''}` : ''}
      </form>
      <div style="display:grid;gap:24px">
        ${ed ? `<section class="tarjeta form"><h2 style="font-size:24px">Ayúdame a escribir con IA</h2>
          <label class="campo">Escribe tus notas como te salgan<textarea id="notas" placeholder="ej: cada sábado cocinamos con vecinos, unas 60 personas, los jóvenes ayudan y hacemos charla de huerta"></textarea></label>
          <button class="btn rojo" id="ia" type="button">Proponer texto</button><div id="iaRes"></div></section>` : ''}
        <section class="tarjeta form"><h2 style="font-size:24px">Foto de portada</h2>
          ${p.portada ? `<img src="${esc(p.portada)}" alt="Portada" style="border-radius:14px">` : '<p class="nota" style="margin:0">Sin portada.</p>'}
          ${ed ? `<form id="fport" class="form"><input type="file" name="archivo" accept="image/*" required aria-label="Foto de portada">
            <label class="check"><input type="checkbox" name="autorizacion" value="si" required> Tengo autorización de las personas que aparecen (y de sus acudientes si son menores).</label>
            <div id="mport"></div><button class="btn sec peq">Subir portada</button></form>` : ''}
        </section>
      </div>
    </div>
    <section class="tarjeta"><h2 style="font-size:26px;margin-bottom:12px">Fotos y videos</h2><div id="medios"></div></section>
    <section class="tarjeta"><h2 style="font-size:26px;margin-bottom:12px">Historial</h2>
      ${d.historial.map((h) => `<p style="margin:6px 0;font-size:14px"><span class="nota">${fecha(h.creado_en)}</span> — <b>${esc(h.usuario_nombre || '')}</b>: ${esc(h.accion)}${h.comentario ? ` <i>“${esc(h.comentario)}”</i>` : ''}</p>`).join('') || '<p class="nota">Sin movimientos.</p>'}</section>`;

  const BOT = { enviar: ['Enviar a revisión', ''], publicar: ['Publicar', 'ok'], devolver: ['Devolver con comentarios', 'sec'], archivar: ['Archivar', 'sec'] };
  $('#acciones').innerHTML = d.acciones.filter((a) => BOT[a]).map((a) => `<button class="btn ${BOT[a][1]}" data-acc="${a}">${BOT[a][0]}</button>`).join('');
  $('#acciones').addEventListener('click', (e) => {
    const a = e.target.closest('[data-acc]')?.dataset.acc; if (!a) return;
    const hacer = async (comentario) => {
      try { await api(`/proyectos/${id}/accion`, { metodo: 'POST', datos: { accion: a, comentario } }); cargar(); } catch (err) { mensaje($('#msj'), err.message, 'error'); }
    };
    if (a === 'devolver') {
      const dl = dialogo(`<h2>Devolver proyecto</h2><form class="form"><label class="campo">¿Qué debe corregir el autor?<textarea name="c" required></textarea></label>
        <div class="fila-acc"><button class="btn">Devolver</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
      dl.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); hacer(ev.target.c.value); dl.close(); });
    } else hacer();
  });
  $('#fp').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api('/proyectos/' + id, { metodo: 'PUT', datos: Object.fromEntries(new FormData(e.target)) }); mensaje($('#msj'), 'Cambios guardados.'); setTimeout(cargar, 600); }
    catch (err) { mensaje($('#mf'), err.message, 'error'); }
  });
  $('#ia')?.addEventListener('click', async (e) => {
    const notas = $('#notas').value.trim();
    if (!notas) return mensaje($('#iaRes'), 'Escribe primero algunas notas.', 'error');
    e.target.disabled = true; mensaje($('#iaRes'), 'Pensando…', 'info');
    try {
      const f = $('#fp');
      const r = await api('/ia/redactar', { metodo: 'POST', datos: { notas, titulo: f.titulo.value, territorio: f.territorio.value, beneficiarios: f.beneficiarios.value } });
      if (r.aviso) { mensaje($('#iaRes'), r.aviso, 'error'); }
      else {
        $('#iaRes').innerHTML = `<div class="msj info" style="display:grid;gap:8px">
          <b>Propuesta ${r.modo === 'demo' ? '(modo demo, sin IA conectada)' : 'de la IA'}</b>
          <div><b>Resumen:</b> ${esc(r.resumen)}</div><div style="white-space:pre-line"><b>Descripción:</b> ${esc(r.descripcion)}</div>
          <div><b>Etiquetas:</b> ${esc((r.etiquetas || []).join(', '))}</div>
          <div class="fila-acc"><button class="btn peq" id="usar" type="button">Usar este texto</button><span class="nota">Luego puedes ajustarlo y guardar.</span></div></div>`;
        $('#usar').addEventListener('click', () => { f.resumen.value = r.resumen || ''; f.descripcion.value = r.descripcion || ''; });
      }
    } catch (err) { mensaje($('#iaRes'), err.message, 'error'); }
    e.target.disabled = false;
  });
  $('#fport')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData(); fd.append('archivo', await comprimirImagen(e.target.archivo.files[0])); fd.append('autorizacion', 'si');
      await api(`/proyectos/${id}/portada`, { metodo: 'POST', form: fd }); cargar();
    } catch (err) { mensaje($('#mport'), err.message, 'error'); }
  });
  pintarMedios($('#medios'), { entidad: 'proyecto', entidadId: p.id, medios: d.medios, puedeSubir: ed, usuarioId: ctx.usuario.id, puedeRevisar: ctx.tiene('medios.revisar'), alCambiar: cargar });
}
cargar();
