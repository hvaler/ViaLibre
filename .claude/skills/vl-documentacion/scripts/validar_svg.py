"""Valida los diagramas SVG de docs/diagramas.

Uso: python -I validar_svg.py <carpeta-o-archivo> [...]

Comprueba en cada SVG:
- que sea XML válido con viewBox, role="img", <title> y <desc>;
- que no cargue nada externo (<image>, <foreignObject>, <script>, href http);
- que cada <text> tenga contraste >= 4,5:1 con el último rectángulo relleno que lo contiene
  (3:1 si el texto es de 18 px o más, o de 14 px o más en negrita).
Sale con código 1 si algo falla.
"""
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

NS = "{http://www.w3.org/2000/svg}"
NOMBRES = {"white": "#FFFFFF", "black": "#000000"}


def hex_rgb(color):
    color = NOMBRES.get(color.strip().lower(), color.strip())
    m = re.fullmatch(r"#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})", color)
    if not m:
        return None
    h = m.group(1)
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def luminancia(rgb):
    def canal(c):
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (canal(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contraste(a, b):
    la, lb = sorted((luminancia(a), luminancia(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def num(v, defecto=0.0):
    try:
        return float(re.sub(r"[a-z%]+$", "", v or ""))
    except ValueError:
        return defecto


def heredado(el, attr, padres):
    while el is not None:
        if el.get(attr):
            return el.get(attr)
        estilo = el.get("style") or ""
        m = re.search(attr + r"\s*:\s*([^;]+)", estilo)
        if m:
            return m.group(1).strip()
        el = padres.get(el)
    return None


def validar(ruta):
    errores, avisos = [], []
    try:
        raiz = ET.parse(ruta).getroot()
    except ET.ParseError as e:
        return [f"XML no válido: {e}"], []
    if raiz.tag != NS + "svg":
        errores.append("la raíz no es <svg> con el espacio de nombres SVG")
    if not raiz.get("viewBox"):
        errores.append("falta viewBox")
    if raiz.get("role") != "img":
        errores.append('falta role="img"')
    if raiz.find(NS + "title") is None or not (raiz.find(NS + "title").text or "").strip():
        errores.append("falta <title> con texto")
    if raiz.find(NS + "desc") is None or not (raiz.find(NS + "desc").text or "").strip():
        errores.append("falta <desc> con texto")

    padres = {h: p for p in raiz.iter() for h in p}
    for el in raiz.iter():
        etiqueta = el.tag.replace(NS, "")
        if etiqueta in ("image", "foreignObject", "script"):
            errores.append(f"<{etiqueta}> no permitido")
        for k, v in el.attrib.items():
            if k.endswith("href") and re.match(r"https?:", v or ""):
                errores.append(f"recurso externo: {v}")
        if el.get("transform") and etiqueta == "g":
            avisos.append("hay <g transform>: el contraste de su contenido no se comprueba con exactitud")

    vb = [num(x) for x in (raiz.get("viewBox") or "0 0 0 0").split()]
    rects = [(vb[0], vb[1], vb[2], vb[3], (1.0, 1.0, 1.0))]  # fondo blanco por defecto
    for el in raiz.iter():
        etiqueta = el.tag.replace(NS, "")
        if etiqueta == "rect":
            relleno = hex_rgb(heredado(el, "fill", padres) or "#000000")
            if relleno and (el.get("fill-opacity") in (None, "1")) and (el.get("opacity") in (None, "1")):
                rects.append((num(el.get("x")), num(el.get("y")), num(el.get("width"), vb[2]),
                              num(el.get("height"), vb[3]), relleno))
        elif etiqueta == "text":
            texto = "".join(el.itertext()).strip()
            if not texto:
                continue
            x, y = num(el.get("x")), num(el.get("y"))
            tam = num(heredado(el, "font-size", padres), 16)
            peso = heredado(el, "font-weight", padres) or "400"
            if tam < 13:
                errores.append(f"«{texto[:30]}»: {tam:g} px, mínimo 13")
            color = hex_rgb(heredado(el, "fill", padres) or "#000000")
            if not color:
                avisos.append(f"«{texto[:30]}»: color no comprobable")
                continue
            fondo = next((r[4] for r in reversed(rects)
                          if r[0] <= x <= r[0] + r[2] and r[1] <= y <= r[1] + r[3]), (1.0, 1.0, 1.0))
            grande = tam >= 18 or (tam >= 14 and peso in ("bold", "600", "700", "800", "900"))
            minimo = 3.0 if grande else 4.5
            c = contraste(color, fondo)
            if c < minimo:
                errores.append(f"«{texto[:30]}»: contraste {c:.2f}:1 < {minimo}:1")
    return errores, sorted(set(avisos))


def main(args):
    archivos = []
    for a in args or ["docs/diagramas"]:
        p = Path(a)
        archivos += sorted(p.glob("*.svg")) if p.is_dir() else [p]
    if not archivos:
        print("No hay SVG que validar.")
        return 1
    fallos = 0
    for f in archivos:
        errores, avisos = validar(f)
        estado = "OK " if not errores else "MAL"
        print(f"[{estado}] {f}")
        for e in errores:
            print(f"   ✗ {e}")
        for a in avisos:
            print(f"   · {a}")
        fallos += bool(errores)
    print(f"\n{len(archivos) - fallos}/{len(archivos)} diagramas correctos.")
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
