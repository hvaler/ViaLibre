"""Genera los diagramas SVG de docs/diagramas (a mano, sin librerías). Uso: python -I docs/diagramas/generar.py"""
from pathlib import Path
from xml.sax.saxutils import escape

SALIDA = Path(__file__).resolve().parent
MORADO, MORADO_M, LILA, TX, TX2, NEUTRO, BORDE = "#5B064B", "#81005E", "#EFE6EE", "#0D0F12", "#40474E", "#F1F2F8", "#E5ECF1"
VERDE, CARMESI, AZUL = "#44846B", "#D62D61", "#1C537F"
C4, C3 = "#2C2A86", "#9B2D8E"


class Svg:
    def __init__(self, ancho, alto, titulo, desc):
        self.a, self.h = ancho, alto
        self.p = [
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ancho} {alto}" role="img" aria-labelledby="t d" '
            "font-family=\"system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif\">",
            f'  <title id="t">{escape(titulo)}</title>',
            f'  <desc id="d">{escape(desc)}</desc>',
            "  <defs>",
            '    <marker id="flecha" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">',
            f'      <path d="M0,0 L10,5 L0,10 z" fill="{TX2}"/>',
            "    </marker>",
            '    <marker id="flecha-v" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">',
            f'      <path d="M0,0 L10,5 L0,10 z" fill="{VERDE}"/>',
            "    </marker>",
            "  </defs>",
            f'  <rect width="{ancho}" height="{alto}" fill="#FFFFFF"/>',
        ]

    def zona(self, x, y, w, h, titulo, fondo=NEUTRO, sub=None):
        self.p.append(f'  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="12" fill="{fondo}" stroke="{BORDE}"/>')
        self.texto(x + 18, y + 30, titulo, 18, 700)
        if sub:
            self.texto(x + 18, y + 52, sub, 14, 400, TX2)

    def caja(self, x, y, w, h, lineas, estado="construido", fondo="#FFFFFF"):
        borde = {"construido": MORADO_M, "simulado": MORADO_M, "propuesta": TX2, "externo": AZUL, "averia": CARMESI, "verde": VERDE}[estado]
        guion = {"simulado": ' stroke-dasharray="6 4"', "propuesta": ' stroke-dasharray="2 4"'}.get(estado, "")
        if estado == "propuesta":
            fondo = NEUTRO
        self.p.append(f'  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{fondo}" stroke="{borde}" stroke-width="2"{guion}/>')
        for i, l in enumerate(lineas):
            primera = i == 0
            self.texto(x + 14, y + 24 + i * 20, l, 16 if primera else 14, 600 if primera else 400, TX if primera else TX2)

    def texto(self, x, y, t, tam=14, peso=400, color=TX, ancla="start"):
        a = f' text-anchor="{ancla}"' if ancla != "start" else ""
        self.p.append(f'  <text x="{x}" y="{y}" font-size="{tam}" font-weight="{peso}" fill="{color}"{a}>{escape(t)}</text>')

    def flecha(self, d, color=TX2, ancho=2, guion=None, marcador="flecha"):
        g = f' stroke-dasharray="{guion}"' if guion else ""
        self.p.append(f'  <path d="{d}" stroke="{color}" stroke-width="{ancho}" fill="none"{g} marker-end="url(#{marcador})"/>')

    def linea(self, d, color=TX2, ancho=2, guion=None):
        g = f' stroke-dasharray="{guion}"' if guion else ""
        self.p.append(f'  <path d="{d}" stroke="{color}" stroke-width="{ancho}" fill="none"{g}/>')

    def circulo(self, cx, cy, r, borde, relleno="#FFFFFF", ancho=3):
        self.p.append(f'  <circle cx="{cx}" cy="{cy}" r="{r}" fill="{relleno}" stroke="{borde}" stroke-width="{ancho}"/>')

    def leyenda(self, x, y, estados):
        nombres = {"construido": "Construido", "simulado": "Simulado", "propuesta": "Propuesta", "externo": "Externo, con licencia"}
        self.p.append(f'  <rect x="{x}" y="{y}" width="200" height="{24 + 26 * len(estados)}" rx="8" fill="#FFFFFF" stroke="{BORDE}"/>')
        self.texto(x + 14, y + 20, "Leyenda", 14, 700)
        for i, e in enumerate(estados):
            yy = y + 30 + i * 26
            borde = {"construido": MORADO_M, "simulado": MORADO_M, "propuesta": TX2, "externo": AZUL}[e]
            guion = {"simulado": ' stroke-dasharray="6 4"', "propuesta": ' stroke-dasharray="2 4"'}.get(e, "")
            self.p.append(f'  <rect x="{x + 14}" y="{yy}" width="34" height="18" rx="4" fill="{NEUTRO if e == "propuesta" else "#FFFFFF"}" stroke="{borde}" stroke-width="2"{guion}/>')
            self.texto(x + 58, yy + 14, nombres[e], 14)

    def guardar(self, nombre):
        SALIDA.mkdir(parents=True, exist_ok=True)
        (SALIDA / nombre).write_text("\n".join(self.p + ["</svg>", ""]), encoding="utf-8")


