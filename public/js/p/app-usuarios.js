// Script de la página /app/usuarios.html (generado por scripts/extraer_scripts.py)
import { api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ } from '/js/comun.js';
import { iniciarPanel, estado, dialogo, confirmar, ESTADOS_OLLA, ESTADOS_PROYECTO } from '/js/panel.js';
import { pintarMedios } from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
async function cargar() {
  const d = await api('/usuarios');
  const opRol = (sel) => Object.entries(d.roles).map(([k, r]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(r.nombre)}</option>`).join('');
  C.innerHTML = `<div class="fila-acc" style="justify-content:space-between"><h1>Usuarios y roles</h1><button class="btn" id="nuevo">+ Nuevo usuario</button></div>
    <details class="tarjeta roles-info"${matchMedia('(max-width: 700px)').matches ? '' : ' open'}><summary>Qué puede hacer cada rol</summary>
      ${Object.values(d.roles).map((r) => `<p style="margin:6px 0"><b>${esc(r.nombre)}:</b> ${esc(r.descripcion)}</p>`).join('')}</details>
    <div id="msj"></div>
    <div class="tarjeta tabla-caja"><table class="lista-usu"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th><span class="sr">Acciones</span></th></tr></thead><tbody>
      ${d.usuarios.map((u) => `<tr><td><b>${esc(u.nombre)}</b></td><td>${esc(u.correo)}</td>
        <td><select data-rol="${u.id}" aria-label="Rol de ${esc(u.nombre)}">${opRol(u.rol)}</select></td>
        <td>${u.activo ? '<span class="estado aprobado">Activo</span>' : '<span class="estado cancelada">Inactivo</span>'}</td>
        <td><div class="fila-acc"><button class="btn sec peq" data-act="${u.id}" data-v="${u.activo ? 0 : 1}">${u.activo ? 'Desactivar' : 'Activar'}</button>
          <button class="btn sec peq" data-clave="${u.id}">Nueva contraseña</button></div></td></tr>`).join('')}</tbody></table></div>`;
  const put = async (id, datos) => { try { await api('/usuarios/' + id, { metodo: 'PUT', datos }); cargar(); } catch (e) { mensaje($('#msj'), e.message, 'error'); } };
  const quien = (id) => d.usuarios.find((u) => u.id == id);
  $$('[data-rol]').forEach((s) => s.addEventListener('change', () => {
    const u = quien(s.dataset.rol), r = d.roles[s.value];
    confirmar(`¿Cambiar el rol de ${u.nombre}?`, `Pasa de ${d.roles[u.rol].nombre} a ${r.nombre}. ${r.descripcion}`, 'Sí, cambiar', () => put(u.id, { rol: s.value }), () => (s.value = u.rol));
  }));
  $$('[data-act]').forEach((b) => b.addEventListener('click', () => {
    const u = quien(b.dataset.act);
    if (b.dataset.v === '1') return put(u.id, { activo: true });
    confirmar(`¿Desactivar a ${u.nombre}?`, 'No podrá entrar y se cierra su sesión. Puedes activarla de nuevo cuando quieras.', 'Sí, desactivar', () => put(u.id, { activo: false }));
  }));
  $$('[data-clave]').forEach((b) => b.addEventListener('click', () => {
    const dl = dialogo(`<h2>Nueva contraseña</h2><form class="form"><label class="campo">Contraseña (mín. 10 caracteres)<input name="c" type="text" minlength="10" required autocomplete="off"></label>
      <p class="nota" style="margin:0">Compártela con la persona por un canal seguro; ella puede cambiarla en "Mi cuenta".</p>
      <div class="fila-acc"><button class="btn">Guardar</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
    dl.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); put(b.dataset.clave, { clave: e.target.c.value }); dl.close(); });
  }));
  $('#nuevo').addEventListener('click', () => {
    const dl = dialogo(`<h2>Nuevo usuario</h2><form class="form">
      <label class="campo">Nombre<input name="nombre" required maxlength="120"></label>
      <label class="campo">Correo<input name="correo" type="email" required></label>
      <div class="dos"><label class="campo">Rol<select name="rol">${opRol('miembro')}</select></label><label class="campo">Teléfono (opcional)<input name="telefono"></label></div>
      <label class="campo">Contraseña inicial (mín. 10)<input name="clave" type="text" minlength="10" required autocomplete="off"></label>
      <div id="m"></div><div class="fila-acc"><button class="btn">Crear</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
    dl.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await api('/usuarios', { metodo: 'POST', datos: Object.fromEntries(new FormData(e.target)) }); dl.close(); cargar(); }
      catch (err) { mensaje(dl.querySelector('#m'), err.message, 'error'); }
    });
  });
}
if (!ctx.tiene('usuarios.gestionar')) C.innerHTML = '<div class="msj error">Solo administración gestiona usuarios.</div>'; else cargar();
