// Script de la página /app/agenda.html (generado por scripts/extraer_scripts.py)
import { api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ } from '/js/comun.js';
import { iniciarPanel, estado, dialogo, confirmar, ESTADOS_OLLA, ESTADOS_PROYECTO } from '/js/panel.js';
import { pintarMedios } from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
let D;
const hoy = () => D.ahora;
const fl = (s) => (s ? new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(s + ':00-05:00')) : '');
function etiqueta(p) {
  if (!p.publicado) return '<span class="estado cancelada">Borrador</span>';
  if (p.tipo === 'noticia') return '<span class="estado aprobado">Noticia</span>';
  return (p.fecha_fin || p.fecha_inicio) >= hoy() ? '<span class="estado pendiente">Próximo</span>' : '<span class="estado">Ya pasó</span>';
}
async function cargar() {
  D = await api('/agenda');
  C.innerHTML = `<div class="fila-acc" style="justify-content:space-between"><h1>Agenda</h1><button class="btn" id="nuevo">+ Nueva publicación</button></div>
    <p class="nota" style="margin:0">Eventos y noticias que se ven en la página <a href="/agenda" target="_blank">Agenda</a>. Las ollas realizadas aparecen allí solas.</p>
    <div id="msj"></div>
    <div class="tarjeta tabla-caja"><table class="lista-proy"><thead><tr><th>Título</th><th>Tipo</th><th>Fecha</th><th>Estado</th><th><span class="sr">Acciones</span></th></tr></thead><tbody>
    ${D.publicaciones.map((p) => `<tr><td><b>${esc(p.titulo)}</b></td><td>${p.tipo === 'evento' ? 'Evento' : 'Noticia'}</td><td>${esc(fl(p.fecha_inicio))}</td><td>${etiqueta(p)}</td>
      <td><div class="fila-acc"><button class="btn sec peq" data-ed="${p.id}">Editar</button><button class="btn sec peq" data-bo="${p.id}">Quitar</button></div></td></tr>`).join('')
      || '<tr><td colspan="5"><div class="vacio">Aún no hay publicaciones.</div></td></tr>'}</tbody></table></div>`;
  $('#nuevo').addEventListener('click', () => formulario());
  $$('[data-ed]').forEach((b) => b.addEventListener('click', () => formulario(D.publicaciones.find((x) => x.id == b.dataset.ed))));
  $$('[data-bo]').forEach((b) => b.addEventListener('click', () => {
    const p = D.publicaciones.find((x) => x.id == b.dataset.bo);
    const dl = dialogo(`<h2>¿Quitar “${esc(p.titulo)}”?</h2><p>Se borra de la agenda y no se puede deshacer. Si solo quieres ocultarla, edítala y desmarca “Publicada”.</p>
      <div class="fila-acc"><button class="btn" id="si">Sí, quitar</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div>`);
    dl.querySelector('#si').addEventListener('click', async () => { await api('/agenda/' + p.id, { metodo: 'DELETE' }); dl.close(); cargar(); });
  }));
}
function formulario(p = { tipo: 'evento', publicado: 1 }) {
  const v = (k) => esc(p[k] || '');
  const dl = dialogo(`<h2>${p.id ? 'Editar publicación' : 'Nueva publicación'}</h2>
    <form class="form">
      <div class="dos"><label class="campo">Tipo<select name="tipo"><option value="evento" ${p.tipo === 'evento' ? 'selected' : ''}>Evento</option><option value="noticia" ${p.tipo === 'noticia' ? 'selected' : ''}>Noticia</option></select></label>
        <label class="campo" style="align-self:end;flex-direction:row;gap:8px;align-items:center"><input type="checkbox" name="publicado" ${p.publicado ? 'checked' : ''} style="width:auto"> Publicada</label></div>
      <label class="campo">Título<input name="titulo" required maxlength="160" value="${v('titulo')}"></label>
      <div class="dos"><label class="campo"><span data-l-ini>Empieza</span><input type="datetime-local" name="fecha_inicio" required value="${v('fecha_inicio')}"></label>
        <label class="campo solo-evento">Termina (opcional)<input type="datetime-local" name="fecha_fin" value="${v('fecha_fin')}"></label></div>
      <label class="campo solo-evento">Lugar<input name="lugar" maxlength="200" value="${v('lugar')}" placeholder="Dirección, barrio, ciudad"></label>
      <label class="campo">Resumen<textarea name="resumen" maxlength="600" rows="3">${v('resumen')}</textarea></label>
      <details><summary class="nota" style="cursor:pointer">En inglés (opcional)</summary>
        <label class="campo">Título en inglés<input name="titulo_en" maxlength="160" value="${v('titulo_en')}"></label>
        <label class="campo">Resumen en inglés<textarea name="resumen_en" maxlength="600" rows="2">${v('resumen_en')}</textarea></label></details>
      <label class="campo">Foto (opcional)<input type="file" name="foto" accept="image/*"></label>
      <label class="campo" style="flex-direction:row;gap:8px;align-items:flex-start"><input type="checkbox" name="autorizacion" style="width:auto;margin-top:4px"> <span class="nota" style="margin:0">Tengo autorización de las personas que aparecen en la foto (y de sus acudientes si son menores).</span></label>
      <div id="m"></div>
      <div class="fila-acc"><button class="btn">Guardar</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div>
    </form>`);
  const f = dl.querySelector('form');
  const tipo = () => { const ev = f.tipo.value === 'evento'; dl.querySelectorAll('.solo-evento').forEach((e) => (e.style.display = ev ? '' : 'none')); dl.querySelector('[data-l-ini]').textContent = ev ? 'Empieza' : 'Fecha'; };
  f.tipo.addEventListener('change', tipo); tipo();
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(f)); datos.publicado = f.publicado.checked;
    const foto = f.foto.files[0];
    try {
      if (foto && !f.autorizacion.checked) throw new Error('Confirma la autorización de la foto.');
      let id = p.id;
      if (id) await api('/agenda/' + id, { metodo: 'PUT', datos });
      else id = (await api('/agenda', { metodo: 'POST', datos })).id;
      if (foto) { const fd = new FormData(); fd.append('archivo', await comprimirImagen(foto, 1600, 0.82)); fd.append('autorizacion', 'si'); await api('/agenda/' + id + '/foto', { metodo: 'POST', form: fd }); }
      dl.close(); cargar();
    } catch (err) { mensaje(dl.querySelector('#m'), err.message, 'error'); }
  });
}
if (!ctx.tiene('agenda.gestionar')) C.innerHTML = '<div class="msj error">Tu rol no tiene acceso a esta sección.</div>'; else cargar();