def arquitectura():
    s = Svg(1200, 700, "Arquitectura de Vía Libre",
            "Dos orígenes de la avería: Pulso (simulado), donde 3 o más viajeros la marcan y se prepara la alternativa sin enviarla, y el personal de estación, que llama al CAU como hoy. IRIS confirma: si está en los dos, gana IRIS y solo entonces sale el aviso. En el navegador del CAU, el operador ve la propuesta. "
            "En el servidor de Vercel, las Server Actions llaman al clasificador (Groq), a las reglas y a la API propia, "
            "que registra en IRIS simulado con la clave del operador. La app de la viajera recibe el aviso, el plan y el "
            "esquema de la estación. Las fuentes externas son el GTFS y el GTFS-RT de Renfe, el CRTM y OpenStreetMap. "
            "La API publica las averías como GTFS-RT estructurado; que otras apps lo consuman es una propuesta.")
    s.zona(20, 20, 210, 300, "Origen de la avería")
    s.caja(36, 80, 178, 92, ["Personal", "de estación", "llama, como hoy"])
    s.caja(36, 200, 178, 106, ["Pulso · viajeros", "3 o más: prepara", "la alternativa;", "IRIS confirma"], "simulado")
    s.zona(250, 20, 250, 250, "CAU · navegador")
    s.caja(266, 80, 218, 92, ["Pantallas /cau", "llamada, clasificación,", "viajeros, cierre"])
    s.caja(266, 186, 218, 70, ["Operador del CAU", "confirma o pregunta"])
    s.zona(520, 20, 440, 460, "Servidor · Vercel", LILA, "Las claves solo viven aquí")
    s.caja(536, 84, 200, 70, ["Server Actions", "app/acciones.ts"])
    s.caja(746, 84, 198, 70, ["Clasificador", "lib/modelo · Groq"])
    s.caja(536, 168, 200, 92, ["API propia", "app/api · clave", "del operador"])
    s.caja(746, 168, 198, 92, ["Reglas", "lib/reglas · puras,", "con pruebas"])
    s.caja(536, 274, 200, 70, ["IRIS · simulado", "en memoria, por sesión"], "simulado")
    s.caja(746, 274, 198, 70, ["Vistas", "lib/servidor/vistas.ts"])
    s.caja(536, 358, 408, 70, ["GTFS-RT estructurado", "/api/gtfsrt/alerts.json · ACCESSIBILITY_ISSUE"])
    s.zona(980, 20, 200, 330, "Viajera · móvil")
    s.caja(996, 80, 168, 112, ["Pantallas", "/ · /camino", "/via-libre", "tres respuestas"])
    s.caja(996, 206, 168, 112, ["Alta ficticia", "en la pestaña", "(sessionStorage)", "simulado"], "simulado")
    s.zona(980, 370, 200, 110, "Otras apps")
    s.caja(996, 404, 168, 62, ["Apps de movilidad", "propuesta"], "propuesta")
    s.zona(20, 500, 940, 180, "Fuentes externas")
    s.caja(36, 552, 210, 92, ["GTFS de Renfe", "horario, trenes", "CC BY 4.0"], "externo")
    s.caja(262, 552, 210, 92, ["GTFS-RT de Renfe", "avisos y retrasos", "en directo"], "externo")
    s.caja(488, 552, 210, 92, ["CRTM M5_Red", "accesos y andenes", "Powered by CRTM"], "externo")
    s.caja(714, 552, 230, 92, ["API de Groq", "openai/gpt-oss-120b", "GROQ_API_KEY"], "externo")
    s.flecha("M214 126 H266")
    s.flecha("M214 253 H240 V158 H266", guion="6 4")
    s.flecha("M484 126 H536")
    s.flecha("M736 119 H746")
    s.flecha("M636 154 V168")
    s.flecha("M736 214 H746")
    s.flecha("M636 260 V274")
    s.flecha("M636 344 V358")
    s.flecha("M944 309 H970 V136 H996")
    s.flecha("M944 410 H970 V435 H996", guion="2 4")
    s.linea("M141 552 V490 H593")
    s.linea("M367 552 V490")
    s.linea("M593 552 V490")
    s.flecha("M593 490 V482")
    s.texto(612, 494, "datos a las reglas y la API", 14, 400, TX2)
    s.flecha("M944 598 H952 V130 H944")
    s.leyenda(980, 500, ["construido", "simulado", "propuesta", "externo"])
    s.guardar("arquitectura.svg")


