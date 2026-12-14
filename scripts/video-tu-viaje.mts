/**
 * Vídeo corto (40–60 s, 1920 × 800, sin audio, con rótulos) del recorrido de Marta en /tu-viaje.
 * Graba con Playwright (WebM) y lo pasa a MP4 con ffmpeg, sin los primeros segundos de carga en blanco.
 *
 * Uso: vercel env run -- tsx scripts/video-tu-viaje.mts <URL de preview>
 * Con una preview protegida, el token OIDC de desarrollo va solo a las peticiones de esa URL y no se imprime.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { chromium, type Page } from "playwright";

const BASE = (process.argv[2] ?? "http://localhost:3357").replace(/\/$/, "");
const SALIDA = path.join("presentacion", "demo-fase-2.mp4");
const TMP = path.join(".cache", "video-fase-2");
const W = 1920;
const H = 800;

rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

const navegador = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await navegador.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: TMP, size: { width: W, height: H } } });
const token = process.env.VERCEL_OIDC_TOKEN;
if (token && BASE.endsWith(".vercel.app")) await ctx.route(`${BASE}/**`, (r) => r.continue({ headers: { ...r.request().headers(), "x-vercel-trusted-oidc-idp-token": token } }));
const t0 = Date.now();
const page = await ctx.newPage();

async function rotulo(p: Page, texto: string) {
  await p.evaluate((t) => {
    let el = document.getElementById("rotulo-video");
    if (!el) {
      el = document.createElement("div");
      el.id = "rotulo-video";
      el.setAttribute("aria-hidden", "true");
      el.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;max-width:1500px;padding:14px 26px;border-radius:14px;background:#0D0F12;color:#fff;font:700 30px 'Helvetica Neue',Arial,sans-serif;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.35)";
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, texto);
}
const espera = (ms: number) => page.waitForTimeout(ms);
const ir = async (sel: string, bloque: ScrollLogicalPosition = "start") => {
  await page.locator(sel).first().evaluate((el, b) => el.scrollIntoView({ block: b, behavior: "smooth" }), bloque);
  await espera(900);
};

await page.goto(`${BASE}/tu-viaje`, { waitUntil: "networkidle" });
await page.locator(".tv-lienzo canvas").nth(1).waitFor({ timeout: 60_000 });
await espera(1500);
const inicio = (Date.now() - t0) / 1000;

await rotulo(page, "Marta (ficticia) va en silla de ruedas de Parla a Atocha en la C-4 de las 7:55");
await espera(4500);
await rotulo(page, "7:41: el ascensor ASCEN-03-C de Atocha se avería (IRIS · simulado)");
await espera(4000);
await rotulo(page, "Vía Libre propone seguir hasta Sol y volver en la C-3 de las 8:32: llega a las 8:37 por la vía 7");
await espera(5000);
await rotulo(page, "«Sin escalones» solo si estaciones, ascensores y todos los trenes constan como accesibles");
await espera(4500);
await ir("#tv-tray", "center");
await rotulo(page, "Próximos trenes de cada tramo, del horario GTFS real de Renfe");
await ir(".tv-prox", "center");
await espera(3500);
await rotulo(page, "Paso por estaciones: inicio, transbordo y final, cada una con su estado");
await ir(".tv-ests", "center");
await espera(4000);
await ir(".tv-re >> nth=0");
await rotulo(page, "En Sol cambia de vía en el mismo andén: sin ascensores. Trenes según el horario");
await espera(5000);
await ir(".tv-re >> nth=1");
await rotulo(page, "En Atocha: de la vía 7 a la calle por ASCEN-04-C y ASCEN-15-C, en verde");
await espera(4500);
const atocha = page.locator(".tv-re").nth(1);
await atocha.getByRole("button", { name: "Cámara 360º" }).click();
await rotulo(page, "El ascensor averiado, en carmesí con ✗: la ruta lo evita");
await espera(5000);
await atocha.getByRole("button", { name: "Solo ruta" }).click();
await rotulo(page, "«Solo ruta»: solo el camino sin escalones");
await espera(3500);
await atocha.getByRole("button", { name: "Solo ruta" }).click();
await atocha.getByRole("button", { name: "Cámara 360º" }).click();
await atocha.getByRole("button", { name: /^andenes/ }).click();
await rotulo(page, "Filtro de plantas con los niveles del CRTM: andenes −3");
await espera(3000);
await atocha.getByRole("button", { name: "Todas" }).click();
await ir(".tv-re >> nth=1 >> .tv-pasos", "center");
await rotulo(page, "La misma ruta como lista numerada para lector de pantalla · Recorrido supuesto: sin plano oficial");
await espera(4500);
await rotulo(page, "Vía Libre · Hackathon Renfe Digital 2026 · usuarios ficticios, IRIS y asistencia simulados");
await espera(3000);
const fin = (Date.now() - t0) / 1000;

const video = page.video();
await ctx.close();
await navegador.close();
const webm = await video!.path();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", inicio.toFixed(2), "-to", fin.toFixed(2), "-i", webm, "-an", "-vf", `scale=${W}:${H},fps=30`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-movflags", "+faststart", SALIDA]);
console.log(`✓ ${SALIDA} · ${(fin - inicio).toFixed(1)} s`);
