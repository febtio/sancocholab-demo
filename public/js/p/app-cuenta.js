// Script de la página /app/cuenta.html (generado por scripts/extraer_scripts.py)
import { api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ } from '/js/comun.js';
import { iniciarPanel, estado, dialogo, confirmar, ESTADOS_OLLA, ESTADOS_PROYECTO } from '/js/panel.js';
import { pintarMedios } from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
C.innerHTML = `<h1>Mi cuenta</h1>
  <section class="tarjeta"><p style="margin:0"><b>${esc(ctx.usuario.nombre)}</b> · ${esc(ctx.usuario.correo)}</p>
  <p class="nota">Rol: <b>${esc(ctx.rol.nombre)}</b> — ${esc(ctx.rol.descripcion)}</p></section>
  <form class="tarjeta form" id="f" style="max-width:480px"><h2 style="font-size:24px">Cambiar contraseña</h2>
    <label class="campo">Contraseña actual<input name="actual" type="password" required autocomplete="current-password"></label>
    <label class="campo">Nueva contraseña (mín. 10)<input name="nueva" type="password" minlength="10" required autocomplete="new-password"></label>
    <div id="m"></div><button class="btn">Guardar</button></form>`;
$('#f').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { await api('/auth/cambiar-clave', { metodo: 'POST', datos: Object.fromEntries(new FormData(e.target)) }); mensaje($('#m'), 'Contraseña actualizada. Cerramos tu sesión en los demás dispositivos.'); e.target.reset(); }
  catch (err) { mensaje($('#m'), err.message, 'error'); }
});