def secuencia():
    actores = ["Viajeros · Pulso", "Personal de estación", "Operador del CAU", "Vía Libre (servidor)", "Groq", "App de Marta"]
    xs = [100, 300, 500, 700, 900, 1100]
    s = Svg(1200, 700, "Secuencia de una avería, escenario A",
            "Entre las 7:33 y las 7:37, cuatro viajeros marcan en Pulso (simulado) que el ascensor no funciona; con tres "
            "o más, Vía Libre prepara la alternativa sin enviarla. A las 7:38 el jefe de estación de Atocha llama al CAU. El operador pulsa Clasificar; el servidor pide los "
            "campos a Groq y los comprueba con las reglas. El operador responde que no hay nadie dentro y registra a las "
            "7:41 en IRIS, que gana a Pulso sin duplicar la avería. Solo entonces Vía Libre avisa a Marta a las 7:41 con las tres respuestas: sigue hasta Sol y vuelve en la C-3, llega "
            "a las 8:37. A las 11:20 la estación llama para decir que el ascensor funciona; el operador confirma el "
            "cierre y Marta recibe Vía libre.")
    for x, a in zip(xs, actores):
        s.p.append(f'  <rect x="{x - 92}" y="20" width="184" height="44" rx="8" fill="{MORADO}"/>')
        s.texto(x, 48, a, 16, 700, "#FFFFFF", "middle")
        s.linea(f"M{x} 64 V650", BORDE, 2)
    filas = [
        (0, 3, "7:33–7:37 · 4 viajeros marcan el ascensor 3 (Pulso · simulado)"),
        (3, 2, "Validada (3 o más): alternativa preparada, sin enviar"),
        (1, 2, "7:38 · «El ascensor 3, el del andén de la vía 6, se ha quedado parado»"),
        (2, 3, "7:38 · Clasificar (Server Action)"),
        (3, 4, "Transcripción como dato → campos (salida estricta)"),
        (4, 3, "Campos propuestos: Atocha, ascensor 3, vía 6"),
        (3, 2, "Comprobaciones con reglas · «¿Hay alguien dentro?»"),
        (2, 3, "7:41 · «No» · Registrar en IRIS · simulado (gana a Pulso)"),
        (3, 5, "7:41 · Confirmada en IRIS → aviso: qué pasa, qué hacer, ¿llegaré? (8:37)"),
        (1, 2, "11:20 · «El 3 ya funciona»"),
        (2, 3, "11:20 · Clasificar la llamada · Confirmar cierre"),
        (3, 5, "11:20 · «Vía libre: el ascensor de tu andén ya funciona»"),
    ]
    for i, (de, a, t) in enumerate(filas):
        y = 100 + i * 46
        x1, x2 = xs[de], xs[a]
        ajuste = -6 if x2 > x1 else 6
        s.flecha(f"M{x1} {y} H{x2 + ajuste}")
        izq = min(x1, x2)
        s.texto(izq + 12, y - 10, t, 14, 600 if t[0].isdigit() else 400)
    s.p.append(f'  <rect x="20" y="660" width="760" height="30" rx="6" fill="{NEUTRO}"/>')
    s.texto(32, 680, "Ni el modelo ni Pulso registran, avisan ni cierran: lo hace la persona en el CAU, con IRIS.", 14, 600)
    s.guardar("secuencia-averia.svg")


