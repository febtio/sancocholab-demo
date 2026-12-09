"""Auditoría automática antes de publicar. Si algo falla, NO se publica.

Revisa:
  1. Sintaxis de todos los archivos .js del sitio y de la API.
  2. Que no haya scripts ni manejadores (onclick=...) escritos dentro del HTML (los bloquea la política de seguridad).
  3. Cada página pública, en computador y en celular: sin errores de JavaScript, sin archivos que no cargan,
     sin desbordes de lado en celular y con su contenido principal dibujado (opciones, listas, tarjetas...).
  4. Lo mismo para cada página del área de miembros (con la cuenta de administración).
  5. Las pruebas de la API (scripts/probar.mjs).

Uso: python3 scripts/auditar.py [URL]   (por defecto el servidor local http://127.0.0.1:8788)
"""
import asyncio, glob, os, re, subprocess, sys

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
B = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8788").rstrip("/")
CLAVE = os.environ.get("CLAVE", "OllaDemo2026")
fallas = []

def falla(msg):
    fallas.append(msg)
    print("  ✗", msg)

# Lo que cada página debe mostrar cuando su código funciona: (selector, mínimo de elementos)
PUBLICAS = {
    "/": [("#receta > *", 2), ("#proyectos > *", 1), (".impacto-banda", 1)],
    "/nosotros.html": [("h1", 1)],
    "/programas.html": [("#lista > *", 2), (".cf-pasos li", 3), (".cf-ico svg", 3)],
    "/proyectos.html": [("#lista > *", 1), ("#temas > *", 2)],
    "/proyecto.html?id=1": [("h1", 1)],
    "/agenda.html": [("#viene > *", 1), ("#paso > *", 1), ("#filtros button", 4)],
    "/impacto.html": [("#kpis > *", 3), ("#ollas > *", 1)],
    "/apoyanos.html": [("#aliados", 1)],
    "/contacto.html": [(".opcion", 5), (".opcion .icono svg", 5), (".canales svg", 3)],
    "/entrar.html": [("form input[type=email]", 1)],
}
PANEL = ["/app/", "/app/ollas.html", "/app/olla.html?id=1", "/app/proyectos.html", "/app/proyecto.html?id=1",
         "/app/fotos.html", "/app/reportes.html", "/app/mensajes.html", "/app/usuarios.html", "/app/agenda.html", "/app/cuenta.html"]

def estatico():
    print("1-2. Revisión del código")
    js = glob.glob(f"{RAIZ}/public/**/*.js", recursive=True) + glob.glob(f"{RAIZ}/lib/**/*.js", recursive=True) + glob.glob(f"{RAIZ}/functions/**/*.js", recursive=True)
    for f in js:
        tmp = "/tmp/_auditar.mjs"
        open(tmp, "w").write(open(f).read())
        r = subprocess.run(["node", "--check", tmp], capture_output=True, text=True)
        if r.returncode:
            falla(f"error de sintaxis en {os.path.relpath(f, RAIZ)}: {r.stderr.strip().splitlines()[-1] if r.stderr.strip() else ''}")
    for h in glob.glob(f"{RAIZ}/public/**/*.html", recursive=True):
        s = open(h).read()
        if re.search(r"<script(?![^>]*\bsrc=)[^>]*>", s):
            falla(f"script dentro del HTML en {os.path.relpath(h, RAIZ)} (la seguridad lo bloquea)")
        if re.search(r"\son[a-z]+=\"", s):
            falla(f"manejador onclick/onerror dentro del HTML en {os.path.relpath(h, RAIZ)}")
    print(f"   {len(js)} archivos de código revisados")

async def navegador():
    from playwright.async_api import async_playwright
    local = B.startswith("http://127.0.0.1") or B.startswith("http://localhost")
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])

        async def revisar(pg, ruta, esperado, movil):
            errores = []
            pg.on("pageerror", lambda e: errores.append("JS: " + str(e)[:140]))
            def resp(r):
                if r.status >= 400 and ("/js/" in r.url or "/css/" in r.url or "/fuentes/" in r.url):
                    errores.append(f"no carga {r.url} ({r.status})")
            pg.on("response", resp)
            await pg.goto(B + ruta)
            await pg.wait_for_timeout(1200)
            etiqueta = f"{ruta} ({'celular' if movil else 'computador'})"
            for e in errores:
                falla(f"{etiqueta}: {e}")
            for sel, minimo in esperado:
                n = await pg.locator(sel).count()
                if n < minimo:
                    falla(f"{etiqueta}: falta contenido «{sel}» (hay {n}, se esperaban {minimo}+)")
            if movil and await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"):
                falla(f"{etiqueta}: la página se sale de lado en el celular")
            pg.remove_listener("response", resp)

        print("3. Páginas públicas (computador y celular)")
        for movil in (False, True):
            ctx = await b.new_context(viewport={"width": 390, "height": 844} if movil else {"width": 1440, "height": 900}, is_mobile=movil)
            for ruta, esperado in PUBLICAS.items():
                pg = await ctx.new_page()
                await revisar(pg, ruta, esperado, movil)
                await pg.close()
            await ctx.close()
        # La ventana de Contacto abre y cierra
        ctx = await b.new_context(viewport={"width": 1440, "height": 900}); pg = await ctx.new_page()
        await pg.goto(B + "/contacto.html"); await pg.wait_for_timeout(800)
        if await pg.locator(".opcion").count():
            await pg.click("label[for=op-voluntariado]"); await pg.wait_for_timeout(300)
            if not await pg.evaluate("document.querySelector('#ventana')?.open"):
                falla("contacto: la ventana del formulario no abre")
            else:
                await pg.click("#cerrar"); await pg.wait_for_timeout(200)
                if await pg.evaluate("document.querySelector('#ventana').open"):
                    falla("contacto: la X no cierra la ventana")
        await ctx.close()

        print("4. Área de miembros")
        for movil in (False, True):
            ctx = await b.new_context(viewport={"width": 390, "height": 844} if movil else {"width": 1440, "height": 900}, is_mobile=movil)
            pg = await ctx.new_page()
            await pg.goto(B + "/entrar.html")
            await pg.fill("input[type=email]", "admin@demo.sancocholab.org"); await pg.fill("input[type=password]", CLAVE)
            await pg.click("form .btn")
            try:
                await pg.wait_for_url("**/app/**", timeout=8000)
            except Exception:
                falla("no se pudo entrar al área de miembros"); await ctx.close(); continue
            for ruta in PANEL:
                p2 = await ctx.new_page()
                await revisar(p2, ruta, [(".lateral nav a", 3)], movil)
                if len((await p2.evaluate("document.querySelector('.contenido')?.innerText || ''")).strip()) < 20:
                    falla(f"{ruta}: la página del panel quedó vacía")
                await p2.close()
            await ctx.close()
        await b.close()

def api():
    print("5. Pruebas de la API")
    r = subprocess.run(["node", f"{RAIZ}/scripts/probar.mjs"], capture_output=True, text=True, env={**os.environ, "CLAVE": CLAVE, "BASE": B})
    for linea in r.stdout.splitlines():
        if linea.startswith("✗"):
            falla("API: " + linea[1:].strip())
    print("   " + (r.stdout.strip().splitlines() or ["(sin salida)"])[-1])

estatico()
asyncio.run(navegador())
api()
print()
if fallas:
    print(f"AUDITORÍA FALLIDA: {len(fallas)} problema(s). No publicar.")
    sys.exit(1)
print("AUDITORÍA OK: todo revisado, se puede publicar.")
