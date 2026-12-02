"""Saca los <script type="module"> escritos dentro del HTML a archivos .js propios (public/js/p/...).
Así la política de seguridad (CSP) puede prohibir todo script en línea: solo corren archivos del propio sitio.
Uso: python3 scripts/extraer_scripts.py   (los generadores de páginas lo llaman solos al terminar)"""
import os, re, glob

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public")
PATRON = re.compile(r'<script type="module">\n?(.*?)</script>', re.S)

def extraer(ruta_html):
    rel = os.path.relpath(ruta_html, RAIZ)
    s = open(ruta_html).read()
    bloques = PATRON.findall(s)
    if not bloques:
        return False
    if len(bloques) > 1:
        raise SystemExit(f"{rel}: más de un script en línea")
    destino_rel = "js/p/" + rel.replace("/", "-").replace(".html", ".js")
    os.makedirs(os.path.join(RAIZ, "js/p"), exist_ok=True)
    with open(os.path.join(RAIZ, destino_rel), "w") as f:
        f.write(f"// Script de la página /{rel} (generado por scripts/extraer_scripts.py)\n" + bloques[0].rstrip() + "\n")
    s = PATRON.sub(f'<script type="module" src="/{destino_rel}"></script>', s)
    open(ruta_html, "w").write(s)
    return True

def todo():
    n = 0
    for h in glob.glob(os.path.join(RAIZ, "**/*.html"), recursive=True):
        n += extraer(h)
    return n

if __name__ == "__main__":
    print("scripts extraídos:", todo())