def recorrido():
    s = Svg(1200, 560, "Recorrido de Marta el lunes 14/12, escenario A",
            "Marta coge la C-4 en Parla a las 7:55. Su llegada habitual es Atocha a las 8:23 por la vía 6, cuyo ascensor "
            "está averiado. Vía Libre le propone seguir hasta Sol (8:27), cambiar de vía en el mismo andén y volver en "
            "la C-3 de las 8:32, que entra en Atocha por la vía 7, con ascensor en servicio, a las 8:37: 14 minutos más "
            "tarde. Antes, entre las 7:33 y las 7:37, cuatro viajeros marcan la avería en Pulso (simulado): se prepara la "
            "alternativa, pero el aviso a Marta solo sale a las 7:41, cuando el CAU la confirma en IRIS. "
            "Horario del GTFS de Renfe del 14/12.")
    s.texto(40, 50, "Marta (usuaria ficticia) · necesita acceso sin escalones · C-4 de Parla de las 7:55", 18, 700)
    s.texto(40, 76, "Horas del GTFS de Renfe del lunes 14/12 · asignación de ascensores a andenes supuesta (sin plano oficial)", 14, 400, TX2)
    s.p.append(f'  <rect x="40" y="96" width="1120" height="64" rx="10" fill="#FFFFFF" stroke="{MORADO_M}" stroke-width="2" stroke-dasharray="6 4"/>')
    s.texto(56, 122, "7:33–7:37 · Pulso (simulado): 4 viajeros marcan que el ascensor de la vía 6 no funciona", 16, 700)
    s.texto(56, 146, "Con 3 o más se prepara la alternativa de Marta, sin enviarla. Los viajeros lo ven primero; el personal lo confirma.", 14, 400, TX2)
    y = 220
    s.linea(f"M120 {y} H760", C4, 10)
    s.texto(440, y - 22, "C-4", 18, 700, C4)
    for x, nombre, hora in [(120, "Parla", "sale 7:55"), (330, "Getafe-Centro", ""), (520, "Villaverde Alto", "")]:
        s.circulo(x, y, 14, C4)
        s.texto(x, y + 44, nombre, 16, 600, TX, "middle")
        if hora:
            s.texto(x, y + 66, hora, 14, 400, TX2, "middle")
    s.circulo(760, y, 18, CARMESI, "#FFFFFF", 4)
    s.linea(f"M751 {y - 9} l18 18 M769 {y - 9} l-18 18", CARMESI, 4)
    s.texto(760, y + 50, "Atocha · vía 6 · 8:23", 16, 700, TX, "middle")
    s.texto(760, y + 72, "Ascensor ASCEN-03-C averiado", 14, 600, "#A3123F", "middle")
    s.texto(760, y + 92, "Hoy: no bajes aquí", 14, 400, TX2, "middle")
    s.linea(f"M778 {y} H1040", C4, 10)
    s.circulo(1060, y, 16, C4)
    s.texto(1060, y + 50, "Sol · 8:27", 16, 700, TX, "middle")
    s.texto(1060, y + 72, "cambias de vía", 14, 400, TX2, "middle")
    s.texto(1060, y + 92, "en el mismo andén", 14, 400, TX2, "middle")
    y2 = 440
    s.linea(f"M1060 {y + 110} V{y2} H800", C3, 8, "10 6")
    s.texto(880, y2 - 16, "C-3 · sale 8:32", 16, 700, C3)
    s.p.append(f'  <rect x="560" y="{y2 - 40}" width="240" height="80" rx="10" fill="#FFFFFF" stroke="{VERDE}" stroke-width="4"/>')
    s.texto(576, y2 - 10, "Atocha · vía 7 · 8:37", 18, 700)
    s.texto(576, y2 + 16, "✓ ascensor en servicio", 14, 600)
    s.flecha(f"M800 {y2} H806", VERDE, 3, marcador="flecha-v")
    s.p.append(f'  <rect x="40" y="{y2 - 40}" width="480" height="80" rx="10" fill="{NEUTRO}"/>')
    s.texto(56, y2 - 10, "Aviso a las 7:41, confirmado en IRIS (sale a las 7:45)", 16, 700)
    s.texto(56, y2 + 16, "Llega a las 8:37: 14 minutos más tarde, sin quedarse atrapada", 14)
    s.guardar("recorrido.svg")


