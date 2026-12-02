// Galería + subida de fotos (comprimidas) y videos de YouTube para ollas y proyectos.
import { api, esc, mensaje, comprimirImagen, kb } from '/js/comun.js';
import { estado } from '/js/panel.js';

const NOMBRES = { pendiente: 'Pendiente de aprobación', aprobado: 'Publicada', rechazado: 'Rechazada' };

export function pintarMedios(caja, { entidad, entidadId, medios, puedeSubir, usuarioId, puedeRevisar, alCambiar }) {
  caja.innerHTML = `
    <div class="galeria">${medios.map((m) => `
      <figure style="margin:0;display:grid;gap:6px">
        ${m.tipo === 'foto'
          ? `<a href="${esc(m.url)}" target="_blank" rel="noopener"><img src="${esc(m.url)}" alt="${esc(m.descripcion || 'Foto')}" loading="lazy"></a>`
          : `<iframe class="video" src="${esc(m.url_video)}" title="${esc(m.descripcion || 'Video')}" allowfullscreen loading="lazy"></iframe>`}
        <figcaption class="fila-acc" style="justify-content:space-between;font-size:13px">
          <span>${esc(m.descripcion || '')}</span>${estado(m.estado, NOMBRES)}
          ${m.subido_por === usuarioId || puedeRevisar ? `<button class="btn sec peq" data-borrar="${m.id}">Quitar</button>` : ''}
        </figcaption>
      </figure>`).join('') || '<p class="nota">Todavía no hay fotos ni videos.</p>'}
    </div>
    ${puedeSubir ? `
    <details style="margin-top:16px"><summary class="btn sec peq" style="display:inline-flex">+ Agregar fotos o video</summary>
      <form class="form tarjeta" style="margin-top:12px" data-form>
        <div class="fila-acc">
          <label class="check"><input type="radio" name="tipo" value="foto" checked> Fotos</label>
          <label class="check"><input type="radio" name="tipo" value="video"> Video de YouTube</label>
        </div>
        <label class="campo" data-fotos>Fotos (puedes elegir varias; se comprimen solas)
          <input type="file" name="archivos" accept="image/*" multiple></label>
        <label class="campo oculto" data-video>Enlace de YouTube<input name="url_video" placeholder="https://youtu.be/..."></label>
        <label class="campo">Descripción (opcional)<input name="descripcion" maxlength="300"></label>
        <label class="check" data-autoriza><input type="checkbox" name="autorizacion" value="si">
          Tengo autorización de las personas que aparecen en las fotos (y de sus acudientes si son menores de edad).</label>
        <p class="nota" style="margin:0">Los videos se suben al canal de YouTube de la fundación y aquí solo se pega el enlace.
          ${puedeRevisar ? '' : 'Las fotos quedan pendientes hasta que coordinación las apruebe.'}</p>
        <div data-msj></div>
        <button class="btn">Subir</button>
      </form>
    </details>` : ''}`;

  caja.querySelectorAll('[data-borrar]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('¿Quitar esta foto o video?')) return;
    await api('/medios/' + b.dataset.borrar, { metodo: 'DELETE' });
    alCambiar();
  }));

  const f = caja.querySelector('[data-form]');
  if (!f) return;
  f.addEventListener('change', (e) => {
    if (e.target.name !== 'tipo') return;
    const v = e.target.value === 'video';
    f.querySelector('[data-fotos]').classList.toggle('oculto', v);
    f.querySelector('[data-autoriza]').classList.toggle('oculto', v);
    f.querySelector('[data-video]').classList.toggle('oculto', !v);
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msj = f.querySelector('[data-msj]');
    const btn = f.querySelector('button');
    const tipo = f.tipo.value;
    btn.disabled = true;
    try {
      if (tipo === 'video') {
        const fd = new FormData();
        Object.entries({ entidad, entidad_id: entidadId, tipo, url_video: f.url_video.value, descripcion: f.descripcion.value }).forEach(([k, v]) => fd.append(k, v));
        await api('/medios', { metodo: 'POST', form: fd });
      } else {
        const archivos = [...f.archivos.files];
        if (!archivos.length) throw new Error('Elige al menos una foto.');
        if (!f.autorizacion.checked) throw new Error('Confirma la autorización de imagen antes de subir.');
        let i = 0;
        for (const a of archivos) {
          i++;
          mensaje(msj, `Comprimiendo y subiendo ${i} de ${archivos.length}…`, 'info');
          const c = await comprimirImagen(a);
          const fd = new FormData();
          Object.entries({ entidad, entidad_id: entidadId, tipo, descripcion: f.descripcion.value, autorizacion: 'si' }).forEach(([k, v]) => fd.append(k, v));
          fd.append('archivo', c);
          await api('/medios', { metodo: 'POST', form: fd });
          console.info(`Foto ${a.name}: ${kb(a.size)} → ${kb(c.size)}`);
        }
      }
      alCambiar();
    } catch (err) {
      mensaje(msj, err.message, 'error');
      btn.disabled = false;
    }
  });
}
