// Script de la página /app/mensajes.html (generado por scripts/extraer_scripts.py)
import { api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ } from '/js/comun.js';
import { iniciarPanel, estado, dialogo, confirmar, ESTADOS_OLLA, ESTADOS_PROYECTO } from '/js/panel.js';
import { pintarMedios } from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
const TIPOS = { voluntariado: 'Voluntariado', donacion: 'Donación', alianza: 'Alianza', inscripcion: 'Inscripción', otro: 'Otro' };
async function cargar() {
  const d = await api('/mensajes');
  C.innerHTML = `<h1>Mensajes del sitio</h1>${d.mensajes.map((m) => `
    <article class="tarjeta" style="display:grid;gap:8px;${m.atendido ? 'background:#fafafa;box-shadow:none;border:1px solid var(--borde)' : ''}">
      <div class="fila-acc" style="justify-content:space-between"><b>${esc(m.nombre)}</b><span class="estado ${m.atendido ? 'aprobado' : 'pendiente'}">${m.atendido ? 'Atendido' : 'Sin atender'}</span></div>
      <span class="nota">${esc(TIPOS[m.tipo] || m.tipo)} · ${fecha(m.creado_en)} · <a href="mailto:${esc(m.correo)}">${esc(m.correo)}</a>${m.telefono ? ' · ' + esc(m.telefono) : ''}</span>
      <p style="margin:0;white-space:pre-line">${esc(m.mensaje)}</p>
      <div class="fila-acc"><button class="btn sec peq" data-id="${m.id}" data-a="${m.atendido ? 0 : 1}">${m.atendido ? 'Marcar sin atender' : 'Marcar atendido'}</button>
        <button class="btn sec peq" data-borrar="${m.id}">Borrar</button></div>
    </article>`).join('') || '<div class="vacio">No hay mensajes.</div>'}`;
  $$('[data-borrar]').forEach((b) => b.addEventListener('click', () => {
    const m = d.mensajes.find((y) => y.id == b.dataset.borrar);
    confirmar(`¿Borrar el mensaje de ${m.nombre}?`, 'Se eliminan también su correo y teléfono. No se puede deshacer.', 'Sí, borrar', async () => { await api('/mensajes/' + m.id, { metodo: 'DELETE' }); cargar(); });
  }));
  $$('[data-a]').forEach((b) => b.addEventListener('click', async () => { await api('/mensajes/' + b.dataset.id, { metodo: 'PUT', datos: { atendido: b.dataset.a === '1' } }); cargar(); }));
}
if (!ctx.tiene('mensajes.ver')) C.innerHTML = '<div class="msj error">Tu rol no tiene acceso a esta sección.</div>'; else cargar();