def fronteras():
    s = Svg(1200, 600, "Fronteras de confianza",
            "El navegador no tiene ninguna clave: llama a las Server Actions, que validan con zod y limitan por IP. "
            "Dentro de la frontera del servidor de Vercel viven GROQ_API_KEY y VL_CLAVE_OPERADOR; las Server Actions "
            "llaman a la API propia en el mismo proceso con la clave del operador, y el clasificador llama a Groq por "
            "HTTPS. Las fuentes públicas se leen con caché, tiempo máximo de espera y validación zod.")
    s.zona(20, 40, 280, 440, "Navegador", NEUTRO, "No fiable: sin claves")
    s.caja(36, 110, 248, 92, ["Pantallas CAU y viajera", "estado de la demo en la", "pestaña (sessionStorage)"])
    s.caja(36, 220, 248, 92, ["Cliente REST externo", "Authorization: Bearer", "(si tiene la clave)"])
    s.caja(36, 330, 248, 120, ["Entradas no fiables", "texto de la llamada (2.000", "caracteres), alta, copia", "del cierre: todo con zod"])
    s.p.append(f'  <rect x="340" y="40" width="520" height="520" rx="12" fill="#FFFFFF" stroke="{CARMESI}" stroke-width="3" stroke-dasharray="10 6"/>')
    s.texto(360, 72, "Frontera del servidor · Vercel", 18, 700)
    s.texto(360, 96, "Variables de entorno: GROQ_API_KEY · VL_CLAVE_OPERADOR", 14, 600, TX2)
    s.caja(360, 120, 480, 92, ["Server Actions · app/acciones.ts", "zod, límite por IP, sesión de demo (nunca «api»),", "añaden la clave del operador en el servidor"])
    s.caja(360, 230, 480, 92, ["API propia · app/api", "cuerpo con tope (413), límite por IP, registrar y", "cerrar con Bearer en tiempo constante (401/503)"])
    s.caja(360, 340, 230, 92, ["Clasificador", "transcripción como", "dato, 10 s máx."])
    s.caja(610, 340, 230, 92, ["Reglas", "deciden: el modelo", "no ejecuta acciones"])
    s.caja(360, 450, 480, 70, ["IRIS · simulado", "en memoria, separado por sesión"], "simulado")
    s.zona(900, 40, 280, 200, "Groq", NEUTRO)
    s.caja(916, 100, 248, 92, ["API de Groq", "HTTPS · GROQ_API_KEY", "salida JSON estricta"], "externo")
    s.zona(900, 260, 280, 220, "Fuentes públicas", NEUTRO)
    s.caja(916, 320, 248, 120, ["GTFS, GTFS-RT, CRTM", "caché, tiempo máximo,", "zod y copia fechada", "en datos/"], "externo")
    s.flecha("M284 156 H360")
    s.flecha("M284 266 H360", guion="6 4")
    s.flecha("M600 212 V230")
    s.flecha("M475 322 V340")
    s.flecha("M590 386 H610")
    s.flecha("M475 432 V441 H880 V146 H916")
    s.flecha("M916 380 H840")
    s.p.append(f'  <rect x="20" y="520" width="300" height="60" rx="8" fill="{NEUTRO}"/>')
    s.texto(34, 546, "Comprobado antes de desplegar: ni claves", 14)
    s.texto(34, 566, "ni sus nombres en .next/static", 14)
    s.leyenda(900, 500, ["construido", "simulado"])
    s.guardar("fronteras.svg")


