"""Convierte la presentación HTML en un PDF de 2304 x 960 px con Chrome o Edge en modo headless, y lo comprueba.

Uso:
  python -I html_a_pdf.py presentacion/index.html presentacion/via-libre.pdf
  python -I html_a_pdf.py --comprobar presentacion/via-libre.pdf

El HTML debe declarar @page { size: 2304px 960px; margin: 0 } y una <section> por diapositiva con
page-break-after: always. 2304 x 960 px equivalen a 1728 x 720 pt en el PDF.
"""
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ESPERADO = (1728.0, 720.0)
CANDIDATOS = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
]


def navegador():
    for c in CANDIDATOS:
        if os.path.exists(c):
            return c
    for nombre in ("google-chrome", "chromium", "chromium-browser", "chrome", "msedge"):
        ruta = shutil.which(nombre)
        if ruta:
            return ruta
    sys.exit("No encuentro Chrome ni Edge. Instala uno o exporta desde Claude Design.")


def comprobar(pdf):
    datos = Path(pdf).read_bytes()
    cajas = re.findall(rb"/MediaBox\s*\[\s*([\d.\s-]+)\]", datos)
    paginas = len(re.findall(rb"/Type\s*/Page[^s]", datos))
    malas = []
    for caja in cajas:
        x0, y0, x1, y1 = (float(v) for v in caja.split())
        if abs((x1 - x0) - ESPERADO[0]) > 1 or abs((y1 - y0) - ESPERADO[1]) > 1:
            malas.append(f"{x1 - x0:g} x {y1 - y0:g} pt")
    print(f"{pdf}: {paginas} páginas, {len(datos) / 1024:.0f} KB")
    if not cajas:
        print("  ✗ No encuentro el tamaño de página (¿PDF comprimido?). Ábrelo y compruébalo a mano.")
        return 1
    if malas:
        print(f"  ✗ Páginas con tamaño distinto de 2304 x 960 px: {sorted(set(malas))}")
        return 1
    print("  ✓ Todas las páginas miden 2304 x 960 px (1728 x 720 pt).")
    return 0


def convertir(html, pdf):
    html, pdf = Path(html).resolve(), Path(pdf).resolve()
    if "2304px 960px" not in html.read_text(encoding="utf-8").replace("  ", " "):
        print("  · Aviso: el HTML no declara «@page { size: 2304px 960px }»; el PDF saldrá con otro tamaño.")
    pdf.parent.mkdir(parents=True, exist_ok=True)
    orden = [navegador(), "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
             "--run-all-compositor-stages-before-draw", "--virtual-time-budget=5000",
             f"--print-to-pdf={pdf}", html.as_uri()]
    subprocess.run(orden, check=False, capture_output=True, timeout=120)
    if not pdf.exists():
        sys.exit("Chrome no generó el PDF. Abre el HTML en el navegador para ver si hay errores.")
    return comprobar(pdf)


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) == 2 and a[0] == "--comprobar":
        sys.exit(comprobar(a[1]))
    if len(a) == 2:
        sys.exit(convertir(a[0], a[1]))
    sys.exit(__doc__)
