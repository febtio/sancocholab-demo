# Guía del demo — SancochoLab

## 1. Publicar el demo (una sola vez, unos 5 minutos)

La base de datos `sancocholab-demo` ya está creada en tu Cloudflare con los datos de ejemplo cargados. Solo falta conectar este repositorio:

1. En Cloudflare entra a **Workers & Pages → Create (Crear) → pestaña Pages → Connect to Git (Conectar a Git)**.
2. Autoriza GitHub si te lo pide y elige el repositorio **febtio/sancocholab-demo**.
3. En la configuración de compilación:
   - **Production branch:** `main`
   - **Framework preset:** `None`
   - **Build command:** déjalo **vacío**
   - **Build output directory:** `public`
4. Pulsa **Save and Deploy (Guardar e implementar)**.
5. Cuando termine, el demo queda en `https://sancocholab-demo.pages.dev`. Si ese nombre está ocupado, Cloudflare te asigna uno parecido.

La conexión a la base de datos se toma sola del archivo `wrangler.toml`. Si al abrir el sitio aparece *"La base de datos no está conectada"*, ve a **Settings → Bindings → Add → D1 database**, con nombre de variable `DB` y base de datos `sancocholab-demo`, y vuelve a implementar.

Cada vez que se suba un cambio a GitHub, Cloudflare publica la nueva versión sola.

## 2. Cuentas de demostración

Todas usan la misma contraseña de prueba. No se escribe aquí porque este repositorio es público: está en la guía privada del proyecto en Claude.

| Rol | Correo | Para mostrar |
|---|---|---|
| Administración | admin@demo.sancocholab.org | Usuarios y roles, ver todo |
| Coordinación | coordinacion@demo.sancocholab.org | Aprobar el presupuesto de la "Olla de enero", publicar el proyecto "Huerta en la terraza", aprobar fotos, ver mensajes |
| Tesorería | tesoreria@demo.sancocholab.org | Revisar las 2 facturas pendientes de la "Olla de fin de año" y cerrarla; reportes y CSV |
| Responsable de olla | responsable@demo.sancocholab.org | Crear una olla, armar el presupuesto, corregir la olla devuelta, subir facturas y fotos |
| Miembro | miembro@demo.sancocholab.org | Crear un proyecto, usar "Ayúdame a escribir", subir fotos |

> ⚠️ Antes de compartir el enlace con más gente, cambia la contraseña de estas cuentas (Mi cuenta → Cambiar contraseña) o desactívalas desde Usuarios y roles.

## 3. Guion sugerido para mostrárselo al fundador (10 minutos)

1. **Sitio público** (`/`): la portada «Cocinamos comunidad», la receta de programas, los proyectos juveniles y las cifras de impacto. Abre **Impacto**: muestra cuánto se invirtió por olla y el costo por plato.
2. **Asistente:** pregúntale *"¿cómo me inscribo como voluntario?"*.
3. **Responsable:** entra con la cuenta de responsable → abre "Olla con la huerta" (devuelta por coordinación porque falta el gas) → agrega el ítem de gas → guarda → envía a aprobación.
4. **Coordinación:** en el inicio aparece "presupuestos por aprobar" → aprueba.
5. **Tesorería:** abre "Olla de fin de año" → mira las facturas → aprueba una, rechaza otra con un comentario → luego aprueba ambas → **cierra la olla**. Muestra **Reportes** y descarga el **CSV para el contador**.
6. **Miembro:** crea un proyecto → escribe notas sueltas → "Proponer texto" → envía a revisión. Con coordinación, publícalo y míralo en el sitio público.
7. **Agenda:** abre **Agenda** en el sitio: "Lo que viene" (con *Me apunto*, *Calendario* y *Compartir* por WhatsApp) y "Lo que ha pasado" (eventos y noticias de la página original + las ollas realizadas, que aparecen solas). Con coordinación, entra a **Agenda** en el área de miembros y crea un evento: aparece en el sitio y en la franja "Próximo evento" del inicio.

## 4. Activar lo opcional

**Inteligencia artificial (Gemini).** Sin clave, el demo funciona igual con respuestas de ejemplo.
1. Crea una clave en Google AI Studio (aistudio.google.com).
2. En Cloudflare: **Workers & Pages → sancocholab-demo → Settings → Variables and Secrets → Add**, tipo **Secret**, nombre `GEMINI_API_KEY`.
3. Vuelve a implementar el sitio (Deployments → Retry deployment). Desde ahí se activan el asistente con IA, el redactor de proyectos y la lectura de facturas.

**R2 (archivos).** Mientras no esté activo, las fotos y facturas comprimidas se guardan en la base de datos (máx. 1,8 MB cada una), lo cual alcanza para el demo. Para activarlo:
1. En Cloudflare, menú **R2 → activar**, y crea un bucket llamado `sancocholab-demo-archivos`.
2. En `wrangler.toml`, quita el `#` de las tres líneas de `[[r2_buckets]]` y súbelo a GitHub (o pídeselo a Claude).

## 5. Pasarlo a la cuenta de la fundación (cuando aprueben)

1. Transferir el repositorio de GitHub a la cuenta de la fundación, o conectarlo desde su Cloudflare.
2. Crear su propia base de datos D1, poner su `database_id` en `wrangler.toml` y cargar el esquema (`migrations/`), **sin** los datos de ejemplo.
3. Crear las cuentas reales desde Usuarios y roles y desactivar las cuentas demo.
4. Conectar el dominio sancocholab.com (ver el tema del dominio en la propuesta).
5. Borrar de tu cuenta personal el proyecto Pages y la base de datos `sancocholab-demo`.

## 6. Pendientes de contenido (los pone la fundación)

- Fotos reales: portada, ollas y proyectos (con autorización de imagen).
- Texto de Nosotros, nombre del fundador, equipo y aliados.
- Textos reales de los 10 proyectos juveniles (hoy dicen "[DEMO] Descripción pendiente").
- Datos de contacto, redes sociales y forma de donar.
- Cifras históricas de impacto, si quieren incluir las ollas anteriores al sistema.