def datos_personales():
    s = Svg(1200, 560, "Flujo de datos personales",
            "La viajera da su consentimiento y guarda su necesidad (sin escalones o evito escaleras), el trayecto, el tren "
            "y la hora de salir de casa. En la demo se guarda solo en la pestaña y se borra con «Cambiar o borrar mi "
            "trayecto» o al cerrarla. El servidor lo usa para calcular su aviso y no lo guarda; los avisos de la demo "
            "viven en memoria con un trayecto ficticio. No se guardan nombre, teléfono ni diagnóstico. En producción, los "
            "trayectos vivirían en el dispositivo (propuesta).")
    s.zona(20, 30, 340, 400, "Qué entra", LILA, "Con consentimiento explícito")
    s.caja(36, 100, 308, 70, ["Necesidad", "«sin escalones» o «evito escaleras»"])
    s.caja(36, 184, 308, 70, ["Trayecto y tren", "Parla → Atocha, C-4 de las 7:55"])
    s.caja(36, 268, 308, 70, ["Hora de salir de casa", "7:45"])
    s.caja(36, 352, 308, 62, ["Nunca: nombre, teléfono,", "diagnóstico ni ubicación"], "averia")
    s.zona(400, 30, 380, 400, "Dónde vive (demo)")
    s.caja(416, 100, 348, 92, ["Pestaña del navegador", "sessionStorage · usuarios ficticios", "simulado"], "simulado")
    s.caja(416, 206, 348, 92, ["Servidor: solo de paso", "calcula aviso y plan en la petición", "no lo guarda"])
    s.caja(416, 312, 348, 92, ["IRIS · simulado (memoria)", "aviso con trayecto ficticio y perfil", "se vacía al reiniciar · simulado"], "simulado")
    s.zona(820, 30, 360, 400, "Cuándo se borra")
    s.caja(836, 100, 328, 92, ["«Cambiar o borrar", "mi trayecto»", "un toque"])
    s.caja(836, 206, 328, 70, ["Al cerrar la pestaña", "sessionStorage se vacía"])
    s.caja(836, 290, 328, 112, ["Producción · propuesta", "trayectos en el dispositivo:", "el servidor publica averías y", "la app decide si te afectan"], "propuesta")
    s.flecha("M344 146 H416")
    s.flecha("M590 192 V206")
    s.flecha("M590 298 V312")
    s.flecha("M764 146 H836")
    s.p.append(f'  <rect x="20" y="450" width="760" height="90" rx="8" fill="{NEUTRO}"/>')
    s.texto(36, 478, "La necesidad de movilidad puede ser dato de salud (art. 9 RGPD): se pide", 14)
    s.texto(36, 500, "consentimiento separado y se guarda lo mínimo para avisar, nunca la causa.", 14)
    s.texto(36, 522, "En la demo todas las personas usuarias son ficticias, y así se indica en pantalla.", 14)
    s.leyenda(820, 450, ["construido", "simulado", "propuesta"])
    s.guardar("datos-personales.svg")


def fuentes():
    s = Svg(1200, 620, "Fuentes de datos y licencias",
            "Las fuentes abiertas (GTFS y GTFS-RT de Renfe, CC BY 4.0; CRTM M5_Red, Powered by CRTM; OpenStreetMap, ODbL) "
            "pasan por los adaptadores de lib/fuentes con caché, tiempo máximo, validación zod y copia fechada en datos/, "
            "y llegan a las reglas y a la app. Los datos de Renfe no abiertos (Excel de incidencias e inventario de "
            "ascensores) solo los lee el notebook M2 en local, que publica agregados en datos-publicos/.")
    s.zona(20, 30, 360, 560, "Fuentes")
    s.caja(36, 84, 328, 72, ["GTFS de Renfe Cercanías", "data.renfe.com · CC BY 4.0"], "externo")
    s.caja(36, 166, 328, 72, ["GTFS-RT de Renfe", "alerts y trip_updates · en directo"], "externo")
    s.caja(36, 248, 328, 72, ["CRTM M5_Red (capas 0–3)", "Powered by CRTM · datos del 29/05"], "externo")
    s.caja(36, 330, 328, 72, ["OpenStreetMap", "teselas del mapa · ODbL"], "externo")
    s.caja(36, 412, 328, 72, ["Excel de incidencias (nov.)", "de Renfe · no se publica"], "averia")
    s.caja(36, 494, 328, 72, ["Inventario de ascensores", "de Renfe · no se publica"], "averia")
    s.zona(420, 30, 360, 360, "Adaptadores · lib/fuentes", LILA)
    s.caja(436, 84, 328, 112, ["Al compilar (pnpm datos)", "GTFS y CRTM → copia fechada", "horario-madrid-2026-12-14.json", "crtm-m5red-2026-12-14.json"])
    s.caja(436, 210, 328, 92, ["En directo", "GTFS-RT: caché 60 s, 5 s máx.,", "copia de reserva fechada"])
    s.caja(436, 316, 328, 60, ["Siempre: zod y recorte de espacios"])
    s.zona(420, 410, 360, 180, "Notebook M2 · local")
    s.caja(436, 464, 328, 112, ["analisis/m2-incidencias.ipynb", "lee el Excel y el inventario", "desde datos-privados/", "(fuera de git)"])
    s.zona(820, 30, 360, 360, "Uso")
    s.caja(836, 84, 328, 92, ["Reglas y API", "horario, andenes, avisos,", "plan alternativo, esquema"])
    s.caja(836, 190, 328, 92, ["Modelo de estaciones", "datos/estaciones.json (v1)", "ascensor ↔ andén: supuesto"])
    s.caja(836, 296, 328, 72, ["Mapa de la viajera", "© OpenStreetMap (ODbL)"])
    s.zona(820, 410, 360, 180, "Publicado")
    s.caja(836, 464, 328, 112, ["datos-publicos/", "solo agregados: 4.089", "incidencias, 692 de", "elevadores, medianas…"])
    s.flecha("M364 120 H436")
    s.flecha("M364 202 H400 V256 H436")
    s.flecha("M364 284 H400 V150 H436", guion="4 3")
    s.flecha("M364 366 H400 V399 H800 V332 H836")
    s.flecha("M364 448 H400 V520 H436")
    s.flecha("M364 530 H436")
    s.flecha("M764 140 H836")
    s.flecha("M764 236 H836")
    s.flecha("M764 520 H836")
    s.guardar("fuentes.svg")


