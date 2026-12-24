# SancochoLab — sitio web y sistema de gestión (demo)

Sitio público + área de miembros de la Fundación SancochoLab, sobre **Cloudflare** (Pages + Functions + D1, R2 opcional).
Todo lo marcado **[DEMO]** es ficticio.

👉 **Para publicar y probar el demo, lee [`GUIA-DEMO.md`](GUIA-DEMO.md).**

## Qué incluye

**Sitio público** (diseño «La receta», con los colores, el logo y la tipografía de SancochoLab)
- Inicio, Nosotros, Programas, Proyectos de la comunidad (con buscador y filtros), ficha de proyecto con fotos y videos, Impacto y transparencia, Apóyanos y Contacto.
- Asistente **"Pregúntale a la olla"**: responde solo con la información del sitio. Usa Gemini si hay clave y, si no, responde por palabras clave.
- Las cifras de impacto (platos, voluntarios, costo por plato) se calculan solas a partir de las ollas registradas.

**Área de miembros** (`/app`)
- **Roles:** Administración, Coordinación, Tesorería, Responsable de olla y Miembro (ver tabla abajo).
- **Ollas comunitarias:** presupuesto por ítems → aprobación de coordinación → olla realizada (platos y voluntarios) → subida de facturas (foto/PDF y XML) → revisión de tesorería → cierre. Todo queda en el historial.
- **IA que lee facturas:** a partir de la foto propone proveedor, NIT, número, fecha y valor. La persona revisa antes de guardar.
- **Proyectos:** cada miembro crea y edita los suyos; la **IA ayuda a redactar**; coordinación publica o devuelve con comentarios.
- **Fotos y videos:** las fotos se comprimen en el navegador (≈0,3–0,5 MB), exigen autorización de imagen y coordinación las aprueba antes de publicarlas. Los videos van por enlace de YouTube.
- **Reportes:** presupuesto contra gasto por olla y por categoría, y descarga de facturas en **CSV para el contador**.
- **Usuarios y roles:** crear cuentas, cambiar roles, activar o desactivar.

## Roles y permisos

| Capacidad | Miembro | Responsable | Tesorería | Coordinación | Admin |
|---|:-:|:-:|:-:|:-:|:-:|
| Crear y editar sus proyectos, subir fotos y videos | ✓ | ✓ | ✓ | ✓ | ✓ |
| Crear ollas, armar presupuesto, subir facturas (de sus ollas) | | ✓ | | ✓ | ✓ |
| Ver todas las ollas | | | ✓ | ✓ | ✓ |
| Aprobar o devolver presupuestos | | | | ✓ | ✓ |
| Aprobar o rechazar facturas y cerrar ollas | | | ✓ | | ✓ |
| Publicar proyectos y aprobar fotos | | | | ✓ | ✓ |
| Ver mensajes del sitio | | | | ✓ | ✓ |
| Reportes de gastos | | | ✓ | ✓ | ✓ |
| Gestionar usuarios y roles | | | | | ✓ |

El responsable de una olla **no puede aprobar su propio presupuesto**, y coordinación **no aprueba facturas**: las cuentas las revisa una persona distinta a quien gasta.

## Estructura

```
public/           Páginas (HTML + CSS + JS sin dependencias). /public/demo = imágenes de ejemplo
functions/api/    Punto de entrada de la API (Cloudflare Pages Functions)
lib/              Lógica: auth, permisos, archivos (R2 o D1), IA (Gemini), rutas
migrations/       Esquema de la base de datos D1
seed/demo.sql     Datos de ejemplo (se generan con scripts/generar_semilla.py)
scripts/          Generadores de páginas y datos, y pruebas de punta a punta (probar.mjs)
wrangler.toml     Configuración de Cloudflare (D1, R2 opcional, variables)
```

## Desarrollo local

```bash
npm install
npm run db:migrar:local && npm run db:semilla:local
npm run dev                 # http://127.0.0.1:8788
npm run probar              # pruebas de la API (con el servidor local corriendo)
```

## Seguridad (resumen)

- Contraseñas con PBKDF2-SHA256 y sal propia, mínimo 10 caracteres. En la base solo queda la huella del código de sesión.
- La sesión se cierra tras 1 h sin uso, a las 12 h como máximo, y en todos los dispositivos al cambiar la contraseña.
- Tras 6 intentos fallidos de entrada se bloquea 15 minutos. El formulario, el asistente y la IA también tienen tope (tabla `limites`, sin guardar IP).
- Permisos verificados en el servidor en cada acción. Facturas, fotos sin aprobar y contenido despublicado son privados.
- Se comprueba el contenido real de cada archivo (JPG, PNG, WEBP, PDF, XML), no solo su nombre.
- Escrituras desde otro sitio rechazadas (CSRF), CSP estricta sin scripts en línea, HSTS y sin marcos externos.
- El formulario de contacto exige autorización de datos (Ley 1581 de 2012) y guarda cuándo se dio.
- **Nunca** escribir contraseñas en el repositorio: las pruebas leen la variable `CLAVE` o el archivo local `.clave-demo`.

## Al pasar al sitio definitivo

1. Quitar `X-Robots-Tag: noindex` de `public/_headers`.
2. Generar las páginas con el dominio real: `SITIO=https://www.sancocholab.com node scripts/armar.mjs`, y actualizar `.well-known/security.txt`.
3. Aplicar `migrations/` en orden y no cargar `seed/`.

## Auditoría antes de publicar

`python3 scripts/auditar.py` revisa todo el sitio: sintaxis del código, reglas de seguridad, cada página pública y del área de miembros (computador y celular) y las pruebas de la API. Con `git config core.hooksPath scripts/hooks` se ejecuta sola antes de cada `git push`: si algo falla, no se publica.
