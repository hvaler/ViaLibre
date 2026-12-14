---
name: vl-desplegar
description: Despliega Vía Libre (Next.js) en Vercel desde la terminal con comprobaciones previas (pruebas, build, secretos fuera del cliente y de git) y posteriores (URL pública, rutas clave y API). Úsala siempre que pidan «despliega», «sube a Vercel», «publica», «deploy», «URL pública», «actualiza la web», «M1b/M2b/M3b publicada», o cuando una modalidad se cierre y haya que asegurarla en la URL, aunque no digan «Vercel».
---

# Despliegue de Vía Libre en Vercel

La URL desplegada es lo que el jurado abre a las 16:00 y lo que figura en la entrega. Cada despliegue debe dejar la
**misma URL pública** funcionando. Una URL rota a las 16:00 cuesta más que una función nueva.

## Qué se probó el 13/12 (cuenta del equipo, CLI de Vercel 68)

- `vercel deploy --prod --yes` crea el proyecto la primera vez y lo publica en unos 10 s.
- La **URL de producción del proyecto** (`<proyecto>.vercel.app`) es **pública** (200).
- La URL de cada despliegue (`<proyecto>-<hash>-<equipo>.vercel.app`) está **protegida** (302 al inicio de sesión
  de Vercel). **Nunca se entrega esa**: se entrega la de producción.
- Si el nombre está cogido, Vercel añade un sufijo. Apunta la URL real que devuelva el comando, no la supongas.

## Antes de desplegar (2 min, siempre)

```bash
pnpm test                         # todas las pruebas pasan
pnpm build                        # el build de producción compila
git status --short                # nada sin commit: se despliega lo que está en el commit
git ls-files | grep -Ei '(^|/)\.env|privado|incidencias.*\.xlsx|inventario' && echo "✗ ARCHIVO PRIVADO EN GIT"
grep -rIl 'gsk_' --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.claude --exclude-dir=.venv --exclude='.env*' . && echo "✗ CLAVE EN EL CÓDIGO"
grep -rIl -e 'gsk_' -e 'GROQ_API_KEY' -e 'VL_CLAVE_OPERADOR' .next/static 2>/dev/null && echo "✗ CLAVE EN EL CLIENTE"
```

Si algo sale con ✗, **no se despliega**: se arregla primero. La clave de Groq solo se usa en código de servidor
(`app/api/**`, `lib/**` importado desde el servidor) y nunca con el prefijo `NEXT_PUBLIC_`.

## Variables de entorno

- `GROQ_API_KEY` vive **solo** en Vercel (Production y Preview) y en `.env.local` (en `.gitignore`).
- `VL_CLAVE_OPERADOR` (clave del operador del CAU para registrar y cerrar), igual. Sin ella, registrar y cerrar
  responden 503. Se genera y se añade sin pasar por esta sesión:
  `! vercel env add VL_CLAVE_OPERADOR production` (y `preview`).
- **No pasa por la conversación con el asistente**: ni se pega en el chat ni se exporta en un comando de esta
  sesión, para que el valor no quede en ningún registro.
- La persona que tiene la clave la añade en el panel de Vercel (Project → Settings → Environment Variables) o
  ejecutando ella misma, con el prefijo `!` en el prompt:
  `! vercel env add GROQ_API_KEY production`
- Comprobar que existe (sin ver el valor): `vercel env ls`.
- Tras añadir o cambiar una variable hay que volver a desplegar.

## Desplegar

```bash
vercel link --yes --project via-libre   # solo la primera vez; crea .vercel/ (ya ignorado por git)
vercel deploy --prod --yes
```

Apunta la URL de producción que muestre la salida («Aliased» / `<proyecto>.vercel.app`).

Si el plugin oficial de Vercel está disponible, sus skills (`vercel:deploy`, `vercel:env`, `vercel:status`) sirven
para lo mismo; esta skill añade las comprobaciones propias del hackathon.

## Después de desplegar (1 min)

```bash
python -I .claude/skills/vl-desplegar/scripts/comprobar_url.py https://<proyecto>.vercel.app . cau camino via-libre
```

El script pide cada ruta y falla si alguna no responde 200 o si la página contiene un error de Next.js. Las rutas van
sin barra inicial (en Git Bash, «/cau» se convierte en una ruta de Windows). Añade las de la API cuando existan
(`api/gtfsrt/alerts.json`, `api/trayectos/marta/plan`).

Después:
1. La URL de producción va en el `README.md` (arriba) y en la última diapositiva.
2. Commit: `M1: maqueta publicada en <url>` (o M2/M3).
3. Si algo falla en producción y no en local: `vercel logs <url>` y, si hay prisa, volver al despliegue anterior
   con `vercel rollback`. Es mejor una versión anterior que funcione que una nueva rota.

## Horas del 14/12

13:15 M1 asegurada · 13:45 M2 asegurada · 15:30 decisión de plan B · 16:00 llega el jurado (la URL debe funcionar)
· 16:30 último despliegue · 16:45 congelación: **después de las 16:45 no se despliega nada**.