def pila():
    s = Svg(1200, 560, "Pila técnica y carpetas",
            "Capas de Vía Libre de arriba abajo: el navegador con React 19, Leaflet 1.9.4 y la síntesis de voz; Next.js "
            "16.5.1 con App Router en Vercel (páginas, API y Server Actions); la lógica en lib/ con TypeScript estricto y "
            "zod 4; y los datos en datos/ y datos-publicos/. Las pruebas son de Vitest 5.")
    capas = [
        ("Navegador", "React 19.3 · Leaflet 1.9.4 + teselas OSM · Web Speech API (solo salida)", "components/"),
        ("Next.js 16.5.1 · App Router · Vercel", "páginas, API REST y Server Actions", "app/ · app/api/ · app/acciones.ts"),
        ("Lógica · TypeScript 7 estricto · zod 4", "reglas puras, adaptadores, modelo (fetch a Groq), servidor, demo", "lib/reglas · fuentes · modelo · servidor · demo"),
        ("Datos", "copias fechadas, modelo de estaciones, escenarios y agregados", "datos/ · datos/demo/ · datos-publicos/"),
    ]
    for i, (titulo, que, donde) in enumerate(capas):
        y = 30 + i * 112
        s.p.append(f'  <rect x="20" y="{y}" width="880" height="96" rx="10" fill="{LILA if i % 2 == 0 else NEUTRO}" stroke="{BORDE}"/>')
        s.texto(40, y + 34, titulo, 18, 700)
        s.texto(40, y + 60, que, 14, 400, TX2)
        s.texto(40, y + 82, donde, 14, 600)
    s.p.append(f'  <rect x="930" y="30" width="250" height="432" rx="10" fill="#FFFFFF" stroke="{MORADO_M}" stroke-width="2"/>')
    s.texto(950, 64, "Pruebas", 18, 700)
    for i, l in enumerate(["Vitest 5 · pnpm test", "62 pruebas, 7 archivos:", "reglas, pulso, esquema,", "modelo, fuentes, http, API", "Sin llamar a Groq:", "respuestas guardadas", "en datos/demo/"]):
        s.texto(950, 96 + i * 24, l, 14, 600 if i in (0, 4) else 400, TX if i in (0, 4) else TX2)
    s.p.append(f'  <rect x="20" y="482" width="1160" height="56" rx="8" fill="{NEUTRO}"/>')
    s.texto(40, 516, "pnpm 12 · Node ≥ 20.9 · prebuild: pnpm datos (GTFS y CRTM) · notebook M2: Python 3, pandas, openpyxl, matplotlib", 14)
    s.guardar("pila.svg")


if __name__ == "__main__":
    for f in (arquitectura, secuencia, recorrido, fronteras, datos_personales, fuentes, pila):
        f()
    print("SVG en", SALIDA)
