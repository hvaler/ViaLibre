"""Comprueba que la URL desplegada responde en las rutas clave.

Uso: python -I comprobar_url.py https://proyecto.vercel.app . cau camino api/gtfsrt/alerts.json

Las rutas van sin barra inicial («.» es la portada): en Git Bash de Windows una ruta como «/cau» se convierte en
«C:/Program Files/Git/cau». Si llega así, el script la corrige.

Falla (código 1) si una ruta no responde 200, si redirige al inicio de sesión de Vercel (URL protegida)
o si el HTML contiene un error de Next.js.
"""
import re
import sys
import time
import urllib.error
import urllib.request

SENALES_DE_ERROR = ("Application error", "Internal Server Error", "This page could not be found",
                    "NEXT_NOT_FOUND", "Unhandled Runtime Error")


def pedir(url):
    inicio = time.time()
    req = urllib.request.Request(url, headers={"User-Agent": "comprobar-despliegue/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            cuerpo = r.read(400_000).decode("utf-8", "replace")
            return r.status, r.geturl(), cuerpo, time.time() - inicio
    except urllib.error.HTTPError as e:
        return e.code, url, "", time.time() - inicio
    except Exception as e:  # red, DNS o tiempo de espera
        return 0, url, str(e), time.time() - inicio


def main(args):
    if len(args) < 1:
        sys.exit(__doc__)
    base = args[0].rstrip("/")
    rutas = []
    for r in args[1:] or ["."]:
        r = re.sub(r"^[A-Za-z]:[/\\\\].*?Git[/\\\\]", "", r.replace("\\", "/"))
        r = "" if r in (".", "/") else r.lstrip("/")
        rutas.append("/" + r)
    fallos = 0
    for ruta in rutas:
        estado, final, cuerpo, seg = pedir(base + ruta)
        problema = ""
        if estado != 200:
            problema = f"responde {estado or 'sin conexión'}"
        elif "vercel.com/login" in final or "vercel.com/sso" in final:
            problema = "redirige al inicio de sesión de Vercel: es una URL protegida, usa la de producción"
        elif any(s in cuerpo for s in SENALES_DE_ERROR):
            problema = "la página muestra un error de Next.js"
        marca = "✗" if problema else "✓"
        print(f"{marca} {ruta:<32} {estado} {seg:4.1f} s {problema}")
        fallos += bool(problema)
    print(f"\n{len(rutas) - fallos}/{len(rutas)} rutas correctas en {base}")
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
