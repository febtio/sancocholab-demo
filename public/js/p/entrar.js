// Script de la página /entrar (generado por scripts/extraer_scripts.py)
  import { api, mensaje, esc, $, $$, prepararApp } from '/js/comun.js';
  prepararApp();
  import { iniciarIdioma, selectorIdioma, conectarSelector } from '/js/i18n.js';
  $('#sel-idioma').outerHTML = selectorIdioma();
  conectarSelector();
  const demo = [['Administración', 'admin'], ['Coordinación', 'coordinacion'], ['Tesorería', 'tesoreria'], ['Responsable de olla', 'responsable'], ['Miembro', 'miembro']];
  $('#demo').innerHTML = demo.map(([t, c]) => `<button type="button" aria-pressed="false" data-c="${c}@demo.sancocholab.org">${esc(t)}</button>`).join('');
  $('#demo').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('#demo button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $('[name=correo]').value = b.dataset.c;
    $('[name=clave]').focus();
  });
  iniciarIdioma();
  const qs = new URLSearchParams(location.search);
  const destino = () => { const v = qs.get('volver'); return v && v.startsWith('/app/') ? v : '/app/'; };
  try { if ((await api('/auth/yo')).usuario) location.replace(destino()); } catch {}
  if (qs.get('expiro')) mensaje($('#msj'), 'Tu sesión se cerró por inactividad. Entra de nuevo.', 'info');
  $('#ver').addEventListener('click', () => {
    const ver = $('#clave').type === 'password';
    $('#clave').type = ver ? 'text' : 'password';
    $('#ver').textContent = ver ? 'Ocultar' : 'Mostrar';
    $('#ver').setAttribute('aria-pressed', ver);
  });
  $('#f').addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = e.target.querySelector('button.btn');
    b.disabled = true;
    try {
      await api('/auth/entrar', { metodo: 'POST', datos: Object.fromEntries(new FormData(e.target)) });
      const v = new URLSearchParams(location.search).get('volver');
      location.href = v && v.startsWith('/app/') ? v : '/app/';
    } catch (err) {
      mensaje($('#msj'), err.message, 'error');
      b.disabled = false;
    }
  });
