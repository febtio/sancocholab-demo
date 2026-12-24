"""Genera seed/demo.sql con datos de ejemplo (todo marcado como DEMO).

Uso: python3 scripts/generar_semilla.py
Las cuentas demo usan la contraseña de prueba definida abajo (CLAVE_DEMO); cámbiala antes de mostrar el demo en público.
"""
import hashlib, io, os, secrets
from PIL import Image, ImageDraw, ImageFont

import os
CLAVE_DEMO = os.environ["CLAVE"]  # nunca escribir la contraseña en el repositorio
ITER = 60000
SALIDA = os.path.join(os.path.dirname(__file__), "..", "seed", "demo.sql")

def hash_clave(clave):
    sal = secrets.token_bytes(16)
    h = hashlib.pbkdf2_hmac("sha256", clave.encode(), sal, ITER, 32)
    return h.hex(), sal.hex()

def q(v):
    if v is None:
        return "NULL"
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"

def fuente(tam):
    for f in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"]:
        if os.path.exists(f):
            return ImageFont.truetype(f, tam)
    return ImageFont.load_default()

def imagen(texto, sub, fondo, w=900, h=600, fmt="JPEG"):
    im = Image.new("RGB", (w, h), fondo)
    d = ImageDraw.Draw(im)
    for i in range(0, w + h, 40):
        d.line([(i, 0), (i - h, h)], fill=tuple(min(255, c + 18) for c in fondo), width=12)
    d.text((40, h // 2 - 70), texto, font=fuente(64), fill=(255, 255, 255))
    d.text((40, h // 2 + 20), sub, font=fuente(30), fill=(255, 230, 235))
    b = io.BytesIO()
    im.save(b, fmt, quality=62, optimize=True)
    return b.getvalue()

def factura(proveedor, nit, numero, fecha, items, total):
    im = Image.new("RGB", (620, 820), (252, 250, 245))
    d = ImageDraw.Draw(im)
    d.text((30, 25), "FACTURA DE EJEMPLO — DEMO", font=fuente(26), fill=(167, 13, 60))
    y = 80
    for linea in [proveedor, f"NIT {nit}", f"Factura N.º {numero}", f"Fecha: {fecha}", "-" * 40]:
        d.text((30, y), linea, font=fuente(22), fill=(50, 50, 50)); y += 38
    for c, v in items:
        d.text((30, y), c, font=fuente(20), fill=(50, 50, 50)); d.text((440, y), f"${v:,}".replace(",", "."), font=fuente(20), fill=(50, 50, 50)); y += 34
    d.text((30, y + 20), f"TOTAL  ${total:,}".replace(",", "."), font=fuente(28), fill=(0, 0, 0))
    d.text((30, 770), "Documento ficticio para la demostración", font=fuente(16), fill=(140, 140, 140))
    b = io.BytesIO(); im.save(b, "JPEG", quality=60); return b.getvalue()

sql = ["-- Datos de demostración generados por scripts/generar_semilla.py. TODO ES FICTICIO (DEMO).",
       "DELETE FROM historial; DELETE FROM medios; DELETE FROM facturas; DELETE FROM presupuesto_items; DELETE FROM ollas;",
       "DELETE FROM proyectos; DELETE FROM programas; DELETE FROM mensajes; DELETE FROM sesiones; DELETE FROM archivos; DELETE FROM usuarios;",
       "DELETE FROM sqlite_sequence;"]

# ---------- Usuarios (uno por rol) ----------
usuarios = [
    ("Admin Demo", "admin@demo.sancocholab.org", "admin"),
    ("Coordinación Demo", "coordinacion@demo.sancocholab.org", "coordinacion"),
    ("Tesorería Demo", "tesoreria@demo.sancocholab.org", "tesoreria"),
    ("Responsable Demo", "responsable@demo.sancocholab.org", "responsable"),
    ("Miembro Demo", "miembro@demo.sancocholab.org", "miembro"),
]
for i, (n, c, r) in enumerate(usuarios, 1):
    h, s = hash_clave(CLAVE_DEMO)
    sql.append(f"INSERT INTO usuarios (id, nombre, correo, rol, clave_hash, clave_sal) VALUES ({i}, {q(n)}, {q(c)}, {q(r)}, {q(h)}, {q(s)});")
ADMIN, COORD, TESO, RESP, MIEM = 1, 2, 3, 4, 5

# ---------- Archivos ----------
arch_id = 0
DEMO_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "demo")
os.makedirs(DEMO_DIR, exist_ok=True)
def archivo(nombre, mime, datos, privado=1, por=ADMIN):
    """Las imágenes de ejemplo se guardan en /public/demo y la base de datos solo apunta a ellas."""
    global arch_id
    arch_id += 1
    with open(os.path.join(DEMO_DIR, nombre), "wb") as fh:
        fh.write(datos)
    sql.append(f"INSERT INTO archivos (id, nombre, mime, tamano, almacen, clave_r2, privado, subido_por) VALUES ({arch_id}, {q(nombre)}, {q(mime)}, {len(datos)}, 'estatico', {q('/demo/' + nombre)}, {privado}, {por});")
    return arch_id

# ---------- Programas (del sitio actual) ----------
programas = [
    ("Ollas comunitarias", "Cocinamos juntos para alimentar y tejer comunidad: vecinas, vecinos y jóvenes alrededor de una misma olla.", "Abierto a la comunidad", "Gratis", None),
    ("Sancochando ideas", "Laboratorio de ideas en comunidad. Un espacio para cocinar proyectos, aprender y crear juntos.", "50 semanas · cupos limitados", "Gratis", "50 semanas"),
    ("Voluntariado apoyo comunitario", "Acompaña las acciones de la fundación en territorio: ollas, talleres y actividades con la comunidad.", "Inscripción abierta", "Gratis", None),
    ("Formación", "Talleres y encuentros para aprender y crecer en comunidad.", "Próximas fechas por anunciar", "Gratis", None),
]
for i, (n, d, m, c, du) in enumerate(programas, 1):
    sql.append(f"INSERT INTO programas (orden, nombre, descripcion, meta, costo, duracion) VALUES ({i}, {q(n)}, {q(d)}, {q(m)}, {q(c)}, {q(du)});")

# ---------- Proyectos juveniles (los 10 microsites del sitio actual) ----------
colores = [(167, 13, 60), (223, 49, 49), (50, 50, 50), (125, 10, 45)]
micro = ["Mr Hyde", "Neostreak", "Crawsweet", "Citrika", "Senda", "Romboi", "Tularte", "Atizv", "La Casita de Chihiro", "Amoratorio"]
for i, t in enumerate(micro):
    por = archivo(f"portada-{i+1}.jpg", "image/jpeg", imagen(t.upper(), "Foto de ejemplo — DEMO", colores[i % 4]), privado=0)
    sql.append(
        f"INSERT INTO proyectos (titulo, resumen, descripcion, tema, anio, estado, autor_id, portada_archivo_id) VALUES ("
        f"{q(t)}, {q('Proyecto juvenil de la comunidad SancochoLab.')}, "
        f"{q('[DEMO] Descripción pendiente: se migra desde el microsite actual de sancocholab.com con el texto y las fotos reales del proyecto.')}, "
        f"'Juventudes', '2023-2024', 'publicado', {ADMIN}, {por});")
sql.append(f"INSERT INTO proyectos (titulo, resumen, descripcion, territorio, beneficiarios, tema, anio, estado, autor_id) VALUES ("
           f"'[DEMO] Huerta en la terraza', 'Jóvenes del barrio siembran hortalizas para la olla del sábado.', "
           f"'Proyecto de ejemplo enviado por un miembro para mostrar el flujo de revisión.', '[Barrio de ejemplo]', 'Familias del barrio', 'Huerta', '2026', 'en_revision', {MIEM});")
sql.append(f"INSERT INTO proyectos (titulo, resumen, tema, anio, estado, autor_id) VALUES ('[DEMO] Mural colectivo', NULL, 'Arte y cultura', '2026', 'borrador', {MIEM});")

# ---------- Ollas ----------
def olla(id_, nombre, fecha, lugar, terr, estado, platos_est, platos=None, vol=None, coment=None, aprob=None, cerr=None):
    sql.append(f"INSERT INTO ollas (id, nombre, fecha, lugar, territorio, descripcion, platos_estimados, platos_servidos, voluntarios, estado, comentario_revision, responsable_id, aprobado_por, cerrado_por) VALUES ("
               f"{id_}, {q(nombre)}, {q(fecha)}, {q(lugar)}, {q(terr)}, {q('Olla de ejemplo para la demostración.')}, {platos_est}, {q(platos)}, {q(vol)}, {q(estado)}, {q(coment)}, {RESP}, {q(aprob)}, {q(cerr)});")

def items(oid, lista):
    for c, cat, cant, vu in lista:
        sql.append(f"INSERT INTO presupuesto_items (olla_id, concepto, categoria, cantidad, valor_unitario) VALUES ({oid}, {q(c)}, {q(cat)}, {cant}, {vu});")

def fac(oid, prov, nit, num, fecha, conc, cat, valor, estado, coment=None, revisor=None, lineas=None):
    a = archivo(f"factura-{num}.jpg", "image/jpeg", factura(prov, nit, num, fecha, lineas or [(conc, valor)], valor), privado=1, por=RESP)
    rev_en = "datetime('now')" if revisor else "NULL"
    sql.append(f"INSERT INTO facturas (olla_id, tipo, proveedor, nit, numero, fecha, concepto, categoria, valor, archivo_id, estado, comentario_revision, revisado_por, revisado_en, subido_por) VALUES ("
               f"{oid}, 'factura_electronica', {q(prov)}, {q(nit)}, {q(num)}, {q(fecha)}, {q(conc)}, {q(cat)}, {valor}, {a}, {q(estado)}, {q(coment)}, {q(revisor)}, {rev_en}, {RESP});")

def hist(ent, eid, acc, uid, com=None):
    sql.append(f"INSERT INTO historial (entidad, entidad_id, accion, comentario, usuario_id) VALUES ({q(ent)}, {eid}, {q(acc)}, {q(com)}, {uid});")

base_items = [("Papa pastusa (arroba)", "Alimentos", 2, 38000), ("Pollo (kg)", "Alimentos", 8, 14000), ("Yuca y plátano", "Alimentos", 1, 45000),
              ("Mazorca, cilantro y cebolla", "Alimentos", 1, 32000), ("Pipeta de gas", "Gas y combustible", 1, 85000), ("Desechables biodegradables", "Utensilios", 1, 40000)]

# 1) Cerrada
olla(1, "[DEMO] Olla barrio La Esperanza", "2026-11-08", "[Salón comunal de ejemplo]", "[Localidad de ejemplo]", "cerrada", 60, 64, 12, aprob=COORD, cerr=TESO)
items(1, base_items)
fac(1, "[DEMO] Supermercado El Vecino", "900.000.001-1", "FE-1021", "2026-11-07", "Papa, pollo, yuca, plátano, verduras", "Alimentos", 279000, "aprobada", revisor=TESO,
    lineas=[("Papa pastusa x2", 76000), ("Pollo 8 kg", 112000), ("Yuca y plátano", 45000), ("Verduras", 46000)])
fac(1, "[DEMO] Gas Express", "900.000.002-2", "FE-88", "2026-11-07", "Pipeta de gas 40 lb", "Gas y combustible", 85000, "aprobada", revisor=TESO)
fac(1, "[DEMO] Distribuidora Verde", "900.000.003-3", "FE-310", "2026-11-06", "Desechables biodegradables", "Utensilios", 38500, "aprobada", revisor=TESO)
for k, txt in enumerate(["Así se vivió la olla", "Manos a la obra", "Mesa compartida"]):
    a = archivo(f"olla1-{k}.jpg", "image/jpeg", imagen("FOTO DEMO", txt, colores[k % 4]), privado=0, por=RESP)
    sql.append(f"INSERT INTO medios (entidad, entidad_id, tipo, archivo_id, descripcion, autorizacion_imagen, estado, subido_por) VALUES ('olla', 1, 'foto', {a}, {q(txt)}, 1, 'aprobado', {RESP});")
for acc, uid, com in [("creada", RESP, None), ("presupuesto enviado", RESP, None), ("presupuesto aprobado", COORD, "Adelante."), ("olla realizada", RESP, None),
                      ("gastos enviados a revisión", RESP, None), ("olla cerrada", TESO, "Todo en orden.")]:
    hist("olla", 1, acc, uid, com)

# 2) En revisión de gastos
olla(2, "[DEMO] Olla de fin de año", "2026-11-29", "[Parque de ejemplo]", "[Localidad de ejemplo]", "en_revision", 80, 85, 15, aprob=COORD)
items(2, base_items + [("Transporte de ollas grandes", "Transporte", 1, 60000)])
fac(2, "[DEMO] Plaza de mercado local", "900.000.004-4", "FE-5512", "2026-11-28", "Papa, yuca, plátano y verduras", "Alimentos", 168000, "aprobada", revisor=TESO)
fac(2, "[DEMO] Pollos La Granja", "900.000.005-5", "FE-77", "2026-11-28", "Pollo 10 kg", "Alimentos", 150000, "pendiente")
fac(2, "[DEMO] Transportes Rápidos", "900.000.006-6", "CC-12", "2026-11-29", "Transporte de ollas", "Transporte", 70000, "pendiente")
a = archivo("olla2-0.jpg", "image/jpeg", imagen("FOTO DEMO", "Pendiente de aprobación", (125, 10, 45)), privado=1, por=RESP)
sql.append(f"INSERT INTO medios (entidad, entidad_id, tipo, archivo_id, descripcion, autorizacion_imagen, estado, subido_por) VALUES ('olla', 2, 'foto', {a}, 'Foto subida por el responsable', 1, 'pendiente', {RESP});")
for acc, uid in [("creada", RESP), ("presupuesto enviado", RESP), ("presupuesto aprobado", COORD), ("olla realizada", RESP), ("gastos enviados a revisión", RESP)]:
    hist("olla", 2, acc, uid)

# 3) Presupuesto por aprobar
olla(3, "[DEMO] Olla de enero", "2027-01-17", "[Salón comunal de ejemplo]", "[Localidad de ejemplo]", "presupuesto_enviado", 70)
items(3, base_items)
hist("olla", 3, "creada", RESP); hist("olla", 3, "presupuesto enviado", RESP)

# 4) Borrador devuelto con comentario
olla(4, "[DEMO] Olla con la huerta", "2027-02-07", "[Terraza comunitaria de ejemplo]", "[Localidad de ejemplo]", "borrador", 50,
     coment="Falta incluir el gas en el presupuesto, por favor agrégalo y vuelve a enviarlo.")
items(4, base_items[:4])
hist("olla", 4, "creada", RESP); hist("olla", 4, "presupuesto enviado", RESP)
hist("olla", 4, "presupuesto devuelto", COORD, "Falta incluir el gas en el presupuesto, por favor agrégalo y vuelve a enviarlo.")

hist("proyecto", 11, "creado", MIEM); hist("proyecto", 11, "enviado a revisión", MIEM)

# ---------- Mensajes ----------
sql.append("INSERT INTO mensajes (nombre, correo, tipo, mensaje) VALUES ('[DEMO] Persona interesada', 'ejemplo@correo-demo.org', 'voluntariado', 'Hola, quiero ayudar en la próxima olla. ¿Cómo me inscribo?');")
sql.append("INSERT INTO mensajes (nombre, correo, tipo, mensaje, atendido) VALUES ('[DEMO] Empresa aliada', 'aliados@correo-demo.org', 'alianza', 'Queremos donar mercados para una olla.', 1);")

os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
with open(SALIDA, "w") as f:
    f.write("\n".join(sql) + "\n")
print("OK", SALIDA, os.path.getsize(SALIDA), "bytes; archivos:", arch_id)
